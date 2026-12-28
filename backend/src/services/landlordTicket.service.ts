import { AppError } from "../utils/AppError.js";
import * as landlordTicketRepository from "../repositories/landlordTicket.repository.js";
import { findTicketHistory } from "../repositories/ticketHistory.repository.js";
import { notifyTicketAssigned } from "./notification.service.js";
import type {
  AssignLandlordTicketInput,
  CreateLandlordTicketInput,
} from "../validators/landlordTicket.validators.js";

export async function listLandlordTickets(landlordId: string) {
  const rows = await landlordTicketRepository.listLandlordTickets(landlordId);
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
    tenantName: row.tenant_name,
    technicianId: row.technician_id,
    technicianName: row.technician_name,
    imageUrls: row.image_urls,
    afterImageUrls: row.after_image_urls,
    resolutionNote: row.resolution_note,
    createdAt: row.created_at.toISOString(),
  }));
}

export async function getLandlordTicketOptions(landlordId: string) {
  const options = await landlordTicketRepository.getLandlordTicketOptions(
    landlordId
  );
  return {
    units: options.units.map((unit) => ({
      unitId: unit.unit_id,
      unitNumber: unit.unit_number,
      buildingName: unit.building_name,
      tenantId: unit.tenant_id,
      tenantName: unit.tenant_name,
    })),
    categories: options.categories.map((category) => ({
      id: category.id,
      name: category.name,
      nameAr: category.name_ar,
    })),
    technicians: options.technicians.map((technician) => ({
      id: technician.id,
      fullName: technician.full_name,
      email: technician.email,
    })),
  };
}

export async function createLandlordTicket(
  landlordId: string,
  createdBy: string,
  input: CreateLandlordTicketInput,
  beforePhotoUrls: string[]
): Promise<{ id: string }> {
  try {
    const id = await landlordTicketRepository.createLandlordTicket(
      landlordId,
      createdBy,
      {
        unitId: input.unitId,
        tenantId: input.tenantId,
        categoryId: input.categoryId,
        title: input.title,
        description: input.description,
        priority: input.priority,
        ...(input.technicianId ? { technicianId: input.technicianId } : {}),
      },
      beforePhotoUrls
    );
    if (input.technicianId) await notifyTicketAssigned(id);
    return { id };
  } catch (error) {
    if (error instanceof landlordTicketRepository.LandlordTicketReferenceError) {
      throw new AppError(error.message, 400, undefined, "INVALID_TICKET_REFERENCE");
    }
    throw error;
  }
}

export async function assignLandlordTicket(
  landlordId: string,
  changedBy: string,
  ticketId: string,
  input: AssignLandlordTicketInput
): Promise<void> {
  const result = await landlordTicketRepository.assignLandlordTicket(
    landlordId,
    changedBy,
    ticketId,
    input.technicianId
  );
  if (result === "not_found") {
    throw new AppError("Ticket not found", 404, undefined, "NOT_FOUND");
  }
  if (result === "technician_unavailable") {
    throw new AppError(
      "Technician is not available for this landlord",
      400,
      undefined,
      "INVALID_TECHNICIAN"
    );
  }
  if (result === "not_assignable") {
    throw new AppError(
      "This ticket can no longer be assigned",
      409,
      undefined,
      "TICKET_NOT_ASSIGNABLE"
    );
  }
  await notifyTicketAssigned(ticketId);
}

export async function getLandlordTicketHistory(landlordId: string, ticketId: string) {
  const history = await findTicketHistory(ticketId, { landlordId });
  if (!history) throw new AppError("Ticket not found", 404, undefined, "NOT_FOUND");
  return history;
}
