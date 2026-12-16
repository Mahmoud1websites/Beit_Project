import { query } from "../config/db.js";

// Save the HASH of a refresh token (never the raw token)
export async function createRefreshToken(
  userId: string,
  tokenHash: string,
  expiresAt: Date
): Promise<void> {
  await query(
    `INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at, created_at)
     VALUES (gen_random_uuid(), $1, $2, $3, NOW())`,
    [userId, tokenHash, expiresAt]
  );
}