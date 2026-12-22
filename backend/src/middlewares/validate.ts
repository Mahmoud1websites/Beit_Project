import type { Request, Response, NextFunction } from "express";
import type { ZodType } from "zod";
import { AppError } from "../utils/AppError.js";

// Usage: router.post("/register", validate(registerSchema), controller)
function validateSource(schema: ZodType, source: "body" | "query" | "params") {
  return (req: Request, _res: Response, next: NextFunction) => {
    const value =
      source === "body"
        ? req.body ?? {}
        : source === "query"
          ? req.query
          : req.params;
    const result = schema.safeParse(value);

    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.map(String).join(".") || "body",
        message: issue.message,
      }));
      return next(new AppError("Validation failed", 400, errors, "VALIDATION_ERROR"));
    }

    if (source === "body") {
      req.body = result.data; // cleaned data (trimmed, lowercase, unknown fields removed)
    }
    next();
  };
}

export function validate(schema: ZodType) {
  return validateSource(schema, "body");
}

export function validateQuery(schema: ZodType) {
  return validateSource(schema, "query");
}

export function validateParams(schema: ZodType) {
  return validateSource(schema, "params");
}