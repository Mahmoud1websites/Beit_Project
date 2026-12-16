import { AppError } from "../utils/AppError.js";
import { hashPassword, comparePassword } from "../utils/hash.js";
import * as userRepository from "../repositories/user.repository.js";
import * as refreshTokenRepository from "../repositories/refreshToken.repository.js";
import { toPublicUser } from "../models/user.model.js";
import type { User, PublicUser } from "../models/user.model.js";
import type { UpdateProfileInput } from "../validators/user.validator.js";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type LandlordListQuery = {
  status: "pending" | undefined;
  page: number;
  limit: number;
};

// ---------- Profile ----------

export async function updateProfile(
  userId: string,
  input: UpdateProfileInput
): Promise<PublicUser> {
  const user = await userRepository.findById(userId);
  if (!user) {
    throw new AppError("Authentication required", 401);
  }

  // Password change: the current password must be right.
  // We use 400 (not 401), so the frontend does not think the session expired.
  if (input.new_password !== undefined) {
    const ok = await comparePassword(
      input.current_password ?? "",
      user.password_hash
    );
    if (!ok) {
      throw new AppError("Current password is incorrect", 400, [
        { field: "current_password", message: "Current password is incorrect" },
      ]);
    }
    await userRepository.updatePassword(
      userId,
      await hashPassword(input.new_password)
    );
  }

  // Keep the old value for any field that was not sent
  const fullName = input.full_name ?? user.full_name;
  const phone = input.phone === undefined ? user.phone : input.phone;

  const updated = await userRepository.updateProfile(userId, fullName, phone);
  return toPublicUser(updated);
}

// ---------- Admin: landlords ----------

async function findLandlordOrThrow(id: string): Promise<User> {
  if (!UUID_RE.test(id)) {
    throw new AppError("Landlord not found", 404);
  }
  const user = await userRepository.findById(id);
  if (!user || user.role !== "landlord") {
    throw new AppError("Landlord not found", 404);
  }
  return user;
}

export async function listLandlords(query: LandlordListQuery) {
  const offset = (query.page - 1) * query.limit;
  const { rows, total } = await userRepository.listLandlords(
    query.status === "pending",
    query.limit,
    offset
  );

  return {
    items: rows.map(toPublicUser),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

// Approve (true) or un-approve (false) a landlord
export async function setLandlordVerified(
  id: string,
  verified: boolean
): Promise<PublicUser> {
  await findLandlordOrThrow(id);
  const updated = await userRepository.setVerified(id, verified);

  // Un-approved landlords are logged out everywhere
  if (!verified) {
    await refreshTokenRepository.revokeAllForUser(id);
  }
  return toPublicUser(updated);
}

// Suspend (false) or re-activate (true) a landlord
export async function setLandlordActive(
  id: string,
  active: boolean
): Promise<PublicUser> {
  await findLandlordOrThrow(id);
  const updated = await userRepository.setActive(id, active);

  // Suspended landlords are logged out everywhere
  if (!active) {
    await refreshTokenRepository.revokeAllForUser(id);
  }
  return toPublicUser(updated);
}