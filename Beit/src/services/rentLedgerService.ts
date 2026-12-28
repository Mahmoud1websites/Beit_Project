import type {
  PaymentMethod,
  RentLedgerData,
  RentLedgerItem,
  RentPaymentHistoryItem,
  RentStatus,
} from '../types/landlord';
import { apiClient } from './apiClient';

interface RentLedgerResponse {
  data: RentLedgerData;
}

interface RecordPaymentResponse {
  data: RentLedgerItem;
}

/** Fetches the landlord rent ledger for a given month (`YYYY-MM`) and status filter. */
export async function fetchRentLedger(
  month?: string,
  status: 'all' | RentStatus = 'all'
): Promise<RentLedgerData> {
  const params: Record<string, string> = {};
  if (month) params.month = month;
  if (status && status !== 'all') params.status = status;

  const response = await apiClient.get<RentLedgerResponse>('/rent-ledger', {
    params,
  });
  return response.data.data;
}

/** Fetches every rent payment received, newest first. */
export async function fetchRentPaymentHistory(): Promise<
  RentPaymentHistoryItem[]
> {
  const response = await apiClient.get<{ data: RentPaymentHistoryItem[] }>(
    '/rent-ledger/history'
  );
  return response.data.data;
}

/** Records a full or partial payment against a monthly rent record. */
export async function recordRentPayment(
  rentRecordId: string,
  payload: {
    amount: number;
    method: PaymentMethod;
    paidAt?: string;
  }
): Promise<RentLedgerItem> {
  const response = await apiClient.post<RecordPaymentResponse>(
    `/rent-ledger/${rentRecordId}/payments`,
    payload
  );
  return response.data.data;
}
