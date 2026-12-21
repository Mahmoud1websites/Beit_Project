import { query } from "../config/db.js";

export type TicketCategory = {
  id: string;
  name_en: string;
  name_ar: string;
  is_active: boolean;
  ticket_count: number;
  created_at: Date;
  updated_at: Date;
};

type RawCategoryRow = {
  id: string;
  name_en: string;
  name_ar: string;
  is_active: boolean;
  ticket_count: string;
  created_at: Date;
  updated_at: Date;
};

function toTicketCategory(row: RawCategoryRow): TicketCategory {
  return {
    id: row.id,
    name_en: row.name_en,
    name_ar: row.name_ar,
    is_active: row.is_active,
    ticket_count: Number(row.ticket_count ?? 0),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function listCategories(filters: {
  search?: string | undefined;
  active?: boolean | undefined;
}): Promise<TicketCategory[]> {
  const searchPattern = filters.search ? `%${filters.search}%` : null;
  const activeFilter = filters.active ?? null;

  const result = await query(
    `SELECT
       tc.id,
       tc.name AS name_en,
       tc.name_ar,
       tc.is_active,
       COUNT(mt.id) AS ticket_count,
       tc.created_at,
       tc.updated_at
     FROM ticket_categories tc
     LEFT JOIN maintenance_tickets mt ON mt.category_id = tc.id
     WHERE ($1::text IS NULL OR tc.name ILIKE $1 OR tc.name_ar ILIKE $1)
       AND ($2::boolean IS NULL OR tc.is_active = $2)
     GROUP BY tc.id
     ORDER BY LOWER(tc.name) ASC`,
    [searchPattern, activeFilter]
  );

  return (result.rows as RawCategoryRow[]).map(toTicketCategory);
}

export async function findCategoryById(
  id: string
): Promise<TicketCategory | null> {
  const result = await query(
    `SELECT
       tc.id,
       tc.name AS name_en,
       tc.name_ar,
       tc.is_active,
       COUNT(mt.id) AS ticket_count,
       tc.created_at,
       tc.updated_at
     FROM ticket_categories tc
     LEFT JOIN maintenance_tickets mt ON mt.category_id = tc.id
     WHERE tc.id = $1
     GROUP BY tc.id`,
    [id]
  );
  const row = result.rows[0] as RawCategoryRow | undefined;
  return row ? toTicketCategory(row) : null;
}

export async function findDuplicateCategory(
  nameEn: string,
  nameAr: string,
  excludeId?: string
): Promise<boolean> {
  const result = await query(
    `SELECT 1 FROM ticket_categories
     WHERE (LOWER(name) = LOWER($1) OR name_ar = $2)
       AND ($3::uuid IS NULL OR id <> $3)
     LIMIT 1`,
    [nameEn, nameAr, excludeId ?? null]
  );
  return result.rows.length > 0;
}

export async function createCategory(data: {
  name_en: string;
  name_ar: string;
  is_active: boolean;
}): Promise<TicketCategory> {
  const result = await query(
    `INSERT INTO ticket_categories (id, name, name_ar, is_active, created_at, updated_at)
     VALUES (gen_random_uuid(), $1, $2, $3, NOW(), NOW())
     RETURNING id, name AS name_en, name_ar, is_active, '0'::text AS ticket_count, created_at, updated_at`,
    [data.name_en, data.name_ar, data.is_active]
  );
  return toTicketCategory(result.rows[0] as RawCategoryRow);
}

export async function updateCategory(
  id: string,
  data: { name_en: string; name_ar: string; is_active: boolean }
): Promise<TicketCategory> {
  await query(
    `UPDATE ticket_categories
     SET name = $2, name_ar = $3, is_active = $4, updated_at = NOW()
     WHERE id = $1`,
    [id, data.name_en, data.name_ar, data.is_active]
  );
  const updated = await findCategoryById(id);
  return updated!;
}

export async function countTicketsUsingCategory(id: string): Promise<number> {
  const result = await query(
    "SELECT COUNT(*) AS total FROM maintenance_tickets WHERE category_id = $1",
    [id]
  );
  return Number((result.rows[0] as { total: string }).total);
}

export async function deleteCategory(id: string): Promise<void> {
  await query("DELETE FROM ticket_categories WHERE id = $1", [id]);
}
