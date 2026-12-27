import { pool } from '../config/db.js';
import type {
  PublicBuildingSearchFilters,
  PublicBuildingSearchResult,
} from '../types/publicBuilding.js';

type PublicBuildingSearchRow = {
  id: string;
  name: string;
  address: string;
  city: string;
  floors: number | null;
  vacant_units: string | number;
  min_rent: string | number | null;
  max_rent: string | number | null;
  total_count: number;
};

export async function searchPublicBuildingRows(
  filters: PublicBuildingSearchFilters
): Promise<{ buildings: PublicBuildingSearchResult[]; total: number }> {
  const hasCity = filters.cityVariants.length > 0;
  const offset = (filters.page - 1) * filters.limit;
  const params: unknown[] = [
    hasCity ? filters.cityVariants : null,
    filters.minRent ?? null,
    filters.maxRent ?? null,
    filters.bedrooms ?? null,
    filters.vacantOnly,
  ];

  const result = await pool.query<PublicBuildingSearchRow>(
    `WITH building_stats AS (
       SELECT b.id,
              b.name,
              b.address,
              b.city,
              b.floors,
              COUNT(*) FILTER (
                WHERE u.status = 'vacant' AND u.is_deleted = false
              )::int AS vacant_units,
              MIN(u.monthly_rent) FILTER (
                WHERE u.status = 'vacant' AND u.is_deleted = false
              ) AS min_rent,
              MAX(u.monthly_rent) FILTER (
                WHERE u.status = 'vacant' AND u.is_deleted = false
              ) AS max_rent,
              COUNT(*) FILTER (
                WHERE u.is_deleted = false
                  AND ($5::boolean = false OR u.status = 'vacant')
                  AND ($4::int IS NULL OR u.bedrooms >= $4)
              )::int AS bedroom_matches
       FROM buildings b
       LEFT JOIN units u ON u.building_id = b.id
       WHERE b.is_deleted = false
         AND ($1::text[] IS NULL OR LOWER(b.city) = ANY($1))
       GROUP BY b.id, b.name, b.address, b.city, b.floors
     ),
     matching_buildings AS (
       SELECT *
       FROM building_stats
       WHERE ($5::boolean = false OR vacant_units > 0)
         AND ($4::int IS NULL OR bedroom_matches > 0)
         AND ($2::numeric IS NULL OR min_rent >= $2)
         AND ($3::numeric IS NULL OR max_rent <= $3)
     )
     SELECT *,
            (SELECT COUNT(*) FROM matching_buildings)::int AS total_count
     FROM matching_buildings
     ORDER BY name ASC
     LIMIT $6 OFFSET $7`,
    [...params, filters.limit, offset]
  );

  const firstRow = result.rows[0];
  const totalCount = firstRow
    ? Number(firstRow.total_count)
    : await getSearchTotal(filters);

  return {
    buildings: result.rows.map((row) => ({
      id: row.id,
      name: row.name,
      address: row.address,
      city: row.city,
      floors: row.floors ?? 0,
      vacantUnits: Number(row.vacant_units),
      minRent: row.min_rent === null ? null : Number(row.min_rent),
      maxRent: row.max_rent === null ? null : Number(row.max_rent),
    })),
    total: totalCount,
  };
}

async function getSearchTotal(
  filters: PublicBuildingSearchFilters
): Promise<number> {
  const hasCity = filters.cityVariants.length > 0;
  const result = await pool.query<{ total: string | number }>(
    `WITH building_stats AS (
       SELECT b.id,
              COUNT(*) FILTER (
                WHERE u.status = 'vacant' AND u.is_deleted = false
              )::int AS vacant_units,
              MIN(u.monthly_rent) FILTER (
                WHERE u.status = 'vacant' AND u.is_deleted = false
              ) AS min_rent,
              MAX(u.monthly_rent) FILTER (
                WHERE u.status = 'vacant' AND u.is_deleted = false
              ) AS max_rent,
              COUNT(*) FILTER (
                WHERE u.is_deleted = false
                  AND ($5::boolean = false OR u.status = 'vacant')
                  AND ($4::int IS NULL OR u.bedrooms >= $4)
              )::int AS bedroom_matches
       FROM buildings b
       LEFT JOIN units u ON u.building_id = b.id
       WHERE b.is_deleted = false
         AND ($1::text[] IS NULL OR LOWER(b.city) = ANY($1))
       GROUP BY b.id
     )
     SELECT COUNT(*)::int AS total
     FROM building_stats
     WHERE ($5::boolean = false OR vacant_units > 0)
       AND ($4::int IS NULL OR bedroom_matches > 0)
       AND ($2::numeric IS NULL OR min_rent >= $2)
       AND ($3::numeric IS NULL OR max_rent <= $3)`,
    [
      hasCity ? filters.cityVariants : null,
      filters.minRent ?? null,
      filters.maxRent ?? null,
      filters.bedrooms ?? null,
      filters.vacantOnly,
    ]
  );
  return Number(result.rows[0]?.total ?? 0);
}
