import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as userService from "../services/user.service.js";
import type {
  VerifyLandlordInput,
  LandlordStatusInput,
} from "../validators/user.validator.js";

// Turns "?page=2" into a safe positive number
function toPositiveInt(value: unknown, fallback: number, max: number): number {
  const n = typeof value === "string" ? Number(value) : NaN;
  if (!Number.isInteger(n) || n < 1) return fallback;
  return Math.min(n, max);
}

// GET /api/admin/landlords?status=pending&page=1&limit=10
export const listLandlords = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await userService.listLandlords({
      status: req.query.status === "pending" ? "pending" : undefined,
      page: toPositiveInt(req.query.page, 1, 100000),
      limit: toPositiveInt(req.query.limit, 10, 100),
    });

    res.status(200).json({ success: true, message: "OK", data });
  }
);

// GET /api/admin/landlords/history?page=1&limit=10
export const listLandlordActivity = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await userService.listLandlordActivity({
      page: toPositiveInt(req.query.page, 1, 100000),
      limit: toPositiveInt(req.query.limit, 10, 100),
    });

    res.status(200).json({ success: true, message: "OK", data });
  }
);

// GET /api/admin/landlords/:id
export const getLandlordById = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await userService.getLandlordDetails(String(req.params.id));

    res.status(200).json({ success: true, message: "OK", data });
  }
);

// PATCH /api/admin/landlords/:id/verify
export const verifyLandlord = asyncHandler(
  async (req: Request, res: Response) => {
    const { verified } = req.body as VerifyLandlordInput;
    const user = await userService.setLandlordVerified(
      String(req.params.id),
      verified,
      req.user?.id
    );

    res.status(200).json({
      success: true,
      message: verified ? "Landlord verified" : "Landlord verification removed",
      data: { user },
    });
  }
);

// PATCH /api/admin/landlords/:id/status
export const setLandlordStatus = asyncHandler(
  async (req: Request, res: Response) => {
    const { is_active, reason } = req.body as LandlordStatusInput;
    const user = await userService.setLandlordActive(
      String(req.params.id),
      is_active,
      reason,
      req.user?.id
    );

    res.status(200).json({
      success: true,
      message: is_active ? "Landlord activated" : "Landlord suspended",
      data: { user },
    });
  }
);























