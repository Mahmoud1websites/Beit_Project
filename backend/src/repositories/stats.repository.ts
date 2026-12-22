import { query } from "../config/db.js";

// SCRUM-177: read-only counts for the admin stats page. COUNT() comes back as text.

export async function getLandlordTotals() {
  const result = await query(
    `SELECT
       COUNT(*) AS total,
       COUNT(*) FILTER (WHERE is_active AND is_verified) AS verified,
       COUNT(*) FILTER (WHERE is_active AND NOT is_verified) AS pending,
       COUNT(*) FILTER (WHERE NOT is_active) AS suspended
     FROM users
     WHERE role = 'landlord'`
  );
  const row = result.rows[0] as Record<
    "total" | "verified" | "pending" | "suspended",
    string
  >;
  return {
    total: Number(row.total),
    verified: Number(row.verified),
    pending: Number(row.pending),
    suspended: Number(row.suspended),
  };
}

// A "region" is the building's city
export async function getBuildingsByRegion() {
  const result = await query(
    `SELECT COALESCE(NULLIF(TRIM(city), ''), 'Unknown') AS region, COUNT(*) AS count
     FROM buildings
     WHERE is_deleted = FALSE
     GROUP BY 1
     ORDER BY COUNT(*) DESC, 1 ASC`
  );
  return (result.rows as { region: string; count: string }[]).map((row) => ({
    region: row.region,
    count: Number(row.count),
  }));
}

export async function getUnitTotals() {
  const result = await query(
    `SELECT
       COUNT(u.id) AS total,
       COUNT(u.id) FILTER (WHERE u.status = 'occupied') AS occupied
     FROM units u
     JOIN buildings b ON b.id = u.building_id AND b.is_deleted = FALSE
     WHERE u.is_deleted = FALSE`
  );
  const row = result.rows[0] as { total: string; occupied: string };
  return { total: Number(row.total), occupied: Number(row.occupied) };
}

// Tickets opened this month. to_jsonb() gives NULL (not an error) if the
// table has no resolved_at column yet.
export async function getTicketsThisMonth() {
  const result = await query(
    `SELECT
       COUNT(*) AS total,
       AVG(
         EXTRACT(EPOCH FROM (
           (to_jsonb(mt) ->> 'resolved_at')::timestamptz - mt.created_at
         )) / 86400
       ) AS avg_days
     FROM maintenance_tickets mt
     WHERE mt.created_at >= date_trunc('month', NOW())`
  );
  const row = result.rows[0] as { total: string; avg_days: string | null };
  return { total: Number(row.total), avgDays: Number(row.avg_days ?? 0) };
}

// The last 6 months including the current one, oldest first
export async function getMonthlySeries() {
  const result = await query(
    `WITH months AS (
       SELECT generate_series(
         date_trunc('month', NOW()) - INTERVAL '5 months',
         date_trunc('month', NOW()),
         INTERVAL '1 month'
       ) AS start
     )
     SELECT
       to_char(m.start, 'YYYY-MM') AS month,
       (SELECT COUNT(*) FROM users u
         WHERE u.role = 'landlord'
           AND u.created_at >= m.start
           AND u.created_at < m.start + INTERVAL '1 month') AS new_landlords,
       (SELECT COUNT(*) FROM maintenance_tickets mt
         WHERE mt.created_at >= m.start
           AND mt.created_at < m.start + INTERVAL '1 month') AS tickets
     FROM months m
     ORDER BY m.start ASC`
  );
  return (
    result.rows as { month: string; new_landlords: string; tickets: string }[]
  ).map((row) => ({
    month: row.month,
    new_landlords: Number(row.new_landlords),
    tickets: Number(row.tickets),
  }));
}