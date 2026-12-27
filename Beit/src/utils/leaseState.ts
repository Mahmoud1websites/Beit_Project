import type { LeaseStatus } from '../types/landlord';

interface LeaseState {
  status: LeaseStatus;
  startDate: string;
  awaitingTenant: boolean;
  declinedAt?: string | null;
}

/** Where a lease stands, in the landlord's words. */
export function getLeaseStateLabel(lease: LeaseState, isRtl: boolean): string {
  if (lease.declinedAt) return isRtl ? 'رفضه المستأجر' : 'Denied by the tenant';
  if (lease.awaitingTenant) {
    if (lease.status === 'active') {
      return isRtl ? 'بانتظار ردّ المستأجر' : 'Waiting for the tenant';
    }
    return isRtl ? 'سُحب قبل الردّ' : 'Closed without an answer';
  }
  if (lease.status === 'terminated') return isRtl ? 'أُنهي مبكراً' : 'Ended early';
  if (lease.status === 'expired') return isRtl ? 'انتهى' : 'Ended';
  return lease.startDate > new Date().toISOString().slice(0, 10)
    ? isRtl
      ? 'يبدأ قريباً'
      : 'Starts soon'
    : isRtl
      ? 'ساري'
      : 'Active';
}

/** Badge colour that goes with the label. */
export function getLeaseStateTone(
  lease: LeaseState
): 'paid' | 'partial' | 'overdue' | 'pending' {
  if (lease.declinedAt) return 'overdue';
  if (lease.status !== 'active') return 'pending';
  return lease.awaitingTenant ? 'partial' : 'paid';
}
