/** Lifecycle states matching the PostgreSQL `lease_status` enum. */
export type LeaseStatus = 'active' | 'expired' | 'terminated';

/** Tenant summary returned for the lease creation wizard selector. */
export interface TenantOptionRecord {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
}

/** Full lease record returned by `/api/leases`, including unit/building/tenant display fields. */
export interface LeaseRecord {
  id: string;
  unitId: string;
  unitNumber: string;
  buildingId: string;
  buildingName: string;
  tenantId: string | null;
  tenantName: string | null;
  tenantEmail: string | null;
  startDate: string;
  endDate: string;
  monthlyRent: number;
  deposit: number;
  paymentDueDay: number;
  status: LeaseStatus;
  rules: string;
  documentUrl: string | null;
  documentName: string | null;
  tenantAccepted: boolean;
  tenantSignature: string | null;
  tenantSignedAt: string | null;
  /** True until the tenant accepts or denies a lease the landlord sent. */
  awaitingTenant: boolean;
  declinedAt: string | null;
  declineReason: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Payload required to create a new lease agreement. */
export interface CreateLeaseDto {
  rentalRequestId?: string | undefined;
  buildingId: string;
  unitId: string;
  tenantId: string;
  startDate: string;
  endDate: string;
  monthlyRent: number;
  deposit: number;
  paymentDueDay: number;
  rules: string;
  documentUrl?: string | null | undefined;
  documentName?: string | null | undefined;
}

/** Payload for leasing every unit of a building to one tenant at each unit's own rent. */
export interface CreateBuildingLeasesDto {
  buildingId: string;
  tenantId: string;
  startDate: string;
  endDate: string;
  depositMonths: number;
  paymentDueDay: number;
  rules: string;
  documentUrl?: string | null | undefined;
  documentName?: string | null | undefined;
}

export interface RenewLeaseDto {
  startDate: string;
  endDate: string;
  monthlyRent: number;
  deposit: number;
  paymentDueDay: number;
  rules: string;
}

/** Returned when a proposed lease overlaps an existing active lease on the same unit. */
export interface LeaseOverlapInfo {
  conflictingLeaseId: string;
  existingEndDate: string;
  suggestedStartDate: string;
}
