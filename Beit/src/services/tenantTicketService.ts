import { api } from "./api";
import type { ApiResponse } from "../types/auth.types";
import type { TicketPriority, TicketStatus } from "../features/jobs/types";
import { resolveTicketImageUrl } from "./ticketImageUrl";

export type TenantTicket = {
  id: string;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  categoryName: string;
  categoryNameAr: string;
  unitNumber: string;
  buildingName: string;
  imageUrls: string[];
  afterImageUrls: string[];
  resolutionNote: string | null;
  repairCost: number | null;
  createdAt: string;
};

export type TenantTicketOptions = {
  leases: Array<{
    id: string;
    unitId: string;
    unitNumber: string;
    buildingName: string;
    startDate: string;
    endDate: string;
  }>;
  categories: Array<{ id: string; name: string; nameAr: string }>;
};

export async function fetchTenantTickets(): Promise<TenantTicket[]> {
  const response = await api.get<ApiResponse<{ items: TenantTicket[] }>>(
    "/tenant/tickets"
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

export async function fetchTenantTicketOptions(): Promise<TenantTicketOptions> {
  const response = await api.get<ApiResponse<TenantTicketOptions>>(
    "/tenant/tickets/options"
  );
  return response.data.data;
}

export async function createTenantTicket(input: {
  leaseId: string;
  categoryId: string;
  title: string;
  description: string;
  priority: TicketPriority;
  images: File[];
}): Promise<{ id: string }> {
  const formData = new FormData();
  formData.append("leaseId", input.leaseId);
  formData.append("categoryId", input.categoryId);
  formData.append("title", input.title);
  formData.append("description", input.description);
  formData.append("priority", input.priority);
  for (const image of input.images) formData.append("images", image);

  const response = await api.post<ApiResponse<{ id: string }>>(
    "/tenant/tickets",
    formData
  );
  return response.data.data;
}
