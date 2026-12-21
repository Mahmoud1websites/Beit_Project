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
  searchQuery: string;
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

/** Categories matching the backend `unit_type` PostgreSQL enum. */
export type UnitType = 'apartment' | 'shop' | 'office' | 'studio';

/** Occupancy/maintenance statuses matching the backend `unit_status` PostgreSQL enum. */
export type UnitStatus = 'vacant' | 'occupied' | 'under_maintenance';

/** Single lease entry displayed in the unit details lease history list. */
export interface UnitLeaseHistoryItem {
  id: string;
  tenantName: string;
  startDate: string;
  endDate: string;
  status: string;
}

/** Unit model returned by `/api/units`, including derived active lease summary fields. */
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

/** Controlled string values used by the Add/Edit Unit modal form. */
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

/** Per-field validation messages for `AddUnitModal`. */
export type UnitFormErrors = Partial<Record<keyof UnitFormValues, string>>;

/** Lifecycle states matching the backend `lease_status` enum. */
export type LeaseStatus = 'active' | 'expired' | 'terminated';

/** Selectable tenant account for lease creation. */
export interface TenantOption {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
}

/** Lease agreement DTO returned by `/api/leases`, including rules and tenant signature readiness. */
export interface Lease {
  id: string;
  unitId: string;
  unitNumber: string;
  buildingId: string;
  buildingName: string;
  tenantId: string;
  tenantName: string;
  tenantEmail: string;
  startDate: string;
  endDate: string;
  monthlyRent: number;
  deposit: number;
  paymentDueDay: number;
  status: LeaseStatus;
  rules: string;
  documentUrl: string | null;
  documentName: string | null;
  tenantAccepted: boolean;
  tenantSignature: string | null;
  tenantSignedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Overlap conflict metadata returned when a lease clashes with an active lease on the same unit. */
export interface LeaseOverlapInfo {
  conflictingLeaseId: string;
  existingEndDate: string;
  suggestedStartDate: string;
}

/** Controlled values for the 3-step Lease Creation Wizard. */
export interface LeaseFormValues {
  unitId: string;
  tenantId: string;
  startDate: string;
  endDate: string;
  monthlyRent: string;
  deposit: string;
  paymentDueDay: string;
  rules: string;
  documentFile: File | null;
}

/** Per-field validation messages for the Lease Creation Wizard. */
export type LeaseFormErrors = Partial<Record<keyof LeaseFormValues, string>>;

/** Monthly rent record lifecycle status matching `rent_status` enum. */
export type RentStatus = 'pending' | 'partial' | 'paid' | 'overdue';

/** Payment method matching `payment_method` enum. */
export type PaymentMethod = 'cash' | 'bank_transfer' | 'card' | 'other';

/** Single payment entry recorded against a rent record. */
export interface RentPayment {
  id: string;
  rentRecordId: string;
  amount: number;
  method: PaymentMethod;
  paidAt: string;
  recordedBy: string;
  recordedByName: string;
  createdAt: string;
}

/** Monthly rent ledger row returned by `/api/rent-ledger`. */
export interface RentLedgerItem {
  id: string;
  leaseId: string;
  unitId: string;
  unitNumber: string;
  buildingId: string;
  buildingName: string;
  tenantId: string;
  tenantName: string;
  tenantEmail: string;
  periodMonth: string;
  dueDate: string;
  amountDue: number;
  amountPaid: number;
  balance: number;
  status: RentStatus;
  payments: RentPayment[];
}

/** Monthly summary totals returned by `/api/rent-ledger`. */
export interface RentLedgerSummary {
  totalDue: number;
  collected: number;
  outstanding: number;
}

/** Full payload returned by `/api/rent-ledger`. */
export interface RentLedgerData {
  month: string;
  availableMonths: string[];
  summary: RentLedgerSummary;
  items: RentLedgerItem[];
}

/** Controlled values for the Record Payment modal. */
export interface RecordPaymentValues {
  amount: string;
  method: PaymentMethod;
  paidAt: string;
}

/** Per-field validation errors for the Record Payment modal. */
export type RecordPaymentErrors = Partial<Record<keyof RecordPaymentValues, string>>;

