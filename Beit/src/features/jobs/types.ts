export type TicketStatus =
  | "open"
  | "assigned"
  | "in_progress"
  | "resolved"
  | "closed"
  | "reopened";

export type TicketPriority = "low" | "medium" | "high" | "urgent";
export type JobGroup = "active" | "completed" | "all";
export type JobQuickFilter =
  | "assigned"
  | "in_progress"
  | "reopened"
  | "completed_this_month";
export type TicketImageType = "before" | "after";
export type JobTransition = "in_progress" | "resolved";

export type JobListItem = {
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

export type JobSummary = {
  assigned: number;
  inProgress: number;
  reopened: number;
  completedThisMonth: number;
};

export type JobsPagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type JobImage = {
  id: string;
  url: string;
  type: TicketImageType;
};

export type JobHistoryEntry = {
  oldStatus: TicketStatus | null;
  newStatus: TicketStatus;
  note: string | null;
  changedAt: string;
  changedByName: string;
  changedByRole: string;
};

export type JobDetail = {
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
  images: JobImage[];
  history: JobHistoryEntry[];
  allowedTransitions: JobTransition[];
  lastReopenReason: string | null;
};

export type AssignedJobsQuery = {
  group: JobGroup;
  filter: JobQuickFilter | null;
  page: number;
  limit: number;
};

export type AssignedJobsResult = {
  items: JobListItem[];
  pagination: JobsPagination;
};

export type JobTransitionInput = {
  status: JobTransition;
  repairCost?: number;
  afterPhotos?: File[];
  note?: string;
};
