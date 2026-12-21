import type { FinancialReportData } from '../types/landlord';
import { apiClient } from './apiClient';

interface FinancialReportApiResponse {
  data: FinancialReportData;
}

/** Fetches aggregated landlord financial analytics, monthly trends, and building breakdowns. */
export async function fetchFinancialReport(params?: {
  buildingId?: string;
  months?: number;
}): Promise<FinancialReportData> {
  const query: Record<string, string | number> = {};
  if (params?.buildingId && params.buildingId !== 'all') {
    query.buildingId = params.buildingId;
  }
  if (params?.months) {
    query.months = params.months;
  }

  const response = await apiClient.get<FinancialReportApiResponse>(
    '/financial-report',
    { params: query }
  );
  return response.data.data;
}
