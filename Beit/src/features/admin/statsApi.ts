import { api } from "../../services/api";
import type { ApiResponse } from "../../types/auth.types";

export type AdminStats = {
  landlords: { total: number; verified: number; pending: number; suspended: number };
  buildings: { total: number; by_region: { region: string; count: number }[] };
  units: { total: number; occupied: number; occupancy_pct: number };
  tickets: { this_month: number; avg_resolution_days: number };
  monthly: { month: string; new_landlords: number; tickets: number }[];
};

export async function fetchAdminStats(): Promise<AdminStats> {
  const response = await api.get<ApiResponse<AdminStats>>("/admin/stats");
  return response.data.data;
}