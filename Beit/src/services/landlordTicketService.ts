import { api } from "./api";
import type { ApiResponse } from "../types/auth.types";
import type { TicketPriority, TicketStatus } from "../features/jobs/types";
import { resolveTicketImageUrl } from "./ticketImageUrl";

export type LandlordTicket = {
  id: string;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  categoryName: string;
  categoryNameAr: string;
  unitNumber: string;
  buildingName: string;
  tenantName: string;
  technicianId: string | null;
  technicianName: string | null;
  imageUrls: string[];
  afterImageUrls: string[];
  resolutionNote: string | null;
  createdAt: string;
};

export type LandlordTicketOptions = {
  units: Array<{
    unitId: string;
    unitNumber: string;
    buildingName: string;
    tenantId: string;
    tenantName: string;
  }>;
  categories: Array<{ id: string; name: string; nameAr: string }>;
  technicians: Array<{ id: string; fullName: string; email: string }>;
};

export type CreateLandlordTicketPayload = {
  unitId: string;
  tenantId: string;
  categoryId: string;
  title: string;
  description: string;
  priority: TicketPriority;
  technicianId?: string;
  beforePhotos: File[];
};

export async function fetchLandlordTickets(): Promise<LandlordTicket[]> {
  const response = await api.get<ApiResponse<{ items: LandlordTicket[] }>>(
    "/landlord/tickets"
  );
  return response.data.data.items.map((ticket) => ({
    ...ticket,
    imageUrls: ticket.imageUrls
      .map((url) => resolveTicketImageUrl(url))
      .filter((url): url is string => url !== null),
    afterImageUrls: ticket.afterImageUrls
      .map((url) => resolveTicketImageUrl(url))
      .filter((url): url is string => url !== null),
  }));
}

export async function fetchLandlordTicketOptions(): Promise<LandlordTicketOptions> {
  const response = await api.get<ApiResponse<LandlordTicketOptions>>(
    "/landlord/tickets/options"
  );
  return response.data.data;
}

export async function createLandlordTicket(
  input: CreateLandlordTicketPayload
): Promise<{ id: string }> {
  const formData = new FormData();
  formData.append("unitId", input.unitId);
  formData.append("tenantId", input.tenantId);
  formData.append("categoryId", input.categoryId);
  formData.append("title", input.title);
  formData.append("description", input.description);
  formData.append("priority", input.priority);
  if (input.technicianId) formData.append("technicianId", input.technicianId);
  for (const photo of input.beforePhotos) {
    formData.append("images", photo);
  }
  const response = await api.post<ApiResponse<{ id: string }>>(
    "/landlord/tickets",
    formData
  );
  return response.data.data;
}

export async function assignLandlordTicket(
  ticketId: string,
  technicianId: string
): Promise<void> {
  await api.patch(
    `/landlord/tickets/${encodeURIComponent(ticketId)}/assignment`,
    { technicianId }
  );
}
