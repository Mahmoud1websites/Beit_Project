import { pool } from '../config/db.js';
import type {
  LandlordRentalRequestRecord,
  RentalRequestStatus,
} from '../types/rentalRequest.js';
import { AppError } from '../utils/AppError.js';

interface RentalRequestRow {
  id: string;
  unit_id: string;
  unit_number: string;
  unit_type: string;
  building_id: string;
  building_name: string;
  monthly_rent: string | number;
  unit_status: string;
  tenant_id: string;
  tenant_name: string;
  tenant_email: string;
  tenant_phone: string | null;
  status: RentalRequestStatus;
  created_at: Date | string;
  updated_at: Date | string;
}

function mapRentalRequest(row: RentalRequestRow): LandlordRentalRequestRecord {
  return {
    id: row.id,
    unitId: row.unit_id,
    unitNumber: row.unit_number,
    unitType: row.unit_type,
    buildingId: row.building_id,
    buildingName: row.building_name,
    monthlyRent: Number(row.monthly_rent),
    unitStatus: row.unit_status,
    tenantId: row.tenant_id,
    tenantName: row.tenant_name,
    tenantEmail: row.tenant_email,
    tenantPhone: row.tenant_phone,
    status: row.status,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
    updatedAt:
      row.updated_at instanceof Date
        ? row.updated_at.toISOString()
        : String(row.updated_at),
  };
}

const RENTAL_REQUEST_SELECT = `
  SELECT rr.id,
         rr.unit_id,
         u.unit_number,
         u.unit_type::text AS unit_type,
         b.id AS building_id,
         b.name AS building_name,
         u.monthly_rent,
         u.status::text AS unit_status,
         rr.tenant_id,
         tenant.full_name AS tenant_name,
         tenant.email AS tenant_email,
         tenant.phone AS tenant_phone,
         rr.status,
         rr.created_at,
         rr.updated_at
  FROM rental_requests rr
  JOIN units u ON u.id = rr.unit_id
  JOIN buildings b ON b.id = u.building_id
  JOIN users tenant ON tenant.id = rr.tenant_id
`;

export async function insertRentalRequest(
  tenantId: string,
  unitId: string
): Promise<{ id: string }> {
  const result = await pool.query<{ id: string }>(
    `WITH available_unit AS (
       SELECT u.id
       FROM units u
       JOIN buildings b ON b.id = u.building_id
       WHERE u.id = $2
         AND u.is_deleted = false
         AND u.status = 'vacant'
         AND b.is_deleted = false
       FOR UPDATE OF u
     )
     INSERT INTO rental_requests (unit_id, tenant_id)
     SELECT available_unit.id, $1
     FROM available_unit
     ON CONFLICT (unit_id, tenant_id) WHERE status = 'pending'
     DO UPDATE SET updated_at = NOW()
     RETURNING id`,
    [tenantId, unitId]
  );

  const request = result.rows[0];
  if (!request) {
    throw new AppError('This unit is no longer available for rent', 409);
  }
  return request;
}

export async function findLandlordRentalRequests(
  landlordId: string
): Promise<LandlordRentalRequestRecord[]> {
  const result = await pool.query<RentalRequestRow>(
    `${RENTAL_REQUEST_SELECT}
     WHERE b.landlord_id = $1
     ORDER BY
       CASE rr.status
         WHEN 'pending' THEN 0
         WHEN 'accepted' THEN 1
         ELSE 2
       END,
       rr.created_at DESC`,
    [landlordId]
  );
  return result.rows.map(mapRentalRequest);
}

export async function rejectLandlordRentalRequest(
  landlordId: string,
  requestId: string
): Promise<void> {
  const result = await pool.query<{ id: string }>(
    `UPDATE rental_requests rr
     SET status = 'rejected',
         updated_at = NOW()
     FROM units u
     JOIN buildings b ON b.id = u.building_id
     WHERE rr.id = $1
       AND rr.unit_id = u.id
       AND rr.status = 'pending'
       AND b.landlord_id = $2
     RETURNING rr.id`,
    [requestId, landlordId]
  );

  if (result.rows.length === 0) {
    throw new AppError('Pending rental request not found', 404);
  }
}
