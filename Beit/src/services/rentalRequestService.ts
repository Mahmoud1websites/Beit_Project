import { api } from './api';
import type { ApiResponse } from '../types/auth.types';
import type { RentalRequest } from '../types/landlord';

export async function fetchLandlordRentalRequests(): Promise<RentalRequest[]> {
  const response = await api.get<
    ApiResponse<RentalRequest[]>
  >('/rental-requests');
  return response.data.data;
}

export async function rejectLandlordRentalRequest(
  requestId: string
): Promise<void> {
  await api.patch(`/rental-requests/${encodeURIComponent(requestId)}/reject`);
}
