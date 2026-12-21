import type { CookieOptions } from "express";
import { isProduction } from "../config/env.js";
import { refreshExpiryDate } from "./token.js";

export const REFRESH_COOKIE = "refreshToken";

// Options that must be identical when setting and clearing the cookie
function baseOptions(): CookieOptions {
  return {
    httpOnly: true, // JavaScript cannot read it
    secure: isProduction, // HTTPS only in production
    // Production: frontend and backend are on different domains, so "none" is needed
    sameSite: isProduction ? "none" : "lax",
    path: "/api/auth", // the browser only sends it to auth routes
  };
}

// Used to SET the cookie (login and refresh)
export function refreshCookieOptions(): CookieOptions {
  return {
    ...baseOptions(),
    maxAge: refreshExpiryDate().getTime() - Date.now(), // lifetime in ms
  };
}

// Used to CLEAR the cookie (logout): no maxAge
export function clearRefreshCookieOptions(): CookieOptions {
  return baseOptions();
}