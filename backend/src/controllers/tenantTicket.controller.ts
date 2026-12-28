import type { RequestHandler } from "express";
import { removeTicketUploads } from "../middlewares/uploadTicketImages.js";
import * as tenantTicketService from "../services/tenantTicket.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { AppError } from "../utils/AppError.js";
import { createTenantTicketSchema } from "../validators/tenantTicket.validators.js";

function validationError(
  issues: Array<{ path: PropertyKey[]; message: string }>
): AppError {
  return new AppError(
    "Validation failed",
    400,
    issues.map((issue) => ({
      field: issue.path.map(String).join(".") || "body",
      message: issue.message,
    })),
    "VALIDATION_ERROR"
  );
}

export const listTenantTickets: RequestHandler = asyncHandler(
  async (req, res) => {
    const items = await tenantTicketService.listTenantTickets(req.user!.id);
    res.status(200).json({ success: true, message: "OK", data: { items } });
  }
);

export const getTenantTicketOptions: RequestHandler = asyncHandler(
  async (req, res) => {
    const data = await tenantTicketService.getTenantTicketOptions(req.user!.id);
    res.status(200).json({ success: true, message: "OK", data });
  }
);

export const createTenantTicket: RequestHandler = asyncHandler(
  async (req, res) => {
    const files = Array.isArray(req.files) ? req.files : [];
    let ticketCreated = false;
    try {
      const parsed = createTenantTicketSchema.safeParse(req.body);
      if (!parsed.success) throw validationError(parsed.error.issues);

      const data = await tenantTicketService.createTenantTicket(
        req.user!.id,
        parsed.data,
        files.map((file) => `/uploads/tickets/${file.filename}`)
      );
      ticketCreated = true;
      res.status(201).json({
        success: true,
        message: "Maintenance ticket created",
        data,
      });
    } catch (error) {
      if (!ticketCreated) {
        try {
          await removeTicketUploads(files);
        } catch (cleanupError) {
          console.error("Failed to remove unlinked tenant ticket image:", cleanupError);
        }
      }
      throw error;
    }
  }
);

export const getTenantTicketHistory: RequestHandler = asyncHandler(
  async (req, res) => {
    const items = await tenantTicketService.getTenantTicketHistory(
      req.user!.id,
      String(req.params.id)
    );
    res.status(200).json({ success: true, message: "OK", data: { items } });
  }
);
