import { pool, query } from "../config/db.js";
import { canTransition } from "../utils/ticketWorkflow.js";
import {
  isTicketImageType,
  isTicketPriority,
  isTicketStatus,
} from "../models/technicianTicket.model.js";
import type {
  TechnicianJobDetailRecord,
  TechnicianJobImage,
  TechnicianJobListItem,
  TechnicianJobSummary,
  TechnicianTicketHistoryItem,
  TechnicianJobsPagination,
  TechnicianJobGroup,
  TechnicianJobQuickFilter,
  TechnicianTransition,
  TicketStatus,
  TicketPriority,
} from "../models/technicianTicket.model.js";

type RawJobListRow = {
  id: string;
  title: string;
  status: string;
  priority: string;
  assigned_at: Date | null;
  created_at: Date;
  category_name: string;
  category_name_ar: string;
  unit_number: string;
  floor: number | null;
  building_name: string;
  address: string | null;
  city: string | null;
  thumbnail: string | null;
  total: string;
};

type RawJobSummary = {
  assigned: string;
  in_progress: string;
  reopened: string;
  completed_this_month: string;
};

type RawJobDetailRow = {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  repair_cost: string | number | null;
  assigned_at: Date | null;
  resolved_at: Date | null;
  created_at: Date;
  updated_at: Date;
  category_name: string;
  category_name_ar: string;
  unit_number: string;
  floor: number | null;
  building_name: string;
  address: string | null;
  city: string | null;
  tenant_name: string;
  tenant_phone: string | null;
};

type RawJobImageRow = {
  id: string;
  url: string;
  type: string;
};

type RawTicketHistoryRow = {
  old_status: string | null;
  new_status: string;
  note: string | null;
  changed_at: Date;
  changed_by_name: string;
  changed_by_role: string;
};

function requireTicketStatus(value: string): TicketStatus {
  if (!isTicketStatus(value)) {
    throw new Error(`Unexpected ticket status returned by database: ${value}`);
  }
  return value;
}

function requireTicketPriority(value: string): TicketPriority {
  if (!isTicketPriority(value)) {
    throw new Error(`Unexpected ticket priority returned by database: ${value}`);
  }
  return value;
}

function toJobListItem(row: RawJobListRow): TechnicianJobListItem {
  return {
    id: row.id,
    title: row.title,
    status: requireTicketStatus(row.status),
    priority: requireTicketPriority(row.priority),
    categoryName: row.category_name,
    categoryNameAr: row.category_name_ar,
    unitNumber: row.unit_number,
    floor: row.floor,
    buildingName: row.building_name,
    address: row.address,
    city: row.city,
    thumbnail: row.thumbnail,
    assignedAt: row.assigned_at?.toISOString() ?? null,
    createdAt: row.created_at.toISOString(),
  };
}

async function countAssignedJobs(
  technicianId: string,
  group: TechnicianJobGroup,
  filter: TechnicianJobQuickFilter | undefined
): Promise<number> {
  const result = await query(
    `SELECT COUNT(*) AS total
     FROM maintenance_tickets t
     WHERE t.technician_id = $1
       AND CASE $2::text
             WHEN 'active'    THEN t.status IN ('assigned', 'in_progress', 'reopened')
             WHEN 'completed' THEN t.status IN ('resolved', 'closed')
             ELSE TRUE
           END
       AND ($3::text IS NULL OR CASE $3::text
             WHEN 'assigned' THEN t.status = 'assigned'
             WHEN 'in_progress' THEN t.status = 'in_progress'
             WHEN 'reopened' THEN t.status = 'reopened'
             WHEN 'completed_this_month' THEN
               t.status IN ('resolved', 'closed')
               AND t.resolved_at >= date_trunc('month', now())
             ELSE FALSE
           END)`,
    [technicianId, group, filter ?? null]
  );
  const row = result.rows[0] as { total: string } | undefined;
  if (!row) throw new Error("Unable to count assigned technician jobs");
  return Number(row.total);
}

export async function listAssignedJobs(
  technicianId: string,
  group: TechnicianJobGroup,
  filter: TechnicianJobQuickFilter | undefined,
  page: number,
  limit: number
): Promise<{ items: TechnicianJobListItem[]; total: number }> {
  const offset = (page - 1) * limit;
  const result = await query(
    `SELECT t.id, t.title, t.status, t.priority, t.assigned_at, t.created_at,
            c.name AS category_name,
            COALESCE(c.name_ar, c.name) AS category_name_ar, u.unit_number, u.floor,
            b.name AS building_name, b.address, b.city,
            (SELECT i.url FROM ticket_images i WHERE i.ticket_id = t.id AND i.type = 'before'
             ORDER BY i.created_at LIMIT 1) AS thumbnail,
            COUNT(*) OVER () AS total
     FROM maintenance_tickets t
     JOIN ticket_categories c ON c.id = t.category_id
     JOIN units u ON u.id = t.unit_id
     JOIN buildings b ON b.id = u.building_id
     WHERE t.technician_id = $1
       AND CASE $2::text
             WHEN 'active'    THEN t.status IN ('assigned', 'in_progress', 'reopened')
             WHEN 'completed' THEN t.status IN ('resolved', 'closed')
             ELSE TRUE
           END
       AND ($5::text IS NULL OR CASE $5::text
             WHEN 'assigned' THEN t.status = 'assigned'
             WHEN 'in_progress' THEN t.status = 'in_progress'
             WHEN 'reopened' THEN t.status = 'reopened'
             WHEN 'completed_this_month' THEN
               t.status IN ('resolved', 'closed')
               AND t.resolved_at >= date_trunc('month', now())
             ELSE FALSE
           END)
     ORDER BY CASE WHEN t.status IN ('assigned', 'in_progress', 'reopened') THEN 0 ELSE 1 END,
              CASE t.priority WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END,
              t.assigned_at ASC NULLS LAST
     LIMIT $3 OFFSET $4`,
    [technicianId, group, limit, offset, filter ?? null]
  );

  const rows = result.rows as RawJobListRow[];
  const total = rows[0]
    ? Number(rows[0].total)
    : await countAssignedJobs(technicianId, group, filter);
  return { items: rows.map(toJobListItem), total };
}

export async function getAssignedJobSummary(
  technicianId: string
): Promise<TechnicianJobSummary> {
  const result = await query(
    `SELECT COUNT(*) FILTER (WHERE status = 'assigned')    AS assigned,
            COUNT(*) FILTER (WHERE status = 'in_progress') AS in_progress,
            COUNT(*) FILTER (WHERE status = 'reopened')    AS reopened,
            COUNT(*) FILTER (WHERE status IN ('resolved', 'closed')
                               AND resolved_at >= date_trunc('month', now())) AS completed_this_month
     FROM maintenance_tickets
     WHERE technician_id = $1`,
    [technicianId]
  );
  const row = result.rows[0] as RawJobSummary | undefined;
  if (!row) throw new Error("Unable to load technician job summary");

  return {
    assigned: Number(row.assigned),
    inProgress: Number(row.in_progress),
    reopened: Number(row.reopened),
    completedThisMonth: Number(row.completed_this_month),
  };
}

export async function getAssignedJobDetail(
  ticketId: string,
  technicianId: string
): Promise<TechnicianJobDetailRecord | null> {
  const ticketResult = await query(
    `SELECT t.id, t.title, t.description, t.status, t.priority, t.repair_cost,
            t.assigned_at, t.resolved_at, t.created_at, t.updated_at,
            c.name AS category_name,
            COALESCE(c.name_ar, c.name) AS category_name_ar, u.unit_number, u.floor,
            b.name AS building_name, b.address, b.city,
            ten.full_name AS tenant_name, ten.phone AS tenant_phone
     FROM maintenance_tickets t
     JOIN ticket_categories c ON c.id = t.category_id
     JOIN units u ON u.id = t.unit_id
     JOIN buildings b ON b.id = u.building_id
     JOIN users ten ON ten.id = t.tenant_id
     WHERE t.id = $1 AND t.technician_id = $2`,
    [ticketId, technicianId]
  );
  const row = ticketResult.rows[0] as RawJobDetailRow | undefined;
  if (!row) return null;

  const [imagesResult, historyResult] = await Promise.all([
    query(
      `SELECT i.id, i.url, i.type
       FROM ticket_images i
       JOIN maintenance_tickets t ON t.id = i.ticket_id
       WHERE i.ticket_id = $1 AND t.technician_id = $2
       ORDER BY i.created_at`,
      [ticketId, technicianId]
    ),
    query(
      `SELECT h.old_status, h.new_status, h.note, h.changed_at,
              usr.full_name AS changed_by_name, usr.role AS changed_by_role
       FROM ticket_status_history h
       JOIN maintenance_tickets t ON t.id = h.ticket_id
       JOIN users usr ON usr.id = h.changed_by
       WHERE h.ticket_id = $1 AND t.technician_id = $2
       ORDER BY h.changed_at`,
      [ticketId, technicianId]
    ),
  ]);

  const images = (imagesResult.rows as RawJobImageRow[]).map(
    (image): TechnicianJobImage => {
      if (!isTicketImageType(image.type)) {
        throw new Error(`Unexpected ticket image type returned by database: ${image.type}`);
      }
      return { id: image.id, url: image.url, type: image.type };
    }
  );

  const history = (historyResult.rows as RawTicketHistoryRow[]).map(
    (entry): TechnicianTicketHistoryItem => ({
      oldStatus: entry.old_status === null ? null : requireTicketStatus(entry.old_status),
      newStatus: requireTicketStatus(entry.new_status),
      note: entry.note,
      changedAt: entry.changed_at.toISOString(),
      changedByName: entry.changed_by_name,
      changedByRole: entry.changed_by_role,
    })
  );

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: requireTicketStatus(row.status),
    priority: requireTicketPriority(row.priority),
    categoryName: row.category_name,
    categoryNameAr: row.category_name_ar,
    unitNumber: row.unit_number,
    floor: row.floor,
    buildingName: row.building_name,
    address: row.address,
    city: row.city,
    tenant: {
      fullName: row.tenant_name,
      phone: row.tenant_phone,
    },
    repairCost: row.repair_cost === null ? null : Number(row.repair_cost),
    assignedAt: row.assigned_at?.toISOString() ?? null,
    resolvedAt: row.resolved_at?.toISOString() ?? null,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
    images,
    history,
  };
}

export async function transitionAssignedJob(
  ticketId: string,
  technicianId: string,
  changedBy: string,
  nextStatus: TechnicianTransition,
  note: string | undefined,
  repairCost: number | undefined,
  imageUrls: string[]
): Promise<"updated" | "not_found" | "invalid_transition"> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const ticketResult = await client.query<{ status: string }>(
      `SELECT status
       FROM maintenance_tickets
       WHERE id = $1 AND technician_id = $2
       FOR UPDATE`,
      [ticketId, technicianId]
    );
    const ticket = ticketResult.rows[0];
    if (!ticket) {
      await client.query("ROLLBACK");
      return "not_found";
    }

    if (!isTicketStatus(ticket.status)) {
      throw new Error(`Unexpected ticket status returned by database: ${ticket.status}`);
    }
    if (!canTransition("technician", ticket.status, nextStatus)) {
      await client.query("ROLLBACK");
      return "invalid_transition";
    }

    await client.query(
      `UPDATE maintenance_tickets
       SET status = $1::ticket_status,
           repair_cost = CASE
             WHEN $2::numeric IS NULL THEN repair_cost
             ELSE $2
           END,
           resolved_at = CASE
             WHEN $1::ticket_status = 'resolved'::ticket_status THEN NOW()
             WHEN $1::ticket_status = 'in_progress'::ticket_status THEN NULL
             ELSE resolved_at
           END,
           -- An unpaid repair bill is due 14 days after the work is done.
           payment_due_date = CASE
             WHEN $1::ticket_status = 'resolved'::ticket_status
                  AND tenant_paid = FALSE
                  AND COALESCE($2::numeric, repair_cost, 0) > 0
             THEN CURRENT_DATE + 14
             ELSE NULL
           END,
           updated_at = NOW()
       WHERE id = $3 AND technician_id = $4`,
      [nextStatus, repairCost ?? null, ticketId, technicianId]
    );
    await client.query(
      `INSERT INTO ticket_status_history
         (ticket_id, old_status, new_status, note, changed_by)
       VALUES ($1, $2, $3, $4, $5)`,
      [ticketId, ticket.status, nextStatus, note ?? null, changedBy]
    );
    for (const url of imageUrls) {
      await client.query(
        `INSERT INTO ticket_images (id, ticket_id, url, type)
         VALUES (gen_random_uuid(), $1, $2, 'after')`,
        [ticketId, url]
      );
    }
    await client.query("COMMIT");
    return "updated";
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
