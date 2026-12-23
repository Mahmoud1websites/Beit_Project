import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/AppError.js';
import { isProduction } from '../config/env.js';

// Express knows this is an error handler because it has 4 parameters
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  // 1. Errors we threw on purpose (AppError)
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {}),
      ...(err.code
        ? {
            code: err.code,
            error: {
              code: err.code,
              message: err.message,
              ...(err.errors ? { details: err.errors } : {}),
            },
          }
        : {}),
    });
    return;
  }

  // 2. The client sent broken JSON
  if (err instanceof SyntaxError) {
    res.status(400).json({ success: false, message: 'Invalid JSON body' });
    return;
  }

  // 3. Anything unexpected = a bug. Log it, and hide the details in production
  console.error('Unexpected error:', err);
  const message =
    !isProduction && err instanceof Error
      ? err.message
      : 'Internal server error';
  res.status(500).json({ success: false, message });
}
