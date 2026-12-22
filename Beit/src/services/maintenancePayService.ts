import type {
  MaintenancePayData,
  MaintenancePayItem,
  MaintenancePaymentFilter,
  PaymentMethod,
  TicketStatus,
} from '../types/landlord';
import { apiClient } from './apiClient';

interface MaintenancePayListResponse {
  data: MaintenancePayData;
}

interface MaintenancePayItemResponse {
  data: MaintenancePayItem;
}

/** Fetches maintenance fix prices, ticket statuses, technician assignments, and payment states. */
export async function fetchMaintenancePayments(filters?: {
  status?: 'all' | TicketStatus;
  paymentStatus?: MaintenancePaymentFilter;
  technicianId?: string;
}): Promise<MaintenancePayData> {
  const params: Record<string, string> = {};
  if (filters?.status && filters.status !== 'all') params.status = filters.status;
  if (filters?.paymentStatus && filters.paymentStatus !== 'all') {
    params.paymentStatus = filters.paymentStatus;
  }
  if (filters?.technicianId && filters.technicianId !== 'all') {
    params.technicianId = filters.technicianId;
  }

  const response = await apiClient.get<MaintenancePayListResponse>(
    '/maintenance-pay',
    { params }
  );
  return response.data.data;
}

/** Marks a maintenance ticket repair cost as paid by the tenant. */
export async function recordMaintenancePayment(
  ticketId: string,
  payload: {
    repairCost?: number;
    method: PaymentMethod;
    paidAt?: string;
  }
): Promise<MaintenancePayItem> {
  const response = await apiClient.post<MaintenancePayItemResponse>(
    `/maintenance-pay/${ticketId}/pay`,
    payload
  );
  return response.data.data;
}

/** Marks a maintenance ticket repair payment back as unpaid. */
export async function markMaintenancePaymentUnpaid(
  ticketId: string
): Promise<MaintenancePayItem> {
  const response = await apiClient.patch<MaintenancePayItemResponse>(
    `/maintenance-pay/${ticketId}/unpaid`
  );
  return response.data.data;
}
