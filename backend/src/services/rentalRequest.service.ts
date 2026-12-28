import {
  findLandlordRentalRequests,
  insertRentalRequest,
  rejectLandlordRentalRequest,
} from '../repositories/rentalRequest.repository.js';
import type { LandlordRentalRequestRecord } from '../types/rentalRequest.js';

export async function createRentalRequest(
  tenantId: string,
  unitId: string
): Promise<{ id: string }> {
  return insertRentalRequest(tenantId, unitId);
}

export async function listLandlordRentalRequests(
  landlordId: string
): Promise<LandlordRentalRequestRecord[]> {
  return findLandlordRentalRequests(landlordId);
}

export async function rejectRentalRequest(
  landlordId: string,
  requestId: string
): Promise<void> {
  await rejectLandlordRentalRequest(landlordId, requestId);
}
