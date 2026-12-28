import type { RequestHandler } from "express";
import * as landlordTicketService from "../services/landlordTicket.service.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  assignLandlordTicketSchema,
  createLandlordTicketSchema,
} from "../validators/landlordTicket.validators.js";
import { removeTicketUploads } from "../middlewares/uploadTicketImages.js";

function getUploadedFiles(req: Parameters<RequestHandler>[0]): Express.Multer.File[] {
  return Array.isArray(req.files) ? req.files : [];
}

async function cleanupUploadedFiles(files: Express.Multer.File[]) {
  try {
    await removeTicketUploads(files);
  } catch (error) {
    console.error("Failed to remove unlinked ticket image upload:", error);
  }
}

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

export const listLandlordTickets: RequestHandler = asyncHandler(
  async (req, res) => {
    const items = await landlordTicketService.listLandlordTickets(req.user!.id);
    res.status(200).json({ success: true, message: "OK", data: { items } });
  }
);

export const getLandlordTicketOptions: RequestHandler = asyncHandler(
  async (req, res) => {
    const data = await landlordTicketService.getLandlordTicketOptions(
      req.user!.id
    );
    res.status(200).json({ success: true, message: "OK", data });
  }
);

export const createLandlordTicket: RequestHandler = asyncHandler(
  async (req, res) => {
    const files = getUploadedFiles(req);
    let ticketCreated = false;
    try {
      const parsed = createLandlordTicketSchema.safeParse(req.body);
      if (!parsed.success) throw validationError(parsed.error.issues);

      const data = await landlordTicketService.createLandlordTicket(
        req.user!.id,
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
      if (!ticketCreated) await cleanupUploadedFiles(files);
      throw error;
    }
  }
);

export const assignLandlordTicket: RequestHandler = asyncHandler(
  async (req, res) => {
    const parsed = assignLandlordTicketSchema.safeParse(req.body);
    if (!parsed.success) throw validationError(parsed.error.issues);

    await landlordTicketService.assignLandlordTicket(
      req.user!.id,
      req.user!.id,
      String(req.params.id),
      parsed.data
    );
    res.status(200).json({
      success: true,
      message: "Technician assigned",
      data: { id: String(req.params.id) },
    });
  }
);

export const getLandlordTicketHistory: RequestHandler = asyncHandler(
  async (req, res) => {
    const items = await landlordTicketService.getLandlordTicketHistory(
      req.user!.id,
      String(req.params.id)
    );
    res.status(200).json({ success: true, message: "OK", data: { items } });
  }
);
