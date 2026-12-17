export type LandlordNavId =
  | 'dashboard'
  | 'buildings'
  | 'units'
  | 'leases'
  | 'rent-ledger'
  | 'tickets'
  | 'technicians'
  | 'maintenance-pay'
  | 'financial-report'
  | 'settings';

export type LandlordIconName =
  | 'dashboard'
  | 'buildings'
  | 'units'
  | 'leases'
  | 'rent'
  | 'tickets'
  | 'technicians'
  | 'maintenance-pay'
  | 'financial-report'
  | 'settings';

export interface LandlordNavItem {
  id: LandlordNavId;
  route: string;
  label: string;
  labelAr: string;
  icon: LandlordIconName;
  badge?: number;
  section: 'main' | 'footer';
}

export interface LandlordOutletContext {
  isRtl: boolean;
}

export interface Building {
  id: string;
  landlordId: string;
  name: string;
  address: string;
  city: string;
  floors: number | null;
  unitCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface BuildingFormValues {
  name: string;
  address: string;
  city: string;
  floors: string;
}

export type BuildingFormErrors = Partial<Record<keyof BuildingFormValues, string>>;

export type UnitType = 'apartment' | 'shop' | 'office' | 'studio';

export type UnitStatus = 'vacant' | 'occupied' | 'under_maintenance';

export interface UnitLeaseHistoryItem {
  id: string;
  tenantName: string;
  startDate: string;
  endDate: string;
  status: string;
}

export interface Unit {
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

export interface UnitFormValues {
  buildingId: string;
  unitNumber: string;
  unitType: UnitType;
  floor: string;
  sizeM2: string;
  bedrooms: string;
  monthlyRent: string;
  status: UnitStatus;
  description: string;
}

export type UnitFormErrors = Partial<Record<keyof UnitFormValues, string>>;
