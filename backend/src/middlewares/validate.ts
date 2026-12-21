import type { Request, Response, NextFunction } from "express";
import type { ZodType } from "zod";
import { AppError } from "../utils/AppError.js";

// Usage: router.post("/register", validate(registerSchema), controller)
export function validate(schema: ZodType) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body ?? {});

    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.map(String).join(".") || "body",
        message: issue.message,
      }));
      return next(new AppError("Validation failed", 400, errors));
    }

    req.body = result.data; // cleaned data (trimmed, lowercase, unknown fields removed)
    next();
  };
}