import { api } from "../../services/api";
import type { ApiResponse, User } from "../../types/auth.types";

export type PaginationMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type AdminLandlordsListData = {
  items: User[];
  pagination: PaginationMeta;
};

// Fetches only 1 item to read pagination.total for the sidebar pending badge
export async function fetchPendingLandlordsCount(): Promise<number> {
  const response = await api.get<ApiResponse<AdminLandlordsListData>>(
    "/admin/landlords",
    { params: { status: "pending", page: 1, limit: 1 } }
  );
  return response.data.data.pagination.total;
}
