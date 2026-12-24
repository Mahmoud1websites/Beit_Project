import { z } from "zod";
import { TICKET_PRIORITIES } from "../models/technicianTicket.model.js";

export const createTenantTicketSchema = z.object({
  leaseId: z.string().uuid(),
  categoryId: z.string().uuid(),
  title: z.string().trim().min(4).max(120),
  description: z.string().trim().min(5).max(2000),
  priority: z.enum(TICKET_PRIORITIES).default("medium"),
});

export type CreateTenantTicketInput = z.infer<
  typeof createTenantTicketSchema
>;
