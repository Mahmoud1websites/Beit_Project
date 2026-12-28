import { pool } from '../config/db.js';
import { syncBilling } from './billingRepository.js';
import type {
  MaintenancePayFilters,
  MaintenancePayItem,
  MaintenancePayResponse,
  MaintenancePaySummary,
  RecordMaintenancePaymentDto,
  TechnicianFilterOption,
  TicketPriority,
  TicketStatus,
} from '../types/maintenancePay.js';
import type { PaymentMethod } from '../types/rentLedger.js';

interface MaintenancePayRow {
  id: string;
  title: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  category_id: string;
  category_name: string;
  category_name_ar: string;
  unit_id: string;
  unit_number: string;
  building_id: string;
  building_name: string;
  tenant_id: string;
  tenant_name: string;
  tenant_email: string;
  technician_id: string | null;
  technician_name: string | null;
  technician_email: string | null;
  repair_cost: string | number | null;
  late_fee: string | number;
  payment_due_date: string | null;
  tenant_paid: boolean;
  tenant_paid_at: Date | string | null;
  tenant_payment_method: PaymentMethod | null;
  recorded_by_name: string | null;
  assigned_at: Date | string | null;
  resolved_at: Date | string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

interface TechnicianRow {
  id: string;
  full_name: string;
  email: string;
}

export class MaintenanceTicketNotFoundError extends Error {
  constructor() {
    super('Maintenance ticket not found');
    this.name = 'MaintenanceTicketNotFoundError';
  }
}

export class MissingRepairCostError extends Error {
  constructor() {
    super('Repair cost must be set before marking a ticket as paid');
    this.name = 'MissingRepairCostError';
  }
}

function toIsoTimestampOrNull(val: Date | string | null): string | null {
  if (!val) return null;
  return val instanceof Date ? val.toISOString() : String(val);
}

function mapMaintenancePayRow(row: MaintenancePayRow): MaintenancePayItem {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    priority: row.priority,
    status: row.status,
    categoryId: row.category_id,
    categoryName: row.category_name,
    categoryNameAr: row.category_name_ar || row.category_name,
    unitId: row.unit_id,
    unitNumber: row.unit_number,
    buildingId: row.building_id,
    buildingName: row.building_name,
    tenantId: row.tenant_id,
    tenantName: row.tenant_name,
    tenantEmail: row.tenant_email,
    technicianId: row.technician_id,
    technicianName: row.technician_name,
    technicianEmail: row.technician_email,
    repairCost: row.repair_cost !== null ? Number(row.repair_cost) : null,
    lateFee: Number(row.late_fee),
    totalDue: Number((Number(row.repair_cost ?? 0) + Number(row.late_fee)).toFixed(2)),
    paymentDueDate: row.payment_due_date,
    tenantPaid: row.tenant_paid,
    tenantPaidAt: toIsoTimestampOrNull(row.tenant_paid_at),
    tenantPaymentMethod: row.tenant_payment_method,
    recordedByName: row.recorded_by_name,
    assignedAt: toIsoTimestampOrNull(row.assigned_at),
    resolvedAt: toIsoTimestampOrNull(row.resolved_at),
    createdAt: toIsoTimestampOrNull(row.created_at) ?? '',
    updatedAt: toIsoTimestampOrNull(row.updated_at) ?? '',
  };
}

const MAINTENANCE_PAY_SELECT = `
  SELECT
    mt.id,
    mt.title,
    mt.description,
    mt.priority,
    mt.status,
    mt.category_id,
    cat.name AS category_name,
    cat.name_ar AS category_name_ar,
    u.id AS unit_id,
    u.unit_number,
    b.id AS building_id,
    b.name AS building_name,
    mt.tenant_id,
    tenant.full_name AS tenant_name,
    tenant.email AS tenant_email,
    mt.technician_id,
    tech.full_name AS technician_name,
    tech.email AS technician_email,
    mt.repair_cost,
    mt.late_fee,
    to_char(mt.payment_due_date, 'YYYY-MM-DD') AS payment_due_date,
    mt.tenant_paid,
    mt.tenant_paid_at,
    mt.tenant_payment_method,
    rec.full_name AS recorded_by_name,
    mt.assigned_at,
    mt.resolved_at,
    mt.created_at,
    mt.updated_at
  FROM maintenance_tickets mt
  JOIN ticket_categories cat ON cat.id = mt.category_id
  JOIN units u ON u.id = mt.unit_id
  JOIN buildings b ON b.id = u.building_id
  JOIN users tenant ON tenant.id = mt.tenant_id
  LEFT JOIN users tech ON tech.id = mt.technician_id
  LEFT JOIN users rec ON rec.id = mt.tenant_payment_recorded_by
`;

/** Fetches all maintenance tickets with technician info, repair costs, statuses, and payment states. */
export async function findMaintenancePayments(
  landlordId: string,
  filters: MaintenancePayFilters = {}
): Promise<MaintenancePayResponse> {
  await syncBilling(landlordId);
  const result = await pool.query<MaintenancePayRow>(
    `${MAINTENANCE_PAY_SELECT}
     WHERE b.landlord_id = $1
     ORDER BY mt.tenant_paid ASC, mt.created_at DESC`
    ,
    [landlordId]
  );

  const allItems = result.rows.map(mapMaintenancePayRow);

  // Aggregate summary totals across all maintenance tickets before applying table filters.
  const summary: MaintenancePaySummary = allItems.reduce(
    (acc, item) => {
      const cost = item.totalDue;
      acc.totalCount += 1;
      acc.totalRepairCost = Number((acc.totalRepairCost + cost).toFixed(2));
      if (item.tenantPaid) {
        acc.paidCount += 1;
        acc.collectedAmount = Number((acc.collectedAmount + cost).toFixed(2));
      } else {
        acc.unpaidCount += 1;
        acc.unpaidAmount = Number((acc.unpaidAmount + cost).toFixed(2));
      }
      return acc;
    },
    {
      totalRepairCost: 0,
      collectedAmount: 0,
      unpaidAmount: 0,
      totalCount: 0,
      paidCount: 0,
      unpaidCount: 0,
    }
  );

  // Load distinct technicians from both `users` (role='technician') and assigned tickets.
  const techRes = await pool.query<TechnicianRow>(
    `SELECT DISTINCT u.id, u.full_name, u.email
     FROM users u
     LEFT JOIN maintenance_tickets mt ON mt.technician_id = u.id
     LEFT JOIN units unit ON unit.id = mt.unit_id
     LEFT JOIN buildings building ON building.id = unit.building_id
     WHERE (u.role = 'technician' AND u.landlord_id = $1)
        OR (mt.id IS NOT NULL AND building.landlord_id = $1)
     ORDER BY u.full_name ASC`
    ,
    [landlordId]
  );

  const technicians: TechnicianFilterOption[] = techRes.rows.map((r) => ({
    id: r.id,
    fullName: r.full_name,
    email: r.email,
  }));

  const items = allItems.filter((item) => {
    if (filters.status && filters.status !== 'all' && item.status !== filters.status) {
      return false;
    }
    if (filters.paymentStatus === 'paid' && !item.tenantPaid) {
      return false;
    }
    if (filters.paymentStatus === 'unpaid' && item.tenantPaid) {
      return false;
    }
    if (filters.technicianId && filters.technicianId !== 'all') {
      if (filters.technicianId === 'unassigned') {
        if (item.technicianId !== null) return false;
      } else if (item.technicianId !== filters.technicianId) {
        return false;
      }
    }
    return true;
  });

  return {
    summary,
    technicians,
    items,
  };
}

/** Marks a maintenance ticket as paid by the tenant (and sets repair cost if provided). */
export async function markMaintenanceTicketPaidInDb(
  landlordId: string,
  ticketId: string,
  dto: RecordMaintenancePaymentDto
): Promise<MaintenancePayItem> {
  const existingRes = await pool.query<{
    id: string;
    repair_cost: string | number | null;
  }>(
    `SELECT mt.id, mt.repair_cost
     FROM maintenance_tickets mt
     JOIN units u ON u.id = mt.unit_id
     JOIN buildings b ON b.id = u.building_id
     WHERE mt.id = $1 AND b.landlord_id = $2`,
    [ticketId, landlordId]
  );

  const existing = existingRes.rows[0];
  if (!existing) {
    throw new MaintenanceTicketNotFoundError();
  }

  const effectiveCost =
    dto.repairCost !== undefined
      ? Number(dto.repairCost.toFixed(2))
      : existing.repair_cost !== null
        ? Number(existing.repair_cost)
        : null;

  if (effectiveCost === null || effectiveCost <= 0) {
    throw new MissingRepairCostError();
  }

  const paidAt = dto.paidAt
    ? new Date(dto.paidAt).toISOString()
    : new Date().toISOString();
  await pool.query(
    `UPDATE maintenance_tickets AS target
     SET repair_cost = $1,
         tenant_paid = true,
         tenant_paid_at = $2::timestamptz,
         tenant_payment_method = $3::payment_method,
         tenant_payment_recorded_by = $4,
         updated_at = NOW()
     WHERE target.id = $5
       AND EXISTS (
         SELECT 1
         FROM units u
         JOIN buildings b ON b.id = u.building_id
         WHERE u.id = target.unit_id AND b.landlord_id = $6
       )`,
    [effectiveCost, paidAt, dto.method, landlordId, ticketId, landlordId]
  );

  const updatedRes = await pool.query<MaintenancePayRow>(
    `${MAINTENANCE_PAY_SELECT} WHERE mt.id = $1 AND b.landlord_id = $2`,
    [ticketId, landlordId]
  );

  const row = updatedRes.rows[0];
  if (!row) {
    throw new MaintenanceTicketNotFoundError();
  }
  return mapMaintenancePayRow(row);
}

/** Reverts a maintenance ticket payment back to unpaid (in case marked by mistake). */
export async function markMaintenanceTicketUnpaidInDb(
  landlordId: string,
  ticketId: string
): Promise<MaintenancePayItem> {
  const updateRes = await pool.query<{ id: string }>(
    `UPDATE maintenance_tickets AS target
     SET tenant_paid = false,
         tenant_paid_at = NULL,
         tenant_payment_method = NULL,
         tenant_payment_recorded_by = NULL,
         updated_at = NOW()
     WHERE target.id = $1
       AND EXISTS (
         SELECT 1
         FROM units u
         JOIN buildings b ON b.id = u.building_id
         WHERE u.id = target.unit_id AND b.landlord_id = $2
       )
     RETURNING id`,
    [ticketId, landlordId]
  );

  if (updateRes.rows.length === 0) {
    throw new MaintenanceTicketNotFoundError();
  }

  const updatedRes = await pool.query<MaintenancePayRow>(
    `${MAINTENANCE_PAY_SELECT} WHERE mt.id = $1 AND b.landlord_id = $2`,
    [ticketId, landlordId]
  );

  const row = updatedRes.rows[0];
  if (!row) {
    throw new MaintenanceTicketNotFoundError();
  }
  return mapMaintenancePayRow(row);
}

/** Removes the late fee from an unpaid repair bill. */
export async function waiveMaintenanceLateFeeInDb(
  landlordId: string,
  ticketId: string
): Promise<boolean> {
  const result = await pool.query(
    `UPDATE maintenance_tickets mt
     SET late_fee = 0, late_fee_waived_at = NOW(), updated_at = NOW()
     FROM units u
     JOIN buildings b ON b.id = u.building_id
     WHERE mt.id = $1
       AND u.id = mt.unit_id
       AND b.landlord_id = $2
       AND mt.late_fee > 0
       AND mt.tenant_paid = FALSE
     RETURNING mt.id`,
    [ticketId, landlordId]
  );
  return result.rows.length > 0;
}
