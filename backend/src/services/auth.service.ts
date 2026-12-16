import { AppError } from "../utils/AppError.js";
import { hashPassword, comparePassword } from "../utils/hash.js";
import { signAccessToken } from "../utils/jwt.js";
import { generateToken, hashToken, refreshExpiryDate } from "../utils/token.js";
import * as userRepository from "../repositories/user.repository.js";
import * as refreshTokenRepository from "../repositories/refreshToken.repository.js";
import { toPublicUser } from "../models/user.model.js";
import type { PublicUser } from "../models/user.model.js";
import type {
  RegisterInput,
  LoginInput,
} from "../validators/auth.validator.js";

// What login gives back to the controller
export type LoginResult = {
  accessToken: string;
  refreshToken: string; // raw value, goes into the cookie only
  user: PublicUser;
};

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
export async function login(input: LoginInput): Promise<LoginResult> {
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
  if (!user.is_active) {
    throw new AppError("Your account is inactive", 403);
  }
  if (!user.is_verified) {
    throw new AppError("Your account is waiting for admin approval", 403);
  }

  // 4. Create the access token (15 minutes)
  const accessToken = signAccessToken({ sub: user.id, role: user.role });

  // 5. Create the refresh token and save only its hash
  const refreshToken = generateToken();
  await refreshTokenRepository.createRefreshToken(
    user.id,
    hashToken(refreshToken),
    refreshExpiryDate()
  );

  return { accessToken, refreshToken, user: toPublicUser(user) };
}


// Get the logged-in user's data
export async function getMe(userId: string): Promise<PublicUser> {
  const user = await userRepository.findById(userId);
  if (!user) {
    throw new AppError("Authentication required", 401);
  }
  return toPublicUser(user);
}