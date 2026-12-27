import { pool } from '../config/db.js';
import type {
  CreateUnitDto,
  UnitLeaseHistoryItem,
  UnitRecord,
  UnitStatus,
  UnitType,
  UpdateUnitDto,
} from '../types/unit.js';

interface UnitRow {
  id: string;
  building_id: string;
  building_name: string;
  unit_number: string;
  unit_type: UnitType;
  floor: number;
  size_m2: string | number | null;
  bedrooms: number | null;
  monthly_rent: string | number;
  status: UnitStatus;
  description: string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

interface LeaseRow {
  id: string;
  unit_id: string;
  tenant_name: string;
  start_date: Date | string;
  end_date: Date | string;
  status: string;
  awaiting_tenant: boolean;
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

/** Maps a database unit row + its lease history into an API `UnitRecord`. */
function mapUnitRow(
  row: UnitRow,
  leasesByUnit: Map<string, UnitLeaseHistoryItem[]>
): UnitRecord {
  const history = leasesByUnit.get(row.id) ?? [];
  const today = toIsoDate(new Date());
  // A renewed unit has two active leases: prefer today's, else the next one to start.
  const activeLeases = history.filter((l) => l.status === 'active').reverse();
  const activeLease =
    activeLeases.find((l) => l.startDate <= today && l.endDate >= today) ??
    activeLeases[0] ??
    null;

  return {
    id: row.id,
    buildingId: row.building_id,
    buildingName: row.building_name,
    unitNumber: row.unit_number,
    unitType: row.unit_type,
    floor: row.floor,
    // `pg` returns NUMERIC columns as strings, so cast size_m2 and monthly_rent to numbers.
    sizeM2: row.size_m2 !== null ? Number(row.size_m2) : null,
    bedrooms: row.bedrooms,
    monthlyRent: Number(row.monthly_rent),
    status: row.status,
    description: row.description,
    currentTenantName: activeLease ? activeLease.tenantName : null,
    leaseEndsAt: activeLease ? activeLease.endDate : null,
    activeLeaseId: activeLease ? activeLease.id : null,
    awaitingTenant: activeLease?.awaitingTenant ?? false,
    leaseHistory: history,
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

/** Batch-loads lease history (newest first) for a list of unit IDs to avoid N+1 queries. */
async function fetchLeasesForUnits(
  unitIds: string[]
): Promise<Map<string, UnitLeaseHistoryItem[]>> {
  const leasesByUnit = new Map<string, UnitLeaseHistoryItem[]>();
  if (unitIds.length === 0) return leasesByUnit;

  const leaseResult = await pool.query<LeaseRow>(
    `SELECT l.id,
            l.unit_id,
            t.full_name AS tenant_name,
            l.start_date,
            l.end_date,
            l.status::text AS status,
            l.awaiting_tenant
     FROM leases l
     JOIN users t ON t.id = l.tenant_id
     WHERE l.unit_id = ANY($1::uuid[])
     ORDER BY l.start_date DESC`,
    [unitIds]
  );

  for (const row of leaseResult.rows) {
    const list = leasesByUnit.get(row.unit_id) ?? [];
    list.push({
      id: row.id,
      tenantName: row.tenant_name,
      startDate: toIsoDate(row.start_date),
      endDate: toIsoDate(row.end_date),
      status: row.status,
      awaitingTenant: row.awaiting_tenant,
    });
    leasesByUnit.set(row.unit_id, list);
  }

  return leasesByUnit;
}

/** Lists active (non-deleted) units filtered optionally by building and status. */
export async function findUnits(filters: {
  landlordId: string;
  buildingId?: string | undefined;
  status?: UnitStatus | undefined;
}): Promise<UnitRecord[]> {
  const conditions: string[] = [
    'u.is_deleted = false',
    'b.is_deleted = false',
    'b.landlord_id = $1',
  ];
  const params: unknown[] = [filters.landlordId];

  if (filters.buildingId) {
    params.push(filters.buildingId);
    conditions.push(`u.building_id = $${params.length}`);
  }

  if (filters.status) {
    params.push(filters.status);
    conditions.push(`u.status = $${params.length}::unit_status`);
  }

  const unitResult = await pool.query<UnitRow>(
    `SELECT u.id,
            u.building_id,
            b.name AS building_name,
            u.unit_number,
            u.unit_type,
            u.floor,
            u.size_m2,
            u.bedrooms,
            u.monthly_rent,
            u.status,
            u.description,
            u.created_at,
            u.updated_at
     FROM units u
     JOIN buildings b ON b.id = u.building_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY u.floor ASC, u.unit_number ASC`,
    params
  );

  if (unitResult.rows.length === 0) {
    return [];
  }

  const leasesByUnit = await fetchLeasesForUnits(unitResult.rows.map((r) => r.id));
  return unitResult.rows.map((row) => mapUnitRow(row, leasesByUnit));
}

/** Checks whether a non-deleted building exists before inserting or moving a unit into it. */
export async function buildingExists(
  landlordId: string,
  buildingId: string
): Promise<boolean> {
  const res = await pool.query<{ id: string }>(
    `SELECT id
     FROM buildings
     WHERE id = $1 AND landlord_id = $2 AND is_deleted = false
     LIMIT 1`,
    [buildingId, landlordId]
  );
  return res.rows.length > 0;
}

/** Inserts a new unit row and joins its building name for the API response. */
export async function insertUnit(
  landlordId: string,
  dto: CreateUnitDto
): Promise<UnitRecord> {
  const result = await pool.query<UnitRow>(
    `WITH inserted AS (
       INSERT INTO units (
         building_id,
         unit_number,
         unit_type,
         floor,
         size_m2,
         bedrooms,
         monthly_rent,
         status,
         description
       )
       SELECT $1, $2, $3::unit_type, $4, $5, $6, $7, $8::unit_status, $9
       FROM buildings b
       WHERE b.id = $1 AND b.landlord_id = $10 AND b.is_deleted = false
       RETURNING *
     )
     SELECT i.id,
            i.building_id,
            b.name AS building_name,
            i.unit_number,
            i.unit_type,
            i.floor,
            i.size_m2,
            i.bedrooms,
            i.monthly_rent,
            i.status,
            i.description,
            i.created_at,
            i.updated_at
     FROM inserted i
     JOIN buildings b ON b.id = i.building_id`,
    [
      dto.buildingId,
      dto.unitNumber,
      dto.unitType,
      dto.floor,
      dto.sizeM2 ?? null,
      dto.bedrooms ?? null,
      dto.monthlyRent,
      dto.status,
      dto.description ?? null,
      landlordId,
    ]
  );

  const row = result.rows[0];
  if (!row) {
    throw new Error('Failed to insert unit');
  }
  return mapUnitRow(row, new Map());
}

/** Updates an existing non-deleted unit and re-attaches its lease history. */
export async function updateUnitById(
  landlordId: string,
  id: string,
  dto: UpdateUnitDto
): Promise<UnitRecord | null> {
  const result = await pool.query<UnitRow>(
    `WITH updated AS (
       UPDATE units AS existing
       SET building_id = $2,
           unit_number = $3,
           unit_type = $4::unit_type,
           floor = $5,
           size_m2 = $6,
           bedrooms = $7,
           monthly_rent = $8,
           status = $9::unit_status,
           description = $10,
           updated_at = NOW()
       WHERE existing.id = $1
         AND existing.is_deleted = false
         AND EXISTS (
           SELECT 1
           FROM buildings current_building
           WHERE current_building.id = existing.building_id
             AND current_building.landlord_id = $11
         )
         AND EXISTS (
           SELECT 1
           FROM buildings target_building
           WHERE target_building.id = $2
             AND target_building.landlord_id = $11
             AND target_building.is_deleted = false
         )
       RETURNING *
     )
     SELECT u.id,
            u.building_id,
            b.name AS building_name,
            u.unit_number,
            u.unit_type,
            u.floor,
            u.size_m2,
            u.bedrooms,
            u.monthly_rent,
            u.status,
            u.description,
            u.created_at,
            u.updated_at
     FROM updated u
     JOIN buildings b ON b.id = u.building_id`,
    [
      id,
      dto.buildingId,
      dto.unitNumber,
      dto.unitType,
      dto.floor,
      dto.sizeM2 ?? null,
      dto.bedrooms ?? null,
      dto.monthlyRent,
      dto.status,
      dto.description ?? null,
      landlordId,
    ]
  );

  const row = result.rows[0];
  if (!row) return null;

  const leasesByUnit = await fetchLeasesForUnits([row.id]);
  return mapUnitRow(row, leasesByUnit);
}

/** Soft-deletes a unit so historical lease/ticket references remain intact. */
export async function softDeleteUnitById(
  landlordId: string,
  id: string
): Promise<boolean> {
  const result = await pool.query<{ id: string }>(
    `UPDATE units AS target
     SET is_deleted = true,
         updated_at = NOW()
     WHERE id = $1
       AND is_deleted = false
       AND EXISTS (
         SELECT 1
         FROM buildings b
         WHERE b.id = target.building_id AND b.landlord_id = $2
       )
     RETURNING id`,
    [id, landlordId]
  );
  return result.rows.length > 0;
}

/** Counts the active leases on one unit, or on every unit of a building. */
export async function countActiveLeases(target: {
  unitId?: string;
  buildingId?: string;
}): Promise<number> {
  const result = await pool.query<{ total: number }>(
    `SELECT COUNT(*)::int AS total
     FROM leases l
     JOIN units u ON u.id = l.unit_id
     WHERE l.status = 'active'
       AND l.end_date >= CURRENT_DATE
       AND ($1::uuid IS NULL OR u.id = $1::uuid)
       AND ($2::uuid IS NULL OR u.building_id = $2::uuid)`,
    [target.unitId ?? null, target.buildingId ?? null]
  );
  return result.rows[0]?.total ?? 0;
}

/** Declines requests that were waiting for a removed unit or building. */
export async function declineRequestsFor(target: {
  unitId?: string;
  buildingId?: string;
}): Promise<string[]> {
  const result = await pool.query<{ id: string }>(
    `UPDATE rental_requests rr
     SET status = 'rejected', reviewed_at = NOW(), updated_at = NOW()
     FROM units u
     WHERE u.id = rr.unit_id
       AND rr.status = 'pending'
       AND ($1::uuid IS NULL OR u.id = $1::uuid)
       AND ($2::uuid IS NULL OR u.building_id = $2::uuid)
     RETURNING rr.id`,
    [target.unitId ?? null, target.buildingId ?? null]
  );
  return result.rows.map((row) => row.id);
}
