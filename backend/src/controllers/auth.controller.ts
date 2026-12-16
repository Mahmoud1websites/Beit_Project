import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as authService from "../services/auth.service.js";
import { REFRESH_COOKIE, refreshCookieOptions } from "../utils/cookie.js";
import type {
  RegisterInput,
  LoginInput,
} from "../validators/auth.validator.js";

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

// POST /api/auth/login
export const login = asyncHandler(async (req: Request, res: Response) => {
  const { accessToken, refreshToken, user } = await authService.login(
    req.body as LoginInput
  );

  // The refresh token goes in an httpOnly cookie, NOT in the JSON body
  res.cookie(REFRESH_COOKIE, refreshToken, refreshCookieOptions());

  res.status(200).json({
    success: true,
    message: "Login successful",
    data: { accessToken, user },
  });
});

// GET /api/auth/me
export const me = asyncHandler(async (req: Request, res: Response) => {
  // authenticate middleware already set req.user
  const user = await authService.getMe(req.user!.id);

  res.status(200).json({
    success: true,
    message: "OK",
    data: { user },
  });
});