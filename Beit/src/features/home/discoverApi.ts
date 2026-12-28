import { api } from '../../services/api';
import type { ApiResponse } from '../../types/auth.types';
import type { Lease, RentalRequest } from '../../types/landlord';

export type PublicUnitLeasePreview = {
  default_duration_months: number;
  suggested_deposit: number;
  payment_due_day: number;
  rules: string;
  document_url: string | null;
  document_name: string | null;
  current_lease_end_date: string | null;
  past_leases_count: number;
};

export type PublicBuildingLeaseDocument = {
  lease_id: string;
  unit_number: string;
  document_url: string;
  document_name: string;
};

export type PublicUnit = {
  id: string;
  building_id: string;
  unit_number: string;
  unit_type: string;
  floor: number;
  size_m2: number | null;
  bedrooms: number | null;
  monthly_rent: number;
  status: string;
  description: string | null;
  pending_requests_count: number;
  lease_preview: PublicUnitLeasePreview;
};

export type PublicBuilding = {
  id: string;
  name: string;
  address: string;
  city: string;
  image_url: string | null;
  floors: number;
  created_at: string;
  landlord_name: string;
  landlord_email: string;
  landlord_phone: string | null;
  total_units: number;
  vacant_units: number;
  occupied_units: number;
  maintenance_units: number;
  starting_rent: number | null;
  lease_documents: PublicBuildingLeaseDocument[];
  units: PublicUnit[];
};

export type PublicBuildingsData = {
  buildings: PublicBuilding[];
};

export type TenantPortalData = {
  requests: RentalRequest[];
  leases: Lease[];
};

/** Fetches all public buildings with full unit specs and lease preview terms. */
export async function fetchPublicBuildings(): Promise<PublicBuilding[]> {
  const response = await api.get<ApiResponse<PublicBuildingsData>>(
    '/public/buildings'
  );
  return response.data.data.buildings;
}

/** Submits a persistent rental request from an authenticated tenant to the landlord. */
export async function submitTenantRentalRequest(payload: {
  unitId: string;
  startDate: string;
  tenantNote?: string;
}): Promise<RentalRequest> {
  const response = await api.post<{ data: RentalRequest }>(
    '/rental-requests',
    payload
  );
  return response.data.data;
}

/** Fetches the authenticated tenant's rental requests and leases. */
export async function fetchTenantPortalData(): Promise<TenantPortalData> {
  const response = await api.get<{ data: TenantPortalData }>(
    '/rental-requests/mine'
  );
  return response.data.data;
}

/** Cancels a tenant's pending rental request. */
export async function cancelTenantRentalRequest(
  requestId: string
): Promise<RentalRequest> {
  const response = await api.patch<{ data: RentalRequest }>(
    `/rental-requests/${requestId}/cancel`
  );
  return response.data.data;
}

/** Accepts and signs a lease as the authenticated tenant. */
export async function signTenantLeaseAgreement(
  leaseId: string,
  signature: string
): Promise<Lease> {
  const response = await api.patch<{ data: Lease }>(
    `/rental-requests/leases/${leaseId}/sign`,
    { signature }
  );
  return response.data.data;
}

/** Denies a lease the landlord sent, which stops holding the unit. */
export async function denyTenantLease(
  leaseId: string,
  reason: string
): Promise<Lease> {
  const response = await api.patch<{ data: Lease }>(
    `/rental-requests/leases/${leaseId}/deny`,
    { reason: reason || undefined }
  );
  return response.data.data;
}
