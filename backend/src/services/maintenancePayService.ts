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
  landlordId: string,
  filters: MaintenancePayFilters = {}
): Promise<MaintenancePayResponse> {
  return findMaintenancePayments(landlordId, filters);
}

/** Marks a maintenance ticket as paid by the tenant. */
export async function recordMaintenancePayment(
  landlordId: string,
  ticketId: string,
  dto: RecordMaintenancePaymentDto
): Promise<MaintenancePayItem> {
  return markMaintenanceTicketPaidInDb(landlordId, ticketId, dto);
}

/** Resets a maintenance ticket payment status back to unpaid. */
export async function markMaintenanceUnpaid(
  landlordId: string,
  ticketId: string
): Promise<MaintenancePayItem> {
  return markMaintenanceTicketUnpaidInDb(landlordId, ticketId);
}
