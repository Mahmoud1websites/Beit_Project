import { query } from "../config/db.js";
import type { User, NewUser } from "../models/user.model.js";

// Find a user by email. Returns null if there is none.
export async function findByEmail(email: string): Promise<User | null> {
  const result = await query("SELECT * FROM users WHERE email = $1", [email]);
  const user = result.rows[0] as User | undefined;
  return user ?? null;
}

// Find a user by id. Returns null if there is none.
export async function findById(id: string): Promise<User | null> {
  const result = await query("SELECT * FROM users WHERE id = $1", [id]);
  const user = result.rows[0] as User | undefined;
  return user ?? null;
}

// Insert a new user and return the saved row.
export async function createUser(data: NewUser): Promise<User> {
  const result = await query(
    `INSERT INTO users
       (id, full_name, email, password_hash, phone, role, landlord_id,
        is_verified, is_active, created_at, updated_at)
     VALUES
       (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7, TRUE, NOW(), NOW())
     RETURNING *`,
    [
      data.full_name,
      data.email,
      data.password_hash,
      data.phone,
      data.role,
      data.landlord_id,
      data.is_verified,
    ]
  );
  return result.rows[0] as User;
}