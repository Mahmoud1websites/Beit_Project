import type { RequestHandler } from "express";
import { assignedJobsQuerySchema } from "../validators/technicianTicket.validators.js";
import { AppError } from "../utils/AppError.js";
import * as technicianTicketService from "../services/technicianTicket.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

function getAssignedJobsQuery(input: unknown) {
  const result = assignedJobsQuerySchema.safeParse(input);
  if (!result.success) {
    throw new AppError(
      "Validation failed",
      400,
      result.error.issues.map((issue) => ({
        field: issue.path.map(String).join(".") || "query",
        message: issue.message,
      })),
      "VALIDATION_ERROR"
    );
  }
  return result.data;
}

export const listAssignedJobs: RequestHandler = asyncHandler(
  async (req, res) => {
    const input = getAssignedJobsQuery(req.query);
    const result = await technicianTicketService.listAssignedJobs(
      req.user!.id,
      input
    );

    res.status(200).json({
      success: true,
      message: "OK",
      data: result.items,
      meta: result.pagination,
    });
  }
);

export const getAssignedJobSummary: RequestHandler = asyncHandler(
  async (req, res) => {
    const data = await technicianTicketService.getAssignedJobSummary(req.user!.id);
    res.status(200).json({ success: true, message: "OK", data });
  }
);

export const getAssignedJobDetail: RequestHandler = asyncHandler(
  async (req, res) => {
    const data = await technicianTicketService.getAssignedJobDetail(
      req.user!.id,
      String(req.params.id)
    );
    res.status(200).json({ success: true, message: "OK", data });
  }
);
