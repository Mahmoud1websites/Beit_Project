import crypto from "crypto";
import { env } from "../config/env.js";

// Random string for refresh tokens and reset tokens (64 hex characters)
export function generateToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

// SHA-256 hash. We store only this in the database, never the raw token.
export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

// Date when a new refresh token expires, read from JWT_REFRESH_EXPIRES (like "7d")
export function refreshExpiryDate(): Date {
  const match = /^(\d+)d$/.exec(env.JWT_REFRESH_EXPIRES);
  const days = match ? Number(match[1]) : 7;
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

// Same idea for reset tokens (minutes)
export function minutesFromNow(minutes: number): Date {
  return new Date(Date.now() + minutes * 60 * 1000);
}