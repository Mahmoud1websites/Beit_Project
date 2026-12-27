import type {
  BuildingFormValues,
  LandlordNavGroup,
  LeaseFormValues,
  UnitFormValues,
  UnitStatus,
  UnitType,
} from '../types/landlord';

/** The landlord menu, grouped by what the landlord wants to do. */
export const LANDLORD_NAV_GROUPS: readonly LandlordNavGroup[] = [
  {
    items: [
      {
        id: 'dashboard',
        route: '/landlord',
        label: 'Dashboard',
        labelAr: 'لوحة التحكم',
        icon: 'dashboard',
      },
    ],
  },
  {
    label: 'Properties',
    labelAr: 'العقارات',
    items: [
      {
        id: 'buildings',
        route: '/landlord/buildings',
        label: 'Buildings',
        labelAr: 'المباني',
        icon: 'buildings',
      },
      {
        id: 'units',
        route: '/landlord/units',
        label: 'Units',
        labelAr: 'الوحدات',
        icon: 'units',
      },
    ],
  },
  {
    label: 'Tenants',
    labelAr: 'المستأجرون',
    items: [
      {
        id: 'rental-requests',
        route: '/landlord/rental-requests',
        label: 'Rental requests',
        labelAr: 'طلبات الإيجار',
        icon: 'rental-requests',
      },
      {
        id: 'leases',
        route: '/landlord/leases',
        label: 'Leases',
        labelAr: 'العقود',
        icon: 'leases',
      },
    ],
  },
  {
    label: 'Money',
    labelAr: 'المال',
    items: [
      {
        id: 'rent-ledger',
        route: '/landlord/rent-ledger',
        label: 'Rent payments',
        labelAr: 'مدفوعات الإيجار',
        icon: 'rent',
      },
      {
        id: 'maintenance-pay',
        route: '/landlord/maintenance-pay',
        label: 'Repair payments',
        labelAr: 'مدفوعات الصيانة',
        icon: 'maintenance-pay',
      },
      {
        id: 'financial-report',
        route: '/landlord/financial-report',
        label: 'Financial report',
        labelAr: 'التقرير المالي',
        icon: 'financial-report',
      },
    ],
  },
  {
    label: 'Maintenance',
    labelAr: 'الصيانة',
    items: [
      {
        id: 'tickets',
        route: '/landlord/tickets',
        label: 'Repair requests',
        labelAr: 'طلبات الصيانة',
        icon: 'tickets',
      },
      {
        id: 'technicians',
        route: '/landlord/technicians',
        label: 'Technicians',
        labelAr: 'الفنيون',
        icon: 'technicians',
      },
    ],
  },
];

export const INITIAL_BUILDING_FORM: BuildingFormValues = {
  name: '',
  address: '',
  city: '',
  floors: '',
  imageFile: null,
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
    label: 'Under maintenance',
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
    label: 'Rent paid on time',
    labelAr: 'الالتزام بموعد الإيجار الشهري',
    clause: 'Monthly rent is due on the agreed payment day each month without delay.',
    clauseAr: 'يستحق الإيجار الشهري في اليوم المحدد من كل شهر دون تأخير.',
  },
  {
    id: 'no-sublet',
    label: 'No subletting',
    labelAr: 'منع التأجير من الباطن',
    clause: 'Subletting or transferring the unit to third parties without written landlord approval is prohibited.',
    clauseAr: 'يُمنع التأجير من الباطن أو التنازل عن الوحدة للغير دون موافقة خطية من المالك.',
  },
  {
    id: 'quiet-hours',
    label: 'Quiet hours, 10 PM to 7 AM',
    labelAr: 'ساعات الهدوء من 10 مساءً إلى 7 صباحاً',
    clause: 'Respect building quiet hours between 10:00 PM and 7:00 AM daily.',
    clauseAr: 'الالتزام بساعات الهدوء في المبنى من الساعة 10 مساءً حتى 7 صباحاً يومياً.',
  },
  {
    id: 'maintenance-care',
    label: 'Care of the unit',
    labelAr: 'العناية بالوحدة والإبلاغ عن الأعطال',
    clause: 'Tenant must keep the unit clean, avoid structural alterations, and report maintenance issues promptly.',
    clauseAr: 'يلتزم المستأجر بالمحافظة على الوحدة وعدم إجراء تعديلات إنشائية والإبلاغ الفوري عن الأعطال.',
  },
  {
    id: 'no-pets',
    label: 'No pets',
    labelAr: 'عدم اصطحاب الحيوانات الأليفة',
    clause: 'Pets are not permitted inside the unit or common building areas.',
    clauseAr: 'لا يُسمح باصطحاب الحيوانات الأليفة داخل الوحدة أو المرافق المشتركة.',
  },
];

/** Default initial values for the 3-step Lease Creation Wizard. */
export const INITIAL_LEASE_FORM: LeaseFormValues = {
  scope: 'unit',
  mode: 'lease',
  buildingId: '',
  unitId: '',
  tenantId: '',
  startDate: '',
  endDate: '',
  durationValue: '1',
  durationUnit: 'years',
  monthlyRent: '',
  deposit: '0',
  depositMonths: '2',
  paymentDueDay: '1',
  rules:
    '1. Monthly rent is due on the agreed payment day each month without delay.\n2. Subletting or transferring the unit to third parties without written landlord approval is prohibited.\n3. Tenant must keep the unit clean, avoid structural alterations, and report maintenance issues promptly.',
  documentFile: null,
};
