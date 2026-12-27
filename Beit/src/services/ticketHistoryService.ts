import type { JobHistoryEntry } from '../features/jobs/types';
import type { ApiResponse } from '../types/auth.types';
import { api } from './api';

export type TicketHistoryViewer = 'tenant' | 'landlord';

/** Fetches every status change of a ticket, oldest first. */
export async function fetchTicketHistory(
  viewer: TicketHistoryViewer,
  ticketId: string
): Promise<JobHistoryEntry[]> {
  const response = await api.get<ApiResponse<{ items: JobHistoryEntry[] }>>(
    `/${viewer}/tickets/${encodeURIComponent(ticketId)}/history`
  );
  return response.data.data.items;
}
