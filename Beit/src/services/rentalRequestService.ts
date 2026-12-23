import { api } from './api';
import type { ApiResponse } from '../types/auth.types';
import type { RentalRequestStatus } from '../types/landlord';

export interface RentalRequest {
  id: string;
  unitId: string;
  unitNumber: string;
  unitType: string;
  buildingId: string;
  buildingName: string;
  monthlyRent: number;
  unitStatus: string;
  tenantId: string;
  tenantName: string;
  tenantEmail: string;
  tenantPhone: string | null;
  status: RentalRequestStatus;
  createdAt: string;
  updatedAt: string;
}

export async function createTenantRentalRequest(
  unitId: string
): Promise<{ id: string }> {
  const response = await api.post<ApiResponse<{ id: string }>>(
    '/rental-requests',
    { unitId }
  );
  return response.data.data;
}

export async function fetchLandlordRentalRequests(): Promise<RentalRequest[]> {
  const response = await api.get<
    ApiResponse<{ items: RentalRequest[] }>
  >('/rental-requests');
  return response.data.data.items;
}

export async function rejectLandlordRentalRequest(
  requestId: string
): Promise<void> {
  await api.patch(`/rental-requests/${encodeURIComponent(requestId)}/reject`);
}
