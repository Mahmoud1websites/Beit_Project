import * as statsRepository from "../repositories/stats.repository.js";

function roundOne(value: number): number {
  return Math.round(value * 10) / 10;
}

export async function getAdminStats() {
  const [landlords, byRegion, units, tickets, monthly] = await Promise.all([
    statsRepository.getLandlordTotals(),
    statsRepository.getBuildingsByRegion(),
    statsRepository.getUnitTotals(),
    statsRepository.getTicketsThisMonth(),
    statsRepository.getMonthlySeries(),
  ]);

  return {
    landlords,
    buildings: {
      total: byRegion.reduce((sum, item) => sum + item.count, 0),
      by_region: byRegion,
    },
    units: {
      ...units,
      occupancy_pct:
        units.total === 0 ? 0 : roundOne((units.occupied / units.total) * 100),
    },
    tickets: {
      this_month: tickets.total,
      avg_resolution_days: roundOne(tickets.avgDays),
    },
    monthly,
  };
}