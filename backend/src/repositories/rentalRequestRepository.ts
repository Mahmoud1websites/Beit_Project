import { pool } from '../config/db.js';
import type { LeaseRecord } from '../types/lease.js';
import type {
  ApproveRentalRequestResult,
  CreateRentalRequestDto,
  RentalRequestRecord,
  RentalRequestStatus,
} from '../types/rentalRequest.js';

const DEFAULT_LEASE_RULES = [
  '1. Monthly rent is due on the agreed payment day each month without delay.',
  '2. Subletting or transferring the unit to third parties without written landlord approval is prohibited.',
  '3. Tenant must keep the unit clean, avoid structural alterations, and report maintenance issues promptly.',
].join('\n');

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
         rr.reviewed_at,
         rr.created_at,
         rr.updated_at
  FROM rental_requests rr
  JOIN units u ON u.id = rr.unit_id
  JOIN buildings b ON b.id = u.building_id
  JOIN users ll ON ll.id = b.landlord_id
  JOIN users t ON t.id = rr.tenant_id
`;

/** Lists all rental requests for the Landlord Portal (pending first, then newest). */
export async function findAllRentalRequests(
  landlordId: string
): Promise<RentalRequestRecord[]> {
  const res = await pool.query<RentalRequestRow>(
    `${RENTAL_REQUEST_SELECT}
     WHERE b.landlord_id = $1
       AND u.is_deleted = false
       AND b.is_deleted = false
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
     WHERE rr.tenant_id = $1 AND u.is_deleted = false AND b.is_deleted = false
     ORDER BY rr.created_at DESC`,
    [tenantId]
  );
  return res.rows.map(mapRentalRequestRow);
}

/** Lists active & past leases belonging to a specific tenant. */
export async function findLeasesByTenant(
  tenantId: string
): Promise<LeaseRecord[]> {
  const res = await pool.query(
    `SELECT l.id,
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
     JOIN users t ON t.id = l.tenant_id
     WHERE l.tenant_id = $1 AND u.is_deleted = false AND b.is_deleted = false
     ORDER BY (l.status = 'active') DESC, l.created_at DESC`,
    [tenantId]
  );

  return res.rows.map((row) => ({
    id: row.id as string,
    unitId: row.unit_id as string,
    unitNumber: row.unit_number as string,
    buildingId: row.building_id as string,
    buildingName: row.building_name as string,
    tenantId: row.tenant_id as string,
    tenantName: row.tenant_name as string,
    tenantEmail: row.tenant_email as string,
    startDate: toIsoDate(row.start_date as Date | string),
    endDate: toIsoDate(row.end_date as Date | string),
    monthlyRent: Number(row.monthly_rent),
    deposit: Number(row.deposit),
    paymentDueDay: Number(row.payment_due_day),
    status: row.status as LeaseRecord['status'],
    rules: (row.rules as string | null) ?? '',
    documentUrl: (row.document_url as string | null) ?? null,
    documentName: (row.document_name as string | null) ?? null,
    tenantAccepted: Boolean(row.tenant_accepted),
    tenantSignature: (row.tenant_signature as string | null) ?? null,
    tenantSignedAt: toIsoTimestampOrNull(
      (row.tenant_signed_at as Date | string | null) ?? null
    ),
    createdAt: toIsoTimestampOrNull(row.created_at as Date | string) ?? '',
    updatedAt: toIsoTimestampOrNull(row.updated_at as Date | string) ?? '',
  }));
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
      building_id: string;
      building_name: string;
      landlord_id: string;
    }>(
      `SELECT u.id,
              u.status,
              u.monthly_rent,
              u.unit_number,
              u.building_id,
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

    // Pull unit's latest lease terms/rules/PDF if present, falling back to building-level lease PDF.
    const tmplRes = await client.query<{
      deposit: string | null;
      payment_due_day: number | null;
      rules: string | null;
      document_url: string | null;
      document_name: string | null;
    }>(
      `SELECT deposit, payment_due_day, rules, document_url, document_name
       FROM leases
       WHERE unit_id = $1
       ORDER BY (status = 'active') DESC, (document_url IS NOT NULL) DESC, created_at DESC
       LIMIT 1`,
      [dto.unitId]
    );
    const tmpl = tmplRes.rows[0];

    let documentUrl = tmpl?.document_url ?? null;
    let documentName = tmpl?.document_name ?? null;
    if (!documentUrl) {
      const buildingDocRes = await client.query<{
        document_url: string;
        document_name: string | null;
      }>(
        `SELECT l.document_url, l.document_name
         FROM leases l
         JOIN units u ON u.id = l.unit_id
         WHERE u.building_id = $1
           AND u.is_deleted = false
           AND l.document_url IS NOT NULL
         ORDER BY (l.status = 'active') DESC, l.created_at DESC
         LIMIT 1`,
        [unit.building_id]
      );
      documentUrl = buildingDocRes.rows[0]?.document_url ?? null;
      documentName = buildingDocRes.rows[0]?.document_name ?? null;
    }

    const monthlyRent = Number(unit.monthly_rent);
    const deposit =
      tmpl?.deposit !== undefined && tmpl?.deposit !== null
        ? Number(tmpl.deposit)
        : Number((monthlyRent * 2).toFixed(2));
    const paymentDueDay = tmpl?.payment_due_day ?? 1;
    const rules =
      tmpl?.rules && tmpl.rules.trim().length > 0
        ? tmpl.rules.trim()
        : DEFAULT_LEASE_RULES;

    const endDate = computeEndDateFromMonths(dto.startDate, dto.durationMonths);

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
         tenant_signature,
         status
       )
       VALUES ($1, $2, $3::date, $4::date, $5, $6, $7, $8, $9, $10, $11, $12, $13, 'pending')
       RETURNING id`,
      [
        dto.unitId,
        dto.tenantId,
        dto.startDate,
        endDate,
        dto.durationMonths,
        monthlyRent,
        deposit,
        paymentDueDay,
        rules,
        documentUrl,
        documentName,
        dto.tenantNote ?? null,
        dto.tenantSignature ?? null,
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
        `New rental request for ${unit.building_name} · Unit ${unit.unit_number}. Open Leases or Dashboard to approve & rent.`,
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

/** Landlord clicks "Approve & Rent" on a pending tenant request -> creates active lease & marks unit occupied. */
export async function approveRentalRequestInDb(
  requestId: string,
  landlordId: string
): Promise<ApproveRentalRequestResult> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const reqRes = await client.query<{
      id: string;
      unit_id: string;
      tenant_id: string;
      start_date: Date | string;
      end_date: Date | string;
      monthly_rent: string | number;
      deposit: string | number;
      payment_due_day: number;
      rules: string;
      document_url: string | null;
      document_name: string | null;
      tenant_signature: string | null;
      status: RentalRequestStatus;
    }>(
      `SELECT rr.id, rr.unit_id, rr.tenant_id, rr.start_date, rr.end_date,
              rr.monthly_rent, rr.deposit, rr.payment_due_day, rr.rules,
              rr.document_url, rr.document_name, rr.tenant_signature, rr.status
       FROM rental_requests rr
       JOIN units u ON u.id = rr.unit_id
       JOIN buildings b ON b.id = u.building_id
       WHERE rr.id = $1 AND b.landlord_id = $2
       FOR UPDATE OF rr`,
      [requestId, landlordId]
    );

    const reqRow = reqRes.rows[0];
    if (!reqRow) {
      throw new RentalRequestNotFoundError();
    }
    if (reqRow.status !== 'pending') {
      throw new RentalRequestStateError(
        `Cannot approve a request that is already ${reqRow.status}`
      );
    }

    const startDate = toIsoDate(reqRow.start_date);
    const endDate = toIsoDate(reqRow.end_date);

    // Check for any overlapping active lease on the unit.
    const overlapRes = await client.query<{ id: string }>(
      `SELECT id
       FROM leases
       WHERE unit_id = $1
         AND status = 'active'
         AND daterange(start_date, end_date, '[]') && daterange($2::date, $3::date, '[]')
       LIMIT 1`,
      [reqRow.unit_id, startDate, endDate]
    );
    if (overlapRes.rows.length > 0) {
      throw new RentalRequestStateError(
        'This unit already has an active lease covering those dates'
      );
    }

    const hasSignature = Boolean(
      reqRow.tenant_signature && reqRow.tenant_signature.trim().length > 0
    );

    const leaseInsert = await client.query<{ id: string }>(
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
         document_name,
         tenant_accepted,
         tenant_signature,
         tenant_signed_at
       )
       VALUES ($1, $2, $3::date, $4::date, $5, $6, $7, 'active', $8, $9, $10, $11, $12, $13)
       RETURNING id`,
      [
        reqRow.unit_id,
        reqRow.tenant_id,
        startDate,
        endDate,
        Number(reqRow.monthly_rent),
        Number(reqRow.deposit),
        reqRow.payment_due_day,
        reqRow.rules,
        reqRow.document_url,
        reqRow.document_name,
        hasSignature,
        hasSignature ? reqRow.tenant_signature : null,
        hasSignature ? new Date().toISOString() : null,
      ]
    );

    const leaseId = leaseInsert.rows[0]?.id;
    if (!leaseId) {
      throw new Error('Failed to create lease from rental request');
    }

    await client.query(
      `UPDATE units
       SET status = 'occupied',
           updated_at = NOW()
       WHERE id = $1 AND is_deleted = false`,
      [reqRow.unit_id]
    );

    await client.query(
      `UPDATE rental_requests
       SET status = 'approved',
           lease_id = $1,
           reviewed_at = NOW(),
           updated_at = NOW()
       WHERE id = $2`,
      [leaseId, requestId]
    );

    // Reject any other competing pending requests for the same apartment.
    await client.query(
      `UPDATE rental_requests
       SET status = 'rejected',
           reviewed_at = NOW(),
           updated_at = NOW()
       WHERE unit_id = $1 AND id <> $2 AND status = 'pending'`,
      [reqRow.unit_id, requestId]
    );

    // Notify the tenant that their rental was approved by the landlord.
    await client.query(
      `INSERT INTO notifications (user_id, type, message)
       VALUES ($1, 'rental_approved', 'Your apartment rental request was approved and your lease is now active.')`,
      [reqRow.tenant_id]
    );

    const fullReqRes = await client.query<RentalRequestRow>(
      `${RENTAL_REQUEST_SELECT} WHERE rr.id = $1`,
      [requestId]
    );
    const fullLeaseRes = await client.query(
      `SELECT l.id,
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
       WHERE l.id = $1`,
      [leaseId]
    );

    await client.query('COMMIT');

    const mappedRequest = fullReqRes.rows[0]
      ? mapRentalRequestRow(fullReqRes.rows[0])
      : null;
    const leaseRow = fullLeaseRes.rows[0];
    if (!mappedRequest || !leaseRow) {
      throw new Error('Failed to load approved lease details');
    }

    const lease: LeaseRecord = {
      id: leaseRow.id as string,
      unitId: leaseRow.unit_id as string,
      unitNumber: leaseRow.unit_number as string,
      buildingId: leaseRow.building_id as string,
      buildingName: leaseRow.building_name as string,
      tenantId: leaseRow.tenant_id as string,
      tenantName: leaseRow.tenant_name as string,
      tenantEmail: leaseRow.tenant_email as string,
      startDate: toIsoDate(leaseRow.start_date as Date | string),
      endDate: toIsoDate(leaseRow.end_date as Date | string),
      monthlyRent: Number(leaseRow.monthly_rent),
      deposit: Number(leaseRow.deposit),
      paymentDueDay: Number(leaseRow.payment_due_day),
      status: leaseRow.status as LeaseRecord['status'],
      rules: (leaseRow.rules as string | null) ?? '',
      documentUrl: (leaseRow.document_url as string | null) ?? null,
      documentName: (leaseRow.document_name as string | null) ?? null,
      tenantAccepted: Boolean(leaseRow.tenant_accepted),
      tenantSignature: (leaseRow.tenant_signature as string | null) ?? null,
      tenantSignedAt: toIsoTimestampOrNull(
        (leaseRow.tenant_signed_at as Date | string | null) ?? null
      ),
      createdAt:
        toIsoTimestampOrNull(leaseRow.created_at as Date | string) ?? '',
      updatedAt:
        toIsoTimestampOrNull(leaseRow.updated_at as Date | string) ?? '',
    };

    return { request: mappedRequest, lease };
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

/** Allows an authenticated tenant to accept & digitally sign their lease. */
export async function signTenantLeaseInDb(
  leaseId: string,
  tenantId: string,
  signature: string
): Promise<LeaseRecord | null> {
  const res = await pool.query<{ id: string }>(
    `UPDATE leases
     SET tenant_accepted = true,
         tenant_signature = $1,
         tenant_signed_at = NOW(),
         updated_at = NOW()
     WHERE id = $2 AND tenant_id = $3 AND status = 'active'
     RETURNING id`,
    [signature, leaseId, tenantId]
  );

  if (res.rows.length === 0) {
    return null;
  }

  const leases = await findLeasesByTenant(tenantId);
  return leases.find((l) => l.id === leaseId) ?? null;
}
