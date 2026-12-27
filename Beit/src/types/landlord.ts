export type LandlordNavId =
  | 'dashboard'
  | 'buildings'
  | 'units'
  | 'rental-requests'
  | 'leases'
  | 'rent-ledger'
  | 'tickets'
  | 'technicians'
  | 'maintenance-pay'
  | 'financial-report';

export type LandlordIconName =
  | 'dashboard'
  | 'buildings'
  | 'units'
  | 'rental-requests'
  | 'leases'
  | 'rent'
  | 'tickets'
  | 'technicians'
  | 'maintenance-pay'
  | 'financial-report';

export interface LandlordNavItem {
  id: LandlordNavId;
  route: string;
  label: string;
  labelAr: string;
  icon: LandlordIconName;
}

/** Menu pages that belong together, under one heading. */
export interface LandlordNavGroup {
  label?: string;
  labelAr?: string;
  items: readonly LandlordNavItem[];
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
  imageUrl: string | null;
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
  imageFile: File | null;
}

export type BuildingFormErrors = Partial<Record<keyof BuildingFormValues, string>>;

/** Categories matching the backend `unit_type` PostgreSQL enum. */
export type UnitType = 'apartment' | 'shop' | 'office' | 'studio';

/** Occupancy/maintenance statuses matching the backend `unit_status` PostgreSQL enum. */
export type UnitStatus = 'vacant' | 'occupied' | 'under_maintenance';

/** Single lease entry displayed in the unit details lease history list. */
export interface UnitLeaseHistoryItem {
  id: string;
  tenantName: string | null;
  startDate: string;
  endDate: string;
  status: LeaseStatus;
  awaitingTenant: boolean;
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
  /** The unit is held while a tenant decides on the lease they were sent. */
  awaitingTenant: boolean;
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

export type RentalRequestStatus =
  | 'pending'
  | 'accepted'
  | 'approved'
  | 'rejected'
  | 'cancelled';

/** What the tenant did with the lease that came from their request. */
export type LeaseAnswer = 'waiting' | 'accepted' | 'denied' | 'withdrawn';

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
  tenantId: string | null;
  tenantName: string | null;
  tenantEmail: string | null;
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
  /** True until the tenant accepts or denies a lease the landlord sent. */
  awaitingTenant: boolean;
  declinedAt: string | null;
  declineReason: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Overlap conflict metadata returned when a lease clashes with an active lease on the same unit. */
export interface LeaseOverlapInfo {
  conflictingLeaseId: string;
  existingEndDate: string;
  suggestedStartDate: string;
}

/** Terms offered for a whole building (`unitId` is null) or for one unit. */
export interface LeaseTerms {
  id: string;
  buildingId: string;
  buildingName: string;
  unitId: string | null;
  unitNumber: string | null;
  durationMonths: number;
  deposit: number | null;
  depositMonths: number | null;
  paymentDueDay: number;
  rules: string;
  documentUrl: string | null;
  documentName: string | null;
  updatedAt: string;
}

/** Whether the wizard covers one unit or every unit in the building. */
export type LeaseScope = 'unit' | 'building';

/** `lease` signs a tenant now; `offer` publishes terms that tenants can request. */
export type LeaseMode = 'lease' | 'offer';

/** Controlled values for the 3-step Lease Creation Wizard. */
export interface LeaseFormValues {
  scope: LeaseScope;
  mode: LeaseMode;
  buildingId: string;
  unitId: string;
  tenantId: string;
  startDate: string;
  endDate: string;
  durationValue: string;
  durationUnit: 'months' | 'years';
  monthlyRent: string;
  deposit: string;
  depositMonths: string;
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
  /** Late fee already included in `amountDue`. */
  lateFee: number;
  canWaiveLateFee: boolean;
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

/** Rent payment row in the ledger's History tab. */
export interface RentPaymentHistoryItem {
  id: string;
  amount: number;
  method: PaymentMethod;
  paidAt: string;
  periodMonth: string;
  unitNumber: string;
  buildingName: string;
  tenantName: string;
  recordedByName: string | null;
}

/** Penalty a landlord charges on payments that stay unpaid after their due date. */
export interface LateFeePolicy {
  enabled: boolean;
  feeType: 'percent' | 'fixed';
  amount: number;
  graceDays: number;
  effectiveFrom: string;
}

/** Controlled values for the Record Payment modal. */
export interface RecordPaymentValues {
  amount: string;
  method: PaymentMethod;
  paidAt: string;
}

/** Per-field validation errors for the Record Payment modal. */
export type RecordPaymentErrors = Partial<Record<keyof RecordPaymentValues, string>>;

/** Maintenance ticket status matching `ticket_status` PostgreSQL enum. */
export type TicketStatus =
  | 'open'
  | 'assigned'
  | 'in_progress'
  | 'resolved'
  | 'closed'
  | 'reopened';

/** Ticket urgency priority matching `ticket_priority` PostgreSQL enum. */
export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent';

/** Payment filter values for the Maintenance Pay page. */
export type MaintenancePaymentFilter = 'all' | 'paid' | 'unpaid';

/** Technician option shown in the Maintenance Pay technician filter. */
export interface TechnicianFilterOption {
  id: string;
  fullName: string;
  email: string;
}

/** Single maintenance fix payment record returned by `/api/maintenance-pay`. */
export interface MaintenancePayItem {
  id: string;
  title: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  categoryId: string;
  categoryName: string;
  categoryNameAr: string;
  unitId: string;
  unitNumber: string;
  buildingId: string;
  buildingName: string;
  tenantId: string;
  tenantName: string;
  tenantEmail: string;
  technicianId: string | null;
  technicianName: string | null;
  technicianEmail: string | null;
  repairCost: number | null;
  lateFee: number;
  totalDue: number;
  paymentDueDate: string | null;
  tenantPaid: boolean;
  tenantPaidAt: string | null;
  tenantPaymentMethod: PaymentMethod | null;
  recordedByName: string | null;
  assignedAt: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Aggregated totals across all maintenance tickets. */
export interface MaintenancePaySummary {
  totalRepairCost: number;
  collectedAmount: number;
  unpaidAmount: number;
  totalCount: number;
  paidCount: number;
  unpaidCount: number;
}

/** Full payload returned by `/api/maintenance-pay`. */
export interface MaintenancePayData {
  summary: MaintenancePaySummary;
  technicians: TechnicianFilterOption[];
  items: MaintenancePayItem[];
}

/** Controlled values for recording tenant maintenance payment. */
export interface MaintenancePaymentFormValues {
  repairCost: string;
  method: PaymentMethod;
  paidAt: string;
}

/** Per-field validation errors for the Maintenance Pay payment modal. */
export type MaintenancePaymentFormErrors = Partial<
  Record<keyof MaintenancePaymentFormValues, string>
>;

/** Monthly point in the Financial Report cash-flow trend chart. */
export interface FinancialMonthlyPoint {
  month: string;
  rentBilled: number;
  rentCollected: number;
  rentOutstanding: number;
  maintenanceBilled: number;
  maintenanceCollected: number;
  totalCollected: number;
  collectionRate: number;
}

/** Rent status slice returned by `/api/financial-report`. */
export interface FinancialStatusSlice {
  status: RentStatus;
  count: number;
  amountDue: number;
  amountPaid: number;
  percentage: number;
}

/** Payment method breakdown returned by `/api/financial-report`. */
export interface FinancialMethodBreakdown {
  method: PaymentMethod;
  count: number;
  amount: number;
  percentage: number;
}

/** Unit occupancy slice returned by `/api/financial-report`. */
export interface FinancialOccupancySlice {
  status: UnitStatus;
  count: number;
  percentage: number;
  potentialRent: number;
}

/** Per-building financial & occupancy row returned by `/api/financial-report`. */
export interface BuildingFinancialRow {
  buildingId: string;
  buildingName: string;
  city: string;
  totalUnits: number;
  occupiedUnits: number;
  occupancyRate: number;
  activeLeases: number;
  monthlyRentRoll: number;
  rentBilled: number;
  rentCollected: number;
  rentOutstanding: number;
  collectionRate: number;
  maintenanceBilled: number;
  maintenanceCollected: number;
}

/** Portfolio-wide executive KPIs returned by `/api/financial-report`. */
export interface FinancialReportSummary {
  totalRentBilled: number;
  totalRentCollected: number;
  totalRentOutstanding: number;
  rentCollectionRate: number;
  totalMaintenanceBilled: number;
  totalMaintenancePaid: number;
  totalMaintenanceUnpaid: number;
  maintenanceRecoveryRate: number;
  totalBilled: number;
  totalCollected: number;
  totalOutstanding: number;
  overallCollectionRate: number;
  totalSecurityDeposits: number;
  monthlyContractedRent: number;
  potentialMonthlyRent: number;
  totalBuildings: number;
  totalUnits: number;
  occupiedUnits: number;
  vacantUnits: number;
  maintenanceUnits: number;
  occupancyRate: number;
  activeLeasesCount: number;
  signedLeasesCount: number;
  leaseSignatureRate: number;
}

/** Building selector option inside Financial Report. */
export interface FinancialBuildingOption {
  id: string;
  name: string;
}

/** Full payload returned by `GET /api/financial-report`. */
export interface FinancialReportData {
  monthsWindow: number;
  selectedBuildingId: string;
  buildings: FinancialBuildingOption[];
  summary: FinancialReportSummary;
  monthlyTrend: FinancialMonthlyPoint[];
  rentStatusBreakdown: FinancialStatusSlice[];
  paymentMethods: FinancialMethodBreakdown[];
  occupancyBreakdown: FinancialOccupancySlice[];
  buildingPerformance: BuildingFinancialRow[];
}

/** Tenant rental request returned by `/api/rental-requests`. */
export interface RentalRequest {
  id: string;
  unitId: string;
  unitNumber: string;
  unitType: string;
  floor: number;
  sizeM2: number | null;
  bedrooms: number | null;
  buildingId: string;
  buildingName: string;
  buildingCity: string;
  buildingAddress: string;
  landlordId: string;
  landlordName: string;
  tenantId: string;
  tenantName: string;
  tenantEmail: string;
  tenantPhone: string | null;
  startDate: string;
  endDate: string;
  durationMonths: number;
  monthlyRent: number;
  deposit: number;
  paymentDueDay: number;
  rules: string;
  documentUrl: string | null;
  documentName: string | null;
  tenantNote: string | null;
  tenantSignature: string | null;
  status: RentalRequestStatus;
  leaseId: string | null;
  leaseAnswer: LeaseAnswer | null;
  /** True while any tenant is deciding on a lease for this unit. */
  unitOnHold: boolean;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

