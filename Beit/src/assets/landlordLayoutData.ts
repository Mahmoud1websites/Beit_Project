import type { LandlordNavItem } from '../types/landlord';

export const LANDLORD_NAV_ITEMS: readonly LandlordNavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    labelAr: 'لوحة التحكم',
    icon: 'dashboard',
    section: 'main',
  },
  {
    id: 'buildings',
    label: 'Buildings',
    labelAr: 'المباني',
    icon: 'buildings',
    section: 'main',
  },
  {
    id: 'units',
    label: 'Units',
    labelAr: 'الوحدات السكنية',
    icon: 'units',
    section: 'main',
  },
  {
    id: 'leases',
    label: 'Leases',
    labelAr: 'عقود الإيجار',
    icon: 'leases',
    section: 'main',
  },
  {
    id: 'rent-ledger',
    label: 'Rent Ledger',
    labelAr: 'سجل الإيجارات',
    icon: 'rent',
    badge: 3,
    section: 'main',
  },
  {
    id: 'tickets',
    label: 'Tickets',
    labelAr: 'طلبات الصيانة',
    icon: 'tickets',
    badge: 7,
    section: 'main',
  },
  {
    id: 'technicians',
    label: 'Technicians',
    labelAr: 'الفنيون',
    icon: 'technicians',
    section: 'main',
  },
  {
    id: 'maintenance-pay',
    label: 'Maintenance Pay',
    labelAr: 'مدفوعات الصيانة',
    icon: 'maintenance-pay',
    section: 'main',
  },
  {
    id: 'financial-report',
    label: 'Financial Report',
    labelAr: 'التقرير المالي',
    icon: 'financial-report',
    section: 'main',
  },
  {
    id: 'settings',
    label: 'Settings',
    labelAr: 'الإعدادات',
    icon: 'settings',
    section: 'footer',
  },
];

export const LANDLORD_KPI_SLOTS = [1, 2, 3, 4, 5, 6] as const;
