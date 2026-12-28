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

// Rotation step: revoke a token ONLY IF it is still valid, and return its user id.
// It is one atomic query, so two requests with the same token cannot both succeed.
// Returns null if the token is unknown, already revoked, or expired.
export async function consumeRefreshToken(
  tokenHash: string
): Promise<string | null> {
  const result = await query(
    `UPDATE refresh_tokens
     SET revoked_at = NOW()
     WHERE token_hash = $1
       AND revoked_at IS NULL
       AND expires_at > NOW()
     RETURNING user_id`,
    [tokenHash]
  );
  const row = result.rows[0] as { user_id: string } | undefined;
  return row ? row.user_id : null;
}

// Logout: revoke one token (does nothing if it is unknown or already revoked)
export async function revokeRefreshToken(tokenHash: string): Promise<void> {
  await query(
    `UPDATE refresh_tokens
     SET revoked_at = NOW()
     WHERE token_hash = $1 AND revoked_at IS NULL`,
    [tokenHash]
  );
}

// Revoke every active session of a user (used by password reset in B11)
export async function revokeAllForUser(userId: string): Promise<void> {
  await query(
    `UPDATE refresh_tokens
     SET revoked_at = NOW()
     WHERE user_id = $1 AND revoked_at IS NULL`,
    [userId]
  );
}