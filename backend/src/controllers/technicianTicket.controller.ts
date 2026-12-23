import type { RequestHandler } from "express";
import {
  assignedJobsQuerySchema,
  technicianTicketTransitionSchema,
} from "../validators/technicianTicket.validators.js";
import { AppError } from "../utils/AppError.js";
import * as technicianTicketService from "../services/technicianTicket.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { removeTicketUploads } from "../middlewares/uploadTicketImages.js";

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

export const transitionAssignedJob: RequestHandler = asyncHandler(
  async (req, res) => {
    const files = Array.isArray(req.files) ? req.files : [];
    let transitionSaved = false;
    try {
      const parsed = technicianTicketTransitionSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new AppError(
          "Validation failed",
          400,
          parsed.error.issues.map((issue) => ({
            field: issue.path.map(String).join(".") || "body",
            message: issue.message,
          })),
          "VALIDATION_ERROR"
        );
      }
      if (files.length > 0 && parsed.data.status !== "resolved") {
        throw new AppError(
          "After photos can only be uploaded when resolving a job",
          400
        );
      }

      const data = await technicianTicketService.transitionAssignedJob(
        req.user!.id,
        String(req.params.id),
        parsed.data.status,
        parsed.data.note,
        parsed.data.repairCost,
        files.map((file) => `/uploads/tickets/${file.filename}`)
      );
      transitionSaved = true;
      res.status(200).json({ success: true, message: "OK", data });
    } catch (error) {
      if (!transitionSaved) {
        try {
          await removeTicketUploads(files);
        } catch (cleanupError) {
          console.error(
            "Failed to remove unlinked technician ticket images:",
            cleanupError
          );
        }
      }
      throw error;
    }
  }
);
