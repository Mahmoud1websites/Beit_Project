import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as userService from "../services/user.service.js";
import type { UpdateProfileInput } from "../validators/user.validator.js";

// PUT /api/users/me
export const updateMe = asyncHandler(async (req: Request, res: Response) => {
  const user = await userService.updateProfile(
    req.user!.id,
    req.body as UpdateProfileInput
  );

  res.status(200).json({
    success: true,
    message: "Profile updated",
    data: { user },
  });
});