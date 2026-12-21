import axios from "axios";

const API_URL =
  (import.meta.env.VITE_API_URL as string | undefined) ??
  "http://localhost:5000/api";

// The access token is kept in memory only (never localStorage)
let accessToken: string | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

// withCredentials lets the browser send and receive the httpOnly refresh cookie
export const api = axios.create({ baseURL: API_URL, withCredentials: true });

// Add the Bearer token to every request when we have one
api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.set("Authorization", `Bearer ${accessToken}`);
  }
  return config;
});
