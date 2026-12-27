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
  image_url: string | null;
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
    imageUrl: row.image_url,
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

export async function findAllBuildings(
  landlordId: string
): Promise<BuildingRecord[]> {
  const result = await pool.query<BuildingRow>(
    `SELECT b.id,
            b.landlord_id,
            b.name,
            b.address,
            b.city,
            b.floors,
            b.image_url,
            COUNT(u.id)::int AS unit_count,
            b.created_at,
            b.updated_at
     FROM buildings b
     LEFT JOIN units u ON u.building_id = b.id AND u.is_deleted = false
     WHERE b.is_deleted = false AND b.landlord_id = $1
     GROUP BY b.id
     ORDER BY b.created_at DESC`,
    [landlordId]
  );
  return result.rows.map(mapBuildingRow);
}

export async function insertBuilding(
  landlordId: string,
  dto: CreateBuildingDto
): Promise<BuildingRecord> {
  const result = await pool.query<BuildingRow>(
    `INSERT INTO buildings (landlord_id, name, address, city, floors, image_url)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, landlord_id, name, address, city, floors, image_url, 0::int AS unit_count, created_at, updated_at`,
    [landlordId, dto.name, dto.address, dto.city, dto.floors ?? null, dto.imageUrl ?? null]
  );
  const row = result.rows[0];
  if (!row) {
    throw new Error('Failed to insert building');
  }
  return mapBuildingRow(row);
}

export async function updateBuildingById(
  landlordId: string,
  id: string,
  dto: UpdateBuildingDto
): Promise<BuildingRecord | null> {
  const result = await pool.query<BuildingRow>(
    `UPDATE buildings b
     SET name = $3,
         address = $4,
         city = $5,
         floors = $6,
         image_url = COALESCE($7, b.image_url),
         updated_at = NOW()
     WHERE b.landlord_id = $1 AND b.id = $2 AND b.is_deleted = false
     RETURNING b.id,
               b.landlord_id,
               b.name,
               b.address,
               b.city,
               b.floors,
               b.image_url,
               (
                 SELECT COUNT(*)::int
                 FROM units u
                 WHERE u.building_id = b.id AND u.is_deleted = false
               ) AS unit_count,
               b.created_at,
               b.updated_at`,
    [landlordId, id, dto.name, dto.address, dto.city, dto.floors ?? null, dto.imageUrl ?? null]
  );
  const row = result.rows[0];
  return row ? mapBuildingRow(row) : null;
}

export async function softDeleteBuildingById(
  landlordId: string,
  id: string
): Promise<boolean> {
  const result = await pool.query<{ id: string }>(
    `UPDATE buildings
     SET is_deleted = true,
         updated_at = NOW()
     WHERE landlord_id = $1 AND id = $2 AND is_deleted = false
     RETURNING id`,
    [landlordId, id]
  );
  return result.rows.length > 0;
}
