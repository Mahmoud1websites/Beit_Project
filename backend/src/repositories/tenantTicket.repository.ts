import { pool } from "../config/db.js";
import type {
  TicketPriority,
  TicketStatus,
} from "../models/technicianTicket.model.js";

export class TenantTicketReferenceError extends Error {}

type TenantTicketRow = {
  id: string;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  category_name: string;
  category_name_ar: string;
  unit_number: string;
  building_name: string;
  image_urls: string[];
  after_image_urls: string[];
  resolution_note: string | null;
  repair_cost: string | number | null;
  created_at: Date;
};

export async function listTenantTickets(
  tenantId: string
): Promise<TenantTicketRow[]> {
  const result = await pool.query<TenantTicketRow>(
    `SELECT t.id, t.title, t.description, t.status, t.priority,
            c.name AS category_name,
            COALESCE(c.name_ar, c.name) AS category_name_ar, u.unit_number, b.name AS building_name,
            COALESCE(
              (SELECT array_agg(i.url ORDER BY i.created_at)
               FROM ticket_images i
               WHERE i.ticket_id = t.id AND i.type = 'before'),
              ARRAY[]::text[]
            ) AS image_urls,
            COALESCE(
              (SELECT array_agg(i.url ORDER BY i.created_at)
               FROM ticket_images i
               WHERE i.ticket_id = t.id AND i.type = 'after'),
              ARRAY[]::text[]
            ) AS after_image_urls,
            (SELECT h.note
             FROM ticket_status_history h
             WHERE h.ticket_id = t.id
               AND h.new_status = 'resolved'
               AND h.note IS NOT NULL
             ORDER BY h.changed_at DESC
             LIMIT 1) AS resolution_note,
            t.repair_cost,
            t.created_at
     FROM maintenance_tickets t
     JOIN ticket_categories c ON c.id = t.category_id
     JOIN units u ON u.id = t.unit_id
     JOIN buildings b ON b.id = u.building_id
     WHERE t.tenant_id = $1
     ORDER BY t.created_at DESC`,
    [tenantId]
  );
  return result.rows;
}

export async function getTenantTicketOptions(tenantId: string) {
  const [leases, categories] = await Promise.all([
    pool.query<{
      id: string;
      unit_id: string;
      unit_number: string;
      building_name: string;
      start_date: string;
      end_date: string;
    }>(
      `SELECT l.id, l.unit_id, u.unit_number, b.name AS building_name,
              to_char(l.start_date, 'YYYY-MM-DD') AS start_date,
              to_char(l.end_date, 'YYYY-MM-DD') AS end_date
       FROM leases l
       JOIN units u ON u.id = l.unit_id
       JOIN buildings b ON b.id = u.building_id
       WHERE l.tenant_id = $1
         AND l.status = 'active'
         AND l.awaiting_tenant = FALSE
         AND CURRENT_DATE BETWEEN l.start_date AND l.end_date
         AND b.is_deleted = false
         AND u.is_deleted = false
       ORDER BY b.name, u.unit_number`,
      [tenantId]
    ),
    pool.query<{ id: string; name: string; name_ar: string }>(
      `SELECT id, name, name_ar
       FROM ticket_categories
       WHERE is_active = true
       ORDER BY LOWER(name)`,
      []
    ),
  ]);
  return { leases: leases.rows, categories: categories.rows };
}

export async function createTenantTicket(
  tenantId: string,
  input: {
    leaseId: string;
    categoryId: string;
    title: string;
    description: string;
    priority: TicketPriority;
  },
  imageUrls: string[]
): Promise<string> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const leaseResult = await client.query<{ unit_id: string }>(
      `SELECT l.unit_id
       FROM leases l
       JOIN units u ON u.id = l.unit_id
       JOIN buildings b ON b.id = u.building_id
       WHERE l.id = $1
         AND l.tenant_id = $2
         AND l.status = 'active'
         AND l.awaiting_tenant = FALSE
         AND CURRENT_DATE BETWEEN l.start_date AND l.end_date
         AND b.is_deleted = false
         AND u.is_deleted = false
       FOR UPDATE OF l`,
      [input.leaseId, tenantId]
    );
    const lease = leaseResult.rows[0];
    if (!lease) {
      throw new TenantTicketReferenceError(
        "An active lease is required to submit a maintenance ticket"
      );
    }

    const categoryResult = await client.query(
      "SELECT 1 FROM ticket_categories WHERE id = $1 AND is_active = true",
      [input.categoryId]
    );
    if (categoryResult.rowCount === 0) {
      throw new TenantTicketReferenceError(
        "Selected ticket category is unavailable"
      );
    }

    const ticketResult = await client.query<{ id: string }>(
      `INSERT INTO maintenance_tickets
         (id, category_id, unit_id, tenant_id, title, description, priority,
          status, created_at, updated_at)
       VALUES
         (gen_random_uuid(), $1, $2, $3, $4, $5, $6, 'open', NOW(), NOW())
       RETURNING id`,
      [
        input.categoryId,
        lease.unit_id,
        tenantId,
        input.title,
        input.description,
        input.priority,
      ]
    );
    const ticketId = ticketResult.rows[0]?.id;
    if (!ticketId) throw new Error("Failed to create maintenance ticket");

    await client.query(
      `INSERT INTO ticket_status_history
         (ticket_id, old_status, new_status, note, changed_by)
       VALUES ($1, NULL, 'open', 'Ticket created by tenant', $2)`,
      [ticketId, tenantId]
    );

    for (const url of imageUrls) {
      await client.query(
        `INSERT INTO ticket_images (id, ticket_id, url, type)
         VALUES (gen_random_uuid(), $1, $2, 'before')`,
        [ticketId, url]
      );
    }

    await client.query("COMMIT");
    return ticketId;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
