import { pool } from '../config/db.js';
import type {
  PaymentMethod,
  RecordPaymentDto,
  RentLedgerItem,
  RentLedgerResponse,
  RentLedgerSummary,
  RentPaymentRecord,
  RentStatus,
} from '../types/rentLedger.js';

interface RentLedgerRow {
  id: string;
  lease_id: string;
  unit_id: string;
  unit_number: string;
  building_id: string;
  building_name: string;
  tenant_id: string;
  tenant_name: string;
  tenant_email: string;
  period_month: Date | string;
  due_date: Date | string;
  amount_due: string | number;
  amount_paid: string | number;
  status: RentStatus;
}

interface PaymentRow {
  id: string;
  rent_record_id: string;
  amount: string | number;
  method: PaymentMethod;
  paid_at: Date | string;
  recorded_by: string;
  recorded_by_name: string;
  created_at: Date | string;
}

export class RentRecordNotFoundError extends Error {
  constructor() {
    super('Rent record not found');
    this.name = 'RentRecordNotFoundError';
  }
}

export class PaymentExceedsBalanceError extends Error {
  constructor(remainingBalance: number) {
    super(
      `Payment amount exceeds remaining balance ($${remainingBalance.toFixed(2)})`
    );
    this.name = 'PaymentExceedsBalanceError';
  }
}

export class AlreadyPaidError extends Error {
  constructor() {
    super('This rent record is already fully paid');
    this.name = 'AlreadyPaidError';
  }
}

/** Normalizes PostgreSQL DATE or Date objects to `YYYY-MM-DD`. */
function toIsoDate(val: Date | string): string {
  if (val instanceof Date) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return String(val).slice(0, 10);
}

/** Normalizes PostgreSQL TIMESTAMPTZ or Date objects to ISO string. */
function toIsoTimestamp(val: Date | string): string {
  return val instanceof Date ? val.toISOString() : String(val);
}

/** Returns current `YYYY-MM` string. */
export function getCurrentYearMonth(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

/** Maps a DB payment row to `RentPaymentRecord`. */
function mapPaymentRow(row: PaymentRow): RentPaymentRecord {
  return {
    id: row.id,
    rentRecordId: row.rent_record_id,
    amount: Number(row.amount),
    method: row.method,
    paidAt: toIsoTimestamp(row.paid_at),
    recordedBy: row.recorded_by,
    recordedByName: row.recorded_by_name,
    createdAt: toIsoTimestamp(row.created_at),
  };
}

/** Maps a DB rent record row + its payments to `RentLedgerItem`. */
function mapLedgerRow(
  row: RentLedgerRow,
  payments: RentPaymentRecord[]
): RentLedgerItem {
  const amountDue = Number(row.amount_due);
  const amountPaid = Number(row.amount_paid);
  const balance = Math.max(0, Number((amountDue - amountPaid).toFixed(2)));

  return {
    id: row.id,
    leaseId: row.lease_id,
    unitId: row.unit_id,
    unitNumber: row.unit_number,
    buildingId: row.building_id,
    buildingName: row.building_name,
    tenantId: row.tenant_id,
    tenantName: row.tenant_name,
    tenantEmail: row.tenant_email,
    periodMonth: toIsoDate(row.period_month),
    dueDate: toIsoDate(row.due_date),
    amountDue,
    amountPaid,
    balance,
    status: row.status,
    payments,
  };
}

/**
 * Ensures monthly `rent_records` rows exist for all active leases covering `yearMonth` (`YYYY-MM`)
 * and marks unpaid past-due `pending` records as `overdue`.
 */
export async function syncMonthlyRentRecords(
  landlordId: string,
  yearMonth: string
): Promise<void> {
  const periodStart = `${yearMonth}-01`;

  // Insert missing monthly rent rows for leases active during `yearMonth`, clamping due day to month length.
  await pool.query(
    `
    WITH month_bounds AS (
      SELECT
        $1::date AS month_start,
        ($1::date + INTERVAL '1 month' - INTERVAL '1 day')::date AS month_end
    )
    INSERT INTO rent_records (lease_id, period_month, due_date, amount_due, amount_paid, status)
    SELECT
      l.id,
      mb.month_start,
      MAKE_DATE(
        EXTRACT(YEAR FROM mb.month_start)::int,
        EXTRACT(MONTH FROM mb.month_start)::int,
        LEAST(GREATEST(l.payment_due_day, 1), EXTRACT(DAY FROM mb.month_end)::int)
      ) AS due_date,
      l.monthly_rent,
      0,
      CASE
        WHEN MAKE_DATE(
          EXTRACT(YEAR FROM mb.month_start)::int,
          EXTRACT(MONTH FROM mb.month_start)::int,
          LEAST(GREATEST(l.payment_due_day, 1), EXTRACT(DAY FROM mb.month_end)::int)
        ) < CURRENT_DATE
        THEN 'overdue'::rent_status
        ELSE 'pending'::rent_status
      END
    FROM leases l
    JOIN units u ON u.id = l.unit_id
    JOIN buildings b ON b.id = u.building_id
    CROSS JOIN month_bounds mb
    WHERE l.status = 'active'
      AND b.landlord_id = $2
      AND l.start_date <= mb.month_end
      AND l.end_date >= mb.month_start
      AND l.monthly_rent > 0
    ON CONFLICT (lease_id, period_month) DO NOTHING
    `,
    [periodStart, landlordId]
  );

  // Sync pending -> overdue for any unpaid records whose due date has passed.
  await pool.query(
    `
    UPDATE rent_records rr
    SET status = 'overdue'::rent_status,
        updated_at = NOW()
    FROM leases l
    JOIN units u ON u.id = l.unit_id
    JOIN buildings b ON b.id = u.building_id
    WHERE rr.lease_id = l.id
      AND b.landlord_id = $2
      AND rr.period_month = $1::date
      AND rr.status = 'pending'::rent_status
      AND rr.amount_paid = 0
      AND rr.due_date < CURRENT_DATE
    `,
    [periodStart, landlordId]
  );
}

/** Returns distinct `YYYY-MM` months available for selection, sorted newest first. */
async function fetchAvailableMonths(
  landlordId: string,
  selectedMonth: string
): Promise<string[]> {
  const result = await pool.query<{ ym: string }>(
    `
    SELECT DISTINCT TO_CHAR(rr.period_month, 'YYYY-MM') AS ym
    FROM rent_records rr
    JOIN leases l ON l.id = rr.lease_id
    JOIN units u ON u.id = l.unit_id
    JOIN buildings b ON b.id = u.building_id
    WHERE b.landlord_id = $1
    ORDER BY ym DESC
    `,
    [landlordId]
  );

  const monthSet = new Set<string>(result.rows.map((r) => r.ym));
  monthSet.add(getCurrentYearMonth());
  monthSet.add(selectedMonth);

  return Array.from(monthSet).sort((a, b) => b.localeCompare(a));
}

/** Fetches the rent ledger for `yearMonth` (`YYYY-MM`), optionally filtered by status. */
export async function findRentLedger(
  landlordId: string,
  yearMonth: string,
  statusFilter: 'all' | RentStatus
): Promise<RentLedgerResponse> {
  await syncMonthlyRentRecords(landlordId, yearMonth);

  const periodStart = `${yearMonth}-01`;

  const ledgerResult = await pool.query<RentLedgerRow>(
    `
    SELECT
      rr.id,
      rr.lease_id,
      u.id AS unit_id,
      u.unit_number,
      b.id AS building_id,
      b.name AS building_name,
      t.id AS tenant_id,
      t.full_name AS tenant_name,
      t.email AS tenant_email,
      rr.period_month,
      rr.due_date,
      rr.amount_due,
      rr.amount_paid,
      rr.status
    FROM rent_records rr
    JOIN leases l ON l.id = rr.lease_id
    JOIN units u ON u.id = l.unit_id
    JOIN buildings b ON b.id = u.building_id
    JOIN users t ON t.id = l.tenant_id
    WHERE rr.period_month = $1::date
      AND b.landlord_id = $2
    ORDER BY
      CASE rr.status
        WHEN 'paid' THEN 1
        WHEN 'partial' THEN 2
        WHEN 'overdue' THEN 3
        ELSE 4
      END,
      t.full_name ASC,
      u.unit_number ASC
    `,
    [periodStart, landlordId]
  );

  const allRows = ledgerResult.rows;

  // Compute monthly totals across all records for the selected period.
  const summary: RentLedgerSummary = allRows.reduce(
    (acc, row) => {
      const due = Number(row.amount_due);
      const paid = Number(row.amount_paid);
      acc.totalDue = Number((acc.totalDue + due).toFixed(2));
      acc.collected = Number((acc.collected + paid).toFixed(2));
      acc.outstanding = Number(
        (acc.outstanding + Math.max(0, due - paid)).toFixed(2)
      );
      return acc;
    },
    { totalDue: 0, collected: 0, outstanding: 0 }
  );

  const filteredRows =
    statusFilter === 'all'
      ? allRows
      : allRows.filter((row) => row.status === statusFilter);

  const recordIds = filteredRows.map((r) => r.id);
  const paymentsByRecord = new Map<string, RentPaymentRecord[]>();

  if (recordIds.length > 0) {
    const paymentRes = await pool.query<PaymentRow>(
      `
      SELECT
        p.id,
        p.rent_record_id,
        p.amount,
        p.method,
        p.paid_at,
        p.recorded_by,
        COALESCE(u.full_name, 'Landlord') AS recorded_by_name,
        p.created_at
      FROM payments p
      LEFT JOIN users u ON u.id = p.recorded_by
      WHERE p.rent_record_id = ANY($1::uuid[])
      ORDER BY p.paid_at DESC, p.created_at DESC
      `,
      [recordIds]
    );

    for (const pRow of paymentRes.rows) {
      const mapped = mapPaymentRow(pRow);
      const list = paymentsByRecord.get(mapped.rentRecordId) ?? [];
      list.push(mapped);
      paymentsByRecord.set(mapped.rentRecordId, list);
    }
  }

  const items = filteredRows.map((row) =>
    mapLedgerRow(row, paymentsByRecord.get(row.id) ?? [])
  );

  const availableMonths = await fetchAvailableMonths(landlordId, yearMonth);

  return {
    month: yearMonth,
    availableMonths,
    summary,
    items,
  };
}

/** Records a payment against a `rent_records` row inside a transaction and returns the updated item. */
export async function recordRentPaymentInDb(
  landlordId: string,
  rentRecordId: string,
  dto: RecordPaymentDto
): Promise<RentLedgerItem> {
  const recordedBy = landlordId;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Lock the rent record row so concurrent payment submissions cannot overpay the balance.
    const lockRes = await client.query<{
      id: string;
      amount_due: string | number;
      amount_paid: string | number;
      status: RentStatus;
    }>(
      `
      SELECT rr.id, rr.amount_due, rr.amount_paid, rr.status
      FROM rent_records rr
      JOIN leases l ON l.id = rr.lease_id
      JOIN units u ON u.id = l.unit_id
      JOIN buildings b ON b.id = u.building_id
      WHERE rr.id = $1 AND b.landlord_id = $2
      FOR UPDATE OF rr
      `,
      [rentRecordId, landlordId]
    );

    const record = lockRes.rows[0];
    if (!record) {
      throw new RentRecordNotFoundError();
    }

    const amountDue = Number(record.amount_due);
    const amountPaid = Number(record.amount_paid);
    const remaining = Number((amountDue - amountPaid).toFixed(2));

    if (remaining <= 0) {
      throw new AlreadyPaidError();
    }

    const paymentAmount = Number(dto.amount.toFixed(2));
    if (paymentAmount > remaining + 0.001) {
      throw new PaymentExceedsBalanceError(remaining);
    }

    const paidAt = dto.paidAt ? new Date(dto.paidAt).toISOString() : new Date().toISOString();

    // Append payment row and recalculate cumulative paid total / status (`partial` vs `paid`).
    await client.query(
      `
      INSERT INTO payments (rent_record_id, amount, method, paid_at, recorded_by)
      VALUES ($1, $2, $3::payment_method, $4::timestamptz, $5)
      `,
      [rentRecordId, paymentAmount, dto.method, paidAt, recordedBy]
    );

    const newAmountPaid = Number(
      Math.min(amountDue, amountPaid + paymentAmount).toFixed(2)
    );
    const newStatus: RentStatus =
      newAmountPaid >= amountDue - 0.001 ? 'paid' : 'partial';

    await client.query(
      `
      UPDATE rent_records
      SET amount_paid = $1,
          status = $2::rent_status,
          updated_at = NOW()
      WHERE id = $3
      `,
      [newAmountPaid, newStatus, rentRecordId]
    );

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  // Reload the full joined row + payments after commit.
  const rowRes = await pool.query<RentLedgerRow>(
    `
    SELECT
      rr.id,
      rr.lease_id,
      u.id AS unit_id,
      u.unit_number,
      b.id AS building_id,
      b.name AS building_name,
      t.id AS tenant_id,
      t.full_name AS tenant_name,
      t.email AS tenant_email,
      rr.period_month,
      rr.due_date,
      rr.amount_due,
      rr.amount_paid,
      rr.status
    FROM rent_records rr
    JOIN leases l ON l.id = rr.lease_id
    JOIN units u ON u.id = l.unit_id
    JOIN buildings b ON b.id = u.building_id
    JOIN users t ON t.id = l.tenant_id
    WHERE rr.id = $1 AND b.landlord_id = $2
    `,
    [rentRecordId, landlordId]
  );

  const updatedRow = rowRes.rows[0];
  if (!updatedRow) {
    throw new RentRecordNotFoundError();
  }

  const paymentRes = await pool.query<PaymentRow>(
    `
    SELECT
      p.id,
      p.rent_record_id,
      p.amount,
      p.method,
      p.paid_at,
      p.recorded_by,
      COALESCE(u.full_name, 'Landlord') AS recorded_by_name,
      p.created_at
    FROM payments p
    LEFT JOIN users u ON u.id = p.recorded_by
    WHERE p.rent_record_id = $1
      AND EXISTS (
        SELECT 1
        FROM rent_records rr
        JOIN leases l ON l.id = rr.lease_id
        JOIN units u ON u.id = l.unit_id
        JOIN buildings b ON b.id = u.building_id
        WHERE rr.id = p.rent_record_id AND b.landlord_id = $2
      )
    ORDER BY p.paid_at DESC, p.created_at DESC
    `,
    [rentRecordId, landlordId]
  );

  return mapLedgerRow(updatedRow, paymentRes.rows.map(mapPaymentRow));
}
