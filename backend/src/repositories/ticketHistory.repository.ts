import { pool } from "../config/db.js";
import type { TicketStatus } from "../models/technicianTicket.model.js";

export type TicketHistoryEntry = {
  oldStatus: TicketStatus | null;
  newStatus: TicketStatus;
  note: string | null;
  changedAt: string;
  changedByName: string;
  changedByRole: string;
};

/** Returns a ticket's steps, or null when it does not belong to this tenant or landlord. */
export async function findTicketHistory(
  ticketId: string,
  owner: { tenantId: string } | { landlordId: string }
): Promise<TicketHistoryEntry[] | null> {
  const [ownerColumn, ownerId] =
    "tenantId" in owner
      ? ["t.tenant_id", owner.tenantId]
      : ["b.landlord_id", owner.landlordId];
  const ticket = await pool.query(
    `SELECT 1
     FROM maintenance_tickets t
     JOIN units u ON u.id = t.unit_id
     JOIN buildings b ON b.id = u.building_id
     WHERE t.id = $1 AND ${ownerColumn} = $2`,
    [ticketId, ownerId]
  );
  if (ticket.rows.length === 0) return null;

  const result = await pool.query(
    `SELECT h.old_status, h.new_status, h.note, h.changed_at,
            usr.full_name AS changed_by_name, usr.role AS changed_by_role
     FROM ticket_status_history h
     JOIN users usr ON usr.id = h.changed_by
     WHERE h.ticket_id = $1
     ORDER BY h.changed_at`,
    [ticketId]
  );
  return result.rows.map((row) => ({
    oldStatus: row.old_status as TicketStatus | null,
    newStatus: row.new_status as TicketStatus,
    note: row.note as string | null,
    changedAt: (row.changed_at as Date).toISOString(),
    changedByName: row.changed_by_name as string,
    changedByRole: row.changed_by_role as string,
  }));
}
