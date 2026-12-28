import type { PoolClient } from 'pg';
import { pool } from '../config/db.js';
import type {
  LeaseTermsRecord,
  OfferedTerms,
  SaveLeaseTermsDto,
} from '../types/leaseTerms.js';
import { AppError } from '../utils/AppError.js';
import { toIsoTimestamp } from '../utils/dates.js';

export const DEFAULT_LEASE_RULES = [
  '1. Monthly rent is due on the agreed payment day each month without delay.',
  '2. Subletting or transferring the unit to third parties without written landlord approval is prohibited.',
  '3. Tenant must keep the unit clean, avoid structural alterations, and report maintenance issues promptly.',
].join('\n');

/**
 * Joins the terms offered for unit `u`: the unit's own terms, else the building's.
 * Without any, the deposit, payment day and rules of its latest lease are reused.
 * A signed contract is never reused as the offered document.
 */
export const OFFERED_TERMS_JOIN = `
  LEFT JOIN LATERAL (
    SELECT lt.duration_months, lt.deposit, lt.deposit_months, lt.payment_due_day,
           lt.rules, lt.document_url, lt.document_name
    FROM lease_terms lt
    WHERE lt.unit_id = u.id OR (lt.unit_id IS NULL AND lt.building_id = u.building_id)
    ORDER BY lt.unit_id NULLS LAST
    LIMIT 1
  ) terms ON TRUE
  LEFT JOIN LATERAL (
    SELECT l.deposit, l.payment_due_day, l.rules
    FROM leases l
    WHERE l.unit_id = u.id
    ORDER BY l.created_at DESC
    LIMIT 1
  ) last_lease ON TRUE
`;

export const OFFERED_TERMS_COLUMNS = `
  COALESCE(terms.duration_months, 12) AS offered_duration,
  ROUND(CASE
    WHEN terms.payment_due_day IS NOT NULL
      THEN COALESCE(terms.deposit, COALESCE(terms.deposit_months, 2) * u.monthly_rent)
    ELSE COALESCE(last_lease.deposit, 2 * u.monthly_rent)
  END, 2) AS offered_deposit,
  COALESCE(terms.payment_due_day, last_lease.payment_due_day, 1) AS offered_due_day,
  COALESCE(NULLIF(TRIM(terms.rules), ''), NULLIF(TRIM(last_lease.rules), '')) AS offered_rules,
  terms.document_url AS offered_document_url,
  terms.document_name AS offered_document_name
`;

export interface OfferedTermsRow {
  offered_duration: number;
  offered_deposit: string;
  offered_due_day: number;
  offered_rules: string | null;
  offered_document_url: string | null;
  offered_document_name: string | null;
}

export function mapOfferedTerms(row: OfferedTermsRow): OfferedTerms {
  return {
    durationMonths: Number(row.offered_duration),
    deposit: Number(row.offered_deposit),
    paymentDueDay: Number(row.offered_due_day),
    rules: row.offered_rules ?? DEFAULT_LEASE_RULES,
    documentUrl: row.offered_document_url,
    documentName: row.offered_document_url
      ? (row.offered_document_name ?? 'Lease Agreement.pdf')
      : null,
  };
}

/** Terms a tenant accepts when requesting this unit. */
export async function findOfferedTerms(
  client: PoolClient,
  unitId: string
): Promise<OfferedTerms> {
  const result = await client.query<OfferedTermsRow>(
    `SELECT ${OFFERED_TERMS_COLUMNS} FROM units u ${OFFERED_TERMS_JOIN} WHERE u.id = $1`,
    [unitId]
  );
  const row = result.rows[0];
  if (!row) throw new AppError('Unit not found', 404);
  return mapOfferedTerms(row);
}

interface LeaseTermsRow {
  id: string;
  building_id: string;
  building_name: string;
  unit_id: string | null;
  unit_number: string | null;
  duration_months: number;
  deposit: string | null;
  deposit_months: string | null;
  payment_due_day: number;
  rules: string;
  document_url: string | null;
  document_name: string | null;
  updated_at: Date | string;
}

const LEASE_TERMS_SELECT = `
  SELECT lt.*, b.name AS building_name, u.unit_number
  FROM lease_terms lt
  JOIN buildings b ON b.id = lt.building_id
  LEFT JOIN units u ON u.id = lt.unit_id
  WHERE b.landlord_id = $1
    AND b.is_deleted = false
    AND (lt.unit_id IS NULL OR u.is_deleted = false)
`;

function mapLeaseTermsRow(row: LeaseTermsRow): LeaseTermsRecord {
  return {
    id: row.id,
    buildingId: row.building_id,
    buildingName: row.building_name,
    unitId: row.unit_id,
    unitNumber: row.unit_number,
    durationMonths: row.duration_months,
    deposit: row.deposit === null ? null : Number(row.deposit),
    depositMonths: row.deposit_months === null ? null : Number(row.deposit_months),
    paymentDueDay: row.payment_due_day,
    rules: row.rules,
    documentUrl: row.document_url,
    documentName: row.document_name,
    updatedAt: toIsoTimestamp(row.updated_at),
  };
}

export async function findLeaseTerms(landlordId: string): Promise<LeaseTermsRecord[]> {
  const result = await pool.query<LeaseTermsRow>(
    `${LEASE_TERMS_SELECT} ORDER BY b.name, lt.unit_id NULLS FIRST, u.unit_number`,
    [landlordId]
  );
  return result.rows.map(mapLeaseTermsRow);
}

/** Creates or replaces the offered terms. An earlier PDF is kept unless a new one is sent. */
export async function saveLeaseTerms(
  landlordId: string,
  dto: SaveLeaseTermsDto
): Promise<LeaseTermsRecord> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const owned = await client.query(
      `SELECT 1
       FROM buildings b
       LEFT JOIN units u ON u.building_id = b.id AND u.id = $3::uuid AND u.is_deleted = false
       WHERE b.id = $1 AND b.landlord_id = $2 AND b.is_deleted = false
         AND ($3::uuid IS NULL OR u.id IS NOT NULL)`,
      [dto.buildingId, landlordId, dto.unitId ?? null]
    );
    if (owned.rows.length === 0) {
      throw new AppError('Building or unit was not found', 404);
    }

    const conflictTarget = dto.unitId
      ? '(unit_id) WHERE unit_id IS NOT NULL'
      : '(building_id) WHERE unit_id IS NULL';
    const saved = await client.query<{ id: string }>(
      `INSERT INTO lease_terms (
         building_id, unit_id, duration_months, deposit, deposit_months,
         payment_due_day, rules, document_url, document_name
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT ${conflictTarget} DO UPDATE
       SET building_id = EXCLUDED.building_id,
           duration_months = EXCLUDED.duration_months,
           deposit = EXCLUDED.deposit,
           deposit_months = EXCLUDED.deposit_months,
           payment_due_day = EXCLUDED.payment_due_day,
           rules = EXCLUDED.rules,
           document_url = COALESCE(EXCLUDED.document_url, lease_terms.document_url),
           document_name = CASE WHEN EXCLUDED.document_url IS NULL
             THEN lease_terms.document_name ELSE EXCLUDED.document_name END,
           updated_at = NOW()
       RETURNING id`,
      [
        dto.buildingId,
        dto.unitId ?? null,
        dto.durationMonths,
        dto.deposit ?? null,
        dto.depositMonths ?? null,
        dto.paymentDueDay,
        dto.rules,
        dto.documentUrl ?? null,
        dto.documentName ?? null,
      ]
    );

    if (dto.unitId && dto.monthlyRent) {
      await client.query(
        'UPDATE units SET monthly_rent = $2, updated_at = NOW() WHERE id = $1',
        [dto.unitId, dto.monthlyRent]
      );
    }

    const full = await client.query<LeaseTermsRow>(
      `${LEASE_TERMS_SELECT} AND lt.id = $2`,
      [landlordId, saved.rows[0]?.id]
    );
    await client.query('COMMIT');
    const row = full.rows[0];
    if (!row) throw new Error('Failed to load saved lease terms');
    return mapLeaseTermsRow(row);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function deleteLeaseTerms(landlordId: string, id: string): Promise<boolean> {
  const result = await pool.query(
    `DELETE FROM lease_terms lt
     USING buildings b
     WHERE lt.id = $1 AND b.id = lt.building_id AND b.landlord_id = $2
     RETURNING lt.id`,
    [id, landlordId]
  );
  return result.rows.length > 0;
}
