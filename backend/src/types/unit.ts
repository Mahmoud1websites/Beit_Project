/** Allowed unit categories matching the PostgreSQL `unit_type` enum. */
export type UnitType = 'apartment' | 'shop' | 'office' | 'studio';

/** Allowed occupancy/maintenance states matching the PostgreSQL `unit_status` enum. */
export type UnitStatus = 'vacant' | 'occupied' | 'under_maintenance';

/** Summary of a single lease entry shown in a unit's lease history list. */
export interface UnitLeaseHistoryItem {
  id: string;
  tenantName: string;
  startDate: string;
  endDate: string;
  status: string;
  awaitingTenant: boolean;
}

/** Full unit DTO returned by `/api/units`, including derived active-lease metadata. */
export interface UnitRecord {
  id: string;
  buildingId: string;
  buildingName: string;
  unitNumber: string;
  unitType: UnitType;
  floor: number;
  sizeM2: number | null;
  bedrooms: number | null;
  monthlyRent: number;
  status: UnitStatus;
  description: string | null;
  currentTenantName: string | null;
  leaseEndsAt: string | null;
  activeLeaseId: string | null;
  /** The unit is held while a tenant decides on the lease they were sent. */
  awaitingTenant: boolean;
  leaseHistory: UnitLeaseHistoryItem[];
  createdAt: string;
  updatedAt: string;
}

/** Payload required to create a new unit in a building. */
export interface CreateUnitDto {
  buildingId: string;
  unitNumber: string;
  unitType: UnitType;
  floor: number;
  sizeM2?: number | null | undefined;
  bedrooms?: number | null | undefined;
  monthlyRent: number;
  status: UnitStatus;
  description?: string | null | undefined;
}

/** Payload used when updating an existing unit (same editable fields as creation). */
export type UpdateUnitDto = CreateUnitDto;
