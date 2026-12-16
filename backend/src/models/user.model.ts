export type Role = "admin" | "landlord" | "tenant" | "technician";

// A full row of the users table (this includes the password hash)
export type User = {
  id: string;
  full_name: string;
  email: string;
  password_hash: string;
  phone: string | null;
  role: Role;
  landlord_id: string | null;
  is_verified: boolean;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
};

// What we need to create a new user
export type NewUser = {
  full_name: string;
  email: string;
  password_hash: string;
  phone: string | null;
  role: Role;
  landlord_id: string | null;
  is_verified: boolean;
};

// The safe version we send to the frontend (no password hash)
export type PublicUser = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: Role;
  is_verified: boolean;
  is_active: boolean;
  created_at: Date;
};

// Turns a database user into a safe user
export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    full_name: user.full_name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    is_verified: user.is_verified,
    is_active: user.is_active,
    created_at: user.created_at,
  };
}