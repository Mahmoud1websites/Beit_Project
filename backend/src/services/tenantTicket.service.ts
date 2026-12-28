import { AppError } from "../utils/AppError.js";
import * as tenantTicketRepository from "../repositories/tenantTicket.repository.js";
import { findTicketHistory } from "../repositories/ticketHistory.repository.js";
import { notifyTicketCreated } from "./notification.service.js";
import type { CreateTenantTicketInput } from "../validators/tenantTicket.validators.js";

export async function listTenantTickets(tenantId: string) {
  const rows = await tenantTicketRepository.listTenantTickets(tenantId);
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    priority: row.priority,
    categoryName: row.category_name,
    categoryNameAr: row.category_name_ar,
    unitNumber: row.unit_number,
    buildingName: row.building_name,
    imageUrls: row.image_urls,
    afterImageUrls: row.after_image_urls,
    resolutionNote: row.resolution_note,
    repairCost:
      row.repair_cost === null ? null : Number(row.repair_cost),
    createdAt: row.created_at.toISOString(),
  }));
}

export async function getTenantTicketOptions(tenantId: string) {
  const options = await tenantTicketRepository.getTenantTicketOptions(tenantId);
  return {
    leases: options.leases.map((lease) => ({
      id: lease.id,
      unitId: lease.unit_id,
      unitNumber: lease.unit_number,
      buildingName: lease.building_name,
      startDate: lease.start_date,
      endDate: lease.end_date,
    })),
    categories: options.categories.map((category) => ({
      id: category.id,
      name: category.name,
      nameAr: category.name_ar,
    })),
  };
}

export async function createTenantTicket(
  tenantId: string,
  input: CreateTenantTicketInput,
  imageUrls: string[]
): Promise<{ id: string }> {
  try {
    const id = await tenantTicketRepository.createTenantTicket(
      tenantId,
      input,
      imageUrls
    );
    await notifyTicketCreated(id);
    return { id };
  } catch (error) {
    if (error instanceof tenantTicketRepository.TenantTicketReferenceError) {
      throw new AppError(error.message, 400, undefined, "INVALID_TICKET_REFERENCE");
    }
    throw error;
  }
}

export async function getTenantTicketHistory(tenantId: string, ticketId: string) {
  const history = await findTicketHistory(ticketId, { tenantId });
  if (!history) throw new AppError("Ticket not found", 404, undefined, "NOT_FOUND");
  return history;
}
