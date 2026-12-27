import { rateLimit } from "express-rate-limit";
import { AppError } from "../utils/AppError.js";
import type { RequestHandler } from "express";

// 5 attempts per 15 minutes. The 6th one gets a 429 JSON error.
function createLimiter(message: string, skipSuccessful: boolean) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true, // sends RateLimit-* headers
    legacyHeaders: false,
    skipSuccessfulRequests: skipSuccessful, // successful logins are not counted
    handler: (_req, _res, next) => next(new AppError(message, 429)),
  });
}

// Used on POST /api/auth/login (only failed attempts count)
export const loginLimiter = createLimiter(
  "Too many login attempts. Please try again in 15 minutes.",
  true
);

// Used on POST /api/auth/forgot-password (every request counts), added in B11
export const forgotPasswordLimiter = createLimiter(
  "Too many requests. Please try again in 15 minutes.",
  false
);

export const mcpLimiter: RequestHandler = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      jsonrpc: '2.0',
      error: {
        code: -32000,
        message: 'Too many MCP requests. Please try again later.',
      },
      id: null,
    });
  },
});