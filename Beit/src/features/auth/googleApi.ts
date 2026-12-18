import { api } from "../../services/api";
import type { ApiResponse, AuthData } from "../../types/auth.types";

export type GooglePayload = {
  credential: string; // the ID token given by Google
  role?: "landlord" | "tenant" | undefined; // used when a new account is created
};

// POST /auth/google
// The backend must verify the Google token and answer like the login does:
// { success, message, data: { accessToken, user } }
export async function googleRequest(
  payload: GooglePayload
): Promise<ApiResponse<AuthData>> {
  const response = await api.post<ApiResponse<AuthData>>("/auth/google", payload);
  return response.data;
}
