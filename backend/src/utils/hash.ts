import bcrypt from "bcrypt";

const SALT_ROUNDS = 12; // cost 12, as in the plan

// Turn a plain password into a one-way hash (safe to store)
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

// Check a plain password against a stored hash
export async function comparePassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}