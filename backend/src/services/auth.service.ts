import { OAuth2Client } from "google-auth-library";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";
import { hashPassword, comparePassword } from "../utils/hash.js";
import { signAccessToken } from "../utils/jwt.js";
import {
  generateToken,
  hashToken,
  refreshExpiryDate,
  minutesFromNow,
} from "../utils/token.js";
import * as userRepository from "../repositories/user.repository.js";
import * as refreshTokenRepository from "../repositories/refreshToken.repository.js";
import * as passwordResetRepository from "../repositories/passwordReset.repository.js";
import { sendPasswordResetEmail } from "./email.service.js";
import { toPublicUser } from "../models/user.model.js";
import type { User, PublicUser } from "../models/user.model.js";
import type {
  RegisterInput,
  LoginInput,
  GoogleAuthInput,
} from "../validators/auth.validator.js";

const googleClient = new OAuth2Client();

function assertCanSignIn(user: User): void {
  if (!user.is_active) {
    throw new AppError("Your account is inactive", 403);
  }
  if (!user.is_verified) {
    throw new AppError("Your account is waiting for admin approval", 403);
  }
}

async function verifyGoogleCredential(credential: string) {
  if (!env.GOOGLE_CLIENT_ID) {
    throw new AppError("Google sign-in is not configured", 503);
  }

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: env.GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch {
    throw new AppError("Invalid Google credential", 401);
  }

  if (!payload?.email || !payload.email_verified) {
    throw new AppError("Google account email is not verified", 401);
  }

  return {
    email: payload.email.trim().toLowerCase(),
    fullName: payload.name?.trim() || payload.email.split("@")[0] || "User",
  };
}

// What login and refresh give back to the controller
export type SessionResult = {
  accessToken: string;
  refreshToken: string; // raw value, goes into the cookie only
  user: PublicUser;
};

// Create a new access token + refresh token for a user (used by login and refresh)
async function createSession(user: User): Promise<SessionResult> {
  const accessToken = signAccessToken({ sub: user.id, role: user.role });

  // Save only the HASH of the refresh token
  const refreshToken = generateToken();
  await refreshTokenRepository.createRefreshToken(
    user.id,
    hashToken(refreshToken),
    refreshExpiryDate()
  );

  return { accessToken, refreshToken, user: toPublicUser(user) };
}

// Register a new landlord or tenant
export async function register(input: RegisterInput): Promise<PublicUser> {
  // 1. The email must be free (409 if not)
  const existing = await userRepository.findByEmail(input.email);
  if (existing) {
    throw new AppError("Email is already registered", 409);
  }

  // 2. Hash the password (we never store the plain one)
  const passwordHash = await hashPassword(input.password);

  // 3. Save the user. Landlords wait for admin approval, tenants are verified at once.
  try {
    const user = await userRepository.createUser({
      full_name: input.full_name,
      email: input.email,
      password_hash: passwordHash,
      phone: input.phone ?? null,
      role: input.role,
      landlord_id: null,
      is_verified: input.role !== "landlord",
    });

    // 4. Return the safe version (no password_hash)
    return toPublicUser(user);
  } catch (error) {
    // Two requests with the same email at the same time: the database unique rule catches it
    if ((error as { code?: string }).code === "23505") {
      throw new AppError("Email is already registered", 409);
    }
    throw error;
  }
}

// Log a user in
export async function login(input: LoginInput): Promise<SessionResult> {
  // 1. Find the user. Unknown email and wrong password give the SAME error.
  const user = await userRepository.findByEmail(input.email);
  if (!user) {
    throw new AppError("Invalid email or password", 401);
  }

  // 2. Compare the password with the stored hash
  const passwordOk = await comparePassword(input.password, user.password_hash);
  if (!passwordOk) {
    throw new AppError("Invalid email or password", 401);
  }

  // 3. Only now (password is right) tell the user about account problems
  assertCanSignIn(user);

  // 4. Create the access token and the refresh token
  return createSession(user);
}

// Sign in or register with a Google ID token
export async function googleAuth(
  input: GoogleAuthInput
): Promise<SessionResult> {
  const { email, fullName } = await verifyGoogleCredential(input.credential);

  const existing = await userRepository.findByEmail(email);
  if (existing) {
    assertCanSignIn(existing);
    return createSession(existing);
  }

  const role = input.role ?? "tenant";
  // users.password_hash is NOT NULL in Postgres, so Google-created accounts get an unguessable random hash
  const passwordHash = await hashPassword(generateToken());

  try {
    const user = await userRepository.createUser({
      full_name: fullName,
      email,
      password_hash: passwordHash,
      phone: null,
      role,
      landlord_id: null,
      is_verified: role !== "landlord",
    });

    if (!user.is_verified) {
      throw new AppError(
        "Account created. An admin must approve your landlord account before you can log in.",
        403
      );
    }

    return createSession(user);
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      const concurrent = await userRepository.findByEmail(email);
      if (concurrent) {
        assertCanSignIn(concurrent);
        return createSession(concurrent);
      }
    }
    throw error;
  }
}

// Swap a valid refresh token for a NEW pair (rotation). The old one stops working.
export async function refresh(rawToken: string | undefined): Promise<SessionResult> {
  if (!rawToken) {
    throw new AppError("Invalid refresh token", 401);
  }

  // 1. Revoke the token if it is valid. Unknown, used or expired gives null.
  const userId = await refreshTokenRepository.consumeRefreshToken(
    hashToken(rawToken)
  );
  if (!userId) {
    throw new AppError("Invalid refresh token", 401);
  }

  // 2. The user must still exist and be allowed to log in
  const user = await userRepository.findById(userId);
  if (!user) {
    throw new AppError("Invalid refresh token", 401);
  }
  if (!user.is_active || !user.is_verified) {
    throw new AppError("Your account cannot be used right now", 403);
  }

  // 3. Issue a new access token and a new refresh token
  return createSession(user);
}

// Log out: revoke the refresh token if there is one
export async function logout(rawToken: string | undefined): Promise<void> {
  if (!rawToken) return;
  await refreshTokenRepository.revokeRefreshToken(hashToken(rawToken));
}

// Get the logged-in user's data
export async function getMe(userId: string): Promise<PublicUser> {
  const user = await userRepository.findById(userId);
  if (!user) {
    throw new AppError("Authentication required", 401);
  }
  return toPublicUser(user);
}

// Forgot password. The controller answers the same way whether the email exists or not.
export async function forgotPassword(email: string): Promise<void> {
  const user = await userRepository.findByEmail(email);
  if (!user || !user.is_active) return; // say nothing: never reveal if an email exists

  // Only the newest link should work
  await passwordResetRepository.invalidateForUser(user.id);

  const token = generateToken();
  await passwordResetRepository.createResetToken(
    user.id,
    hashToken(token),
    minutesFromNow(10)
  );

  await sendPasswordResetEmail(user.email, token);
}

// Reset the password with the token from the link (works once)
export async function resetPassword(
  token: string,
  newPassword: string
): Promise<void> {
  // 1. Mark the token as used. Unknown, used or expired gives null.
  const userId = await passwordResetRepository.consumeResetToken(
    hashToken(token)
  );
  if (!userId) {
    throw new AppError("Invalid or expired reset link", 400);
  }

  // 2. Save the new password
  await userRepository.updatePassword(userId, await hashPassword(newPassword));

  // 3. Log the user out everywhere (someone else may have had access)
  await refreshTokenRepository.revokeAllForUser(userId);
}