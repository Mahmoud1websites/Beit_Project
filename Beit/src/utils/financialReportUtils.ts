import type { BuildingFinancialRow, FinancialReportData } from '../types/landlord';

/** Formats `YYYY-MM` into a short month label for chart axes (e.g. `Dec 26`). */
export function formatShortMonthLabel(yearMonth: string, isRtl: boolean): string {
  const [yStr, mStr] = yearMonth.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  if (!year || !month) return yearMonth;

  const date = new Date(year, month - 1, 1);
  return new Intl.DateTimeFormat(isRtl ? 'ar-LB' : 'en-US', {
    month: 'short',
    year: '2-digit',
  }).format(date);
}

/** Formats a numeric percentage cleanly (e.g. `85%` or `85.5%`). */
export function formatPercent(value: number): string {
  const rounded = Number(value.toFixed(1));
  return Number.isInteger(rounded) ? `${rounded}%` : `${rounded.toFixed(1)}%`;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/** Exports the per-building financial performance table and monthly trend summary as CSV. */
export function exportFinancialReportCsv(report: FinancialReportData): void {
  const headers = [
    'Building',
    'City',
    'Total Units',
    'Occupied Units',
    'Occupancy %',
    'Active Leases',
    'Monthly Rent Roll (USD)',
    'Rent Billed (USD)',
    'Rent Collected (USD)',
    'Rent Collection %',
    'Rent Outstanding (USD)',
    'Maintenance Billed (USD)',
    'Maintenance Paid (USD)',
  ];

  const rows = report.buildingPerformance.map((row: BuildingFinancialRow) => [
    row.buildingName,
    row.city,
    row.totalUnits,
    row.occupiedUnits,
    row.occupancyRate.toFixed(1),
    row.activeLeases,
    row.monthlyRentRoll.toFixed(2),
    row.rentBilled.toFixed(2),
    row.rentCollected.toFixed(2),
    row.collectionRate.toFixed(1),
    row.rentOutstanding.toFixed(2),
    row.maintenanceBilled.toFixed(2),
    row.maintenanceCollected.toFixed(2),
  ]);

  const csvContent =
    '\uFEFF' +
    [headers, ...rows]
      .map((r) => r.map(escapeCsvCell).join(','))
      .join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `financial-report-${report.monthsWindow}m.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
