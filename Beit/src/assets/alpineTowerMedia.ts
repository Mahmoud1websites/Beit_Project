import type { ClipSpan, LayerKeyframe, SceneTagSpec, TimelineTickSpec, TourChapterSpec } from '../types/alpineRide';

export const CDN = 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/';
export const IMG_AR = 2688 / 1520;
export const T_END = 10;

export const STILL_FILES: readonly string[] = [
  'hf_20261213_152412_901ef06a-c597-4535-8085-8ac8a08beb68.png',
  'hf_20261213_152503_26bcfbd7-42a8-4f87-86dd-382db13582c7.png',
  'hf_20261213_152602_97a67783-cae7-4c36-b3ae-458e4c6949a0.png',
  'hf_20261213_152505_d2b56638-548d-4a55-8c4b-aac2d9bdf57e.png',
  'hf_20261213_155001_c4056915-14ea-4636-9e7e-05c4fbf296a9.png',
  'hf_20261213_152652_cbe78d90-364b-4c1e-869a-817819435823.png',
  'hf_20261213_152510_24a549a4-c8ef-4000-88b8-059e24f5d0ed.png',
];

export const CLIP_FILES: readonly string[] = [
  'hf_20261213_161927_b2a810dd-1463-4edd-bed7-b5499cc5327b.mp4',
  'hf_20261213_161930_d5746f74-e791-4735-910d-44fa2992512e.mp4',
  'hf_20261213_161933_f4aacb64-d042-490f-bf60-94f1864eed2a.mp4',
  'hf_20261213_161937_40a0f2b6-9401-430f-86c1-5dffd58d9c66.mp4',
  'hf_20261213_161940_0dd76633-2a94-49d9-abfc-fe0b5823d9f6.mp4',
];

export function imageProxyUrl(file: string): string {
  return `https://images.higgs.ai/?default=1&output=webp&url=${encodeURIComponent(CDN + file)}&w=2400&q=85`;
}

export function clipUrl(file: string): string {
  return CDN + file;
}

export const STILL_URLS: readonly string[] = STILL_FILES.map(imageProxyUrl);
export const CLIP_URLS: readonly string[] = CLIP_FILES.map(clipUrl);

export const STILL_KEYS: readonly (readonly LayerKeyframe[])[] = [
  [
    [0, 1, 1, 0, 0],
    [1.2, 1, 1.0, 0, 0],
    [1.8, 1, 1.38, 0, -0.19],
    [2.05, 0, 1.5, 0, -0.25],
  ],
  [
    [1.7, 0, 1.22, 0, 0.1],
    [2.05, 1, 1.1, 0, -0.02],
    [2.6, 1, 1.3, 0, -0.066],
    [3.2, 1, 1.8, 0, -0.4],
    [3.45, 0, 2.1, 0, -0.46],
  ],
  [
    [3.15, 0, 1.0, 0, 0],
    [3.45, 1, 1.03, 0, 0],
    [4.3, 1, 1.12, 0, 0],
    [4.68, 0, 1.45, 0, 0.22],
  ],
  [
    [4.45, 0, 1.4, 0, -0.2],
    [4.78, 1, 1.3, 0, -0.15],
    [5.9, 1, 1.04, 0, 0],
    [6.6, 1, 1.08, 0, 0],
    [7.0, 0, 1.12, 0, 0],
  ],
  [
    [6.45, 0, 1.06, 0, 0],
    [7.0, 1, 1.08, 0, 0],
    [8.0, 1, 1.14, 0, 0],
    [8.5, 0, 1.45, 0, 0.22],
  ],
  [
    [8.2, 0, 1.45, 0, -0.22],
    [8.55, 1, 1.25, 0, -0.12],
    [9.0, 1, 1.05, 0, 0],
    [9.3, 0, 1.06, 0, 0],
  ],
  [
    [9.0, 0, 1.1, 0, 0],
    [9.3, 1, 1.05, 0, 0],
    [10, 1, 1.0, 0, 0],
  ],
];

export const CLIP_SPANS: readonly ClipSpan[] = [
  [1.2, 2.3],
  [2.45, 3.7],
  [4.3, 5.75],
  [6.45, 7.5],
  [8.0, 8.7],
];

export const SCENE_TAGS: readonly SceneTagSpec[] = [
  {
    text: 'PRIVATE ARRIVAL',
    k: 1,
    u: 0.305,
    v: 0.7,
    inTime: 2.15,
    outTime: 2.62,
    roleLabel: 'Discover Residences',
    detail: 'Step inside available buildings added by verified landlords and inspect vacant units.',
    ctaLabel: 'Browse Buildings',
    to: '/discover',
  },
  {
    text: '24/7 SKI VALET',
    k: 1,
    u: 0.74,
    v: 0.66,
    inTime: 2.25,
    outTime: 2.62,
    roleLabel: 'Concierge & Ops',
    detail: 'Coordinate building staff requests and track turnaround times without messy phone threads.',
    ctaLabel: 'Create Account',
    to: '/register',
  },
  {
    text: 'FIRESIDE BAR',
    k: 2,
    u: 0.14,
    v: 0.62,
    inTime: 3.72,
    outTime: 4.32,
    roleLabel: 'Amenities',
    detail: 'Keep shared building spaces maintained with scheduled preventive tickets and technician dispatch.',
    ctaLabel: 'Explore Tickets',
    to: '/features',
  },
  {
    text: 'CONCIERGE',
    k: 2,
    u: 0.5,
    v: 0.62,
    inTime: 3.86,
    outTime: 4.32,
    roleLabel: 'Resident Support',
    detail: 'Real-time notifications keep residents and landlords updated on every service update.',
    ctaLabel: 'Register as Tenant',
    to: '/register?role=tenant',
  },
  {
    text: "RESIDENTS' LOUNGE",
    k: 2,
    u: 0.85,
    v: 0.7,
    inTime: 4.0,
    outTime: 4.32,
    roleLabel: 'Community',
    detail: 'Role-verified access ensures only active building residents and staff see building updates.',
    ctaLabel: 'Get Started',
    to: '/register',
  },
  {
    text: '32 · RESIDENCE',
    k: 3,
    u: 0.55,
    v: 0.42,
    inTime: 5.8,
    outTime: 6.45,
    roleLabel: 'Unit & Lease',
    detail: 'Track unit occupancy, active leases, rent due dates, and payment status per apartment.',
    ctaLabel: 'Register as Landlord',
    to: '/register?role=landlord',
  },
  {
    text: 'PANORAMIC RESIDENCE',
    k: 4,
    u: 0.55,
    v: 0.4,
    inTime: 7.52,
    outTime: 8.0,
    roleLabel: 'Tenant Portal',
    detail: 'Tenants view lease terms, download rent records, and submit photo-backed repair requests.',
    ctaLabel: 'Register as Tenant',
    to: '/register?role=tenant',
  },
  {
    text: 'INFINITY POOL',
    k: 5,
    u: 0.38,
    v: 0.8,
    inTime: 8.72,
    outTime: 9.02,
    roleLabel: 'Maintenance',
    detail: 'Log facility repairs in seconds, assign technicians, and rate completed work.',
    ctaLabel: 'View Workflows',
    to: '/features',
  },
  {
    text: 'PRIVATE DINING',
    k: 5,
    u: 0.84,
    v: 0.62,
    inTime: 8.8,
    outTime: 9.02,
    roleLabel: 'Landlord Oversight',
    detail: 'Manage multiple floors, suites, and service teams from one clear dashboard.',
    ctaLabel: 'Register as Landlord',
    to: '/register?role=landlord',
  },
];

export const TOUR_CHAPTERS: readonly TourChapterSpec[] = [
  { id: 'arrival', label: 'Arrival', t: 2.3 },
  { id: 'lounge', label: 'Lounge', t: 3.9 },
  { id: 'facade', label: 'Facade', t: 5.2 },
  { id: 'residence', label: 'Residence', t: 6.8 },
  { id: 'rooftop', label: 'Rooftop', t: 8.8 },
];

export const HERO_DOT_CHAPTERS: readonly TourChapterSpec[] = [
  { id: 'overview', label: 'Overview', t: 0 },
  { id: 'arrival', label: 'Arrival', t: 2.3 },
  { id: 'lounge', label: 'Lounge', t: 3.9 },
  { id: 'residence', label: 'Residence', t: 6.8 },
];

export const TIMELINE_TICKS: readonly TimelineTickSpec[] = [
  { pct: 0, label: '16:00' },
  { pct: 33.3, label: '17:30' },
  { pct: 66.7, label: '19:00' },
  { pct: 100, label: '20:30' },
];

export const NAV_LINKS: readonly { label: string; active?: boolean }[] = [
  { label: 'Home', active: true },
  { label: 'Property' },
  { label: 'About' },
];
