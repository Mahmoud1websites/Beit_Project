import type { ApiResponse } from '../types/auth.types';
import type { LateFeePolicy } from '../types/landlord';
import { api } from './api';

export async function fetchLateFeePolicy(): Promise<LateFeePolicy> {
  const response = await api.get<ApiResponse<LateFeePolicy>>(
    '/landlord/late-fee-policy'
  );
  return response.data.data;
}

export async function saveLateFeePolicy(
  policy: Omit<LateFeePolicy, 'effectiveFrom'>
): Promise<LateFeePolicy> {
  const response = await api.put<ApiResponse<LateFeePolicy>>(
    '/landlord/late-fee-policy',
    policy
  );
  return response.data.data;
}

/** Removes the late fee from one rent bill for good. */
export async function waiveRentLateFee(rentRecordId: string): Promise<void> {
  await api.patch(`/rent-ledger/${rentRecordId}/waive-late-fee`);
}

/** Removes the late fee from one repair bill for good. */
export async function waiveRepairLateFee(ticketId: string): Promise<void> {
  await api.patch(`/maintenance-pay/${ticketId}/waive-late-fee`);
}
