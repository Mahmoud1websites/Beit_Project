import { z } from "zod";
import { TICKET_PRIORITIES } from "../models/technicianTicket.model.js";

const uuid = z.string().uuid();

export const createLandlordTicketSchema = z.object({
  unitId: uuid,
  tenantId: uuid,
  categoryId: uuid,
  title: z.string().trim().min(4).max(120),
  description: z.string().trim().min(5).max(2000),
  priority: z.enum(TICKET_PRIORITIES).default("medium"),
  technicianId: uuid.optional(),
});

export const landlordTicketIdParamsSchema = z.object({ id: uuid });

export const assignLandlordTicketSchema = z.object({
  technicianId: uuid,
});

export type CreateLandlordTicketInput = z.infer<
  typeof createLandlordTicketSchema
>;
export type AssignLandlordTicketInput = z.infer<
  typeof assignLandlordTicketSchema
>;
