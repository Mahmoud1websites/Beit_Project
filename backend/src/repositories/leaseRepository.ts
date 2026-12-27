import { pool } from '../config/db.js';
import type {
  CreateLeaseDto,
  LeaseOverlapInfo,
  LeaseRecord,
  LeaseStatus,
  RenewLeaseDto,
  TenantOptionRecord,
} from '../types/lease.js';
import { AppError } from '../utils/AppError.js';

interface LeaseQueryRow {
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
function mapLeaseRow(row: LeaseQueryRow): LeaseRecord {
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

const LEASE_SELECT = `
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
         l.created_at,
         l.updated_at
  FROM leases l
  JOIN units u ON u.id = l.unit_id
  JOIN buildings b ON b.id = u.building_id
  LEFT JOIN users t ON t.id = l.tenant_id
`;

/** Lists leases across this landlord's non-deleted units and buildings, newest first. */
export async function findAllLeases(landlordId: string): Promise<LeaseRecord[]> {
  const result = await pool.query<LeaseQueryRow>(
    `${LEASE_SELECT}
     WHERE u.is_deleted = false
       AND b.is_deleted = false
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
             AND rr.status IN ('pending', 'accepted')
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
             AND rr.status IN ('pending', 'accepted')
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

/** Inserts a lease inside a transaction and marks the unit occupied if the lease is active now. */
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
         AND u.is_deleted = false
         AND b.is_deleted = false
         AND b.landlord_id = $2
       FOR UPDATE OF u`,
      [dto.unitId, landlordId]
    );
    const unit = unitRes.rows[0];
    if (!unit) {
      throw new AppError('Selected unit was not found', 404);
    }

    if (dto.rentalRequestId) {
      const requestRes = await client.query<{
        unit_id: string;
        tenant_id: string;
        status: string;
      }>(
        `SELECT rr.unit_id, rr.tenant_id, rr.status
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
      if (unit.status !== 'vacant') {
        throw new AppError('This unit is no longer available for rent', 409);
      }
    }

    const insertRes = await client.query<{ id: string }>(
      `INSERT INTO leases (
         unit_id,
         tenant_id,
         start_date,
         end_date,
         monthly_rent,
         deposit,
         payment_due_day,
         status,
         rules,
         document_url,
         document_name
       )
       SELECT $1, $2, $3::date, $4::date, $5, $6, $7, 'active', $8, $9, $10
       WHERE EXISTS (
         SELECT 1
         FROM units u
         JOIN buildings b ON b.id = u.building_id
         WHERE u.id = $1
           AND u.is_deleted = false
           AND b.is_deleted = false
           AND b.landlord_id = $11
           AND b.id = $12
       )
       RETURNING id`,
      [
        dto.unitId,
        dto.tenantId,
        dto.startDate,
        dto.endDate,
        dto.monthlyRent,
        dto.deposit,
        dto.paymentDueDay,
        dto.rules,
        dto.documentUrl ?? null,
        dto.documentName ?? null,
        landlordId,
        dto.buildingId,
      ]
    );

    const leaseId = insertRes.rows[0]?.id;
    if (!leaseId) {
      throw new Error('Failed to create lease');
    }

    // Mark unit as occupied when the created lease is active.
    if (dto.tenantId) {
      await client.query(
        `UPDATE units
         SET status = 'occupied',
             updated_at = NOW()
         WHERE id = $1
           AND is_deleted = false
           AND EXISTS (
             SELECT 1
             FROM buildings b
             WHERE b.id = units.building_id AND b.landlord_id = $2
           )`,
        [dto.unitId, landlordId]
      );
    }

    if (dto.rentalRequestId) {
      await client.query(
        `UPDATE rental_requests
         SET status = 'accepted',
             updated_at = NOW()
         WHERE id = $1 AND status = 'pending'`,
        [dto.rentalRequestId]
      );
    }

    await client.query(
      `UPDATE rental_requests
       SET status = 'rejected',
           updated_at = NOW()
       WHERE unit_id = $1
         AND status = 'pending'
         AND ($2::uuid IS NULL OR id <> $2::uuid)`,
      [dto.unitId, dto.rentalRequestId ?? null]
    );

    const fullRes = await client.query<LeaseQueryRow>(
      `${LEASE_SELECT} WHERE l.id = $1 AND b.landlord_id = $2`,
      [leaseId, landlordId]
    );

    await client.query('COMMIT');
    const row = fullRes.rows[0];
    if (!row) {
      throw new Error('Failed to fetch created lease');
    }
    return mapLeaseRow(row);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/** Terminates an active lease and marks the unit vacant if no other active lease remains. */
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

    const remainingActive = await client.query<{ cnt: number }>(
      `SELECT COUNT(*)::int AS cnt
       FROM leases
       WHERE unit_id = $1 AND status = 'active'`,
      [terminated.unit_id]
    );

    if ((remainingActive.rows[0]?.cnt ?? 0) === 0) {
      await client.query(
        `UPDATE units
         SET status = 'vacant',
             updated_at = NOW()
         WHERE id = $1
           AND is_deleted = false
           AND EXISTS (
             SELECT 1
             FROM buildings b
             WHERE b.id = units.building_id AND b.landlord_id = $2
           )`,
        [terminated.unit_id, landlordId]
      );
    }

    const fullRes = await client.query<LeaseQueryRow>(
      `${LEASE_SELECT} WHERE l.id = $1 AND b.landlord_id = $2`,
      [terminated.id, landlordId]
    );

    await client.query('COMMIT');
    const row = fullRes.rows[0];
    return row ? mapLeaseRow(row) : null;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/** Renews an active lease by updating it in place for the same tenant and unit. */
export async function renewLeaseById(
  landlordId: string,
  id: string,
  dto: RenewLeaseDto
): Promise<LeaseRecord | null> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const overlapRes = await client.query<{ id: string }>(
      `SELECT l.id
       FROM leases l
       JOIN units u ON u.id = l.unit_id
       JOIN buildings b ON b.id = u.building_id
       WHERE l.id <> $1
         AND l.unit_id = (SELECT unit_id FROM leases WHERE id = $1)
         AND b.landlord_id = $2
         AND l.status = 'active'
         AND daterange(l.start_date, l.end_date, '[]')
           && daterange($3::date, $4::date, '[]')
       LIMIT 1`,
      [id, landlordId, dto.startDate, dto.endDate]
    );
    if (overlapRes.rows.length > 0) {
      throw new AppError(
        'Renewal dates overlap another active lease on this unit',
        409
      );
    }

    const updateRes = await client.query<{ id: string }>(
      `UPDATE leases AS target
       SET start_date = $2::date,
           end_date = $3::date,
           monthly_rent = $4,
           deposit = $5,
           payment_due_day = $6,
           rules = $7,
           status = 'active',
           updated_at = NOW()
       WHERE target.id = $1
         AND target.status = 'active'
         AND EXISTS (
           SELECT 1
           FROM units u
           JOIN buildings b ON b.id = u.building_id
           WHERE u.id = target.unit_id AND b.landlord_id = $8
         )
       RETURNING target.id`,
      [
        id,
        dto.startDate,
        dto.endDate,
        dto.monthlyRent,
        dto.deposit,
        dto.paymentDueDay,
        dto.rules,
        landlordId,
      ]
    );

    const renewedId = updateRes.rows[0]?.id;
    if (!renewedId) {
      await client.query('ROLLBACK');
      return null;
    }

    const fullRes = await client.query<LeaseQueryRow>(
      `${LEASE_SELECT} WHERE l.id = $1 AND b.landlord_id = $2`,
      [renewedId, landlordId]
    );

    await client.query('COMMIT');
    const row = fullRes.rows[0];
    return row ? mapLeaseRow(row) : null;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
