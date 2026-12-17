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
  label: string;
  labelAr: string;
  icon: LandlordIconName;
  badge?: number;
  section: 'main' | 'footer';
}
