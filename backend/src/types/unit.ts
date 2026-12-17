export type UnitType = 'apartment' | 'shop' | 'office' | 'studio';

export type UnitStatus = 'vacant' | 'occupied' | 'under_maintenance';

export interface UnitLeaseHistoryItem {
  id: string;
  tenantName: string;
  startDate: string;
  endDate: string;
  status: string;
}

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
  leaseHistory: UnitLeaseHistoryItem[];
  createdAt: string;
  updatedAt: string;
}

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

export type UpdateUnitDto = CreateUnitDto;
