import { Router } from 'express';
import type { Request, Response } from 'express';
import { query } from '../config/db.js';
import { expireEndedLeases } from '../repositories/billingRepository.js';
import {
  mapOfferedTerms,
  OFFERED_TERMS_COLUMNS,
  OFFERED_TERMS_JOIN,
  type OfferedTermsRow,
} from '../repositories/leaseTermsRepository.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

type BuildingRow = {
  id: string;
  name: string;
  address: string;
  city: string;
  floors: number | null;
  image_url: string | null;
  created_at: Date;
  landlord_name: string;
  landlord_email: string;
  landlord_phone: string | null;
};

type UnitRow = OfferedTermsRow & {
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
  active_lease_end: Date | string | null;
  past_leases_count: number;
  pending_requests_count: number;
};

type BuildingLeaseDocRow = {
  lease_id: string;
  building_id: string;
  unit_number: string | null;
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
    await expireEndedLeases();
    const [buildingsResult, unitsResult, docsResult] = await Promise.all([
      query(
        `SELECT b.id,
                b.name,
                b.address,
                b.city,
                b.floors,
                b.image_url,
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
        `SELECT u.id,
                u.building_id,
                u.unit_number,
                u.unit_type,
                u.floor,
                u.size_m2,
                u.bedrooms,
                u.monthly_rent,
                u.status,
                u.description,
                ${OFFERED_TERMS_COLUMNS},
                active_lease.end_date AS active_lease_end,
                COALESCE(lease_counts.total_leases, 0)::int AS past_leases_count,
                COALESCE(req_counts.pending_count, 0)::int AS pending_requests_count
         FROM units u
         ${OFFERED_TERMS_JOIN}
         LEFT JOIN LATERAL (
           SELECT l.end_date
           FROM leases l
           WHERE l.unit_id = u.id AND l.status = 'active' AND l.awaiting_tenant = FALSE
           ORDER BY l.end_date DESC
           LIMIT 1
         ) active_lease ON TRUE
         LEFT JOIN LATERAL (
           SELECT COUNT(*)::int AS total_leases
           FROM leases l
           WHERE l.unit_id = u.id AND l.tenant_id IS NOT NULL
         ) lease_counts ON TRUE
         LEFT JOIN LATERAL (
           SELECT COUNT(*)::int AS pending_count
           FROM rental_requests rr
           WHERE rr.unit_id = u.id AND rr.status = 'pending'
         ) req_counts ON TRUE
         WHERE u.is_deleted = FALSE
         ORDER BY u.floor ASC, u.unit_number ASC`
      ),
      query(
        // Only documents the landlord offers to new tenants. Signed contracts stay private.
        `SELECT lt.id AS lease_id,
                lt.building_id,
                u.unit_number,
                lt.document_url,
                lt.document_name
         FROM lease_terms lt
         LEFT JOIN units u ON u.id = lt.unit_id
         WHERE lt.document_url IS NOT NULL
           AND (lt.unit_id IS NULL OR u.is_deleted = FALSE)
         ORDER BY lt.unit_id NULLS FIRST`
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
          unit_number: row.unit_number ?? 'All units',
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
      const terms = mapOfferedTerms(row);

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
          default_duration_months: terms.durationMonths,
          suggested_deposit: terms.deposit,
          payment_due_day: terms.paymentDueDay,
          rules: terms.rules,
          document_url: terms.documentUrl,
          document_name: terms.documentName,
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
        image_url: building.image_url,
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
