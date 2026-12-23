import {
  approveRentalRequestInDb,
  cancelRentalRequestByTenant,
  DuplicateRentalRequestError,
  findAllRentalRequests,
  findLeasesByTenant,
  findRentalRequestsByTenant,
  insertRentalRequest,
  rejectRentalRequestInDb,
  RentalRequestNotFoundError,
  RentalRequestStateError,
  RentalUnitUnavailableError,
  signTenantLeaseInDb,
} from '../repositories/rentalRequestRepository.js';
import type { LeaseRecord } from '../types/lease.js';
import type {
  ApproveRentalRequestResult,
  CreateRentalRequestDto,
  RentalRequestRecord,
} from '../types/rentalRequest.js';

export {
  DuplicateRentalRequestError,
  RentalRequestNotFoundError,
  RentalRequestStateError,
  RentalUnitUnavailableError,
};

/** Submits a new rental request from an authenticated tenant. */
export async function submitRentalRequest(
  dto: CreateRentalRequestDto
): Promise<RentalRequestRecord> {
  return insertRentalRequest(dto);
}

/** Lists all rental requests for the Landlord Portal. */
export async function listAllRentalRequests(
  landlordId: string
): Promise<RentalRequestRecord[]> {
  return findAllRentalRequests(landlordId);
}

/** Lists a tenant's rental requests and leases for the Tenant Portal. */
export async function listTenantPortalData(tenantId: string): Promise<{
  requests: RentalRequestRecord[];
  leases: LeaseRecord[];
}> {
  const [requests, leases] = await Promise.all([
    findRentalRequestsByTenant(tenantId),
    findLeasesByTenant(tenantId),
  ]);
  return { requests, leases };
}

/** Landlord approves a pending rental request -> creates active lease & sets unit occupied. */
export async function approveRentalRequest(
  requestId: string,
  landlordId: string
): Promise<ApproveRentalRequestResult> {
  return approveRentalRequestInDb(requestId, landlordId);
}

/** Landlord declines a pending rental request. */
export async function rejectRentalRequest(
  requestId: string,
  landlordId: string
): Promise<RentalRequestRecord> {
  return rejectRentalRequestInDb(requestId, landlordId);
}

/** Tenant cancels their own pending rental request. */
export async function cancelMyRentalRequest(
  requestId: string,
  tenantId: string
): Promise<RentalRequestRecord> {
  return cancelRentalRequestByTenant(requestId, tenantId);
}

/** Tenant accepts & signs a lease created for them. */
export async function signTenantLease(
  leaseId: string,
  tenantId: string,
  signature: string
): Promise<LeaseRecord | null> {
  return signTenantLeaseInDb(leaseId, tenantId, signature);
}
