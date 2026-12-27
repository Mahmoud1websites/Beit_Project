import {
  AlreadyPaidError,
  findRentLedger,
  findRentPaymentHistory,
  waiveRentLateFeeInDb,
  getCurrentYearMonth,
  PaymentExceedsBalanceError,
  recordRentPaymentInDb,
  RentRecordNotFoundError,
} from '../repositories/rentLedgerRepository.js';
import { AppError } from '../utils/AppError.js';
import type {
  PaymentHistoryItem,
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

/** Removes a late fee the landlord decided not to charge. */
export async function waiveRentLateFee(
  landlordId: string,
  rentRecordId: string
): Promise<void> {
  if (!(await waiveRentLateFeeInDb(landlordId, rentRecordId))) {
    throw new AppError('This bill has no late fee that can be removed', 409);
  }
}

export async function listRentPaymentHistory(
  landlordId: string
): Promise<PaymentHistoryItem[]> {
  return findRentPaymentHistory(landlordId);
}
