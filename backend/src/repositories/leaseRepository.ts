import type { PoolClient } from 'pg';
import { pool } from '../config/db.js';
import type {
  CreateBuildingLeasesDto,
  CreateLeaseDto,
  LeaseOverlapInfo,
  LeaseRecord,
  LeaseStatus,
  RenewLeaseDto,
  TenantOptionRecord,
} from '../types/lease.js';
import { AppError } from '../utils/AppError.js';
import { toIsoTimestamp } from '../utils/dates.js';

export interface LeaseQueryRow {
  id: string;
  unit_id: string;
  unit_number: string;
  building_id: string;
  building_name: string;
  tenant_id: string | null;
  tenant_name: string | null;
  tenant_email: string | null;
  start_date: Date | string;
  end_date: Date | string;
  monthly_rent: string | number;
  deposit: string | number;
  payment_due_day: number;
  status: LeaseStatus;
  rules: string;
  document_url: string | null;
  document_name: string | null;
  tenant_accepted: boolean;
  tenant_signature: string | null;
  tenant_signed_at: Date | string | null;
  awaiting_tenant: boolean;
  declined_at: Date | string | null;
  decline_reason: string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

interface TenantRow {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
}

/** Normalizes PostgreSQL DATE or Date objects to `YYYY-MM-DD` without UTC day-shift. */
function toIsoDate(val: Date | string): string {
  if (val instanceof Date) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return String(val).slice(0, 10);
}

/** Adds one calendar day to a `YYYY-MM-DD` date string without timezone drift. */
function addOneDay(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  const year = parts[0] ?? 2026;
  const month = (parts[1] ?? 1) - 1;
  const day = parts[2] ?? 1;
  const dt = new Date(Date.UTC(year, month, day + 1));
  return dt.toISOString().slice(0, 10);
}

/** Maps a joined lease row into the API `LeaseRecord` shape. */
export function mapLeaseRow(row: LeaseQueryRow): LeaseRecord {
  return {
    id: row.id,
    unitId: row.unit_id,
    unitNumber: row.unit_number,
    buildingId: row.building_id,
    buildingName: row.building_name,
    tenantId: row.tenant_id,
    tenantName: row.tenant_name,
    tenantEmail: row.tenant_email,
    startDate: toIsoDate(row.start_date),
    endDate: toIsoDate(row.end_date),
    monthlyRent: Number(row.monthly_rent),
    deposit: Number(row.deposit),
    paymentDueDay: row.payment_due_day,
    status: row.status,
    rules: row.rules ?? '',
    documentUrl: row.document_url,
    documentName: row.document_name,
    tenantAccepted: row.tenant_accepted,
    tenantSignature: row.tenant_signature,
    tenantSignedAt: row.tenant_signed_at
      ? row.tenant_signed_at instanceof Date
        ? row.tenant_signed_at.toISOString()
        : String(row.tenant_signed_at)
      : null,
    awaitingTenant: row.awaiting_tenant,
    declinedAt: row.declined_at ? toIsoTimestamp(row.declined_at) : null,
    declineReason: row.decline_reason,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
    updatedAt:
      row.updated_at instanceof Date
        ? row.updated_at.toISOString()
        : String(row.updated_at),
  };
}

export const LEASE_SELECT = `
  SELECT l.id,
         l.unit_id,
         u.unit_number,
         b.id AS building_id,
         b.name AS building_name,
         l.tenant_id,
         t.full_name AS tenant_name,
         t.email AS tenant_email,
         l.start_date,
         l.end_date,
         l.monthly_rent,
         l.deposit,
         l.payment_due_day,
         l.status,
         l.rules,
         l.document_url,
         l.document_name,
         l.tenant_accepted,
         l.tenant_signature,
         l.tenant_signed_at,
         l.awaiting_tenant,
         l.declined_at,
         l.decline_reason,
         l.created_at,
         l.updated_at
  FROM leases l
  JOIN units u ON u.id = l.unit_id
  JOIN buildings b ON b.id = u.building_id
  LEFT JOIN users t ON t.id = l.tenant_id
`;

/** Lists this landlord's leases, newest first, including past ones on deleted units. */
export async function findAllLeases(landlordId: string): Promise<LeaseRecord[]> {
  const result = await pool.query<LeaseQueryRow>(
    `${LEASE_SELECT}
     WHERE l.tenant_id IS NOT NULL
       AND b.landlord_id = $1
     ORDER BY l.created_at DESC`,
    [landlordId]
  );
  return result.rows.map(mapLeaseRow);
}

/** Lists active tenant accounts that can be assigned to a lease. */
export async function findAllTenants(landlordId: string): Promise<TenantOptionRecord[]> {
  const result = await pool.query<TenantRow>(
    `SELECT id, full_name, email, phone
     FROM users t
     WHERE t.role = 'tenant'
       AND t.is_active = true
       AND (
         t.landlord_id = $1
         OR EXISTS (
           SELECT 1
           FROM leases l
           JOIN units u ON u.id = l.unit_id
           JOIN buildings b ON b.id = u.building_id
           WHERE l.tenant_id = t.id
             AND b.landlord_id = $1
         )
         OR EXISTS (
           SELECT 1
           FROM rental_requests rr
           JOIN units u ON u.id = rr.unit_id
           JOIN buildings b ON b.id = u.building_id
           WHERE rr.tenant_id = t.id
             AND rr.status IN ('pending', 'accepted', 'approved')
             AND b.landlord_id = $1
         )
       )
     ORDER BY full_name ASC`
    ,
    [landlordId]
  );
  return result.rows.map((r) => ({
    id: r.id,
    fullName: r.full_name,
    email: r.email,
    phone: r.phone,
  }));
}

/** Checks if the referenced unit exists and is not soft-deleted. */
export async function unitExists(
  landlordId: string,
  unitId: string,
  buildingId: string
): Promise<boolean> {
  const res = await pool.query<{ id: string }>(
    `SELECT u.id
     FROM units u
     JOIN buildings b ON b.id = u.building_id
     WHERE u.id = $1
       AND u.building_id = $3
       AND u.is_deleted = false
       AND b.is_deleted = false
       AND b.landlord_id = $2
     LIMIT 1`,
    [unitId, landlordId, buildingId]
  );
  return res.rows.length > 0;
}

/** Checks if the referenced tenant exists and has role `tenant`. */
export async function tenantExists(
  landlordId: string,
  tenantId: string
): Promise<boolean> {
  const res = await pool.query<{ id: string }>(
    `SELECT t.id
     FROM users t
     WHERE t.id = $1
       AND t.role = 'tenant'
       AND t.is_active = true
       AND (
         t.landlord_id = $2
         OR EXISTS (
           SELECT 1
           FROM leases l
           JOIN units u ON u.id = l.unit_id
           JOIN buildings b ON b.id = u.building_id
           WHERE l.tenant_id = t.id
             AND b.landlord_id = $2
         )
         OR EXISTS (
           SELECT 1
           FROM rental_requests rr
           JOIN units u ON u.id = rr.unit_id
           JOIN buildings b ON b.id = u.building_id
           WHERE rr.tenant_id = t.id
             AND rr.status IN ('pending', 'accepted', 'approved')
             AND b.landlord_id = $2
         )
       )
     LIMIT 1`,
    [tenantId, landlordId]
  );
  return res.rows.length > 0;
}

/** Finds any active lease on `unitId` whose inclusive date range overlaps `[startDate, endDate]`. */
export async function findOverlappingActiveLease(
  landlordId: string,
  unitId: string,
  startDate: string,
  endDate: string
): Promise<LeaseOverlapInfo | null> {
  const res = await pool.query<{ id: string; end_date: Date | string }>(
    `SELECT l.id, l.end_date
     FROM leases l
     JOIN units u ON u.id = l.unit_id
     JOIN buildings b ON b.id = u.building_id
     WHERE l.unit_id = $1
       AND b.landlord_id = $4
       AND l.status = 'active'
       AND daterange(l.start_date, l.end_date, '[]') && daterange($2::date, $3::date, '[]')
     ORDER BY l.end_date DESC
     LIMIT 1`,
    [unitId, startDate, endDate, landlordId]
  );

  const conflict = res.rows[0];
  if (!conflict) return null;

  // Suggest the day immediately following the latest overlapping active lease end date.
  const maxEndRes = await pool.query<{ max_end: Date | string }>(
    `SELECT MAX(l.end_date) AS max_end
     FROM leases l
     JOIN units u ON u.id = l.unit_id
     JOIN buildings b ON b.id = u.building_id
     WHERE l.unit_id = $1
       AND b.landlord_id = $2
       AND l.status = 'active'`,
    [unitId, landlordId]
  );
  const existingEnd = toIsoDate(maxEndRes.rows[0]?.max_end ?? conflict.end_date);

  return {
    conflictingLeaseId: conflict.id,
    existingEndDate: existingEnd,
    suggestedStartDate: addOneDay(existingEnd),
  };
}

/** Units that cannot be leased for the requested dates, with the reason in the message. */
export class BuildingUnavailableError extends Error {
  public readonly units: string[];

  constructor(units: string[]) {
    super(
      `These units are not available for those dates: ${units.join(', ')}. The whole building can be leased only when every unit is free.`
    );
    this.name = 'BuildingUnavailableError';
    this.units = units;
  }
}

interface NewLeaseRow {
  unitId: string;
  tenantId: string;
  startDate: string;
  endDate: string;
  monthlyRent: number;
  deposit: number;
  paymentDueDay: number;
  rules: string;
  documentUrl?: string | null | undefined;
  documentName?: string | null | undefined;
  renewedFromId?: string | undefined;
}

/**
 * Saves one lease that waits for the tenant's answer and holds its unit for them.
 * If the tenant asked for this unit, their request is approved with it.
 * Runs inside the caller's transaction.
 */
async function insertLeaseRow(client: PoolClient, lease: NewLeaseRow): Promise<string> {
  const result = await client.query<{ id: string }>(
    `INSERT INTO leases (
       unit_id, tenant_id, start_date, end_date, monthly_rent, deposit,
       payment_due_day, status, rules, document_url, document_name, renewed_from_id,
       awaiting_tenant
     )
     VALUES ($1, $2, $3::date, $4::date, $5, $6, $7, 'active', $8, $9, $10, $11, TRUE)
     RETURNING id`,
    [
      lease.unitId,
      lease.tenantId,
      lease.startDate,
      lease.endDate,
      lease.monthlyRent,
      lease.deposit,
      lease.paymentDueDay,
      lease.rules,
      lease.documentUrl ?? null,
      lease.documentName ?? null,
      lease.renewedFromId ?? null,
    ]
  );
  const leaseId = result.rows[0]?.id;
  if (!leaseId) throw new Error('Failed to create lease');

  await client.query(
    `UPDATE units SET status = 'occupied', updated_at = NOW() WHERE id = $1`,
    [lease.unitId]
  );
  await client.query(
    `UPDATE rental_requests
     SET status = 'approved', lease_id = $3, reviewed_at = NOW(), updated_at = NOW()
     WHERE unit_id = $1 AND tenant_id = $2 AND status = 'pending'`,
    [lease.unitId, lease.tenantId, leaseId]
  );
  return leaseId;
}

/** Marks a unit vacant again when no active lease holds it. */
async function freeUnitIfUnleased(client: PoolClient, unitId: string): Promise<void> {
  await client.query(
    `UPDATE units u
     SET status = 'vacant', updated_at = NOW()
     WHERE u.id = $1
       AND u.status = 'occupied'
       AND NOT EXISTS (
         SELECT 1 FROM leases l WHERE l.unit_id = u.id AND l.status = 'active'
       )`,
    [unitId]
  );
}

async function loadLeases(client: PoolClient, ids: string[]): Promise<LeaseRecord[]> {
  const result = await client.query<LeaseQueryRow>(
    `${LEASE_SELECT} WHERE l.id = ANY($1::uuid[]) ORDER BY u.floor, u.unit_number`,
    [ids]
  );
  return result.rows.map(mapLeaseRow);
}

/** Creates a lease for one unit and one tenant, optionally from the tenant's request. */
export async function insertLease(
  landlordId: string,
  dto: CreateLeaseDto
): Promise<LeaseRecord> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const unitRes = await client.query<{ status: string }>(
      `SELECT u.status::text AS status
       FROM units u
       JOIN buildings b ON b.id = u.building_id
       WHERE u.id = $1
         AND b.id = $3
         AND u.is_deleted = false
         AND b.is_deleted = false
         AND b.landlord_id = $2
       FOR UPDATE OF u`,
      [dto.unitId, landlordId, dto.buildingId]
    );
    const unit = unitRes.rows[0];
    if (!unit) {
      throw new AppError('Selected unit was not found', 404);
    }

    let document = { documentUrl: dto.documentUrl, documentName: dto.documentName };
    if (dto.rentalRequestId) {
      const requestRes = await client.query<{
        unit_id: string;
        tenant_id: string;
        status: string;
        document_url: string | null;
        document_name: string | null;
        is_held: boolean;
      }>(
        `SELECT rr.unit_id, rr.tenant_id, rr.status, rr.document_url, rr.document_name,
                EXISTS (
                  SELECT 1 FROM leases l
                  WHERE l.unit_id = u.id AND l.status = 'active' AND l.awaiting_tenant
                ) AS is_held
         FROM rental_requests rr
         JOIN units u ON u.id = rr.unit_id
         JOIN buildings b ON b.id = u.building_id
         WHERE rr.id = $1 AND b.landlord_id = $2
         FOR UPDATE OF rr`,
        [dto.rentalRequestId, landlordId]
      );
      const request = requestRes.rows[0];
      if (!request) {
        throw new AppError('Rental request was not found', 404);
      }
      if (request.status !== 'pending') {
        throw new AppError('Rental request is no longer pending', 409);
      }
      if (request.unit_id !== dto.unitId || request.tenant_id !== dto.tenantId) {
        throw new AppError('Rental request does not match the selected tenant and unit', 400);
      }
      if (request.is_held) {
        throw new AppError(
          'Another tenant is still deciding on a lease for this unit. Wait for their answer or withdraw that lease first',
          409
        );
      }
      if (unit.status !== 'vacant') {
        throw new AppError(
          unit.status === 'under_maintenance'
            ? 'This unit is under maintenance. Mark it vacant before accepting the request'
            : 'This unit is no longer available for rent',
          409
        );
      }
      // Keep the contract the tenant saw when they asked, unless a new one was uploaded.
      if (!document.documentUrl) {
        document = {
          documentUrl: request.document_url,
          documentName: request.document_name,
        };
      }
    }

    const leaseId = await insertLeaseRow(client, { ...dto, ...document });

    const [lease] = await loadLeases(client, [leaseId]);
    if (!lease) throw new Error('Failed to load created lease');
    await client.query('COMMIT');
    return lease;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/** Leases every unit of a building to one tenant. Either all units are leased or none. */
export async function insertBuildingLeases(
  landlordId: string,
  dto: CreateBuildingLeasesDto
): Promise<LeaseRecord[]> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Lock in a fixed order so two landlords' actions cannot deadlock each other.
    const unitsRes = await client.query<{
      id: string;
      unit_number: string;
      monthly_rent: string;
      is_free: boolean;
    }>(
      `SELECT u.id, u.unit_number, u.monthly_rent,
              (u.status = 'vacant' AND NOT EXISTS (
                SELECT 1 FROM leases l
                WHERE l.unit_id = u.id
                  AND l.status = 'active'
                  AND daterange(l.start_date, l.end_date, '[]') && daterange($3::date, $4::date, '[]')
              )) AS is_free
       FROM units u
       JOIN buildings b ON b.id = u.building_id
       WHERE b.id = $1 AND b.landlord_id = $2
         AND b.is_deleted = false AND u.is_deleted = false
       ORDER BY u.id
       FOR UPDATE OF u`,
      [dto.buildingId, landlordId, dto.startDate, dto.endDate]
    );
    const units = unitsRes.rows;
    if (units.length === 0) {
      throw new AppError('This building has no units to lease', 404);
    }
    const blocked = units.filter((unit) => !unit.is_free);
    if (blocked.length > 0) {
      throw new BuildingUnavailableError(
        blocked.map((unit) => unit.unit_number).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
      );
    }

    const leaseIds: string[] = [];
    for (const unit of units) {
      const monthlyRent = Number(unit.monthly_rent);
      leaseIds.push(
        await insertLeaseRow(client, {
          unitId: unit.id,
          tenantId: dto.tenantId,
          startDate: dto.startDate,
          endDate: dto.endDate,
          monthlyRent,
          deposit: Number((monthlyRent * dto.depositMonths).toFixed(2)),
          paymentDueDay: dto.paymentDueDay,
          rules: dto.rules,
          documentUrl: dto.documentUrl,
          documentName: dto.documentName,
        })
      );
    }
    const leases = await loadLeases(client, leaseIds);
    await client.query('COMMIT');
    return leases;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/** Ends an active lease now, or withdraws one the tenant has not answered, and marks the unit vacant if no other active lease remains. */
export async function terminateLeaseById(
  landlordId: string,
  id: string
): Promise<LeaseRecord | null> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const updateRes = await client.query<{ id: string; unit_id: string }>(
      `UPDATE leases AS target
       SET status = 'terminated',
           ended_at = NOW(),
           updated_at = NOW()
       WHERE target.id = $1
         AND target.status = 'active'
         AND EXISTS (
           SELECT 1
           FROM units u
           JOIN buildings b ON b.id = u.building_id
           WHERE u.id = target.unit_id AND b.landlord_id = $2
         )
       RETURNING target.id, target.unit_id`,
      [id, landlordId]
    );

    const terminated = updateRes.rows[0];
    if (!terminated) {
      await client.query('ROLLBACK');
      return null;
    }

    // Bills that were prepared for after the lease ended are not owed.
    await client.query(
      `DELETE FROM rent_records rr
       WHERE rr.lease_id = $1
         AND rr.due_date > CURRENT_DATE
         AND rr.amount_paid = 0
         AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.rent_record_id = rr.id)`,
      [terminated.id]
    );

    await freeUnitIfUnleased(client, terminated.unit_id);

    const leases = await loadLeases(client, [terminated.id]);
    await client.query('COMMIT');
    return leases[0] ?? null;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * The tenant accepts and signs a lease. Other tenants who were waiting for the same
 * unit are declined now, not earlier, because the tenant could still have said no.
 */
export async function acceptLeaseByTenant(
  leaseId: string,
  tenantId: string,
  signature: string
): Promise<{ lease: LeaseRecord; declinedRequestIds: string[] } | null> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const accepted = await client.query<{ unit_id: string }>(
      `UPDATE leases
       SET tenant_accepted = TRUE,
           tenant_signature = $1,
           tenant_signed_at = NOW(),
           awaiting_tenant = FALSE,
           updated_at = NOW()
       WHERE id = $2 AND tenant_id = $3 AND status = 'active'
         AND end_date >= CURRENT_DATE AND tenant_accepted = FALSE
       RETURNING unit_id`,
      [signature, leaseId, tenantId]
    );
    const unitId = accepted.rows[0]?.unit_id;
    if (!unitId) {
      await client.query('ROLLBACK');
      return null;
    }

    const declined = await client.query<{ id: string }>(
      `UPDATE rental_requests
       SET status = 'rejected', reviewed_at = NOW(), updated_at = NOW()
       WHERE unit_id = $1 AND status = 'pending'
       RETURNING id`,
      [unitId]
    );
    const [lease] = await loadLeases(client, [leaseId]);
    if (!lease) throw new Error('Failed to load accepted lease');
    await client.query('COMMIT');
    return { lease, declinedRequestIds: declined.rows.map((row) => row.id) };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/** The tenant denies a lease that waits for their answer, which frees the unit. */
export async function denyLeaseByTenant(
  leaseId: string,
  tenantId: string,
  reason: string | null
): Promise<LeaseRecord | null> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const denied = await client.query<{ unit_id: string }>(
      `UPDATE leases
       SET status = 'terminated',
           awaiting_tenant = FALSE,
           declined_at = NOW(),
           decline_reason = $3,
           ended_at = NOW(),
           updated_at = NOW()
       WHERE id = $1 AND tenant_id = $2 AND status = 'active' AND awaiting_tenant
       RETURNING unit_id`,
      [leaseId, tenantId, reason]
    );
    const unitId = denied.rows[0]?.unit_id;
    if (!unitId) {
      await client.query('ROLLBACK');
      return null;
    }
    await freeUnitIfUnleased(client, unitId);

    const [lease] = await loadLeases(client, [leaseId]);
    await client.query('COMMIT');
    return lease ?? null;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Renews a lease by adding a new one after it for the same tenant and unit.
 * The current lease, its signature and its bills stay as they are.
 */
export async function renewLeaseById(
  landlordId: string,
  id: string,
  dto: RenewLeaseDto
): Promise<LeaseRecord | null> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const currentRes = await client.query<{
      unit_id: string;
      tenant_id: string;
      end_date: Date | string;
      document_url: string | null;
      document_name: string | null;
    }>(
      `SELECT l.unit_id, l.tenant_id, l.end_date, l.document_url, l.document_name
       FROM leases l
       JOIN units u ON u.id = l.unit_id
       JOIN buildings b ON b.id = u.building_id
       WHERE l.id = $1 AND b.landlord_id = $2
         AND l.status = 'active' AND l.tenant_id IS NOT NULL
         AND l.awaiting_tenant = FALSE
         AND u.is_deleted = false AND b.is_deleted = false
       FOR UPDATE OF u, l`,
      [id, landlordId]
    );
    const current = currentRes.rows[0];
    if (!current) {
      await client.query('ROLLBACK');
      return null;
    }

    const leaseId = await insertLeaseRow(client, {
      unitId: current.unit_id,
      tenantId: current.tenant_id,
      startDate: dto.startDate,
      endDate: dto.endDate,
      monthlyRent: dto.monthlyRent,
      deposit: dto.deposit,
      paymentDueDay: dto.paymentDueDay,
      rules: dto.rules,
      documentUrl: current.document_url,
      documentName: current.document_name,
      renewedFromId: id,
    });

    const leases = await loadLeases(client, [leaseId]);
    await client.query('COMMIT');
    return leases[0] ?? null;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
