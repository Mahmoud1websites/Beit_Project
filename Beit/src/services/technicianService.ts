import { api } from "./api";
import type { ApiResponse, User } from "../types/auth.types";

export type CreateTechnicianPayload = {
  full_name: string;
  email: string;
  phone?: string;
  password: string;
};

export async function fetchLandlordTechnicians(): Promise<User[]> {
  const response = await api.get<ApiResponse<{ items: User[] }>>(
    "/users/technicians"
  );
  return response.data.data.items;
}

export async function createLandlordTechnician(
  payload: CreateTechnicianPayload
): Promise<User> {
  const response = await api.post<ApiResponse<{ user: User }>>(
    "/users/technicians",
    payload
  );
  return response.data.data.user;
}

export async function setLandlordTechnicianStatus(
  id: string,
  isActive: boolean
): Promise<User> {
  const response = await api.patch<ApiResponse<{ user: User }>>(
    `/users/technicians/${encodeURIComponent(id)}/status`,
    { is_active: isActive }
  );
  return response.data.data.user;
}
