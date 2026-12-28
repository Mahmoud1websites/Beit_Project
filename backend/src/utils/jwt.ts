import jwt from "jsonwebtoken";
import type { JwtPayload } from "jsonwebtoken";
import { env } from "../config/env.js";
import { AppError } from "./AppError.js";
import type { Role } from "../models/user.model.js";

// What we put inside the access token
export type AccessPayload = {
  sub: string; // user id
  role: Role;
};

// Turns "15m", "2h", "7d" or "30s" into seconds (a plain number)
function durationToSeconds(value: string): number {
  const match = /^(\d+)\s*([smhd])$/.exec(value.trim());
  if (!match) return 15 * 60; // fallback: 15 minutes
  const amount = Number(match[1]);
  const unit = match[2] as "s" | "m" | "h" | "d";
  const multipliers = { s: 1, m: 60, h: 3600, d: 86400 };
  return amount * multipliers[unit];
}

// Create a short-lived access token (15 minutes by default)
export function signAccessToken(payload: AccessPayload): string {
  return jwt.sign({ role: payload.role }, env.JWT_ACCESS_SECRET, {
    subject: payload.sub,
    expiresIn: durationToSeconds(env.JWT_ACCESS_EXPIRES),
  });
}

// Check the signature and expiry. Throws 401 if the token is bad or expired.
export function verifyAccessToken(token: string): AccessPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as JwtPayload;
    return { sub: decoded.sub as string, role: decoded.role as Role };
  } catch {
    throw new AppError("Invalid or expired token", 401);
  }
}