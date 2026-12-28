import { pool } from '../config/db.js';
import type {
  BuildingFinancialRow,
  FinancialBuildingOption,
  FinancialMethodBreakdown,
  FinancialMonthlyPoint,
  FinancialOccupancySlice,
  FinancialReportFilters,
  FinancialReportResponse,
  FinancialReportSummary,
  FinancialStatusSlice,
} from '../types/financialReport.js';
import type { PaymentMethod, RentStatus } from '../types/rentLedger.js';
import {
  getCurrentYearMonth,
  syncMonthlyRentRecords,
} from './rentLedgerRepository.js';

function roundMoney(val: number): number {
  return Number(val.toFixed(2));
}

function pct(part: number, total: number): number {
  if (total <= 0) return 0;
  return Number(((part / total) * 100).toFixed(1));
}

/** Generates the last `count` months (`YYYY-MM`), oldest first, ending with current month. */
function buildMonthWindow(count: number): string[] {
  const now = new Date();
  const months: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    months.push(`${y}-${m}`);
  }
  return months;
}

/** Aggregates comprehensive portfolio financials, occupancy stats, monthly trends, and breakdowns. */
export async function buildFinancialReport(
  landlordId: string,
  filters: FinancialReportFilters = {}
): Promise<FinancialReportResponse> {
  const monthsWindow = filters.months ?? 6;
  const requestedBuildingId =
    filters.buildingId && filters.buildingId !== 'all'
      ? filters.buildingId
      : 'all';

  // Ensure current month's rent records are synced before aggregating.
  await syncMonthlyRentRecords(landlordId, getCurrentYearMonth());

  // 1. Fetch building options for the filter dropdown.
  const buildingOptsRes = await pool.query<{
    id: string;
    name: string;
    city: string;
  }>(
    `SELECT id, name, city
     FROM buildings
     WHERE landlord_id = $1 AND is_deleted = false
     ORDER BY name ASC`,
    [landlordId]
  );
  const buildings: FinancialBuildingOption[] = buildingOptsRes.rows.map(
    (b) => ({
      id: b.id,
      name: b.name,
    })
  );
  const selectedBuildingId =
    requestedBuildingId !== 'all' &&
    buildings.some((building) => building.id === requestedBuildingId)
      ? requestedBuildingId
      : 'all';
  const buildingFilterUuid =
    selectedBuildingId === 'all' ? null : selectedBuildingId;

  // 2. Units & occupancy stats (scoped by optional buildingId).
  const unitsRes = await pool.query<{
    id: string;
    building_id: string;
    building_name: string;
    building_city: string;
    status: 'occupied' | 'vacant' | 'under_maintenance';
    monthly_rent: string | number;
  }>(
    `SELECT u.id,
            u.building_id,
            b.name AS building_name,
            b.city AS building_city,
            -- A unit held for a tenant who has not answered yet is not rented.
            CASE
              WHEN u.status = 'occupied'
               AND EXISTS (SELECT 1 FROM leases l WHERE l.unit_id = u.id
                             AND l.status = 'active' AND l.awaiting_tenant)
               AND NOT EXISTS (SELECT 1 FROM leases l WHERE l.unit_id = u.id
                                 AND l.status = 'active' AND NOT l.awaiting_tenant)
              THEN 'vacant'
              ELSE u.status::text
            END AS status,
            u.monthly_rent
     FROM units u
     JOIN buildings b ON b.id = u.building_id
     WHERE u.is_deleted = false
       AND b.is_deleted = false
       AND b.landlord_id = $1
       AND ($2::uuid IS NULL OR b.id = $2::uuid)`,
    [landlordId, buildingFilterUuid]
  );

  // 3. Leases stats (scoped by optional buildingId).
  const leasesRes = await pool.query<{
    id: string;
    building_id: string;
    status: 'active' | 'expired' | 'terminated';
    monthly_rent: string | number;
    deposit: string | number;
    tenant_accepted: boolean;
  }>(
    `SELECT l.id,
            b.id AS building_id,
            l.status,
            l.monthly_rent,
            l.deposit,
            l.tenant_accepted
     FROM leases l
     JOIN units u ON u.id = l.unit_id
     JOIN buildings b ON b.id = u.building_id
     WHERE b.is_deleted = false
       AND l.tenant_id IS NOT NULL
       AND l.awaiting_tenant = FALSE
       AND b.landlord_id = $1
       AND ($2::uuid IS NULL OR b.id = $2::uuid)`,
    [landlordId, buildingFilterUuid]
  );

  // 4. Rent records inside the reporting window.
  const windowMonths = buildMonthWindow(monthsWindow);
  const startMonthIso = `${windowMonths[0]}-01`;

  const rentRes = await pool.query<{
    id: string;
    building_id: string;
    ym: string;
    amount_due: string | number;
    amount_paid: string | number;
    status: RentStatus;
  }>(
    `SELECT rr.id,
            b.id AS building_id,
            TO_CHAR(rr.period_month, 'YYYY-MM') AS ym,
            rr.amount_due,
            rr.amount_paid,
            rr.status
     FROM rent_records rr
     JOIN leases l ON l.id = rr.lease_id
     JOIN units u ON u.id = l.unit_id
     JOIN buildings b ON b.id = u.building_id
     WHERE b.is_deleted = false
       AND l.tenant_id IS NOT NULL
       AND b.landlord_id = $1
       AND rr.period_month >= $2::date
       AND ($3::uuid IS NULL OR b.id = $3::uuid)`,
    [landlordId, startMonthIso, buildingFilterUuid]
  );

  // 5. Rent payments inside the reporting window grouped by method.
  const rentMethodRes = await pool.query<{
    method: PaymentMethod;
    cnt: number;
    total: string | number;
  }>(
    `SELECT p.method,
            COUNT(*)::int AS cnt,
            COALESCE(SUM(p.amount), 0) AS total
     FROM payments p
     JOIN rent_records rr ON rr.id = p.rent_record_id
     JOIN leases l ON l.id = rr.lease_id
     JOIN units u ON u.id = l.unit_id
     JOIN buildings b ON b.id = u.building_id
     WHERE b.is_deleted = false
       AND l.tenant_id IS NOT NULL
       AND b.landlord_id = $1
       AND rr.period_month >= $2::date
       AND ($3::uuid IS NULL OR b.id = $3::uuid)
     GROUP BY p.method`,
    [landlordId, startMonthIso, buildingFilterUuid]
  );

  // 6. Maintenance tickets inside the reporting window.
  const maintRes = await pool.query<{
    id: string;
    building_id: string;
    ym: string;
    repair_cost: string | number | null;
    tenant_paid: boolean;
    tenant_payment_method: PaymentMethod | null;
  }>(
    `SELECT mt.id,
            b.id AS building_id,
            TO_CHAR(mt.created_at, 'YYYY-MM') AS ym,
            mt.repair_cost + mt.late_fee AS repair_cost,
            mt.tenant_paid,
            mt.tenant_payment_method
     FROM maintenance_tickets mt
     JOIN units u ON u.id = mt.unit_id
     JOIN buildings b ON b.id = u.building_id
     WHERE b.is_deleted = false
       AND b.landlord_id = $1
       AND mt.created_at >= $2::date
       AND ($3::uuid IS NULL OR b.id = $3::uuid)`,
    [landlordId, startMonthIso, buildingFilterUuid]
  );

  // Compute occupancy metrics & distribution.
  const totalUnits = unitsRes.rows.length;
  const occupiedUnits = unitsRes.rows.filter(
    (u) => u.status === 'occupied'
  ).length;
  const vacantUnits = unitsRes.rows.filter((u) => u.status === 'vacant').length;
  const maintenanceUnits = unitsRes.rows.filter(
    (u) => u.status === 'under_maintenance'
  ).length;
  const potentialMonthlyRent = roundMoney(
    unitsRes.rows.reduce((sum, u) => sum + Number(u.monthly_rent), 0)
  );

  const occupancyBreakdown: FinancialOccupancySlice[] = (
    ['occupied', 'vacant', 'under_maintenance'] as const
  ).map((st) => {
    const matching = unitsRes.rows.filter((u) => u.status === st);
    return {
      status: st,
      count: matching.length,
      percentage: pct(matching.length, totalUnits),
      potentialRent: roundMoney(
        matching.reduce((sum, u) => sum + Number(u.monthly_rent), 0)
      ),
    };
  });

  // Compute active lease & deposit metrics.
  const activeLeases = leasesRes.rows.filter((l) => l.status === 'active');
  const activeLeasesCount = activeLeases.length;
  const signedLeasesCount = activeLeases.filter(
    (l) => l.tenant_accepted
  ).length;
  const monthlyContractedRent = roundMoney(
    activeLeases.reduce((sum, l) => sum + Number(l.monthly_rent), 0)
  );
  const totalSecurityDeposits = roundMoney(
    activeLeases.reduce((sum, l) => sum + Number(l.deposit), 0)
  );

  // Compute rent billing totals & status breakdown.
  const totalRentBilled = roundMoney(
    rentRes.rows.reduce((sum, r) => sum + Number(r.amount_due), 0)
  );
  const totalRentCollected = roundMoney(
    rentRes.rows.reduce((sum, r) => sum + Number(r.amount_paid), 0)
  );
  const totalRentOutstanding = roundMoney(
    Math.max(0, totalRentBilled - totalRentCollected)
  );

  const rentStatusBreakdown: FinancialStatusSlice[] = (
    ['paid', 'partial', 'overdue', 'pending'] as const
  ).map((st) => {
    const rows = rentRes.rows.filter((r) => r.status === st);
    const amountDue = roundMoney(
      rows.reduce((sum, r) => sum + Number(r.amount_due), 0)
    );
    const amountPaid = roundMoney(
      rows.reduce((sum, r) => sum + Number(r.amount_paid), 0)
    );
    return {
      status: st,
      count: rows.length,
      amountDue,
      amountPaid,
      percentage: pct(rows.length, rentRes.rows.length),
    };
  });

  // Compute maintenance totals.
  const totalMaintenanceBilled = roundMoney(
    maintRes.rows.reduce((sum, m) => sum + Number(m.repair_cost ?? 0), 0)
  );
  const totalMaintenancePaid = roundMoney(
    maintRes.rows.reduce(
      (sum, m) => sum + (m.tenant_paid ? Number(m.repair_cost ?? 0) : 0),
      0
    )
  );
  const totalMaintenanceUnpaid = roundMoney(
    Math.max(0, totalMaintenanceBilled - totalMaintenancePaid)
  );

  const totalBilled = roundMoney(totalRentBilled + totalMaintenanceBilled);
  const totalCollected = roundMoney(totalRentCollected + totalMaintenancePaid);
  const totalOutstanding = roundMoney(
    totalRentOutstanding + totalMaintenanceUnpaid
  );

  // Combine rent + maintenance payment method counts & amounts.
  const methodTotals = new Map<PaymentMethod, { count: number; amount: number }>();
  for (const m of ['cash', 'bank_transfer', 'card', 'other'] as const) {
    methodTotals.set(m, { count: 0, amount: 0 });
  }
  for (const row of rentMethodRes.rows) {
    const cur = methodTotals.get(row.method) ?? { count: 0, amount: 0 };
    cur.count += Number(row.cnt);
    cur.amount = roundMoney(cur.amount + Number(row.total));
    methodTotals.set(row.method, cur);
  }
  for (const row of maintRes.rows) {
    if (row.tenant_paid && row.tenant_payment_method) {
      const cur = methodTotals.get(row.tenant_payment_method) ?? {
        count: 0,
        amount: 0,
      };
      cur.count += 1;
      cur.amount = roundMoney(cur.amount + Number(row.repair_cost ?? 0));
      methodTotals.set(row.tenant_payment_method, cur);
    }
  }
  const methodGrandTotal = Array.from(methodTotals.values()).reduce(
    (s, v) => s + v.amount,
    0
  );
  const paymentMethods: FinancialMethodBreakdown[] = (
    ['cash', 'bank_transfer', 'card', 'other'] as const
  ).map((method) => {
    const entry = methodTotals.get(method) ?? { count: 0, amount: 0 };
    return {
      method,
      count: entry.count,
      amount: entry.amount,
      percentage: pct(entry.amount, methodGrandTotal),
    };
  });

  // Build chronological monthly cash-flow trend across the window.
  const monthlyTrend: FinancialMonthlyPoint[] = windowMonths.map((ym) => {
    const monthRent = rentRes.rows.filter((r) => r.ym === ym);
    const rentBilled = roundMoney(
      monthRent.reduce((s, r) => s + Number(r.amount_due), 0)
    );
    const rentCollected = roundMoney(
      monthRent.reduce((s, r) => s + Number(r.amount_paid), 0)
    );
    const rentOutstanding = roundMoney(
      Math.max(0, rentBilled - rentCollected)
    );

    const monthMaint = maintRes.rows.filter((m) => m.ym === ym);
    const maintenanceBilled = roundMoney(
      monthMaint.reduce((s, m) => s + Number(m.repair_cost ?? 0), 0)
    );
    const maintenanceCollected = roundMoney(
      monthMaint.reduce(
        (s, m) => s + (m.tenant_paid ? Number(m.repair_cost ?? 0) : 0),
        0
      )
    );
    const totalMonthCollected = roundMoney(rentCollected + maintenanceCollected);
    const totalMonthBilled = roundMoney(rentBilled + maintenanceBilled);

    return {
      month: ym,
      rentBilled,
      rentCollected,
      rentOutstanding,
      maintenanceBilled,
      maintenanceCollected,
      totalCollected: totalMonthCollected,
      collectionRate: pct(totalMonthCollected, totalMonthBilled),
    };
  });

  // Build per-building financial performance table.
  const scopedBuildings =
    selectedBuildingId === 'all'
      ? buildingOptsRes.rows
      : buildingOptsRes.rows.filter((b) => b.id === selectedBuildingId);

  const buildingPerformance: BuildingFinancialRow[] = scopedBuildings.map(
    (b) => {
      const bUnits = unitsRes.rows.filter((u) => u.building_id === b.id);
      const bOccupied = bUnits.filter((u) => u.status === 'occupied').length;
      const bActiveLeases = activeLeases.filter((l) => l.building_id === b.id);
      const bRent = rentRes.rows.filter((r) => r.building_id === b.id);
      const bMaint = maintRes.rows.filter((m) => m.building_id === b.id);

      const rentBilled = roundMoney(
        bRent.reduce((s, r) => s + Number(r.amount_due), 0)
      );
      const rentCollected = roundMoney(
        bRent.reduce((s, r) => s + Number(r.amount_paid), 0)
      );
      const rentOutstanding = roundMoney(Math.max(0, rentBilled - rentCollected));
      const maintenanceBilled = roundMoney(
        bMaint.reduce((s, m) => s + Number(m.repair_cost ?? 0), 0)
      );
      const maintenanceCollected = roundMoney(
        bMaint.reduce(
          (s, m) => s + (m.tenant_paid ? Number(m.repair_cost ?? 0) : 0),
          0
        )
      );

      return {
        buildingId: b.id,
        buildingName: b.name,
        city: b.city,
        totalUnits: bUnits.length,
        occupiedUnits: bOccupied,
        occupancyRate: pct(bOccupied, bUnits.length),
        activeLeases: bActiveLeases.length,
        monthlyRentRoll: roundMoney(
          bActiveLeases.reduce((s, l) => s + Number(l.monthly_rent), 0)
        ),
        rentBilled,
        rentCollected,
        rentOutstanding,
        collectionRate: pct(rentCollected, rentBilled),
        maintenanceBilled,
        maintenanceCollected,
      };
    }
  );

  const summary: FinancialReportSummary = {
    totalRentBilled,
    totalRentCollected,
    totalRentOutstanding,
    rentCollectionRate: pct(totalRentCollected, totalRentBilled),
    totalMaintenanceBilled,
    totalMaintenancePaid,
    totalMaintenanceUnpaid,
    maintenanceRecoveryRate: pct(totalMaintenancePaid, totalMaintenanceBilled),
    totalBilled,
    totalCollected,
    totalOutstanding,
    overallCollectionRate: pct(totalCollected, totalBilled),
    totalSecurityDeposits,
    monthlyContractedRent,
    potentialMonthlyRent,
    totalBuildings: scopedBuildings.length,
    totalUnits,
    occupiedUnits,
    vacantUnits,
    maintenanceUnits,
    occupancyRate: pct(occupiedUnits, totalUnits),
    activeLeasesCount,
    signedLeasesCount,
    leaseSignatureRate: pct(signedLeasesCount, activeLeasesCount),
  };

  return {
    monthsWindow,
    selectedBuildingId,
    buildings,
    summary,
    monthlyTrend,
    rentStatusBreakdown,
    paymentMethods,
    occupancyBreakdown,
    buildingPerformance,
  };
}
