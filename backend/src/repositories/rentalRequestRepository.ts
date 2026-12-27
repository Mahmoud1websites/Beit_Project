import { pool } from '../config/db.js';
import type { LeaseRecord } from '../types/lease.js';
import type {
  CreateRentalRequestDto,
  LeaseAnswer,
  RentalRequestRecord,
  RentalRequestStatus,
} from '../types/rentalRequest.js';
import { LEASE_SELECT, mapLeaseRow, type LeaseQueryRow } from './leaseRepository.js';
import { findOfferedTerms } from './leaseTermsRepository.js';

interface RentalRequestRow {
  id: string;
  unit_id: string;
  unit_number: string;
  unit_type: string;
  floor: number;
  size_m2: string | null;
  bedrooms: number | null;
  building_id: string;
  building_name: string;
  building_city: string;
  building_address: string;
  landlord_id: string;
  landlord_name: string;
  tenant_id: string;
  tenant_name: string;
  tenant_email: string;
  tenant_phone: string | null;
  start_date: Date | string;
  end_date: Date | string;
  duration_months: number;
  monthly_rent: string | number;
  deposit: string | number;
  payment_due_day: number;
  rules: string;
  document_url: string | null;
  document_name: string | null;
  tenant_note: string | null;
  tenant_signature: string | null;
  status: RentalRequestStatus;
  lease_id: string | null;
  lease_answer: LeaseAnswer | null;
  unit_on_hold: boolean;
  reviewed_at: Date | string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

export class RentalUnitUnavailableError extends Error {
  constructor(message = 'This apartment is no longer vacant for renting') {
    super(message);
    this.name = 'RentalUnitUnavailableError';
  }
}

export class DuplicateRentalRequestError extends Error {
  constructor() {
    super('You already have a pending rental request for this apartment');
    this.name = 'DuplicateRentalRequestError';
  }
}

export class RentalRequestNotFoundError extends Error {
  constructor() {
    super('Rental request not found');
    this.name = 'RentalRequestNotFoundError';
  }
}

export class RentalRequestStateError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RentalRequestStateError';
  }
}

function toIsoDate(val: Date | string): string {
  if (val instanceof Date) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return String(val).slice(0, 10);
}

function toIsoTimestampOrNull(val: Date | string | null): string | null {
  if (!val) return null;
  return val instanceof Date ? val.toISOString() : String(val);
}

/** Computes an end date `durationMonths` after `startDate` minus 1 day (matching lease convention). */
function computeEndDateFromMonths(startDate: string, durationMonths: number): string {
  const parts = startDate.split('-').map(Number);
  const year = parts[0] ?? 2026;
  const month = (parts[1] ?? 1) - 1;
  const day = parts[2] ?? 1;
  const dt = new Date(Date.UTC(year, month + durationMonths, day - 1));
  return dt.toISOString().slice(0, 10);
}

function mapRentalRequestRow(row: RentalRequestRow): RentalRequestRecord {
  return {
    id: row.id,
    unitId: row.unit_id,
    unitNumber: row.unit_number,
    unitType: row.unit_type,
    floor: row.floor,
    sizeM2: row.size_m2 !== null ? Number(row.size_m2) : null,
    bedrooms: row.bedrooms,
    buildingId: row.building_id,
    buildingName: row.building_name,
    buildingCity: row.building_city,
    buildingAddress: row.building_address,
    landlordId: row.landlord_id,
    landlordName: row.landlord_name,
    tenantId: row.tenant_id,
    tenantName: row.tenant_name,
    tenantEmail: row.tenant_email,
    tenantPhone: row.tenant_phone,
    startDate: toIsoDate(row.start_date),
    endDate: toIsoDate(row.end_date),
    durationMonths: Number(row.duration_months),
    monthlyRent: Number(row.monthly_rent),
    deposit: Number(row.deposit),
    paymentDueDay: row.payment_due_day,
    rules: row.rules ?? '',
    documentUrl: row.document_url,
    documentName: row.document_name,
    tenantNote: row.tenant_note,
    tenantSignature: row.tenant_signature,
    status: row.status,
    leaseId: row.lease_id,
    leaseAnswer: row.lease_answer,
    unitOnHold: row.unit_on_hold,
    reviewedAt: toIsoTimestampOrNull(row.reviewed_at),
    createdAt: toIsoTimestampOrNull(row.created_at) ?? '',
    updatedAt: toIsoTimestampOrNull(row.updated_at) ?? '',
  };
}

const RENTAL_REQUEST_SELECT = `
  SELECT rr.id,
         rr.unit_id,
         u.unit_number,
         u.unit_type,
         u.floor,
         u.size_m2,
         u.bedrooms,
         b.id AS building_id,
         b.name AS building_name,
         b.city AS building_city,
         b.address AS building_address,
         b.landlord_id,
         ll.full_name AS landlord_name,
         rr.tenant_id,
         t.full_name AS tenant_name,
         t.email AS tenant_email,
         t.phone AS tenant_phone,
         rr.start_date,
         rr.end_date,
         rr.duration_months,
         rr.monthly_rent,
         rr.deposit,
         rr.payment_due_day,
         rr.rules,
         rr.document_url,
         rr.document_name,
         rr.tenant_note,
         rr.tenant_signature,
         rr.status,
         rr.lease_id,
         CASE
           WHEN l.id IS NULL THEN NULL
           WHEN l.declined_at IS NOT NULL THEN 'denied'
           WHEN l.awaiting_tenant AND l.status = 'active' THEN 'waiting'
           WHEN l.awaiting_tenant THEN 'withdrawn'
           ELSE 'accepted'
         END AS lease_answer,
         EXISTS (
           SELECT 1 FROM leases held
           WHERE held.unit_id = rr.unit_id AND held.status = 'active' AND held.awaiting_tenant
         ) AS unit_on_hold,
         rr.reviewed_at,
         rr.created_at,
         rr.updated_at
  FROM rental_requests rr
  JOIN units u ON u.id = rr.unit_id
  JOIN buildings b ON b.id = u.building_id
  JOIN users ll ON ll.id = b.landlord_id
  JOIN users t ON t.id = rr.tenant_id
  LEFT JOIN leases l ON l.id = rr.lease_id
`;

/** Lists all rental requests for the Landlord Portal (pending first, then newest). */
export async function findAllRentalRequests(
  landlordId: string
): Promise<RentalRequestRecord[]> {
  const res = await pool.query<RentalRequestRow>(
    `${RENTAL_REQUEST_SELECT}
     WHERE b.landlord_id = $1
     ORDER BY (rr.status = 'pending') DESC, rr.created_at DESC`,
    [landlordId]
  );
  return res.rows.map(mapRentalRequestRow);
}

/** Lists rental requests submitted by a specific tenant. */
export async function findRentalRequestsByTenant(
  tenantId: string
): Promise<RentalRequestRecord[]> {
  const res = await pool.query<RentalRequestRow>(
    `${RENTAL_REQUEST_SELECT}
     WHERE rr.tenant_id = $1
     ORDER BY rr.created_at DESC`,
    [tenantId]
  );
  return res.rows.map(mapRentalRequestRow);
}

/** Lists active & past leases belonging to a specific tenant. */
export async function findLeasesByTenant(
  tenantId: string
): Promise<LeaseRecord[]> {
  const res = await pool.query<LeaseQueryRow>(
    `${LEASE_SELECT}
     WHERE l.tenant_id = $1
     ORDER BY (l.status = 'active' AND l.awaiting_tenant) DESC,
              (l.status = 'active') DESC, l.created_at DESC`,
    [tenantId]
  );
  return res.rows.map(mapLeaseRow);
}

/** Creates a tenant rental request for a vacant unit and notifies the landlord. */
export async function insertRentalRequest(
  dto: CreateRentalRequestDto
): Promise<RentalRequestRecord> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const unitRes = await client.query<{
      id: string;
      status: string;
      monthly_rent: string;
      unit_number: string;
      building_name: string;
      landlord_id: string;
    }>(
      `SELECT u.id,
              u.status,
              u.monthly_rent,
              u.unit_number,
              b.name AS building_name,
              b.landlord_id
       FROM units u
       JOIN buildings b ON b.id = u.building_id
       WHERE u.id = $1 AND u.is_deleted = false AND b.is_deleted = false
       FOR UPDATE OF u`,
      [dto.unitId]
    );

    const unit = unitRes.rows[0];
    if (!unit) {
      throw new RentalUnitUnavailableError('Apartment not found');
    }
    if (unit.status !== 'vacant') {
      throw new RentalUnitUnavailableError(
        'This apartment is currently not vacant'
      );
    }

    const dupRes = await client.query<{ id: string }>(
      `SELECT id
       FROM rental_requests
       WHERE unit_id = $1 AND tenant_id = $2 AND status = 'pending'
       LIMIT 1`,
      [dto.unitId, dto.tenantId]
    );
    if (dupRes.rows.length > 0) {
      throw new DuplicateRentalRequestError();
    }

    const monthlyRent = Number(unit.monthly_rent);
    // The landlord decides the lease length: it comes from their offered terms.
    const { durationMonths, deposit, paymentDueDay, rules, documentUrl, documentName } =
      await findOfferedTerms(client, dto.unitId);

    const endDate = computeEndDateFromMonths(dto.startDate, durationMonths);

    const insertRes = await client.query<{ id: string }>(
      `INSERT INTO rental_requests (
         unit_id,
         tenant_id,
         start_date,
         end_date,
         duration_months,
         monthly_rent,
         deposit,
         payment_due_day,
         rules,
         document_url,
         document_name,
         tenant_note,
         status
       )
       VALUES ($1, $2, $3::date, $4::date, $5, $6, $7, $8, $9, $10, $11, $12, 'pending')
       RETURNING id`,
      [
        dto.unitId,
        dto.tenantId,
        dto.startDate,
        endDate,
        durationMonths,
        monthlyRent,
        deposit,
        paymentDueDay,
        rules,
        documentUrl,
        documentName,
        dto.tenantNote ?? null,
      ]
    );

    const reqId = insertRes.rows[0]?.id;
    if (!reqId) {
      throw new Error('Failed to create rental request');
    }

    // Notify the building's landlord so they see the new rent application.
    await client.query(
      `INSERT INTO notifications (user_id, type, message)
       VALUES ($1, 'rental_request', $2)`,
      [
        unit.landlord_id,
        `New rental request for ${unit.building_name} · Unit ${unit.unit_number}. Open Rental Requests to accept it and set the lease.`,
      ]
    );

    const fullRes = await client.query<RentalRequestRow>(
      `${RENTAL_REQUEST_SELECT} WHERE rr.id = $1`,
      [reqId]
    );

    await client.query('COMMIT');
    const row = fullRes.rows[0];
    if (!row) throw new Error('Failed to load created rental request');
    return mapRentalRequestRow(row);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/** Landlord rejects a pending rental request. */
export async function rejectRentalRequestInDb(
  requestId: string,
  landlordId: string
): Promise<RentalRequestRecord> {
  const updateRes = await pool.query<{ id: string }>(
    `UPDATE rental_requests rr
     SET status = 'rejected',
         reviewed_at = NOW(),
         updated_at = NOW()
     FROM units u
     JOIN buildings b ON b.id = u.building_id
     WHERE rr.id = $1
       AND rr.unit_id = u.id
       AND b.landlord_id = $2
       AND rr.status = 'pending'
     RETURNING rr.id`,
    [requestId, landlordId]
  );

  if (updateRes.rows.length === 0) {
    const existsRes = await pool.query<{ status: string }>(
      `SELECT rr.status
       FROM rental_requests rr
       JOIN units u ON u.id = rr.unit_id
       JOIN buildings b ON b.id = u.building_id
       WHERE rr.id = $1 AND b.landlord_id = $2`,
      [requestId, landlordId]
    );
    if (existsRes.rows.length === 0) {
      throw new RentalRequestNotFoundError();
    }
    throw new RentalRequestStateError(
      `Cannot decline a request that is already ${existsRes.rows[0]?.status}`
    );
  }

  const fullRes = await pool.query<RentalRequestRow>(
    `${RENTAL_REQUEST_SELECT} WHERE rr.id = $1`,
    [requestId]
  );
  const row = fullRes.rows[0];
  if (!row) throw new RentalRequestNotFoundError();
  return mapRentalRequestRow(row);
}

/** Tenant cancels their own pending rental request. */
export async function cancelRentalRequestByTenant(
  requestId: string,
  tenantId: string
): Promise<RentalRequestRecord> {
  const updateRes = await pool.query<{ id: string }>(
    `UPDATE rental_requests
     SET status = 'cancelled',
         reviewed_at = NOW(),
         updated_at = NOW()
     WHERE id = $1 AND tenant_id = $2 AND status = 'pending'
     RETURNING id`,
    [requestId, tenantId]
  );

  if (updateRes.rows.length === 0) {
    const existsRes = await pool.query<{ status: string; tenant_id: string }>(
      `SELECT status, tenant_id FROM rental_requests WHERE id = $1`,
      [requestId]
    );
    const existing = existsRes.rows[0];
    if (!existing || existing.tenant_id !== tenantId) {
      throw new RentalRequestNotFoundError();
    }
    throw new RentalRequestStateError(
      `Cannot cancel a request that is already ${existing.status}`
    );
  }

  const fullRes = await pool.query<RentalRequestRow>(
    `${RENTAL_REQUEST_SELECT} WHERE rr.id = $1`,
    [requestId]
  );
  const row = fullRes.rows[0];
  if (!row) throw new RentalRequestNotFoundError();
  return mapRentalRequestRow(row);
}
