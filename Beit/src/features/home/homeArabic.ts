import type { Language } from '../i18n/useLanguage';

/** Arabic for the wording of the home page tour and the features page. */
const ARABIC: Record<string, string> = {
  // Tour labels
  'PRIVATE ARRIVAL': 'مدخل خاص',
  '24/7 SKI VALET': 'خدمة على مدار الساعة',
  'FIRESIDE BAR': 'ركن المدفأة',
  CONCIERGE: 'الاستقبال',
  "RESIDENTS' LOUNGE": 'صالة السكان',
  '32 · RESIDENCE': 'الطابق 32',
  'PANORAMIC RESIDENCE': 'شقة بإطلالة بانورامية',
  'INFINITY POOL': 'المسبح',
  'PRIVATE DINING': 'قاعة الطعام',
  ARRIVAL: 'المدخل',
  LOUNGE: 'الصالة',
  FACADE: 'الواجهة',
  RESIDENCE: 'الشقة',
  PANORAMIC: 'الإطلالة',
  ROOFTOP: 'السطح',
  ALTITUDE: 'الارتفاع',
  LEVEL: 'الطابق',
  'GROUND FLOOR': 'الطابق الأرضي',
  'VALLEY LEVEL': 'مستوى الوادي',
  'SUMMIT LEVEL': 'مستوى القمة',
  'GOLDEN HOUR': 'قبل الغروب',
  SUNSET: 'الغروب',
  DINING: 'المساء',
  '245 m² · 3 BEDROOMS': '245 م² · 3 غرف نوم',
  'BEIT RESIDENCES': 'مساكن بيت',
  Overview: 'نظرة عامة',
  Arrival: 'المدخل',
  Lounge: 'الصالة',
  Facade: 'الواجهة',
  Residence: 'الشقة',
  Rooftop: 'السطح',

  // Tour hotspots
  'Discover Residences': 'الشقق المتاحة',
  'Concierge & Ops': 'خدمات المبنى',
  Amenities: 'المرافق',
  'Resident Support': 'دعم السكان',
  Community: 'السكان',
  'Unit & Lease': 'الوحدات والعقود',
  'Tenant Portal': 'بوابة المستأجر',
  Maintenance: 'الصيانة',
  'Landlord Oversight': 'إدارة المالك',
  'Step inside available buildings added by verified landlords and inspect vacant units.':
    'تصفّح المباني التي أضافها ملاك موثّقون واطّلع على الوحدات الشاغرة.',
  'Coordinate building staff requests and track turnaround times without messy phone threads.':
    'نظّم طلبات المبنى وتابع تنفيذها دون مكالمات كثيرة.',
  'Keep shared building spaces maintained with scheduled preventive tickets and technician dispatch.':
    'حافظ على المساحات المشتركة بطلبات صيانة يتابعها الفنيون.',
  'Real-time notifications keep residents and landlords updated on every service update.':
    'تصل الإشعارات إلى السكان والملاك عند كل تحديث.',
  'Role-verified access ensures only active building residents and staff see building updates.':
    'لا يرى معلومات المبنى إلا سكانه والعاملون فيه.',
  'Track unit occupancy, active leases, rent due dates, and payment status per apartment.':
    'تابع إشغال الوحدات والعقود ومواعيد الإيجار وحالة الدفع لكل شقة.',
  'Tenants view lease terms, download rent records, and submit photo-backed repair requests.':
    'يطّلع المستأجر على عقده ومدفوعاته ويرسل طلبات الصيانة مع الصور.',
  'Log facility repairs in seconds, assign technicians, and rate completed work.':
    'سجّل الأعطال بسرعة وعيّن فنياً لكل منها.',
  'Manage multiple floors, suites, and service teams from one clear dashboard.':
    'أدِر الطوابق والوحدات وفرق الصيانة من لوحة واحدة واضحة.',
  'Browse Buildings': 'تصفّح المباني',
  'Create Account': 'إنشاء حساب',
  'Explore Tickets': 'تعرّف على الصيانة',
  'Register as Tenant': 'سجّل كمستأجر',
  'Register as Landlord': 'سجّل كمالك',
  'Get Started': 'ابدأ الآن',
  'View Workflows': 'اطّلع على المزايا',

  // Tour cards
  'Private Arrival': 'المدخل',
  "Residents' Lounge": 'صالة السكان',
  'Architectural Facade': 'واجهة المبنى',
  'Level 32 · Residence': 'شقة في الطابق 32',
  'Summit & Operations': 'السطح والصيانة',
  'Step straight into available homes': 'ادخل مباشرة إلى المنازل المتاحة',
  'Browse verified buildings published by landlords and inspect vacant units.':
    'تصفّح المباني التي نشرها الملاك واطّلع على الوحدات الشاغرة.',
  'Discover buildings': 'اكتشف المباني',
  'Calm communication for every floor': 'تواصل واضح لكل الطوابق',
  'Announcements, lease documents, and service updates in one resident portal.':
    'العقود والمدفوعات وتحديثات الصيانة في بوابة واحدة للسكان.',
  'Join as Tenant': 'انضم كمستأجر',
  'Multi-building oversight for landlords': 'إدارة أكثر من مبنى للملاك',
  'Track occupancy, floors, and monthly rent collection across every property.':
    'تابع الإشغال والطوابق وتحصيل الإيجار الشهري في كل عقاراتك.',
  'Inspect real suites ready for rent': 'اطّلع على شقق جاهزة للإيجار',
  'Compare floor plans, bedroom counts, and monthly rates in seconds.':
    'قارن المساحات وعدد الغرف والإيجار الشهري بسرعة.',
  'View vacant units': 'اعرض الوحدات الشاغرة',
  'Fast repair dispatch with technicians': 'إصلاحات سريعة مع الفنيين',
  'Photo-backed tickets, technician assignment, and live completion ratings.':
    'طلبات صيانة مع الصور وتعيين فني ومتابعة التنفيذ.',
  'Explore features': 'اطّلع على المزايا',

  // Features page
  'All workflows': 'الكل',
  Landlord: 'المالك',
  Tenant: 'المستأجر',
  Technician: 'الفني',
  Admin: 'الإدارة',
  'Properties & Units': 'المباني والوحدات',
  'Organize buildings, floors, and individual units with live occupancy status and centralized records.':
    'نظّم المباني والطوابق والوحدات، واعرف أيها مؤجر وأيها شاغر.',
  'Multi-building overview': 'نظرة عامة على كل المباني',
  'Unit status tracking': 'متابعة حالة الوحدات',
  'Admin-verified onboarding': 'حسابات ملاك توافق عليها الإدارة',
  'Leases & Rent Tracking': 'العقود والإيجارات',
  'Keep lease agreements, monthly rent schedules, and payment histories clear for both landlords and tenants.':
    'العقود ومواعيد الإيجار وسجل المدفوعات واضحة للمالك والمستأجر.',
  'Clear rent schedules': 'مواعيد إيجار واضحة',
  'Payment history': 'سجل المدفوعات',
  'Lease milestones': 'مواعيد العقد المهمة',
  'Maintenance Tickets': 'طلبات الصيانة',
  'Submit repair requests with photos, assign technicians, follow status updates, and rate completed jobs.':
    'أرسل طلبات الإصلاح مع الصور، وعيّن الفنيين، وتابع كل طلب حتى إنجازه.',
  'Photo attachments': 'إرفاق الصور',
  'Live status history': 'سجل حالة الطلب',
  'Technician assignment': 'تعيين الفنيين',
  'Role-Based Access': 'بوابة لكل مستخدم',
  'Dedicated portals for Admins, Landlords, Tenants, and Technicians with instant Google Sign-In support.':
    'بوابات خاصة للإدارة والملاك والمستأجرين والفنيين، مع الدخول عبر Google.',
  'Get Started Free': 'ابدأ مجاناً',
  'Google Sign-In ready': 'الدخول عبر Google',
  '4 role workspaces': 'أربع بوابات مختلفة',
  'Instant notifications': 'إشعارات فورية',
};

export function translateHome(text: string, lang: Language): string {
  return lang === 'ar' ? (ARABIC[text] ?? text) : text;
}
