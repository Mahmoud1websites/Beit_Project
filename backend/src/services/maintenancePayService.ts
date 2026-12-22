import {
  findMaintenancePayments,
  MaintenanceTicketNotFoundError,
  markMaintenanceTicketPaidInDb,
  markMaintenanceTicketUnpaidInDb,
  MissingRepairCostError,
} from '../repositories/maintenancePayRepository.js';
import type {
  MaintenancePayFilters,
  MaintenancePayItem,
  MaintenancePayResponse,
  RecordMaintenancePaymentDto,
} from '../types/maintenancePay.js';

export { MaintenanceTicketNotFoundError, MissingRepairCostError };

/** Lists maintenance fix charges, technician assignments, ticket statuses, and payment states. */
export async function listMaintenancePayments(
  filters: MaintenancePayFilters = {}
): Promise<MaintenancePayResponse> {
  return findMaintenancePayments(filters);
}

/** Marks a maintenance ticket as paid by the tenant. */
export async function recordMaintenancePayment(
  ticketId: string,
  dto: RecordMaintenancePaymentDto,
  actorId?: string
): Promise<MaintenancePayItem> {
  return markMaintenanceTicketPaidInDb(ticketId, dto, actorId);
}

/** Resets a maintenance ticket payment status back to unpaid. */
export async function markMaintenanceUnpaid(
  ticketId: string
): Promise<MaintenancePayItem> {
  return markMaintenanceTicketUnpaidInDb(ticketId);
}
