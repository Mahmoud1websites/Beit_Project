import {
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
} from '../repositories/rentalRequestRepository.js';
import { acceptLeaseByTenant, denyLeaseByTenant } from '../repositories/leaseRepository.js';
import { expireEndedLeases } from '../repositories/billingRepository.js';
import {
  notifyLeaseDenied,
  notifyLeaseSigned,
  notifyRentalCancelled,
  notifyRentalRequested,
  notifyRentalsDeclined,
} from './notification.service.js';
import type { LeaseRecord } from '../types/lease.js';
import type {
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
  await expireEndedLeases();
  const request = await insertRentalRequest(dto);
  await notifyRentalRequested(request.id);
  return request;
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
  await expireEndedLeases();
  const [requests, leases] = await Promise.all([
    findRentalRequestsByTenant(tenantId),
    findLeasesByTenant(tenantId),
  ]);
  return { requests, leases };
}

/** Landlord declines a pending rental request. */
export async function rejectRentalRequest(
  requestId: string,
  landlordId: string
): Promise<RentalRequestRecord> {
  const request = await rejectRentalRequestInDb(requestId, landlordId);
  await notifyRentalsDeclined([requestId]);
  return request;
}

/** Tenant cancels their own pending rental request. */
export async function cancelMyRentalRequest(
  requestId: string,
  tenantId: string
): Promise<RentalRequestRecord> {
  const request = await cancelRentalRequestByTenant(requestId, tenantId);
  await notifyRentalCancelled(requestId);
  return request;
}

/** Tenant accepts & signs a lease the landlord sent them. */
export async function signTenantLease(
  leaseId: string,
  tenantId: string,
  signature: string
): Promise<LeaseRecord | null> {
  const accepted = await acceptLeaseByTenant(leaseId, tenantId, signature);
  if (!accepted) return null;
  await notifyLeaseSigned(leaseId);
  await notifyRentalsDeclined(accepted.declinedRequestIds);
  return accepted.lease;
}

/** Tenant denies a lease the landlord sent them. */
export async function denyTenantLease(
  leaseId: string,
  tenantId: string,
  reason: string | null
): Promise<LeaseRecord | null> {
  const lease = await denyLeaseByTenant(leaseId, tenantId, reason);
  if (lease) await notifyLeaseDenied(leaseId);
  return lease;
}
