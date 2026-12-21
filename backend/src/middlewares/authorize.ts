import type { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/AppError.js";
import type { Role } from "../models/user.model.js";

// Usage: router.get("/x", authenticate, authorize("admin"), controller)
export function authorize(...allowedRoles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError("You do not have permission to do this", 403)
      );
    }
    next();
  };
}