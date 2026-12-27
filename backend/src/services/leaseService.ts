import {
  findAllLeases,
  findAllTenants,
  findOverlappingActiveLease,
  insertBuildingLeases,
  insertLease,
  tenantExists,
  terminateLeaseById,
  unitExists,
  renewLeaseById,
} from '../repositories/leaseRepository.js';
import {
  notifyLeasesReady,
  notifyLeaseWithdrawn,
  notifyRentalApproved,
} from './notification.service.js';
import { expireEndedLeases } from '../repositories/billingRepository.js';
import type {
  CreateBuildingLeasesDto,
  CreateLeaseDto,
  LeaseOverlapInfo,
  LeaseRecord,
  RenewLeaseDto,
  TenantOptionRecord,
} from '../types/lease.js';
import { AppError } from '../utils/AppError.js';

/** Thrown when the target unit does not exist or is soft-deleted. */
export class UnitNotFoundError extends Error {
  constructor() {
    super('Selected unit was not found');
  }
}

/** Thrown when the target tenant account does not exist or is inactive. */
export class TenantNotFoundError extends Error {
  constructor() {
    super('Selected tenant was not found');
  }
}

/** Thrown when the proposed dates overlap an active lease on the same unit. */
export class LeaseOverlapError extends Error {
  public readonly overlap: LeaseOverlapInfo;

  constructor(overlap: LeaseOverlapInfo) {
    super(
      `Unit already has an active lease ending ${overlap.existingEndDate}. Suggested start date: ${overlap.suggestedStartDate}.`
    );
    this.overlap = overlap;
  }
}

/** Lists all landlord leases. */
export async function listLeases(landlordId: string): Promise<LeaseRecord[]> {
  await expireEndedLeases();
  return findAllLeases(landlordId);
}

/** Lists active tenants available for lease creation. */
export async function listTenants(landlordId: string): Promise<TenantOptionRecord[]> {
  return findAllTenants(landlordId);
}

function isOverlapViolation(err: unknown): boolean {
  // PostgreSQL exclusion constraint: another active lease on the unit covers these dates.
  return (
    typeof err === 'object' &&
    err !== null &&
    (err as { code?: string }).code === '23P01'
  );
}

/** Sends a lease for one unit to a tenant, who accepts or denies it. The unit may have only one tenant for the same dates. */
export async function addLease(
  landlordId: string,
  dto: CreateLeaseDto
): Promise<LeaseRecord> {
  await expireEndedLeases();
  if (!(await unitExists(landlordId, dto.unitId, dto.buildingId))) {
    throw new UnitNotFoundError();
  }
  if (!(await tenantExists(landlordId, dto.tenantId))) {
    throw new TenantNotFoundError();
  }

  const findOverlap = () =>
    findOverlappingActiveLease(landlordId, dto.unitId, dto.startDate, dto.endDate);
  const overlap = await findOverlap();
  if (overlap) throw new LeaseOverlapError(overlap);

  try {
    const lease = await insertLease(landlordId, dto);
    if (dto.rentalRequestId) await notifyRentalApproved(dto.rentalRequestId);
    else await notifyLeasesReady([lease.id]);
    return lease;
  } catch (err) {
    if (isOverlapViolation(err)) {
      const concurrent = await findOverlap();
      if (concurrent) throw new LeaseOverlapError(concurrent);
    }
    throw err;
  }
}

/** Leases a whole building to one tenant: one lease per unit, all or nothing. */
export async function addBuildingLeases(
  landlordId: string,
  dto: CreateBuildingLeasesDto
): Promise<LeaseRecord[]> {
  await expireEndedLeases();
  if (!(await tenantExists(landlordId, dto.tenantId))) {
    throw new TenantNotFoundError();
  }
  const leases = await insertBuildingLeases(landlordId, dto);
  await notifyLeasesReady(leases.map((lease) => lease.id));
  return leases;
}

/** Ends an active lease, or withdraws one the tenant has not answered yet. */
export async function terminateLease(
  landlordId: string,
  id: string
): Promise<LeaseRecord | null> {
  const lease = await terminateLeaseById(landlordId, id);
  if (lease?.awaitingTenant) await notifyLeaseWithdrawn(id);
  return lease;
}

/** Renews an active lease with a new lease that starts after it ends. */
export async function renewLease(
  landlordId: string,
  id: string,
  dto: RenewLeaseDto
): Promise<LeaseRecord | null> {
  try {
    const lease = await renewLeaseById(landlordId, id, dto);
    if (lease) await notifyLeasesReady([lease.id]);
    return lease;
  } catch (err) {
    if (isOverlapViolation(err)) {
      throw new AppError(
        'The renewal must start after the current lease ends and must not overlap another lease on this unit',
        409
      );
    }
    throw err;
  }
}
