import { pool } from "../config/db.js";
import type { TicketPriority, TicketStatus } from "../models/technicianTicket.model.js";

export class LandlordTicketReferenceError extends Error {}

export type LandlordTicketRow = {
  id: string;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  category_name: string;
  category_name_ar: string;
  unit_number: string;
  building_name: string;
  tenant_name: string;
  technician_id: string | null;
  technician_name: string | null;
  image_urls: string[];
  after_image_urls: string[];
  resolution_note: string | null;
  created_at: Date;
};

export async function listLandlordTickets(
  landlordId: string
): Promise<LandlordTicketRow[]> {
  const result = await pool.query<LandlordTicketRow>(
    `SELECT t.id, t.title, t.description, t.status, t.priority,
            c.name AS category_name,
            COALESCE(c.name_ar, c.name) AS category_name_ar, u.unit_number, b.name AS building_name,
            tenant.full_name AS tenant_name,
            tech.id AS technician_id, tech.full_name AS technician_name,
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
            t.created_at
     FROM maintenance_tickets t
     JOIN ticket_categories c ON c.id = t.category_id
     JOIN units u ON u.id = t.unit_id
     JOIN buildings b ON b.id = u.building_id
     JOIN users tenant ON tenant.id = t.tenant_id
     LEFT JOIN users tech ON tech.id = t.technician_id
     WHERE b.landlord_id = $1
     ORDER BY CASE t.status
                WHEN 'open' THEN 0
                WHEN 'reopened' THEN 1
                WHEN 'assigned' THEN 2
                WHEN 'in_progress' THEN 3
                ELSE 4
              END,
              t.created_at DESC`,
    [landlordId]
  );
  return result.rows;
}

export async function getLandlordTicketOptions(landlordId: string) {
  const [units, categories, technicians] = await Promise.all([
    pool.query<{
      unit_id: string;
      unit_number: string;
      building_name: string;
      tenant_id: string;
      tenant_name: string;
    }>(
      `SELECT u.id AS unit_id, u.unit_number, b.name AS building_name,
              l.tenant_id, tenant.full_name AS tenant_name
       FROM leases l
       JOIN units u ON u.id = l.unit_id
       JOIN buildings b ON b.id = u.building_id
       JOIN users tenant ON tenant.id = l.tenant_id
       WHERE b.landlord_id = $1
         AND b.is_deleted = false
         AND u.is_deleted = false
         AND l.status = 'active'
         AND l.awaiting_tenant = FALSE
         AND CURRENT_DATE BETWEEN l.start_date AND l.end_date
       ORDER BY b.name, u.unit_number, tenant.full_name`,
      [landlordId]
    ),
    pool.query<{ id: string; name: string; name_ar: string }>(
      `SELECT id, name, name_ar
       FROM ticket_categories
       WHERE is_active = true
       ORDER BY LOWER(name)`,
      []
    ),
    pool.query<{ id: string; full_name: string; email: string }>(
      `SELECT id, full_name, email
       FROM users
       WHERE role = 'technician' AND landlord_id = $1 AND is_active = true
       ORDER BY LOWER(full_name)`,
      [landlordId]
    ),
  ]);
  return {
    units: units.rows,
    categories: categories.rows,
    technicians: technicians.rows,
  };
}

export async function createLandlordTicket(
  landlordId: string,
  createdBy: string,
  input: {
    unitId: string;
    tenantId: string;
    categoryId: string;
    title: string;
    description: string;
    priority: TicketPriority;
    technicianId?: string;
  },
  imageUrls: string[]
): Promise<string> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const lease = await client.query(
      `SELECT 1
       FROM leases l
       JOIN units u ON u.id = l.unit_id
       JOIN buildings b ON b.id = u.building_id
       WHERE b.landlord_id = $1
         AND u.id = $2
         AND l.tenant_id = $3
         AND b.is_deleted = false
         AND u.is_deleted = false
         AND l.status = 'active'
         AND l.awaiting_tenant = FALSE
         AND CURRENT_DATE BETWEEN l.start_date AND l.end_date
       LIMIT 1
       FOR UPDATE OF l`,
      [landlordId, input.unitId, input.tenantId]
    );
    if (lease.rowCount === 0) {
      throw new LandlordTicketReferenceError(
        "Selected tenant does not have an active lease in this unit"
      );
    }

    const category = await client.query(
      "SELECT 1 FROM ticket_categories WHERE id = $1 AND is_active = true",
      [input.categoryId]
    );
    if (category.rowCount === 0) {
      throw new LandlordTicketReferenceError(
        "Selected ticket category is unavailable"
      );
    }

    if (input.technicianId) {
      const technician = await client.query(
        `SELECT 1
         FROM users
         WHERE id = $1
           AND role = 'technician'
           AND landlord_id = $2
           AND is_active = true`,
        [input.technicianId, landlordId]
      );
      if (technician.rowCount === 0) {
        throw new LandlordTicketReferenceError(
          "Selected technician is unavailable"
        );
      }
    }

    const status = input.technicianId ? "assigned" : "open";
    const ticketResult = await client.query<{ id: string }>(
      `INSERT INTO maintenance_tickets
         (id, category_id, unit_id, tenant_id, title, description, priority,
          status, technician_id, assigned_at, created_at, updated_at)
       VALUES
         (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7, $8,
          CASE WHEN $8::uuid IS NULL THEN NULL ELSE NOW() END, NOW(), NOW())
       RETURNING id`,
      [
        input.categoryId,
        input.unitId,
        input.tenantId,
        input.title,
        input.description,
        input.priority,
        status,
        input.technicianId ?? null,
      ]
    );
    const ticketId = ticketResult.rows[0]?.id;
    if (!ticketId) throw new Error("Failed to create maintenance ticket");

    await client.query(
      `INSERT INTO ticket_status_history
         (ticket_id, old_status, new_status, note, changed_by)
       VALUES ($1, NULL, $2, $3, $4)`,
      [
        ticketId,
        status,
        input.technicianId
          ? "Ticket created and assigned by landlord"
          : "Ticket created by landlord",
        createdBy,
      ]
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

export async function assignLandlordTicket(
  landlordId: string,
  changedBy: string,
  ticketId: string,
  technicianId: string
): Promise<"assigned" | "not_found" | "not_assignable" | "technician_unavailable"> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const ticketResult = await client.query<{ status: string }>(
      `SELECT t.status
       FROM maintenance_tickets t
       JOIN units u ON u.id = t.unit_id
       JOIN buildings b ON b.id = u.building_id
       WHERE t.id = $1 AND b.landlord_id = $2
       FOR UPDATE OF t`,
      [ticketId, landlordId]
    );
    const ticket = ticketResult.rows[0];
    if (!ticket) {
      await client.query("ROLLBACK");
      return "not_found";
    }
    if (!["open", "assigned", "reopened"].includes(ticket.status)) {
      await client.query("ROLLBACK");
      return "not_assignable";
    }

    const technicianResult = await client.query(
      `SELECT 1
       FROM users
       WHERE id = $1
         AND role = 'technician'
         AND landlord_id = $2
         AND is_active = true`,
      [technicianId, landlordId]
    );
    if (technicianResult.rowCount === 0) {
      await client.query("ROLLBACK");
      return "technician_unavailable";
    }

    const nextStatus = ticket.status === "open" ? "assigned" : ticket.status;
    await client.query(
      `UPDATE maintenance_tickets
       SET technician_id = $1,
           status = $2,
           assigned_at = NOW(),
           updated_at = NOW()
       WHERE id = $3`,
      [technicianId, nextStatus, ticketId]
    );
    await client.query(
      `INSERT INTO ticket_status_history
         (ticket_id, old_status, new_status, note, changed_by)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        ticketId,
        ticket.status,
        nextStatus,
        ticket.status === "open"
          ? "Assigned to a technician by landlord"
          : "Technician reassigned by landlord",
        changedBy,
      ]
    );
    await client.query("COMMIT");
    return "assigned";
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
