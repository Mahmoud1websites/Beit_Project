export type RentalRequestStatus =
  | 'pending'
  | 'accepted'
  | 'approved'
  | 'rejected'
  | 'cancelled';

/** What the tenant did with the lease that came from their request. */
export type LeaseAnswer = 'waiting' | 'accepted' | 'denied' | 'withdrawn';

/** Full rental request record joined with building, unit, and tenant metadata. */
export interface RentalRequestRecord {
  id: string;
  unitId: string;
  unitNumber: string;
  unitType: string;
  buildingId: string;
  buildingName: string;
  monthlyRent: number;
  floor: number;
  sizeM2: number | null;
  bedrooms: number | null;
  buildingCity: string;
  buildingAddress: string;
  landlordId: string;
  landlordName: string;
  tenantId: string;
  tenantName: string;
  tenantEmail: string;
  tenantPhone: string | null;
  startDate: string;
  endDate: string;
  durationMonths: number;
  deposit: number;
  paymentDueDay: number;
  rules: string;
  documentUrl: string | null;
  documentName: string | null;
  tenantNote: string | null;
  tenantSignature: string | null;
  status: RentalRequestStatus;
  leaseId: string | null;
  leaseAnswer: LeaseAnswer | null;
  /** True while any tenant is deciding on a lease for this unit. */
  unitOnHold: boolean;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Compact request record used by the legacy landlord inbox endpoint. */
export interface LandlordRentalRequestRecord {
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

/** Input validated when a tenant submits a rental request from Discover. */
export interface CreateRentalRequestDto {
  unitId: string;
  tenantId: string;
  startDate: string;
  tenantNote?: string | null | undefined;
}
