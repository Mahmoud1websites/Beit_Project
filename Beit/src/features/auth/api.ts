import { api } from "../../services/api";
import type { ApiResponse, UserData } from "../../types/auth.types";

export type RegisterPayload = {
  full_name: string;
  email: string;
  password: string;
  phone?: string;
  role: "landlord" | "tenant";
};

// POST /auth/register
export async function registerRequest(
  payload: RegisterPayload
): Promise<ApiResponse<UserData>> {
  const response = await api.post<ApiResponse<UserData>>(
    "/auth/register",
    payload
  );
  return response.data;
}
