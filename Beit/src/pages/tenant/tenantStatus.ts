import type { Lease, RentalRequest } from '../../types/landlord';

export type StatusTone = 'success' | 'pending' | 'danger' | 'neutral';
export type StatusInfo = { label: string; tone: StatusTone };
type Pick = (english: string, arabic: string) => string;

/** Where a rental request stands, including what happened to the lease it led to. */
export function getRequestStatus(request: RentalRequest, tx: Pick): StatusInfo {
  switch (request.leaseAnswer) {
    case 'waiting':
      return { label: tx('Lease ready to review', 'العقد جاهز للمراجعة'), tone: 'pending' };
    case 'denied':
      return { label: tx('You denied the lease', 'رفضت العقد'), tone: 'neutral' };
    case 'withdrawn':
      return { label: tx('Lease withdrawn', 'تم سحب العقد'), tone: 'neutral' };
    case 'accepted':
      return { label: tx('Lease accepted', 'قبلت العقد'), tone: 'success' };
  }
  switch (request.status) {
    case 'pending':
      return { label: tx('Waiting for the landlord', 'بانتظار المالك'), tone: 'pending' };
    case 'rejected':
      return { label: tx('Declined', 'مرفوض'), tone: 'danger' };
    case 'cancelled':
      return { label: tx('Cancelled', 'ملغى'), tone: 'neutral' };
    default:
      return { label: tx('Approved', 'مقبول'), tone: 'success' };
  }
}

export function getLeaseStatus(lease: Lease, tx: Pick): StatusInfo {
  if (lease.declinedAt) return { label: tx('You denied this', 'رفضت هذا العقد'), tone: 'neutral' };
  if (lease.awaitingTenant) {
    return lease.status === 'active'
      ? { label: tx('Waiting for your answer', 'بانتظار ردّك'), tone: 'pending' }
      : { label: tx('No longer offered', 'لم يعد معروضاً'), tone: 'neutral' };
  }
  if (lease.status === 'expired') return { label: tx('Ended', 'انتهى'), tone: 'neutral' };
  if (lease.status !== 'active') {
    return { label: tx('Ended early', 'أُنهي مبكراً'), tone: 'neutral' };
  }
  return lease.startDate > new Date().toISOString().slice(0, 10)
    ? { label: tx('Starts soon', 'يبدأ قريباً'), tone: 'pending' }
    : { label: tx('Active', 'نشط'), tone: 'success' };
}
