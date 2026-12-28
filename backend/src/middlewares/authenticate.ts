import type { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/AppError.js";
import { verifyAccessToken } from "../utils/jwt.js";
import * as userRepository from "../repositories/user.repository.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// Checks "Authorization: Bearer <token>", loads the user, and sets req.user
export const authenticate = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    // 1. Read the header
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
      throw new AppError("Authentication required", 401);
    }
    const token = header.slice("Bearer ".length).trim();

    // 2. Verify the JWT (throws 401 if bad or expired)
    const payload = verifyAccessToken(token);

    // 3. Load the user from the database (the account may have been deactivated)
    const user = await userRepository.findById(payload.sub);
    if (!user) {
      throw new AppError("Authentication required", 401);
    }
    if (!user.is_active) {
      throw new AppError("Your account is inactive", 403);
    }

    // 4. Attach to the request. Use the role from the DATABASE, not from the token.
    req.user = { id: user.id, role: user.role };
    next();
  }
);