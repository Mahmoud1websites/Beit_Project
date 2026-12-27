import { pool } from "../config/db.js";
import { toIsoTimestamp } from "../utils/dates.js";
import type { PaymentMethod } from "../types/rentLedger.js";

export type TenantBill = {
  id: string;
  kind: "rent" | "repair";
  /** `YYYY-MM` for rent, the ticket title for repairs. */
  label: string;
  buildingName: string;
  unitNumber: string;
  dueDate: string | null;
  baseAmount: number;
  lateFee: number;
  amountPaid: number;
  balance: number;
  isOverdue: boolean;
};

export type TenantPayment = {
  id: string;
  kind: "rent" | "repair";
  label: string;
  buildingName: string;
  unitNumber: string;
  amount: number;
  method: PaymentMethod | null;
  paidAt: string;
};

/** What the tenant still owes. Rent more than 45 days away is not shown yet. */
export async function findTenantBills(tenantId: string): Promise<TenantBill[]> {
  const result = await pool.query(
    `SELECT bills.*, to_char(bills.due, 'YYYY-MM-DD') AS due_date,
            COALESCE(bills.due < CURRENT_DATE, FALSE) AS is_overdue,
            u.unit_number, b.name AS building_name
     FROM (
       SELECT rr.id, 'rent' AS kind, to_char(rr.period_month, 'YYYY-MM') AS label,
              rr.due_date AS due, rr.amount_due - rr.late_fee AS base_amount,
              rr.late_fee, rr.amount_paid, l.unit_id
       FROM rent_records rr
       JOIN leases l ON l.id = rr.lease_id
       WHERE l.tenant_id = $1
         AND rr.status <> 'paid'
         AND rr.amount_paid < rr.amount_due
         AND rr.due_date <= CURRENT_DATE + 45
       UNION ALL
       SELECT mt.id, 'repair', mt.title, mt.payment_due_date,
              mt.repair_cost, mt.late_fee, 0, mt.unit_id
       FROM maintenance_tickets mt
       WHERE mt.tenant_id = $1
         AND mt.tenant_paid = FALSE
         AND mt.repair_cost > 0
         AND mt.status IN ('resolved', 'closed')
     ) bills
     JOIN units u ON u.id = bills.unit_id
     JOIN buildings b ON b.id = u.building_id
     ORDER BY bills.due NULLS LAST`,
    [tenantId]
  );
  return result.rows.map((row) => {
    const baseAmount = Number(row.base_amount);
    const lateFee = Number(row.late_fee);
    const amountPaid = Number(row.amount_paid);
    return {
      id: row.id as string,
      kind: row.kind as TenantBill["kind"],
      label: row.label as string,
      buildingName: row.building_name as string,
      unitNumber: row.unit_number as string,
      dueDate: row.due_date as string | null,
      baseAmount,
      lateFee,
      amountPaid,
      balance: Number((baseAmount + lateFee - amountPaid).toFixed(2)),
      isOverdue: row.is_overdue as boolean,
    };
  });
}

/** Everything the tenant has paid, newest first. */
export async function findTenantPayments(tenantId: string): Promise<TenantPayment[]> {
  const result = await pool.query(
    `SELECT paid.*, u.unit_number, b.name AS building_name
     FROM (
       SELECT p.id, 'rent' AS kind, to_char(rr.period_month, 'YYYY-MM') AS label,
              p.amount, p.method, p.paid_at, l.unit_id
       FROM payments p
       JOIN rent_records rr ON rr.id = p.rent_record_id
       JOIN leases l ON l.id = rr.lease_id
       WHERE l.tenant_id = $1
       UNION ALL
       SELECT mt.id, 'repair', mt.title, COALESCE(mt.repair_cost, 0) + mt.late_fee,
              mt.tenant_payment_method, COALESCE(mt.tenant_paid_at, mt.updated_at), mt.unit_id
       FROM maintenance_tickets mt
       WHERE mt.tenant_id = $1 AND mt.tenant_paid = TRUE
     ) paid
     JOIN units u ON u.id = paid.unit_id
     JOIN buildings b ON b.id = u.building_id
     ORDER BY paid.paid_at DESC`,
    [tenantId]
  );
  return result.rows.map((row) => ({
    id: row.id as string,
    kind: row.kind as TenantPayment["kind"],
    label: row.label as string,
    buildingName: row.building_name as string,
    unitNumber: row.unit_number as string,
    amount: Number(row.amount),
    method: row.method as PaymentMethod | null,
    paidAt: toIsoTimestamp(row.paid_at as Date | string),
  }));
}
