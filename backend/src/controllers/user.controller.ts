import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as userService from "../services/user.service.js";
import type {
  UpdateProfileInput,
  CreateTechnicianInput,
} from "../validators/user.validator.js";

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

// POST /api/users/technicians  (landlord only)
export const createTechnician = asyncHandler(
  async (req: Request, res: Response) => {
    const user = await userService.createTechnician(
      req.user!.id, // the landlord who is logged in
      req.body as CreateTechnicianInput
    );

    res.status(201).json({
      success: true,
      message: "Technician account created",
      data: { user },
    });
  }
);

// GET /api/users/technicians  (landlord only)
export const listTechnicians = asyncHandler(
  async (req: Request, res: Response) => {
    const items = await userService.listTechnicians(req.user!.id);

    res.status(200).json({
      success: true,
      message: "OK",
      data: { items },
    });
  }
);