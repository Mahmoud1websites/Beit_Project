import type {
  PaymentMethod,
  RecordPaymentErrors,
  RecordPaymentValues,
  RentLedgerItem,
  RentStatus,
} from '../types/landlord';
import { getLocale } from './locale';
import { keepAmountOrder } from './place';

/** Formats a USD amount to the cent, leaving out `.00` (e.g. `$900`, `$900.50`). */
export function formatCurrencyExact(amount: number): string {
  return keepAmountOrder(
    new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    trailingZeroDisplay: 'stripIfInteger',
  }).format(amount)
  );
}

/** Formats a USD currency summary value without trailing `.00` when whole (e.g. `$20,600`). */
export function formatCurrencyCompact(amount: number): string {
  const isWhole = Math.abs(amount - Math.round(amount)) < 0.005;
  return keepAmountOrder(
    new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount)
  );
}

/** Formats `YYYY-MM` (e.g. `2026-12`) into `December 2026` (or localized Arabic month/year). */
export function formatLedgerMonthLabel(yearMonth: string, isRtl: boolean): string {
  const [yStr, mStr] = yearMonth.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  if (!year || !month) return yearMonth;

  const date = new Date(year, month - 1, 1);
  return new Intl.DateTimeFormat(getLocale(isRtl), {
    month: 'long',
    year: 'numeric',
  }).format(date);
}

/** Formats a date/timestamp into a readable short date string. */
export function formatPaymentDate(isoDate: string, isRtl: boolean): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat(getLocale(isRtl), {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

/** Returns localized label for a `RentStatus`. */
export function getRentStatusLabel(status: RentStatus, isRtl: boolean): string {
  if (isRtl) {
    switch (status) {
      case 'paid':
        return 'مدفوع';
      case 'partial':
        return 'جزئي';
      case 'overdue':
        return 'متأخر';
      case 'pending':
        return 'قيد الانتظار';
    }
  }
  switch (status) {
    case 'paid':
      return 'Paid';
    case 'partial':
      return 'Partial';
    case 'overdue':
      return 'Overdue';
    case 'pending':
      return 'Pending';
  }
}

/** Returns localized label for a `PaymentMethod`. */
export function getPaymentMethodLabel(method: PaymentMethod, isRtl: boolean): string {
  if (isRtl) {
    switch (method) {
      case 'cash':
        return 'نقداً';
      case 'bank_transfer':
        return 'تحويل بنكي';
      case 'card':
        return 'بطاقة';
      case 'other':
        return 'أخرى';
    }
  }
  switch (method) {
    case 'cash':
      return 'Cash';
    case 'bank_transfer':
      return 'Bank transfer';
    case 'card':
      return 'Card';
    case 'other':
      return 'Other';
  }
}

/** Validates Record Payment form values against the remaining balance. */
export function validateRecordPaymentForm(
  values: RecordPaymentValues,
  remainingBalance: number,
  isRtl: boolean
): RecordPaymentErrors {
  const errors: RecordPaymentErrors = {};
  const numericAmount = Number(values.amount);

  if (!values.amount.trim() || Number.isNaN(numericAmount) || numericAmount <= 0) {
    errors.amount = isRtl
      ? 'يرجى إدخال مبلغ دفع أكبر من صفر.'
      : 'Enter a payment amount greater than zero.';
  } else if (numericAmount > remainingBalance + 0.001) {
    errors.amount = isRtl
      ? `المبلغ يتجاوز الرصيد المتبقي (${formatCurrencyExact(remainingBalance)}).`
      : `Amount exceeds remaining balance (${formatCurrencyExact(remainingBalance)}).`;
  }

  if (!values.paidAt) {
    errors.paidAt = isRtl ? 'يرجى تحديد تاريخ الدفع.' : 'Select a payment date.';
  }

  return errors;
}

/** Escapes a CSV cell value safely. */
function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/** Exports the visible rent ledger items as a downloadable UTF-8 CSV file. */
export function exportRentLedgerCsv(
  month: string,
  items: RentLedgerItem[],
  isRtl: boolean
): void {
  const headers = isRtl
    ? ['المستأجر', 'البريد الإلكتروني', 'المبنى', 'الوحدة', 'الشهر', 'تاريخ الاستحقاق', 'غرامة التأخير', 'المستحق', 'المدفوع', 'الباقي', 'الحالة']
    : [
    'Tenant',
    'Email',
    'Building',
    'Unit',
    'Period',
    'Due date',
    'Late fee',
    'Amount due',
    'Amount paid',
    'Balance',
    'Status',
  ];

  const rows = items.map((item) => [
    item.tenantName,
    item.tenantEmail,
    item.buildingName,
    item.unitNumber,
    item.periodMonth.slice(0, 7),
    item.dueDate,
    item.lateFee.toFixed(2),
    item.amountDue.toFixed(2),
    item.amountPaid.toFixed(2),
    item.balance.toFixed(2),
    getRentStatusLabel(item.status, isRtl),
  ]);

  const csvContent =
    '\uFEFF' +
    [headers, ...rows]
      .map((row) => row.map(escapeCsvCell).join(','))
      .join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `rent-payments-${month}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
