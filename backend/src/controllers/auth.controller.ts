import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as authService from "../services/auth.service.js";
import type { RegisterInput } from "../validators/auth.validator.js";

// POST /api/auth/register
export const register = asyncHandler(async (req: Request, res: Response) => {
  // req.body was already validated and cleaned by the validate middleware
  const user = await authService.register(req.body as RegisterInput);

  res.status(201).json({
    success: true,
    message:
      user.role === "landlord"
        ? "Registration successful. An admin must approve your account before you can log in."
        : "Registration successful. You can now log in.",
    data: { user },
  });
});