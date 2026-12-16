import type { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/AppError.js";

// If no route matched, create a 404 error and pass it on
export function notFound(req: Request, _res: Response, next: NextFunction) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}