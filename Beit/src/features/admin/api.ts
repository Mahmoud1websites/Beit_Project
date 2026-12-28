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

export type LandlordStatusFilter = "all" | "pending" | "verified" | "suspended";
export type LandlordDerivedStatus = "pending" | "verified" | "suspended";

export function getLandlordStatus(user: Pick<User, "is_active" | "is_verified">): LandlordDerivedStatus {
  if (!user.is_active) return "suspended";
  if (user.is_verified) return "verified";
  return "pending";
}

function matchesStatusFilter(user: User, status: LandlordStatusFilter): boolean {
  if (status === "all") return true;
  return getLandlordStatus(user) === status;
}

function matchesSearch(user: User, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    user.full_name.toLowerCase().includes(q) ||
    user.email.toLowerCase().includes(q) ||
    (user.phone ? user.phone.toLowerCase().includes(q) : false)
  );
}

// Fetches only 1 item to read pagination.total for the sidebar pending badge
export async function fetchPendingLandlordsCount(): Promise<number> {
  const response = await api.get<ApiResponse<AdminLandlordsListData>>(
    "/admin/landlords",
    { params: { status: "pending", page: 1, limit: 1 } }
  );
  return response.data.data.pagination.total;
}

export async function fetchAdminLandlords(params: {
  status: LandlordStatusFilter;
  search: string;
  page: number;
  limit: number;
}): Promise<AdminLandlordsListData> {
  const { status, search, page, limit } = params;
  const trimmedSearch = search.trim();

  // Backend GET /admin/landlords supports server-side pagination + status=pending
  if (!trimmedSearch && (status === "all" || status === "pending")) {
    const response = await api.get<ApiResponse<AdminLandlordsListData>>(
      "/admin/landlords",
      {
        params: {
          page,
          limit,
          ...(status === "pending" ? { status: "pending" } : {}),
        },
      }
    );
    return response.data.data;
  }

  // For search or verified/suspended filters, collect all landlords and filter/paginate accurately
  const firstRes = await api.get<ApiResponse<AdminLandlordsListData>>(
    "/admin/landlords",
    { params: { page: 1, limit: 100 } }
  );
  const firstData = firstRes.data.data;
  let allItems = [...firstData.items];

  for (let p = 2; p <= firstData.pagination.totalPages; p++) {
    const nextRes = await api.get<ApiResponse<AdminLandlordsListData>>(
      "/admin/landlords",
      { params: { page: p, limit: 100 } }
    );
    allItems = allItems.concat(nextRes.data.data.items);
  }

  const filtered = allItems.filter(
    (item) => matchesStatusFilter(item, status) && matchesSearch(item, trimmedSearch)
  );
  const total = filtered.length;
  const totalPages = Math.ceil(total / limit);
  const safePage = totalPages === 0 ? 1 : Math.min(page, totalPages);
  const start = (safePage - 1) * limit;

  return {
    items: filtered.slice(start, start + limit),
    pagination: {
      page: safePage,
      limit,
      total,
      totalPages,
    },
  };
}

export async function verifyLandlord(
  id: string,
  verified: boolean
): Promise<User> {
  const response = await api.patch<ApiResponse<{ user: User }>>(
    `/admin/landlords/${id}/verify`,
    { verified }
  );
  return response.data.data.user;
}

export async function setLandlordStatus(
  id: string,
  payload: { is_active: boolean; reason?: string }
): Promise<User> {
  const response = await api.patch<ApiResponse<{ user: User }>>(
    `/admin/landlords/${id}/status`,
    payload
  );
  return response.data.data.user;
}

export type LandlordStatusAction =
  | "verified"
  | "unverified"
  | "suspended"
  | "reactivated";

export type LandlordStatusHistoryItem = {
  id: string;
  landlord_id: string;
  changed_by: string | null;
  changed_by_name: string | null;
  action: LandlordStatusAction;
  reason: string | null;
  created_at: string;
};

export type LandlordDetailData = {
  user: User;
  buildings_count: number;
  units_count: number;
  status_history: LandlordStatusHistoryItem[];
};

export async function fetchLandlordDetail(
  id: string
): Promise<LandlordDetailData> {
  const response = await api.get<ApiResponse<LandlordDetailData>>(
    `/admin/landlords/${id}`
  );
  return response.data.data;
}

export type LandlordsHistoryItem = LandlordStatusHistoryItem & {
  landlord_name: string;
  landlord_email: string;
};

export type LandlordsHistoryData = {
  items: LandlordsHistoryItem[];
  pagination: AdminLandlordsListData["pagination"];
};

/** Status changes across all landlords, newest first. */
export async function fetchLandlordsHistory(
  page: number
): Promise<LandlordsHistoryData> {
  const response = await api.get<ApiResponse<LandlordsHistoryData>>(
    "/admin/landlords/history",
    { params: { page, limit: 20 } }
  );
  return response.data.data;
}
