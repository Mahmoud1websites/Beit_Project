import type {
  BuildingFormValues,
  LandlordNavItem,
  LeaseFormValues,
  UnitFormValues,
  UnitStatus,
  UnitType,
} from '../types/landlord';

export const LANDLORD_NAV_ITEMS: readonly LandlordNavItem[] = [
  {
    id: 'dashboard',
    route: '/landlord',
    label: 'Dashboard',
    labelAr: 'لوحة التحكم',
    icon: 'dashboard',
    section: 'main',
  },
  {
    id: 'buildings',
    route: '/landlord/buildings',
    label: 'Buildings',
    labelAr: 'المباني',
    icon: 'buildings',
    section: 'main',
  },
  {
    id: 'units',
    route: '/landlord/units',
    label: 'Units',
    labelAr: 'الوحدات السكنية',
    icon: 'units',
    section: 'main',
  },
  {
    id: 'rental-requests',
    route: '/landlord/rental-requests',
    label: 'Rental Requests',
    labelAr: 'طلبات الإيجار',
    icon: 'rental-requests',
    section: 'main',
  },
  {
    id: 'leases',
    route: '/landlord/leases',
    label: 'Leases',
    labelAr: 'عقود الإيجار',
    icon: 'leases',
    section: 'main',
  },
  {
    id: 'rent-ledger',
    route: '/landlord/rent-ledger',
    label: 'Rent Ledger',
    labelAr: 'سجل الإيجارات',
    icon: 'rent',
    section: 'main',
  },
  {
    id: 'tickets',
    route: '/landlord/tickets',
    label: 'Tickets',
    labelAr: 'طلبات الصيانة',
    icon: 'tickets',
    section: 'main',
  },
  {
    id: 'technicians',
    route: '/landlord/technicians',
    label: 'Technicians',
    labelAr: 'الفنيون',
    icon: 'technicians',
    section: 'main',
  },
  {
    id: 'maintenance-pay',
    route: '/landlord/maintenance-pay',
    label: 'Maintenance Pay',
    labelAr: 'مدفوعات الصيانة',
    icon: 'maintenance-pay',
    section: 'main',
  },
  {
    id: 'financial-report',
    route: '/landlord/financial-report',
    label: 'Financial Report',
    labelAr: 'التقرير المالي',
    icon: 'financial-report',
    section: 'main',
  },
  {
    id: 'settings',
    route: '/landlord/settings',
    label: 'Settings',
    labelAr: 'الإعدادات',
    icon: 'settings',
    section: 'footer',
  },
];

export const LANDLORD_KPI_SLOTS = [1, 2, 3, 4, 5, 6] as const;

export const INITIAL_BUILDING_FORM: BuildingFormValues = {
  name: '',
  address: '',
  city: '',
  floors: '',
};

/** Bilingual unit type choices matching the backend `unit_type` enum. */
export const UNIT_TYPE_OPTIONS: readonly {
  value: UnitType;
  label: string;
  labelAr: string;
}[] = [
  { value: 'apartment', label: 'Apartment', labelAr: 'شقة' },
  { value: 'studio', label: 'Studio', labelAr: 'ستوديو' },
  { value: 'office', label: 'Office', labelAr: 'مكتب' },
  { value: 'shop', label: 'Shop', labelAr: 'محل تجاري' },
];

/** Bilingual unit status choices used in both filters and the unit form. */
export const UNIT_STATUS_OPTIONS: readonly {
  value: UnitStatus;
  label: string;
  labelAr: string;
}[] = [
  { value: 'vacant', label: 'Vacant', labelAr: 'شاغرة' },
  { value: 'occupied', label: 'Occupied', labelAr: 'مؤجرة' },
  {
    value: 'under_maintenance',
    label: 'Under Maintenance',
    labelAr: 'قيد الصيانة',
  },
];

/** Default blank state for creating a new unit (`buildingId` is filled from the active building). */
export const INITIAL_UNIT_FORM: UnitFormValues = {
  buildingId: '',
  unitNumber: '',
  unitType: 'apartment',
  floor: '1',
  sizeM2: '',
  bedrooms: '',
  monthlyRent: '',
  status: 'vacant',
  description: '',
};

/** Standard residential lease rule clauses the landlord can toggle or edit. */
export const LEASE_RULE_PRESETS: readonly {
  id: string;
  label: string;
  labelAr: string;
  clause: string;
  clauseAr: string;
}[] = [
  {
    id: 'rent-due',
    label: 'Punctual Monthly Rent',
    labelAr: 'الالتزام بموعد الإيجار الشهري',
    clause: 'Monthly rent is due on the agreed payment day each month without delay.',
    clauseAr: 'يستحق الإيجار الشهري في اليوم المحدد من كل شهر دون تأخير.',
  },
  {
    id: 'no-sublet',
    label: 'No Subletting',
    labelAr: 'منع التأجير من الباطن',
    clause: 'Subletting or transferring the unit to third parties without written landlord approval is prohibited.',
    clauseAr: 'يُمنع التأجير من الباطن أو التنازل عن الوحدة للغير دون موافقة خطية من المالك.',
  },
  {
    id: 'quiet-hours',
    label: 'Quiet Hours (10 PM – 7 AM)',
    labelAr: 'ساعات الهدوء (10 مساءً – 7 صباحاً)',
    clause: 'Respect building quiet hours between 10:00 PM and 7:00 AM daily.',
    clauseAr: 'الالتزام بساعات الهدوء في المبنى من الساعة 10 مساءً حتى 7 صباحاً يومياً.',
  },
  {
    id: 'maintenance-care',
    label: 'Unit Care & Reporting',
    labelAr: 'العناية بالوحدة والإبلاغ عن الأعطال',
    clause: 'Tenant must keep the unit clean, avoid structural alterations, and report maintenance issues promptly.',
    clauseAr: 'يلتزم المستأجر بالمحافظة على الوحدة وعدم إجراء تعديلات إنشائية والإبلاغ الفوري عن الأعطال.',
  },
  {
    id: 'no-pets',
    label: 'No Pets Allowed',
    labelAr: 'عدم اصطحاب الحيوانات الأليفة',
    clause: 'Pets are not permitted inside the unit or common building areas.',
    clauseAr: 'لا يُسمح باصطحاب الحيوانات الأليفة داخل الوحدة أو المرافق المشتركة.',
  },
];

/** Default initial values for the 3-step Lease Creation Wizard. */
export const INITIAL_LEASE_FORM: LeaseFormValues = {
  buildingId: '',
  unitId: '',
  tenantId: '',
  startDate: '',
  endDate: '',
  durationValue: '1',
  durationUnit: 'years',
  monthlyRent: '',
  deposit: '0',
  paymentDueDay: '1',
  rules:
    '1. Monthly rent is due on the agreed payment day each month without delay.\n2. Subletting or transferring the unit to third parties without written landlord approval is prohibited.\n3. Tenant must keep the unit clean, avoid structural alterations, and report maintenance issues promptly.',
  documentFile: null,
};
