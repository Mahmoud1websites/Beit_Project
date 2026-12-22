import { pool } from '../config/db.js';
import type {
  BuildingRecord,
  CreateBuildingDto,
  UpdateBuildingDto,
} from '../types/building.js';

interface BuildingRow {
  id: string;
  landlord_id: string;
  name: string;
  address: string;
  city: string;
  floors: number | null;
  unit_count: number;
  created_at: Date | string;
  updated_at: Date | string;
}

function mapBuildingRow(row: BuildingRow): BuildingRecord {
  return {
    id: row.id,
    landlordId: row.landlord_id,
    name: row.name,
    address: row.address,
    city: row.city,
    floors: row.floors,
    unitCount: Number(row.unit_count ?? 0),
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

export async function resolveLandlordId(explicitId?: string): Promise<string> {
  if (explicitId) return explicitId;

  const res = await pool.query<{ id: string }>(
    `SELECT id
     FROM users
     WHERE role = 'landlord' AND is_active = true
     ORDER BY created_at ASC
     LIMIT 1`
  );
  const landlord = res.rows[0];
  if (!landlord) {
    throw new Error('No active landlord user found in database');
  }
  return landlord.id;
}

export async function findAllBuildings(): Promise<BuildingRecord[]> {
  const result = await pool.query<BuildingRow>(
    `SELECT b.id,
            b.landlord_id,
            b.name,
            b.address,
            b.city,
            b.floors,
            COUNT(u.id)::int AS unit_count,
            b.created_at,
            b.updated_at
     FROM buildings b
     LEFT JOIN units u ON u.building_id = b.id AND u.is_deleted = false
     WHERE b.is_deleted = false
     GROUP BY b.id
     ORDER BY b.created_at DESC`
  );
  return result.rows.map(mapBuildingRow);
}

export async function insertBuilding(
  dto: CreateBuildingDto
): Promise<BuildingRecord> {
  const landlordId = await resolveLandlordId(dto.landlordId);
  const result = await pool.query<BuildingRow>(
    `INSERT INTO buildings (landlord_id, name, address, city, floors)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, landlord_id, name, address, city, floors, 0::int AS unit_count, created_at, updated_at`,
    [landlordId, dto.name, dto.address, dto.city, dto.floors ?? null]
  );
  const row = result.rows[0];
  if (!row) {
    throw new Error('Failed to insert building');
  }
  return mapBuildingRow(row);
}

export async function updateBuildingById(
  id: string,
  dto: UpdateBuildingDto
): Promise<BuildingRecord | null> {
  const result = await pool.query<BuildingRow>(
    `UPDATE buildings b
     SET name = $2,
         address = $3,
         city = $4,
         floors = $5,
         updated_at = NOW()
     WHERE b.id = $1 AND b.is_deleted = false
     RETURNING b.id,
               b.landlord_id,
               b.name,
               b.address,
               b.city,
               b.floors,
               (
                 SELECT COUNT(*)::int
                 FROM units u
                 WHERE u.building_id = b.id AND u.is_deleted = false
               ) AS unit_count,
               b.created_at,
               b.updated_at`,
    [id, dto.name, dto.address, dto.city, dto.floors ?? null]
  );
  const row = result.rows[0];
  return row ? mapBuildingRow(row) : null;
}

export async function softDeleteBuildingById(id: string): Promise<boolean> {
  const result = await pool.query<{ id: string }>(
    `UPDATE buildings
     SET is_deleted = true,
         updated_at = NOW()
     WHERE id = $1 AND is_deleted = false
     RETURNING id`,
    [id]
  );
  return result.rows.length > 0;
}
