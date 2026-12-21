import { buildFinancialReport } from '../repositories/financialReportRepository.js';
import type {
  FinancialReportFilters,
  FinancialReportResponse,
} from '../types/financialReport.js';

/** Generates the Landlord Financial Report with revenue, occupancy, trends, and breakdowns. */
export async function getFinancialReport(
  filters: FinancialReportFilters = {}
): Promise<FinancialReportResponse> {
  return buildFinancialReport(filters);
}
