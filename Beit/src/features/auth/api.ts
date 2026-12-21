import { api } from "../../services/api";
import type { ApiResponse, AuthData, UserData } from "../../types/auth.types";

export type LoginPayload = {
  email: string;
  password: string;
};

export async function loginRequest(
  payload: LoginPayload
): Promise<ApiResponse<AuthData>> {
  const response = await api.post<ApiResponse<AuthData>>(
    "/auth/login",
    payload
  );
  return response.data;
}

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

export type ForgotPasswordPayload = {
  email: string;
};

// POST /auth/forgot-password
export async function forgotPasswordRequest(
  payload: ForgotPasswordPayload
): Promise<ApiResponse<null>> {
  const response = await api.post<ApiResponse<null>>(
    "/auth/forgot-password",
    payload
  );
  return response.data;
}

export type ResetPasswordPayload = {
  token: string;
  password: string;
};

// POST /auth/reset-password
export async function resetPasswordRequest(
  payload: ResetPasswordPayload
): Promise<ApiResponse<null>> {
  const response = await api.post<ApiResponse<null>>(
    "/auth/reset-password",
    payload
  );
  return response.data;
}

// POST /auth/refresh
export async function refreshRequest(): Promise<ApiResponse<AuthData>> {
  const response = await api.post<ApiResponse<AuthData>>("/auth/refresh");
  return response.data;
}

// POST /auth/logout
export async function logoutRequest(): Promise<ApiResponse<null>> {
  const response = await api.post<ApiResponse<null>>("/auth/logout");
  return response.data;
}
