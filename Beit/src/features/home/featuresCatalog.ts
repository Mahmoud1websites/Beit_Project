export type HomeFeature = {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  ctaLabel: string;
  to: string;
  highlights: readonly string[];
};

export const HOME_FEATURES: readonly HomeFeature[] = [
  {
    id: 'properties',
    eyebrow: 'Landlords & Managers',
    title: 'Properties & Units',
    description:
      'Organize buildings, floors, and individual units with live occupancy status and centralized records.',
    ctaLabel: 'Register as Landlord',
    to: '/register?role=landlord',
    highlights: ['Multi-building overview', 'Unit status tracking', 'Admin-verified onboarding'],
  },
  {
    id: 'leases-rent',
    eyebrow: 'Tenants & Billing',
    title: 'Leases & Rent Tracking',
    description:
      'Keep lease agreements, monthly rent schedules, and payment histories clear for both landlords and tenants.',
    ctaLabel: 'Register as Tenant',
    to: '/register?role=tenant',
    highlights: ['Clear rent schedules', 'Payment history', 'Lease milestones'],
  },
  {
    id: 'tickets',
    eyebrow: 'Repairs & Dispatch',
    title: 'Maintenance Tickets',
    description:
      'Submit repair requests with photos, assign technicians, follow status updates, and rate completed jobs.',
    ctaLabel: 'Create Account',
    to: '/register',
    highlights: ['Photo attachments', 'Live status history', 'Technician assignment'],
  },
  {
    id: 'access',
    eyebrow: 'Security & Portals',
    title: 'Role-Based Access',
    description:
      'Dedicated portals for Admins, Landlords, Tenants, and Technicians with instant Google Sign-In support.',
    ctaLabel: 'Get Started Free',
    to: '/register',
    highlights: ['Google Sign-In ready', '4 role workspaces', 'Instant notifications'],
  },
];
