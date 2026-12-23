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
  landlordId: string,
  month?: string,
  status: 'all' | RentStatus = 'all'
): Promise<RentLedgerResponse> {
  const targetMonth = month ?? getCurrentYearMonth();
  return findRentLedger(landlordId, targetMonth, status);
}

/** Records a payment against a monthly rent record and returns the updated ledger row. */
export async function addRentPayment(
  landlordId: string,
  rentRecordId: string,
  dto: RecordPaymentDto
): Promise<RentLedgerItem> {
  return recordRentPaymentInDb(landlordId, rentRecordId, dto);
}
