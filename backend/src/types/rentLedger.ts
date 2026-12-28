/** Lifecycle status values matching the `rent_status` PostgreSQL enum. */
export type RentStatus = 'pending' | 'partial' | 'paid' | 'overdue';

/** Payment method values matching the `payment_method` PostgreSQL enum. */
export type PaymentMethod = 'cash' | 'bank_transfer' | 'card' | 'other';

/** Single payment transaction linked to a monthly rent record. */
export interface RentPaymentRecord {
  id: string;
  rentRecordId: string;
  amount: number;
  method: PaymentMethod;
  paidAt: string;
  recordedBy: string;
  recordedByName: string;
  createdAt: string;
}

/** Monthly rent ledger row joined with lease, unit, building, tenant, and payments. */
export interface RentLedgerItem {
  id: string;
  leaseId: string;
  unitId: string;
  unitNumber: string;
  buildingId: string;
  buildingName: string;
  tenantId: string;
  tenantName: string;
  tenantEmail: string;
  periodMonth: string;
  dueDate: string;
  amountDue: number;
  amountPaid: number;
  /** Already included in `amountDue`. */
  lateFee: number;
  canWaiveLateFee: boolean;
  balance: number;
  status: RentStatus;
  payments: RentPaymentRecord[];
}

/** Aggregated totals for the selected ledger month. */
export interface RentLedgerSummary {
  totalDue: number;
  collected: number;
  outstanding: number;
}

/** Full payload returned by `GET /api/rent-ledger`. */
export interface RentLedgerResponse {
  month: string;
  availableMonths: string[];
  summary: RentLedgerSummary;
  items: RentLedgerItem[];
}

/** Payload for recording a rent payment against a `rent_records` row. */
export interface RecordPaymentDto {
  amount: number;
  method: PaymentMethod;
  paidAt?: string | undefined;
}

/** One recorded rent payment in the landlord's payment history. */
export interface PaymentHistoryItem {
  id: string;
  amount: number;
  method: PaymentMethod;
  paidAt: string;
  periodMonth: string;
  unitNumber: string;
  buildingName: string;
  tenantName: string;
  recordedByName: string;
}
