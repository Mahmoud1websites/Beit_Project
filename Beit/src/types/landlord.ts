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
