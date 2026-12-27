import { AppError } from "../utils/AppError.js";
import * as technicianTicketRepository from "../repositories/technicianTicket.repository.js";
import type {
  TechnicianJobDetail,
  TechnicianJobListItem,
  TechnicianJobSummary,
  TechnicianJobsPagination,
  TechnicianTransition,
} from "../models/technicianTicket.model.js";
import { allowedTransitions } from "../utils/ticketWorkflow.js";
import { notifyTicketResolved } from "./notification.service.js";
import type { AssignedJobsQuery } from "../validators/technicianTicket.validators.js";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function listAssignedJobs(
  technicianId: string,
  input: AssignedJobsQuery
): Promise<{
  items: TechnicianJobListItem[];
  pagination: TechnicianJobsPagination;
}> {
  const { items, total } = await technicianTicketRepository.listAssignedJobs(
    technicianId,
    input.filter === "completed_this_month" ? "completed" : input.group,
    input.filter,
    input.page,
    input.limit
  );

  return {
    items,
    pagination: {
      page: input.page,
      limit: input.limit,
      total,
      totalPages: Math.ceil(total / input.limit),
    },
  };
}

export async function getAssignedJobSummary(
  technicianId: string
): Promise<TechnicianJobSummary> {
  return technicianTicketRepository.getAssignedJobSummary(technicianId);
}

export async function getAssignedJobDetail(
  technicianId: string,
  ticketId: string
): Promise<TechnicianJobDetail> {
  if (!UUID_RE.test(ticketId)) {
    throw new AppError("Ticket not found", 404, undefined, "NOT_FOUND");
  }

  const detail = await technicianTicketRepository.getAssignedJobDetail(
    ticketId,
    technicianId
  );
  if (!detail) {
    throw new AppError("Ticket not found", 404, undefined, "NOT_FOUND");
  }

  let lastReopenReason: string | null = null;
  if (detail.status === "reopened") {
    for (let index = detail.history.length - 1; index >= 0; index -= 1) {
      const entry = detail.history[index];
      if (entry?.newStatus === "reopened") {
        lastReopenReason = entry.note;
        break;
      }
    }
  }

  return {
    ...detail,
    allowedTransitions: allowedTransitions("technician", detail.status),
    lastReopenReason,
  };
}

export async function transitionAssignedJob(
  technicianId: string,
  ticketId: string,
  nextStatus: TechnicianTransition,
  note: string | undefined,
  repairCost: number | undefined,
  afterPhotoUrls: string[]
): Promise<TechnicianJobDetail> {
  if (!UUID_RE.test(ticketId)) {
    throw new AppError("Ticket not found", 404, undefined, "NOT_FOUND");
  }

  const result = await technicianTicketRepository.transitionAssignedJob(
    ticketId,
    technicianId,
    technicianId,
    nextStatus,
    note,
    repairCost,
    afterPhotoUrls
  );
  if (result === "not_found") {
    throw new AppError("Ticket not found", 404, undefined, "NOT_FOUND");
  }
  if (result === "invalid_transition") {
    throw new AppError(
      "This job cannot be moved to the selected status",
      409,
      undefined,
      "INVALID_TICKET_TRANSITION"
    );
  }

  if (nextStatus === "resolved") await notifyTicketResolved(ticketId);
  return getAssignedJobDetail(technicianId, ticketId);
}
