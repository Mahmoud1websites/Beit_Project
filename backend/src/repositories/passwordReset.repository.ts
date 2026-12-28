import { query } from "../config/db.js";

// Save the HASH of a reset token (never the raw token)
export async function createResetToken(
  userId: string,
  tokenHash: string,
  expiresAt: Date
): Promise<void> {
  await query(
    `INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at, created_at)
     VALUES (gen_random_uuid(), $1, $2, $3, NOW())`,
    [userId, tokenHash, expiresAt]
  );
}

// Mark all unused tokens of a user as used, so only the newest link works
export async function invalidateForUser(userId: string): Promise<void> {
  await query(
    `UPDATE password_reset_tokens
     SET used_at = NOW()
     WHERE user_id = $1 AND used_at IS NULL`,
    [userId]
  );
}

// Use a token ONCE: marks it used and returns the user id in one atomic query.
// Returns null if the token is unknown, already used, or expired.
export async function consumeResetToken(
  tokenHash: string
): Promise<string | null> {
  const result = await query(
    `UPDATE password_reset_tokens
     SET used_at = NOW()
     WHERE token_hash = $1
       AND used_at IS NULL
       AND expires_at > NOW()
     RETURNING user_id`,
    [tokenHash]
  );
  const row = result.rows[0] as { user_id: string } | undefined;
  return row ? row.user_id : null;
}