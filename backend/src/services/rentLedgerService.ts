import {
  AlreadyPaidError,
  findRentLedger,
  getCurrentYearMonth,
  PaymentExceedsBalanceError,
  recordRentPaymentInDb,
  RentRecordNotFoundError,
} from '../repositories/rentLedgerRepository.js';
import type {
  RecordPaymentDto,
  RentLedgerItem,
  RentLedgerResponse,
  RentStatus,
} from '../types/rentLedger.js';

export { AlreadyPaidError, PaymentExceedsBalanceError, RentRecordNotFoundError };

/** Returns the rent ledger for the requested month (defaulting to current month) and status filter. */
export async function getMonthlyRentLedger(
  month?: string,
  status: 'all' | RentStatus = 'all'
): Promise<RentLedgerResponse> {
  const targetMonth = month ?? getCurrentYearMonth();
  return findRentLedger(targetMonth, status);
}

/** Records a payment against a monthly rent record and returns the updated ledger row. */
export async function addRentPayment(
  rentRecordId: string,
  dto: RecordPaymentDto,
  actorId?: string
): Promise<RentLedgerItem> {
  return recordRentPaymentInDb(rentRecordId, dto, actorId);
}
