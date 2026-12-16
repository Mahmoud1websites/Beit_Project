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

// B11: save a new password hash
export async function updatePassword(
  id: string,
  passwordHash: string
): Promise<void> {
  await query(
    "UPDATE users SET password_hash = $2, updated_at = NOW() WHERE id = $1",
    [id, passwordHash]
  );
}

// B12: change name and phone (the service passes the final values)
export async function updateProfile(
  id: string,
  fullName: string,
  phone: string | null
): Promise<User> {
  const result = await query(
    `UPDATE users
     SET full_name = $2, phone = $3, updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [id, fullName, phone]
  );
  return result.rows[0] as User;
}

// B12: list landlords, optionally only the ones waiting for approval
export async function listLandlords(
  onlyPending: boolean,
  limit: number,
  offset: number
): Promise<{ rows: User[]; total: number }> {
  const list = await query(
    `SELECT * FROM users
     WHERE role = 'landlord' AND ($1::boolean = FALSE OR is_verified = FALSE)
     ORDER BY created_at DESC
     LIMIT $2 OFFSET $3`,
    [onlyPending, limit, offset]
  );
  const count = await query(
    `SELECT COUNT(*) AS total FROM users
     WHERE role = 'landlord' AND ($1::boolean = FALSE OR is_verified = FALSE)`,
    [onlyPending]
  );
  const total = Number((count.rows[0] as { total: string }).total);
  return { rows: list.rows as User[], total };
}

// B12: approve or un-approve a user
export async function setVerified(id: string, verified: boolean): Promise<User> {
  const result = await query(
    "UPDATE users SET is_verified = $2, updated_at = NOW() WHERE id = $1 RETURNING *",
    [id, verified]
  );
  return result.rows[0] as User;
}

// B12: activate or suspend a user
export async function setActive(id: string, active: boolean): Promise<User> {
  const result = await query(
    "UPDATE users SET is_active = $2, updated_at = NOW() WHERE id = $1 RETURNING *",
    [id, active]
  );
  return result.rows[0] as User;
}

// B13: all technicians that belong to one landlord
export async function listTechniciansByLandlord(
  landlordId: string
): Promise<User[]> {
  const result = await query(
    `SELECT * FROM users
     WHERE role = 'technician' AND landlord_id = $1
     ORDER BY created_at DESC`,
    [landlordId]
  );
  return result.rows as User[];
}