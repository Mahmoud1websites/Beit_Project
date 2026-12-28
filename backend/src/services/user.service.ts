import { AppError } from "../utils/AppError.js";
import { hashPassword, comparePassword } from "../utils/hash.js";
import * as userRepository from "../repositories/user.repository.js";
import * as refreshTokenRepository from "../repositories/refreshToken.repository.js";
import { toPublicUser } from "../models/user.model.js";
import type { User, PublicUser } from "../models/user.model.js";
import type {
  UpdateProfileInput,
  CreateTechnicianInput,
  UpdateTechnicianInput,
} from "../validators/user.validator.js";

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

export async function getLandlordDetails(id: string) {
  const user = await findLandlordOrThrow(id);
  const [counts, statusHistory] = await Promise.all([
    userRepository.getLandlordAssetCounts(id),
    userRepository.listLandlordStatusHistory(id),
  ]);

  return {
    user: toPublicUser(user),
    buildings_count: counts.buildingsCount,
    units_count: counts.unitsCount,
    status_history: statusHistory,
  };
}

// Approve (true) or un-approve (false) a landlord
export async function setLandlordVerified(
  id: string,
  verified: boolean,
  adminId?: string
): Promise<PublicUser> {
  await findLandlordOrThrow(id);
  const updated = await userRepository.setVerified(id, verified);

  await userRepository.recordLandlordStatusChange({
    landlordId: id,
    changedBy: adminId ?? null,
    action: verified ? "verified" : "unverified",
    reason: null,
  });

  // Un-approved landlords are logged out everywhere
  if (!verified) {
    await refreshTokenRepository.revokeAllForUser(id);
  }
  return toPublicUser(updated);
}

// Suspend (false) or re-activate (true) a landlord
export async function setLandlordActive(
  id: string,
  active: boolean,
  reason?: string,
  adminId?: string
): Promise<PublicUser> {
  await findLandlordOrThrow(id);

  const trimmedReason = reason?.trim() || null;
  if (!active && (!trimmedReason || trimmedReason.length < 3)) {
    throw new AppError(
      "A suspension reason of at least 3 characters is required",
      400,
      [
        {
          field: "reason",
          message: "A suspension reason of at least 3 characters is required",
        },
      ]
    );
  }

  const updated = await userRepository.setActive(id, active);

  await userRepository.recordLandlordStatusChange({
    landlordId: id,
    changedBy: adminId ?? null,
    action: active ? "reactivated" : "suspended",
    reason: trimmedReason,
  });

  // Suspended landlords are logged out everywhere
  if (!active) {
    await refreshTokenRepository.revokeAllForUser(id);
  }
  return toPublicUser(updated);
}

// ---------- Landlord: technicians ----------

// A landlord creates a technician account that belongs to them
export async function createTechnician(
  landlordId: string,
  input: CreateTechnicianInput
): Promise<PublicUser> {
  // 1. The email must be free
  const existing = await userRepository.findByEmail(input.email);
  if (existing) {
    throw new AppError("Email is already registered", 409);
  }

  const passwordHash = await hashPassword(input.password);

  // 2. landlord_id links the technician to this landlord.
  //    No approval is needed: the landlord is already verified.
  try {
    const user = await userRepository.createUser({
      full_name: input.full_name,
      email: input.email,
      password_hash: passwordHash,
      phone: input.phone ?? null,
      role: "technician",
      landlord_id: landlordId,
      is_verified: true,
    });
    return toPublicUser(user);
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      throw new AppError("Email is already registered", 409);
    }
    throw error;
  }
}

// Only the technicians of this landlord
export async function listTechnicians(
  landlordId: string
): Promise<PublicUser[]> {
  const rows = await userRepository.listTechniciansByLandlord(landlordId);
  return rows.map(toPublicUser);
}

// B14: find a technician that belongs to THIS landlord.
// Someone else's technician gives the same 404 as an id that does not exist.
async function findOwnTechnicianOrThrow(
  landlordId: string,
  technicianId: string
): Promise<User> {
  if (!UUID_RE.test(technicianId)) {
    throw new AppError("Technician not found", 404);
  }
  const user = await userRepository.findById(technicianId);
  if (
    !user ||
    user.role !== "technician" ||
    user.landlord_id !== landlordId
  ) {
    throw new AppError("Technician not found", 404);
  }
  return user;
}

// B14: edit name and phone of one of my technicians
export async function updateTechnician(
  landlordId: string,
  technicianId: string,
  input: UpdateTechnicianInput
): Promise<PublicUser> {
  const technician = await findOwnTechnicianOrThrow(landlordId, technicianId);

  // Keep the old value for any field that was not sent
  const fullName = input.full_name ?? technician.full_name;
  const phone = input.phone === undefined ? technician.phone : input.phone;

  const updated = await userRepository.updateProfile(
    technician.id,
    fullName,
    phone
  );
  return toPublicUser(updated);
}

// B14: deactivate (false) or re-activate (true) one of my technicians
export async function setTechnicianActive(
  landlordId: string,
  technicianId: string,
  active: boolean
): Promise<PublicUser> {
  const technician = await findOwnTechnicianOrThrow(landlordId, technicianId);
  const updated = await userRepository.setActive(technician.id, active);

  // A deactivated technician is logged out everywhere
  if (!active) {
    await refreshTokenRepository.revokeAllForUser(technician.id);
  }
  return toPublicUser(updated);
}

export async function listLandlordActivity(input: { page: number; limit: number }) {
  const { rows, total } = await userRepository.listAllLandlordStatusHistory(
    input.limit,
    (input.page - 1) * input.limit
  );
  return {
    items: rows,
    pagination: {
      page: input.page,
      limit: input.limit,
      total,
      totalPages: Math.ceil(total / input.limit),
    },
  };
}
