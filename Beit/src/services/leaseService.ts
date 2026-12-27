import type {
  Lease,
  LeaseFormValues,
  RentalRequest,
  TenantOption,
} from '../types/landlord';
import { apiClient } from './apiClient';

interface LeasesListResponse {
  data: Lease[];
}

interface LeaseResponse {
  data: Lease;
}

interface TenantsListResponse {
  data: TenantOption[];
}

interface RentalRequestsListResponse {
  data: RentalRequest[];
}

interface ApproveRentalRequestResponse {
  data: {
    request: RentalRequest;
    lease: Lease;
  };
}

interface RentalRequestResponse {
  data: RentalRequest;
}

/** Fetches all landlord leases from Supabase via `GET /api/leases`. */
export async function fetchLandlordLeases(): Promise<Lease[]> {
  const response = await apiClient.get<LeasesListResponse>('/leases');
  return response.data.data;
}

/** Fetches selectable tenant accounts from Supabase via `GET /api/leases/tenants`. */
export async function fetchLeaseTenants(): Promise<TenantOption[]> {
  const response = await apiClient.get<TenantsListResponse>('/leases/tenants');
  return response.data.data;
}

/** Creates a lease with rules and optional PDF contract upload via `POST /api/leases`. */
export async function createLandlordLease(
  values: LeaseFormValues,
  rentalRequestId?: string
): Promise<Lease> {
  const formData = new FormData();
  if (rentalRequestId) {
    formData.append('rentalRequestId', rentalRequestId);
  }
    formData.append('buildingId', values.buildingId);
  formData.append('unitId', values.unitId);
  formData.append('tenantId', values.tenantId);
  formData.append('startDate', values.startDate);
  formData.append('endDate', values.endDate);
  formData.append('monthlyRent', String(Number(values.monthlyRent)));
  formData.append('deposit', String(Number(values.deposit || 0)));
  formData.append('paymentDueDay', String(Number(values.paymentDueDay || 1)));
  formData.append('rules', values.rules.trim());

  if (values.documentFile) {
    formData.append('document', values.documentFile);
  }

  const response = await apiClient.post<LeaseResponse>('/leases', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data.data;
}

/** Terminates an active lease via `PATCH /api/leases/:id/terminate`. */
export async function terminateLandlordLease(id: string): Promise<Lease> {
  const response = await apiClient.patch<LeaseResponse>(
    `/leases/${id}/terminate`
  );
  return response.data.data;
}

/** Renews an active lease with a new start/end term and agreement values. */
export async function renewLandlordLease(
  id: string,
  values: LeaseFormValues
): Promise<Lease> {
  const response = await apiClient.patch<LeaseResponse>(`/leases/${id}/renew`, {
    startDate: values.startDate,
    endDate: values.endDate,
    monthlyRent: Number(values.monthlyRent),
    deposit: Number(values.deposit || 0),
    paymentDueDay: Number(values.paymentDueDay || 1),
    rules: values.rules.trim(),
  });
  return response.data.data;
}

/** Builds a full URL for an uploaded lease PDF served by the backend `/uploads` route. */
export function resolveLeaseDocumentUrl(documentUrl: string): string {
  if (/^https?:\/\//i.test(documentUrl)) return documentUrl;
  const apiBase =
    (import.meta.env.VITE_API_URL as string | undefined) ||
    'http://localhost:5000/api';
  const serverOrigin = apiBase.replace(/\/api\/?$/, '');
  return `${serverOrigin}${documentUrl.startsWith('/') ? '' : '/'}${documentUrl}`;
}

/** Fetches all tenant rental requests submitted from Discover for the landlord. */
export async function fetchLandlordRentalRequests(): Promise<RentalRequest[]> {
  const response =
    await apiClient.get<RentalRequestsListResponse>('/rental-requests');
  return response.data.data;
}

/** Landlord approves a tenant rental request -> creates active lease and marks unit occupied. */
export async function approveLandlordRentalRequest(
  requestId: string
): Promise<{ request: RentalRequest; lease: Lease }> {
  const response = await apiClient.post<ApproveRentalRequestResponse>(
    `/rental-requests/${requestId}/approve`
  );
  return response.data.data;
}

/** Landlord declines a pending tenant rental request. */
export async function rejectLandlordRentalRequest(
  requestId: string
): Promise<RentalRequest> {
  const response = await apiClient.patch<RentalRequestResponse>(
    `/rental-requests/${requestId}/reject`
  );
  return response.data.data;
}
