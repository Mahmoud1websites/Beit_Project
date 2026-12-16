import { AppError } from "../utils/AppError.js";
import { hashPassword } from "../utils/hash.js";
import * as userRepository from "../repositories/user.repository.js";
import { toPublicUser } from "../models/user.model.js";
import type { PublicUser } from "../models/user.model.js";
import type { RegisterInput } from "../validators/auth.validator.js";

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