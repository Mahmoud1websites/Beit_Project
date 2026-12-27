import { pool } from '../config/db.js';

/** Gives every landlord a late-fee rule (5% once, after 5 days) that starts today. */
export async function ensureLateFeePolicies(landlordId?: string): Promise<void> {
  await pool.query(
    `INSERT INTO late_fee_policies (landlord_id)
     SELECT id FROM users
     WHERE role = 'landlord' AND ($1::uuid IS NULL OR id = $1::uuid)
     ON CONFLICT DO NOTHING`,
    [landlordId ?? null]
  );
}

/** Closes leases whose end date has passed and frees units nobody else has leased. */
export async function expireEndedLeases(): Promise<number> {
  const result = await pool.query(
    `WITH ended AS (
       UPDATE leases
       SET status = 'expired', ended_at = NOW(), updated_at = NOW()
       WHERE status = 'active' AND end_date < CURRENT_DATE
       RETURNING id, unit_id
     ), freed AS (
       UPDATE units u
       SET status = 'vacant', updated_at = NOW()
       WHERE u.status = 'occupied'
         AND u.id IN (SELECT unit_id FROM ended)
         AND NOT EXISTS (
           SELECT 1 FROM leases l
           WHERE l.unit_id = u.id
             AND l.status = 'active'
             AND l.end_date >= CURRENT_DATE
         )
     )
     SELECT id FROM ended`
  );
  return result.rows.length;
}

/**
 * Creates the missing monthly bills. A month is billed when its due date falls inside
 * the lease, so a 12-month lease always gets exactly 12 bills. Without `month`, every
 * month up to the coming week is filled in; with it, only that month is. Nothing is
 * billed before the tenant accepts, and a bill is never due before the day they signed.
 */
export async function createRentRecords(
  landlordId?: string,
  month?: string
): Promise<void> {
  await pool.query(
    `INSERT INTO rent_records (lease_id, period_month, due_date, amount_due, amount_paid, status)
     SELECT l.id, m.period, bill.due_date, l.monthly_rent, 0,
            (CASE WHEN bill.due_date < CURRENT_DATE THEN 'overdue' ELSE 'pending' END)::rent_status
     FROM leases l
     JOIN units u ON u.id = l.unit_id
     JOIN buildings b ON b.id = u.building_id
     CROSS JOIN LATERAL (
       SELECT series::date AS period
       FROM generate_series(
         COALESCE(
           $2::date,
           LEAST(
             (SELECT MIN(rr.period_month) FROM rent_records rr WHERE rr.lease_id = l.id),
             GREATEST(date_trunc('month', l.start_date), date_trunc('month', l.created_at))::date
           )
         )::timestamp,
         COALESCE($2::date, date_trunc('month', CURRENT_DATE + 7)::date)::timestamp,
         INTERVAL '1 month'
       ) AS series
     ) m
     CROSS JOIN LATERAL (
       SELECT due_in_month, GREATEST(due_in_month, l.tenant_signed_at::date) AS due_date
       FROM (SELECT m.period + (LEAST(GREATEST(l.payment_due_day, 1), 28) - 1) AS due_in_month) d
     ) bill
     WHERE l.tenant_id IS NOT NULL
       AND l.status IN ('active', 'expired')
       AND l.awaiting_tenant = FALSE
       AND l.monthly_rent > 0
       AND bill.due_in_month BETWEEN l.start_date AND l.end_date
       AND ($1::uuid IS NULL OR b.landlord_id = $1::uuid)
     ON CONFLICT (lease_id, period_month) DO NOTHING`,
    [landlordId ?? null, month ? `${month}-01` : null]
  );
}

/** Marks unpaid bills past their due date as overdue. */
export async function markOverdueRent(landlordId?: string): Promise<void> {
  await pool.query(
    `UPDATE rent_records rr
     SET status = 'overdue', updated_at = NOW()
     FROM leases l
     JOIN units u ON u.id = l.unit_id
     JOIN buildings b ON b.id = u.building_id
     WHERE rr.lease_id = l.id
       AND rr.status = 'pending'
       AND rr.due_date < CURRENT_DATE
       AND ($1::uuid IS NULL OR b.landlord_id = $1::uuid)`,
    [landlordId ?? null]
  );
}

/** Adds the landlord's late fee, once per bill, to rent and repair bills past the grace days. */
export async function applyLateFees(landlordId?: string): Promise<void> {
  await pool.query(
    `UPDATE rent_records rr
     SET late_fee = fee.amount,
         amount_due = rr.amount_due + fee.amount,
         late_fee_applied_at = NOW(),
         updated_at = NOW()
     FROM leases l
     JOIN units u ON u.id = l.unit_id
     JOIN buildings b ON b.id = u.building_id
     JOIN late_fee_policies p ON p.landlord_id = b.landlord_id AND p.enabled
     JOIN rent_records src ON src.lease_id = l.id
     CROSS JOIN LATERAL (
       SELECT ROUND(
         CASE WHEN p.fee_type = 'percent' THEN src.amount_due * p.amount / 100 ELSE p.amount END, 2
       ) AS amount
     ) fee
     WHERE src.id = rr.id
       AND l.tenant_id IS NOT NULL
       AND rr.status <> 'paid'
       AND rr.amount_paid < rr.amount_due
       AND rr.late_fee_applied_at IS NULL
       AND rr.late_fee_waived_at IS NULL
       AND rr.due_date >= p.effective_from
       AND CURRENT_DATE > rr.due_date + p.grace_days
       AND fee.amount > 0
       AND ($1::uuid IS NULL OR b.landlord_id = $1::uuid)`,
    [landlordId ?? null]
  );

  await pool.query(
    `UPDATE maintenance_tickets mt
     SET late_fee = fee.amount, late_fee_applied_at = NOW(), updated_at = NOW()
     FROM maintenance_tickets src
     JOIN units u ON u.id = src.unit_id
     JOIN buildings b ON b.id = u.building_id
     JOIN late_fee_policies p ON p.landlord_id = b.landlord_id AND p.enabled
     CROSS JOIN LATERAL (
       SELECT ROUND(
         CASE WHEN p.fee_type = 'percent' THEN src.repair_cost * p.amount / 100 ELSE p.amount END, 2
       ) AS amount
     ) fee
     WHERE src.id = mt.id
       AND mt.tenant_paid = FALSE
       AND mt.repair_cost > 0
       AND mt.payment_due_date IS NOT NULL
       AND mt.late_fee_applied_at IS NULL
       AND mt.late_fee_waived_at IS NULL
       AND mt.payment_due_date >= p.effective_from
       AND CURRENT_DATE > mt.payment_due_date + p.grace_days
       AND fee.amount > 0
       AND ($1::uuid IS NULL OR b.landlord_id = $1::uuid)`,
    [landlordId ?? null]
  );
}

/** Brings one landlord's bills (or everyone's) up to date. */
export async function syncBilling(landlordId?: string): Promise<void> {
  await expireEndedLeases();
  await ensureLateFeePolicies(landlordId);
  await createRentRecords(landlordId);
  await markOverdueRent(landlordId);
  await applyLateFees(landlordId);
}
