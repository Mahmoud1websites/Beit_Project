import type { PaymentMethod } from './rentLedger.js';

/** Maintenance workflow status values matching `ticket_status` PostgreSQL enum. */
export type TicketStatus =
  | 'open'
  | 'assigned'
  | 'in_progress'
  | 'resolved'
  | 'closed'
  | 'reopened';

/** Ticket urgency priority values matching `ticket_priority` PostgreSQL enum. */
export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent';

/** Payment filter choices for the Maintenance Pay list. */
export type MaintenancePaymentFilter = 'all' | 'paid' | 'unpaid';

/** Selectable technician item for filtering maintenance payments. */
export interface TechnicianFilterOption {
  id: string;
  fullName: string;
  email: string;
}

/** Single maintenance fix payment record joined with unit, building, tenant, category, and technician. */
export interface MaintenancePayItem {
  id: string;
  title: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  categoryId: string;
  categoryName: string;
  categoryNameAr: string;
  unitId: string;
  unitNumber: string;
  buildingId: string;
  buildingName: string;
  tenantId: string;
  tenantName: string;
  tenantEmail: string;
  technicianId: string | null;
  technicianName: string | null;
  technicianEmail: string | null;
  repairCost: number | null;
  lateFee: number;
  /** Repair cost plus late fee. */
  totalDue: number;
  paymentDueDate: string | null;
  tenantPaid: boolean;
  tenantPaidAt: string | null;
  tenantPaymentMethod: PaymentMethod | null;
  recordedByName: string | null;
  assignedAt: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Aggregated summary totals across all maintenance tickets. */
export interface MaintenancePaySummary {
  totalRepairCost: number;
  collectedAmount: number;
  unpaidAmount: number;
  totalCount: number;
  paidCount: number;
  unpaidCount: number;
}

/** Query filters supported by `GET /api/maintenance-pay`. */
export interface MaintenancePayFilters {
  status?: 'all' | TicketStatus | undefined;
  paymentStatus?: MaintenancePaymentFilter | undefined;
  technicianId?: string | undefined;
}

/** Full payload returned by `GET /api/maintenance-pay`. */
export interface MaintenancePayResponse {
  summary: MaintenancePaySummary;
  technicians: TechnicianFilterOption[];
  items: MaintenancePayItem[];
}

/** Payload for marking a maintenance fix as paid by the tenant. */
export interface RecordMaintenancePaymentDto {
  repairCost?: number | undefined;
  method: PaymentMethod;
  paidAt?: string | undefined;
}
