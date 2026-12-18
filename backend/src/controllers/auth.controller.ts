import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as authService from "../services/auth.service.js";
import {
  REFRESH_COOKIE,
  refreshCookieOptions,
  clearRefreshCookieOptions,
} from "../utils/cookie.js";
import type {
  RegisterInput,
  LoginInput,
  ForgotPasswordInput,
  ResetPasswordInput,
  GoogleAuthInput,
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

// POST /api/auth/google
export const googleAuth = asyncHandler(async (req: Request, res: Response) => {
  const { accessToken, refreshToken, user } = await authService.googleAuth(
    req.body as GoogleAuthInput
  );

  res.cookie(REFRESH_COOKIE, refreshToken, refreshCookieOptions());

  res.status(200).json({
    success: true,
    message: "Google sign-in successful",
    data: { accessToken, user },
  });
});

// POST /api/auth/refresh
export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const rawToken = req.cookies?.[REFRESH_COOKIE] as string | undefined;

  const { accessToken, refreshToken, user } = await authService.refresh(rawToken);

  // Put the NEW refresh token in the cookie (the old one is already revoked)
  res.cookie(REFRESH_COOKIE, refreshToken, refreshCookieOptions());

  res.status(200).json({
    success: true,
    message: "Token refreshed",
    data: { accessToken, user },
  });
});

// POST /api/auth/logout
export const logout = asyncHandler(async (req: Request, res: Response) => {
  const rawToken = req.cookies?.[REFRESH_COOKIE] as string | undefined;

  await authService.logout(rawToken);

  // Delete the cookie in the browser (same options as when it was set)
  res.clearCookie(REFRESH_COOKIE, clearRefreshCookieOptions());

  res.status(200).json({
    success: true,
    message: "Logged out",
    data: null,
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

// POST /api/auth/forgot-password
export const forgotPassword = asyncHandler(
  async (req: Request, res: Response) => {
    const { email } = req.body as ForgotPasswordInput;
    await authService.forgotPassword(email);

    // Same answer whether the email exists or not
    res.status(200).json({
      success: true,
      message: "If that email is registered, a reset link has been sent.",
      data: null,
    });
  }
);

// POST /api/auth/reset-password
export const resetPassword = asyncHandler(
  async (req: Request, res: Response) => {
    const { token, password } = req.body as ResetPasswordInput;
    await authService.resetPassword(token, password);

    res.status(200).json({
      success: true,
      message: "Password has been reset. You can now log in.",
      data: null,
    });
  }
);