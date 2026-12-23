import type {
  TechnicianTransition,
  TicketStatus,
} from "../models/technicianTicket.model.js";

export type TicketWorkflowRole = "technician" | "tenant" | "landlord";

const transitions: Record<
  TicketWorkflowRole,
  Partial<Record<TicketStatus, readonly TechnicianTransition[]>>
> = {
  technician: {
    assigned: ["in_progress"],
    reopened: ["in_progress"],
    in_progress: ["resolved"],
  },
  tenant: {},
  landlord: {},
};

export function allowedTransitions(
  role: TicketWorkflowRole,
  from: TicketStatus
): TechnicianTransition[] {
  return [...(transitions[role][from] ?? [])];
}

export function canTransition(
  role: TicketWorkflowRole,
  from: TicketStatus,
  to: TicketStatus
): boolean {
  return allowedTransitions(role, from).some((status) => status === to);
}
