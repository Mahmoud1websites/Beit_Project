import { api } from "../../services/api";
import type { ApiResponse } from "../../types/auth.types";

export type TicketCategory = {
  id: string;
  name_en: string;
  name_ar: string;
  is_active: boolean;
  ticket_count: number;
  created_at: string;
  updated_at: string;
};

export type CategoryPayload = {
  name_en: string;
  name_ar: string;
  is_active: boolean;
};

export async function fetchCategories(search: string): Promise<TicketCategory[]> {
  const response = await api.get<ApiResponse<{ categories: TicketCategory[] }>>(
    "/admin/categories",
    { params: search ? { search } : {} }
  );
  return response.data.data.categories;
}

export async function createCategory(
  payload: CategoryPayload
): Promise<TicketCategory> {
  const response = await api.post<ApiResponse<{ category: TicketCategory }>>(
    "/admin/categories",
    payload
  );
  return response.data.data.category;
}

export async function updateCategory(
  id: string,
  payload: Partial<CategoryPayload>
): Promise<TicketCategory> {
  const response = await api.patch<ApiResponse<{ category: TicketCategory }>>(
    `/admin/categories/${id}`,
    payload
  );
  return response.data.data.category;
}