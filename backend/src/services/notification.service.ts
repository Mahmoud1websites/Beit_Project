import { pool } from "../config/db.js";
import { formatLongDate } from "../utils/dates.js";
import {
  dispatchDueEmails,
  enqueueEmail,
  type NotificationEmail,
} from "./emailOutbox.service.js";

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

type Person = { name: string; email: string; active: boolean };

function formatMoney(value: string | number): string {
  return money.format(Number(value));
}

function toPerson(row: Record<string, unknown>, prefix: string): Person | null {
  const email = row[`${prefix}_email`];
  if (typeof email !== "string") return null;
  return {
    email,
    name: String(row[`${prefix}_name`] ?? ""),
    active: row[`${prefix}_active`] === true,
  };
}

async function send(
  person: Person | null,
  email: Omit<NotificationEmail, "to" | "recipientName">
): Promise<void> {
  if (!person?.active) return;
  await enqueueEmail({ ...email, to: person.email, recipientName: person.name });
}

// An email problem must never undo or block the action that triggered it.
async function safely(label: string, work: () => Promise<void>): Promise<void> {
  try {
    await work();
  } catch (error) {
    console.error(`[email] Could not prepare "${label}":`, error);
    return;
  }
  dispatchDueEmails().catch((error) => {
    console.error("[email] Could not send queued emails:", error);
  });
}

/* ------------------------------ Maintenance ------------------------------ */

const TICKET_SQL = `
  SELECT t.id, t.title, t.description, t.priority::text AS priority, t.repair_cost,
         to_char(t.payment_due_date, 'YYYY-MM-DD') AS payment_due_date,
         EXTRACT(EPOCH FROM t.assigned_at)::bigint AS assigned_key,
         EXTRACT(EPOCH FROM t.resolved_at)::bigint AS resolved_key,
         t.tenant_paid,
         u.unit_number, b.name AS building_name, b.address, b.city,
         tenant.full_name AS tenant_name, tenant.email AS tenant_email, tenant.is_active AS tenant_active,
         owner.full_name AS landlord_name, owner.email AS landlord_email, owner.is_active AS landlord_active,
         tech.full_name AS technician_name, tech.email AS technician_email, tech.is_active AS technician_active
  FROM maintenance_tickets t
  JOIN units u ON u.id = t.unit_id
  JOIN buildings b ON b.id = u.building_id
  JOIN users tenant ON tenant.id = t.tenant_id
  JOIN users owner ON owner.id = b.landlord_id
  LEFT JOIN users tech ON tech.id = t.technician_id
  WHERE t.id = $1`;

async function loadTicket(ticketId: string) {
  const result = await pool.query(TICKET_SQL, [ticketId]);
  return result.rows[0] as Record<string, any> | undefined;
}

/** Landlord: a tenant reported a problem. */
export function notifyTicketCreated(ticketId: string): Promise<void> {
  return safely("ticket created", async () => {
    const t = await loadTicket(ticketId);
    if (!t) return;
    await send(toPerson(t, "landlord"), {
      dedupeKey: `ticket-created:${t.id}`,
      subject: `New maintenance ticket: ${t.title}`,
      lines: [
        `${t.tenant_name} reported a problem in ${t.building_name}, unit ${t.unit_number}.`,
        `${t.title} (${t.priority} priority)\n${t.description}`,
      ],
      action: { label: "Open tickets", path: "/landlord/tickets" },
    });
  });
}

/** Technician: a job was assigned or reassigned to them. */
export function notifyTicketAssigned(ticketId: string): Promise<void> {
  return safely("ticket assigned", async () => {
    const t = await loadTicket(ticketId);
    if (!t) return;
    await send(toPerson(t, "technician"), {
      dedupeKey: `ticket-assigned:${t.id}:${t.assigned_key}`,
      subject: `New job: ${t.title}`,
      lines: [
        `${t.landlord_name} assigned you a job in ${t.building_name}, unit ${t.unit_number} (${t.address}, ${t.city}).`,
        `${t.title} (${t.priority} priority)\n${t.description}`,
      ],
      action: { label: "Open the job", path: `/technician/jobs/${t.id}` },
    });
  });
}

/** Tenant (with the repair bill, if any) and landlord: the ticket is resolved. */
export function notifyTicketResolved(ticketId: string): Promise<void> {
  return safely("ticket resolved", async () => {
    const t = await loadTicket(ticketId);
    if (!t) return;
    const place = `${t.building_name}, unit ${t.unit_number}`;
    const billLines =
      Number(t.repair_cost ?? 0) > 0 && !t.tenant_paid
        ? [
            t.payment_due_date
              ? `The repair cost is ${formatMoney(t.repair_cost)}. Please pay it by ${formatLongDate(t.payment_due_date)}.`
              : `The repair cost is ${formatMoney(t.repair_cost)}.`,
          ]
        : [];
    await send(toPerson(t, "tenant"), {
      dedupeKey: `ticket-resolved:tenant:${t.id}:${t.resolved_key}`,
      subject: `Your ticket is resolved: ${t.title}`,
      lines: [`The maintenance ticket you sent for ${place} has been resolved.`, ...billLines],
      action: { label: "View your ticket", path: "/tenant" },
    });
    await send(toPerson(t, "landlord"), {
      dedupeKey: `ticket-resolved:landlord:${t.id}:${t.resolved_key}`,
      subject: `Ticket resolved: ${t.title}`,
      lines: [
        `${t.technician_name ?? "The technician"} resolved the ticket from ${t.tenant_name} in ${place}.`,
        ...(Number(t.repair_cost ?? 0) > 0 ? [`Repair cost: ${formatMoney(t.repair_cost)}.`] : []),
      ],
      action: { label: "Open tickets", path: "/landlord/tickets" },
    });
  });
}

/* ---------------------------- Rental requests ---------------------------- */

const REQUEST_SQL = `
  SELECT rr.id, rr.status, rr.monthly_rent, rr.tenant_note,
         to_char(rr.start_date, 'YYYY-MM-DD') AS start_date,
         u.unit_number, b.name AS building_name,
         tenant.full_name AS tenant_name, tenant.email AS tenant_email, tenant.is_active AS tenant_active,
         owner.full_name AS landlord_name, owner.email AS landlord_email, owner.is_active AS landlord_active
  FROM rental_requests rr
  JOIN units u ON u.id = rr.unit_id
  JOIN buildings b ON b.id = u.building_id
  JOIN users tenant ON tenant.id = rr.tenant_id
  JOIN users owner ON owner.id = b.landlord_id
  WHERE rr.id = ANY($1::uuid[])`;

async function loadRequests(ids: string[]) {
  const result = await pool.query(REQUEST_SQL, [ids]);
  return result.rows as Record<string, any>[];
}

/** Landlord: a tenant wants to rent a unit. */
export function notifyRentalRequested(requestId: string): Promise<void> {
  return safely("rental request", async () => {
    for (const r of await loadRequests([requestId])) {
      await send(toPerson(r, "landlord"), {
        dedupeKey: `request-created:${r.id}`,
        subject: `Rental request for ${r.building_name}, unit ${r.unit_number}`,
        lines: [
          `${r.tenant_name} wants to rent ${r.building_name}, unit ${r.unit_number} from ${formatLongDate(r.start_date)} at ${formatMoney(r.monthly_rent)} a month.`,
          ...(r.tenant_note ? [`Their note: ${r.tenant_note}`] : []),
        ],
        action: { label: "Review the request", path: "/landlord/rental-requests" },
      });
    }
  });
}

/** Tenant: the landlord accepted the request and sent a lease to answer. */
export function notifyRentalApproved(requestId: string): Promise<void> {
  return safely("rental approved", async () => {
    for (const r of await loadRequests([requestId])) {
      await send(toPerson(r, "tenant"), {
        dedupeKey: `request-approved:${r.id}`,
        subject: `Your lease for ${r.building_name}, unit ${r.unit_number} is ready to review`,
        lines: [
          `${r.landlord_name} accepted your request to rent ${r.building_name}, unit ${r.unit_number}, and sent you the lease.`,
          "Please read it in your tenant portal, then accept or deny it. The apartment is held for you until you answer.",
        ],
        action: { label: "Review the lease", path: "/tenant" },
      });
    }
  });
}

/** Tenants: these requests were declined, directly or because the unit was rented. */
export function notifyRentalsDeclined(requestIds: string[]): Promise<void> {
  if (requestIds.length === 0) return Promise.resolve();
  return safely("rental declined", async () => {
    for (const r of await loadRequests(requestIds)) {
      await send(toPerson(r, "tenant"), {
        dedupeKey: `request-declined:${r.id}`,
        subject: `Update on ${r.building_name}, unit ${r.unit_number}`,
        lines: [
          `Your request to rent ${r.building_name}, unit ${r.unit_number} was not accepted this time.`,
          "You can look at other available apartments in Beit.",
        ],
        action: { label: "See available apartments", path: "/discover" },
      });
    }
  });
}

/** Landlord: the tenant withdrew the request. */
export function notifyRentalCancelled(requestId: string): Promise<void> {
  return safely("rental cancelled", async () => {
    for (const r of await loadRequests([requestId])) {
      await send(toPerson(r, "landlord"), {
        dedupeKey: `request-cancelled:${r.id}`,
        subject: `Request withdrawn: ${r.building_name}, unit ${r.unit_number}`,
        lines: [
          `${r.tenant_name} withdrew their request to rent ${r.building_name}, unit ${r.unit_number}.`,
        ],
        action: { label: "Open rental requests", path: "/landlord/rental-requests" },
      });
    }
  });
}

/* --------------------------------- Leases -------------------------------- */

const LEASE_SQL = `
  SELECT l.id, l.monthly_rent, l.payment_due_day, l.tenant_accepted, l.renewed_from_id, l.decline_reason,
         to_char(l.start_date, 'YYYY-MM-DD') AS start_date,
         to_char(l.end_date, 'YYYY-MM-DD') AS end_date,
         u.unit_number, b.name AS building_name,
         tenant.full_name AS tenant_name, tenant.email AS tenant_email, tenant.is_active AS tenant_active,
         owner.full_name AS landlord_name, owner.email AS landlord_email, owner.is_active AS landlord_active
  FROM leases l
  JOIN units u ON u.id = l.unit_id
  JOIN buildings b ON b.id = u.building_id
  JOIN users tenant ON tenant.id = l.tenant_id
  JOIN users owner ON owner.id = b.landlord_id`;

/** Tenant: new or renewed leases are waiting for an answer. */
export function notifyLeasesReady(leaseIds: string[]): Promise<void> {
  return safely("lease ready", async () => {
    const result = await pool.query(`${LEASE_SQL} WHERE l.id = ANY($1::uuid[])`, [leaseIds]);
    const leases = result.rows as Record<string, any>[];
    const first = leases[0];
    if (!first) return;
    await send(toPerson(first, "tenant"), {
      dedupeKey: `lease-ready:${leaseIds.slice().sort().join(",").slice(0, 200)}`,
      subject: first.renewed_from_id
        ? `Your lease renewal for ${first.building_name}, unit ${first.unit_number}`
        : `Your lease for ${first.building_name} is ready to review`,
      lines: [
        `${first.landlord_name} prepared ${leases.length > 1 ? `${leases.length} leases` : "a lease"} for you in ${first.building_name}, from ${formatLongDate(first.start_date)} to ${formatLongDate(first.end_date)}.`,
        leases.map((l) => `Unit ${l.unit_number}: ${formatMoney(l.monthly_rent)} a month`).join("\n"),
        "Please read the terms in your tenant portal, then accept or deny.",
      ],
      action: { label: "Review and answer", path: "/tenant" },
    });
  });
}

/** Landlord: the tenant signed. */
export function notifyLeaseSigned(leaseId: string): Promise<void> {
  return safely("lease signed", async () => {
    const result = await pool.query(`${LEASE_SQL} WHERE l.id = $1`, [leaseId]);
    const l = result.rows[0] as Record<string, any> | undefined;
    if (!l) return;
    await send(toPerson(l, "landlord"), {
      dedupeKey: `lease-signed:${l.id}`,
      subject: `Lease signed: ${l.building_name}, unit ${l.unit_number}`,
      lines: [`${l.tenant_name} signed the lease for ${l.building_name}, unit ${l.unit_number}.`],
      action: { label: "Open leases", path: "/landlord/leases" },
    });
  });
}

/** Landlord: the tenant denied the lease. */
export function notifyLeaseDenied(leaseId: string): Promise<void> {
  return safely("lease denied", async () => {
    const result = await pool.query(`${LEASE_SQL} WHERE l.id = $1`, [leaseId]);
    const l = result.rows[0] as Record<string, any> | undefined;
    if (!l) return;
    await send(toPerson(l, "landlord"), {
      dedupeKey: `lease-denied:${l.id}`,
      subject: `Lease denied: ${l.building_name}, unit ${l.unit_number}`,
      lines: [
        `${l.tenant_name} did not accept the lease for ${l.building_name}, unit ${l.unit_number}.`,
        ...(l.decline_reason ? [`Their reason: ${l.decline_reason}`] : []),
        l.renewed_from_id
          ? "Their current lease stays as it is until it ends."
          : "The unit is no longer held for them, so you can offer it to someone else.",
      ],
      action: { label: "Open leases", path: "/landlord/leases" },
    });
  });
}

/** Tenant: the landlord took back a lease before it was answered. */
export function notifyLeaseWithdrawn(leaseId: string): Promise<void> {
  return safely("lease withdrawn", async () => {
    const result = await pool.query(`${LEASE_SQL} WHERE l.id = $1`, [leaseId]);
    const l = result.rows[0] as Record<string, any> | undefined;
    if (!l) return;
    await send(toPerson(l, "tenant"), {
      dedupeKey: `lease-withdrawn:${l.id}`,
      subject: `Lease withdrawn: ${l.building_name}, unit ${l.unit_number}`,
      lines: [
        `${l.landlord_name} withdrew the lease they sent you for ${l.building_name}, unit ${l.unit_number}. You do not need to answer it.`,
      ],
      action: { label: "Open your portal", path: "/tenant" },
    });
  });
}

/* ---------------------------- Daily reminders ---------------------------- */

const BILLS_SQL = `
  WITH bills AS (
    SELECT 'rent' AS kind, rr.id, rr.due_date, rr.amount_due - rr.amount_paid AS balance,
           rr.late_fee, rr.late_fee_applied_at,
           rr.amount_due - rr.late_fee AS base_amount, rr.late_fee_waived_at,
           'Rent for ' || to_char(rr.period_month, 'FMMonth YYYY') AS label,
           l.unit_id, l.tenant_id
    FROM rent_records rr
    JOIN leases l ON l.id = rr.lease_id
    WHERE rr.status <> 'paid' AND rr.amount_paid < rr.amount_due AND l.tenant_id IS NOT NULL
    UNION ALL
    SELECT 'repair', mt.id, mt.payment_due_date, mt.repair_cost + mt.late_fee,
           mt.late_fee, mt.late_fee_applied_at, mt.repair_cost, mt.late_fee_waived_at,
           'Repair: ' || mt.title, mt.unit_id, mt.tenant_id
    FROM maintenance_tickets mt
    WHERE mt.tenant_paid = FALSE AND mt.repair_cost > 0 AND mt.payment_due_date IS NOT NULL
  )
  SELECT bills.kind, bills.id, bills.label, bills.balance, bills.late_fee,
         to_char(bills.due_date, 'YYYY-MM-DD') AS due_date,
         bills.due_date - CURRENT_DATE AS days_left,
         (bills.late_fee > 0 AND bills.late_fee_applied_at > NOW() - INTERVAL '3 days') AS fee_is_new,
         CASE WHEN p.enabled AND bills.due_date >= p.effective_from
                   AND bills.late_fee_applied_at IS NULL AND bills.late_fee_waived_at IS NULL
              THEN ROUND(CASE WHEN p.fee_type = 'percent' THEN bills.base_amount * p.amount / 100
                              ELSE p.amount END, 2) END AS coming_fee,
         to_char(bills.due_date + p.grace_days, 'YYYY-MM-DD') AS fee_free_until,
         (bills.due_date + p.grace_days) >= CURRENT_DATE AS fee_avoidable,
         u.unit_number, b.name AS building_name,
         tenant.full_name AS tenant_name, tenant.email AS tenant_email, tenant.is_active AS tenant_active
  FROM bills
  JOIN units u ON u.id = bills.unit_id
  JOIN buildings b ON b.id = u.building_id
  JOIN users tenant ON tenant.id = bills.tenant_id
  LEFT JOIN late_fee_policies p ON p.landlord_id = b.landlord_id
  -- Only the days around the due date, so old debts never cause a flood of emails.
  WHERE bills.due_date BETWEEN CURRENT_DATE - 3 AND CURRENT_DATE + 3
     OR (bills.late_fee > 0 AND bills.late_fee_applied_at > NOW() - INTERVAL '3 days')`;

/** Tenants: bills due in 3 days, due today, just missed, or just charged a late fee. */
export function sendBillReminders(): Promise<void> {
  return safely("bill reminders", async () => {
    const result = await pool.query(BILLS_SQL);
    for (const bill of result.rows as Record<string, any>[]) {
      const daysLeft = Number(bill.days_left);
      const stage = bill.fee_is_new
        ? "fee"
        : daysLeft > 0
          ? "soon"
          : daysLeft === 0
            ? "today"
            : "overdue";
      const place = `${bill.building_name}, unit ${bill.unit_number}`;
      const balance = formatMoney(bill.balance);
      const dueDate = formatLongDate(bill.due_date);
      const feeWarning =
        bill.coming_fee && bill.fee_avoidable
          ? [
              `To avoid a late fee of ${formatMoney(bill.coming_fee)}, please pay by ${formatLongDate(bill.fee_free_until)}.`,
            ]
          : [];
      const content = {
        soon: {
          subject: `${bill.label} is due on ${dueDate}`,
          lines: [`${bill.label} for ${place} is due on ${dueDate}. Amount to pay: ${balance}.`, ...feeWarning],
        },
        today: {
          subject: `${bill.label} is due today`,
          lines: [`${bill.label} for ${place} is due today. Amount to pay: ${balance}.`, ...feeWarning],
        },
        overdue: {
          subject: `${bill.label} is overdue`,
          lines: [`${bill.label} for ${place} was due on ${dueDate} and is not fully paid. Amount to pay: ${balance}.`, ...feeWarning],
        },
        fee: {
          subject: `A late fee was added to ${bill.label}`,
          lines: [
            `${bill.label} for ${place} was due on ${dueDate}. A late fee of ${formatMoney(bill.late_fee)} was added.`,
            `Amount to pay now: ${balance}. If you have already paid, please contact your landlord.`,
          ],
        },
      }[stage];
      await send(toPerson(bill, "tenant"), {
        // The due date is part of the key so a reopened repair can be billed again.
        dedupeKey: `bill-${stage}:${bill.kind}:${bill.id}:${bill.due_date}`,
        ...content,
        action: { label: "View your payments", path: "/tenant" },
      });
    }
  });
}

/** Tenant and landlord: a lease ends within 30 days and has not been renewed. */
export function sendLeaseEndingReminders(): Promise<void> {
  return safely("lease ending", async () => {
    const result = await pool.query(
      `${LEASE_SQL}
       WHERE l.status = 'active' AND l.awaiting_tenant = FALSE
         AND l.end_date BETWEEN CURRENT_DATE AND CURRENT_DATE + 30
         AND NOT EXISTS (
           SELECT 1 FROM leases next
           WHERE next.unit_id = l.unit_id AND next.status = 'active' AND next.start_date > l.end_date
         )`
    );
    for (const l of result.rows as Record<string, any>[]) {
      const place = `${l.building_name}, unit ${l.unit_number}`;
      const endDate = formatLongDate(l.end_date);
      await send(toPerson(l, "tenant"), {
        dedupeKey: `lease-ending:tenant:${l.id}`,
        subject: `Your lease ends on ${endDate}`,
        lines: [`Your lease for ${place} ends on ${endDate}. To stay longer, please contact ${l.landlord_name}.`],
        action: { label: "View your lease", path: "/tenant" },
      });
      await send(toPerson(l, "landlord"), {
        dedupeKey: `lease-ending:landlord:${l.id}`,
        subject: `Lease ending: ${place}`,
        lines: [`The lease of ${l.tenant_name} for ${place} ends on ${endDate}. You can renew it from Leases.`],
        action: { label: "Open leases", path: "/landlord/leases" },
      });
    }
  });
}
