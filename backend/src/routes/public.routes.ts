import { Router } from 'express';
import type { Request, Response } from 'express';
import { query } from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { searchPublicBuildingsController } from '../controllers/publicBuildingController.js';

const router = Router();

router.get('/buildings/search', searchPublicBuildingsController);

const DEFAULT_LEASE_RULES = [
  '1. Monthly rent is due on the agreed payment day each month without delay.',
  '2. Subletting or transferring the unit to third parties without written landlord approval is prohibited.',
  '3. Tenant must keep the unit clean, avoid structural alterations, and report maintenance issues promptly.',
].join('\n');

type BuildingRow = {
  id: string;
  name: string;
  address: string;
  city: string;
  floors: number | null;
  created_at: Date;
  landlord_name: string;
  landlord_email: string;
  landlord_phone: string | null;
};

type UnitRow = {
  id: string;
  building_id: string;
  unit_number: string;
  unit_type: string;
  floor: number;
  size_m2: string | null;
  bedrooms: number | null;
  monthly_rent: string;
  status: string;
  description: string | null;
  template_deposit: string | null;
  template_due_day: number | null;
  template_rules: string | null;
  template_document_url: string | null;
  template_document_name: string | null;
  active_lease_end: Date | string | null;
  past_leases_count: number;
  pending_requests_count: number;
};

type BuildingLeaseDocRow = {
  lease_id: string;
  building_id: string;
  unit_number: string;
  document_url: string;
  document_name: string | null;
};

function toIsoDateOrNull(val: Date | string | null): string | null {
  if (!val) return null;
  if (val instanceof Date) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return String(val).slice(0, 10);
}

// GET /api/public/buildings — public discovery feed with full building, unit, lease preview, and PDF docs
router.get(
  '/buildings',
  asyncHandler(async (_req: Request, res: Response) => {
    const [buildingsResult, unitsResult, docsResult] = await Promise.all([
      query(
        `SELECT b.id,
                b.name,
                b.address,
                b.city,
                b.floors,
                b.created_at,
                u.full_name AS landlord_name,
                u.email AS landlord_email,
                u.phone AS landlord_phone
         FROM buildings b
         JOIN users u ON u.id = b.landlord_id
         WHERE b.is_deleted = FALSE
         ORDER BY b.created_at DESC`
      ),
      query(
        `SELECT un.id,
                un.building_id,
                un.unit_number,
                un.unit_type,
                un.floor,
                un.size_m2,
                un.bedrooms,
                un.monthly_rent,
                un.status,
                un.description,
                latest_lease.deposit AS template_deposit,
                latest_lease.payment_due_day AS template_due_day,
                latest_lease.rules AS template_rules,
                latest_lease.document_url AS template_document_url,
                latest_lease.document_name AS template_document_name,
                active_lease.end_date AS active_lease_end,
                COALESCE(lease_counts.total_leases, 0)::int AS past_leases_count,
                COALESCE(req_counts.pending_count, 0)::int AS pending_requests_count
         FROM units un
         LEFT JOIN LATERAL (
           SELECT l.deposit, l.payment_due_day, l.rules, l.document_url, l.document_name
           FROM leases l
           WHERE l.unit_id = un.id
           ORDER BY (l.status = 'active') DESC, (l.document_url IS NOT NULL) DESC, l.created_at DESC
           LIMIT 1
         ) latest_lease ON TRUE
         LEFT JOIN LATERAL (
           SELECT l.end_date
           FROM leases l
           WHERE l.unit_id = un.id AND l.status = 'active'
           ORDER BY l.end_date DESC
           LIMIT 1
         ) active_lease ON TRUE
         LEFT JOIN LATERAL (
           SELECT COUNT(*)::int AS total_leases
           FROM leases l
           WHERE l.unit_id = un.id
         ) lease_counts ON TRUE
         LEFT JOIN LATERAL (
           SELECT COUNT(*)::int AS pending_count
           FROM rental_requests rr
           WHERE rr.unit_id = un.id AND rr.status = 'pending'
         ) req_counts ON TRUE
         WHERE un.is_deleted = FALSE
         ORDER BY un.floor ASC, un.unit_number ASC`
      ),
      query(
        `SELECT l.id AS lease_id,
                u.building_id,
                u.unit_number,
                l.document_url,
                l.document_name
         FROM leases l
         JOIN units u ON u.id = l.unit_id
         WHERE u.is_deleted = FALSE
           AND l.document_url IS NOT NULL
         ORDER BY (l.status = 'active') DESC, l.created_at DESC`
      ),
    ]);

    const docsByBuilding = new Map<
      string,
      Array<{
        lease_id: string;
        unit_number: string;
        document_url: string;
        document_name: string;
      }>
    >();

    for (const row of docsResult.rows as BuildingLeaseDocRow[]) {
      const list = docsByBuilding.get(row.building_id) ?? [];
      // Avoid duplicate identical document URLs in the same building summary list.
      if (!list.some((d) => d.document_url === row.document_url)) {
        list.push({
          lease_id: row.lease_id,
          unit_number: row.unit_number,
          document_url: row.document_url,
          document_name: row.document_name || 'Lease Agreement.pdf',
        });
      }
      docsByBuilding.set(row.building_id, list);
    }

    const unitsByBuilding = new Map<
      string,
      Array<{
        id: string;
        building_id: string;
        unit_number: string;
        unit_type: string;
        floor: number;
        size_m2: number | null;
        bedrooms: number | null;
        monthly_rent: number;
        status: string;
        description: string | null;
        pending_requests_count: number;
        lease_preview: {
          default_duration_months: number;
          suggested_deposit: number;
          payment_due_day: number;
          rules: string;
          document_url: string | null;
          document_name: string | null;
          current_lease_end_date: string | null;
          past_leases_count: number;
        };
      }>
    >();

    for (const row of unitsResult.rows as UnitRow[]) {
      const monthlyRent = Number(row.monthly_rent);
      const suggestedDeposit =
        row.template_deposit !== null
          ? Number(row.template_deposit)
          : Number((monthlyRent * 2).toFixed(2));
      const paymentDueDay = row.template_due_day ?? 1;
      const rules =
        row.template_rules && row.template_rules.trim().length > 0
          ? row.template_rules.trim()
          : DEFAULT_LEASE_RULES;

      // Fall back to the building's assigned lease document if this specific unit has none yet.
      const buildingDocs = docsByBuilding.get(row.building_id) ?? [];
      const fallbackDoc = buildingDocs[0] ?? null;
      const documentUrl =
        row.template_document_url ?? fallbackDoc?.document_url ?? null;
      const documentName = row.template_document_url
        ? row.template_document_name || 'Lease Agreement.pdf'
        : fallbackDoc?.document_name ?? null;

      const list = unitsByBuilding.get(row.building_id) ?? [];
      list.push({
        id: row.id,
        building_id: row.building_id,
        unit_number: row.unit_number,
        unit_type: row.unit_type,
        floor: row.floor,
        size_m2: row.size_m2 !== null ? Number(row.size_m2) : null,
        bedrooms: row.bedrooms,
        monthly_rent: monthlyRent,
        status: row.status,
        description: row.description,
        pending_requests_count: Number(row.pending_requests_count ?? 0),
        lease_preview: {
          default_duration_months: 12,
          suggested_deposit: suggestedDeposit,
          payment_due_day: paymentDueDay,
          rules,
          document_url: documentUrl,
          document_name: documentName,
          current_lease_end_date: toIsoDateOrNull(row.active_lease_end),
          past_leases_count: Number(row.past_leases_count ?? 0),
        },
      });
      unitsByBuilding.set(row.building_id, list);
    }

    const buildings = (buildingsResult.rows as BuildingRow[]).map((building) => {
      const units = unitsByBuilding.get(building.id) ?? [];
      const vacantUnits = units.filter((u) => u.status === 'vacant');
      const occupiedUnits = units.filter((u) => u.status === 'occupied');
      const maintenanceUnits = units.filter(
        (u) => u.status === 'under_maintenance'
      );
      const rentValues = (vacantUnits.length > 0 ? vacantUnits : units).map(
        (u) => u.monthly_rent
      );

      return {
        id: building.id,
        name: building.name,
        address: building.address,
        city: building.city,
        floors: building.floors ?? 0,
        created_at: building.created_at,
        landlord_name: building.landlord_name,
        landlord_email: building.landlord_email,
        landlord_phone: building.landlord_phone,
        total_units: units.length,
        vacant_units: vacantUnits.length,
        occupied_units: occupiedUnits.length,
        maintenance_units: maintenanceUnits.length,
        starting_rent: rentValues.length > 0 ? Math.min(...rentValues) : null,
        lease_documents: docsByBuilding.get(building.id) ?? [],
        units,
      };
    });

    res.status(200).json({
      success: true,
      message: 'OK',
      data: { buildings },
    });
  })
);

export default router;
