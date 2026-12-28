import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as statsService from "../services/stats.service.js";

// GET /api/admin/stats
export const getAdminStats = asyncHandler(
  async (_req: Request, res: Response) => {
    const data = await statsService.getAdminStats();

    res.status(200).json({ success: true, message: "OK", data });
  }
);