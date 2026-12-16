import type { CookieOptions } from "express";
import { isProduction } from "../config/env.js";
import { refreshExpiryDate } from "./token.js";

export const REFRESH_COOKIE = "refreshToken";

// Same options are used to set the cookie (login) and to clear it (logout)
export function refreshCookieOptions(): CookieOptions {
    return {
        httpOnly: true, // JavaScript cannot read it
        secure: isProduction, // HTTPS only in production
        // Production: frontend and backend are on different domains, so "none" is needed
        sameSite: isProduction ? "none" : "lax",
        path: "/api/auth", // the browser only sends it to auth routes
        maxAge: refreshExpiryDate().getTime() - Date.now(), // lifetime in ms
    };
}