export const TICKET_STATUSES = [
  "open",
  "assigned",
  "in_progress",
  "resolved",
  "closed",
  "reopened",
] as const;

export type TicketStatus = (typeof TICKET_STATUSES)[number];
export type TechnicianJobQuickFilter =
  | "assigned"
  | "in_progress"
  | "reopened"
  | "completed_this_month";

export const TICKET_PRIORITIES = [
  "low",
  "medium",
  "high",
  "urgent",
] as const;

export type TicketPriority = (typeof TICKET_PRIORITIES)[number];
export type TechnicianJobGroup = "active" | "completed" | "all";
export type TechnicianTransition = Extract<TicketStatus, "in_progress" | "resolved">;
export type TicketImageType = "before" | "after";

export function isTicketStatus(value: string): value is TicketStatus {
  return TICKET_STATUSES.some((status) => status === value);
}

export function isTicketPriority(value: string): value is TicketPriority {
  return TICKET_PRIORITIES.some((priority) => priority === value);
}

export function isTicketImageType(value: string): value is TicketImageType {
  return value === "before" || value === "after";
}

export type TechnicianJobListItem = {
  id: string;
  title: string;
  status: TicketStatus;
  priority: TicketPriority;
  categoryName: string;
  categoryNameAr: string;
  unitNumber: string;
  floor: number | null;
  buildingName: string;
  address: string | null;
  city: string | null;
  thumbnail: string | null;
  assignedAt: string | null;
  createdAt: string;
};

export type TechnicianJobSummary = {
  assigned: number;
  inProgress: number;
  reopened: number;
  completedThisMonth: number;
};

export type TechnicianJobImage = {
  id: string;
  url: string;
  type: TicketImageType;
};

export type TechnicianTicketHistoryItem = {
  oldStatus: TicketStatus | null;
  newStatus: TicketStatus;
  note: string | null;
  changedAt: string;
  changedByName: string;
  changedByRole: string;
};

export type TechnicianJobDetailRecord = {
  id: string;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  categoryName: string;
  categoryNameAr: string;
  unitNumber: string;
  floor: number | null;
  buildingName: string;
  address: string | null;
  city: string | null;
  tenant: {
    fullName: string;
    phone: string | null;
  };
  repairCost: number | null;
  assignedAt: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
  images: TechnicianJobImage[];
  history: TechnicianTicketHistoryItem[];
};

export type TechnicianJobDetail = TechnicianJobDetailRecord & {
  allowedTransitions: TechnicianTransition[];
  lastReopenReason: string | null;
};

export type TechnicianJobsPagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};
