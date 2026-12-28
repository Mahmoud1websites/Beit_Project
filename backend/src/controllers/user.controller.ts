import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as userService from "../services/user.service.js";
import type {
  UpdateProfileInput,
  CreateTechnicianInput,
  UpdateTechnicianInput,
  TechnicianStatusInput,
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

// PATCH /api/users/technicians/:id  (landlord only)
export const updateTechnician = asyncHandler(
  async (req: Request, res: Response) => {
    const user = await userService.updateTechnician(
      req.user!.id,
      String(req.params.id),
      req.body as UpdateTechnicianInput
    );

    res.status(200).json({
      success: true,
      message: "Technician updated",
      data: { user },
    });
  }
);

// PATCH /api/users/technicians/:id/status  (landlord only)
export const setTechnicianStatus = asyncHandler(
  async (req: Request, res: Response) => {
    const { is_active } = req.body as TechnicianStatusInput;
    const user = await userService.setTechnicianActive(
      req.user!.id,
      String(req.params.id),
      is_active
    );

    res.status(200).json({
      success: true,
      message: is_active ? "Technician activated" : "Technician deactivated",
      data: { user },
    });
  }
);