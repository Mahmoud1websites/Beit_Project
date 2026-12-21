import type { Request, Response, NextFunction, RequestHandler } from "express";

// Wraps an async controller so any error goes to errorHandler via next(error)
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
): RequestHandler {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
}