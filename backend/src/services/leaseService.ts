import {
  findAllLeases,
  findAllTenants,
  findOverlappingActiveLease,
  insertLease,
  tenantExists,
  terminateLeaseById,
  unitExists,
  renewLeaseById,
} from '../repositories/leaseRepository.js';
import type {
  CreateLeaseDto,
  LeaseOverlapInfo,
  LeaseRecord,
  RenewLeaseDto,
  TenantOptionRecord,
} from '../types/lease.js';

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
  return findAllLeases(landlordId);
}

/** Lists active tenants available for lease creation. */
export async function listTenants(landlordId: string): Promise<TenantOptionRecord[]> {
  return findAllTenants(landlordId);
}

/** Validates unit, tenant, and active-date overlap before creating a lease. */
export async function addLease(
  landlordId: string,
  dto: CreateLeaseDto
): Promise<LeaseRecord> {
  const hasUnit = await unitExists(
    landlordId,
    dto.unitId,
    dto.buildingId
  );

  if (!hasUnit) throw new UnitNotFoundError();
  if (dto.tenantId) {
    const hasTenant = await tenantExists(landlordId, dto.tenantId);
    if (!hasTenant) throw new TenantNotFoundError();
  }

  const overlap = await findOverlappingActiveLease(
    landlordId,
    dto.unitId,
    dto.startDate,
    dto.endDate
  );
  if (overlap) {
    throw new LeaseOverlapError(overlap);
  }

  try {
    return await insertLease(landlordId, dto);
  } catch (err) {
    // PostgreSQL exclusion constraint violation (`23P01`) fallback for concurrent requests.
    if (
      typeof err === 'object' &&
      err !== null &&
      'code' in err &&
      (err as { code?: string }).code === '23P01'
    ) {
      const retryOverlap = await findOverlappingActiveLease(
        landlordId,
        dto.unitId,
        dto.startDate,
        dto.endDate
      );
      if (retryOverlap) {
        throw new LeaseOverlapError(retryOverlap);
      }
    }
    throw err;
  }
}

/** Terminates an active lease by ID. */
export async function terminateLease(
  landlordId: string,
  id: string
): Promise<LeaseRecord | null> {
  return terminateLeaseById(landlordId, id);
}

/** Renews an active lease for the same tenant and unit. */
export async function renewLease(
  landlordId: string,
  id: string,
  dto: RenewLeaseDto
): Promise<LeaseRecord | null> {
  return renewLeaseById(landlordId, id, dto);
}
