import type { PaymentMethod, RentStatus } from './rentLedger.js';

/** Monthly revenue and receivables series point for the trend chart. */
export interface FinancialMonthlyPoint {
  month: string;
  rentBilled: number;
  rentCollected: number;
  rentOutstanding: number;
  maintenanceBilled: number;
  maintenanceCollected: number;
  totalCollected: number;
  collectionRate: number;
}

/** Rent status slice (`paid`, `partial`, `overdue`, `pending`) with share percentage. */
export interface FinancialStatusSlice {
  status: RentStatus;
  count: number;
  amountDue: number;
  amountPaid: number;
  percentage: number;
}

/** Payment method breakdown across rent and maintenance payments. */
export interface FinancialMethodBreakdown {
  method: PaymentMethod;
  count: number;
  amount: number;
  percentage: number;
}

/** Unit occupancy distribution slice (`occupied`, `vacant`, `under_maintenance`). */
export interface FinancialOccupancySlice {
  status: 'occupied' | 'vacant' | 'under_maintenance';
  count: number;
  percentage: number;
  potentialRent: number;
}

/** Per-building financial & occupancy performance row. */
export interface BuildingFinancialRow {
  buildingId: string;
  buildingName: string;
  city: string;
  totalUnits: number;
  occupiedUnits: number;
  occupancyRate: number;
  activeLeases: number;
  monthlyRentRoll: number;
  rentBilled: number;
  rentCollected: number;
  rentOutstanding: number;
  collectionRate: number;
  maintenanceBilled: number;
  maintenanceCollected: number;
}

/** Portfolio-wide executive summary metrics & percentages. */
export interface FinancialReportSummary {
  totalRentBilled: number;
  totalRentCollected: number;
  totalRentOutstanding: number;
  rentCollectionRate: number;
  totalMaintenanceBilled: number;
  totalMaintenancePaid: number;
  totalMaintenanceUnpaid: number;
  maintenanceRecoveryRate: number;
  totalBilled: number;
  totalCollected: number;
  totalOutstanding: number;
  overallCollectionRate: number;
  totalSecurityDeposits: number;
  monthlyContractedRent: number;
  potentialMonthlyRent: number;
  totalBuildings: number;
  totalUnits: number;
  occupiedUnits: number;
  vacantUnits: number;
  maintenanceUnits: number;
  occupancyRate: number;
  activeLeasesCount: number;
  signedLeasesCount: number;
  leaseSignatureRate: number;
}

/** Query filters supported by `GET /api/financial-report`. */
export interface FinancialReportFilters {
  buildingId?: string | undefined;
  months?: number | undefined;
}

/** Selectable building option for filtering the Financial Report. */
export interface FinancialBuildingOption {
  id: string;
  name: string;
}

/** Full payload returned by `GET /api/financial-report`. */
export interface FinancialReportResponse {
  monthsWindow: number;
  selectedBuildingId: string;
  buildings: FinancialBuildingOption[];
  summary: FinancialReportSummary;
  monthlyTrend: FinancialMonthlyPoint[];
  rentStatusBreakdown: FinancialStatusSlice[];
  paymentMethods: FinancialMethodBreakdown[];
  occupancyBreakdown: FinancialOccupancySlice[];
  buildingPerformance: BuildingFinancialRow[];
}
