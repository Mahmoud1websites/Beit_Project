export type Language = "en" | "ar";

export const en = {
  common: {
    brand: "Beit",
    loading: "Loading...",
    retry: "Try again",
    cancel: "Cancel",
    confirm: "Confirm",
    save: "Save",
    create: "Create",
    close: "Close",
    search: "Search",
    actions: "Actions",
    status: "Status",
    active: "Active",
    inactive: "Inactive",
    backHome: "Back to Home",
    backToLogin: "Go to Sign in",
    pageOf: "Page {{page}} of {{totalPages}}",
    showingRange: "Showing {{from}}–{{to}} of {{total}}",
    previous: "Previous",
    next: "Next",
    resetFilters: "Reset filters",
    noPhone: "No phone",
    clearSearch: "Clear search",
  },
  admin: {
    badge: "Admin",
    headerTitle: "Platform Administration",
    languageLabel: "Switch language",
    nav: {
      stats: "Platform Stats",
      landlords: "Landlords",
      categories: "Ticket Categories",
    },
    header: {
      notifications: "Notifications",
      openMenu: "Open navigation menu",
      skipToContent: "Skip to main content",
      noNotifications: "No new admin alerts right now.",
      pendingAlert: "{{count}} landlord account(s) awaiting verification",
    },
    footer: {
      signOut: "Sign out",
    },
    errors: {
      forbiddenCode: "403",
      forbiddenTitle: "Admin access required",
      forbiddenMessage:
        "You are signed in, but your account does not have administrator permissions to view this area.",
      notFoundCode: "404",
      notFoundTitle: "Page not found",
      notFoundMessage: "The admin page you requested does not exist.",
    },
    stats: {
      title: "Platform Stats",
      subtitle: "Overview of landlords, properties, occupancy, and maintenance volume.",
      totalLandlords: "Total Landlords",
      verifiedPending: "{{verified}} verified · {{pending}} pending",
      totalBuildings: "Total Buildings",
      acrossRegions: "Across {{regions}}",
      noRegions: "No regions recorded yet",
      totalUnits: "Total Units",
      occupiedPct: "{{pct}}% occupied",
      monthlyTickets: "Monthly Tickets",
      avgResolution: "Avg resolution: {{days}} days",
      chartTitle: "Landlord Onboarding & Ticket Volume (6 Months)",
      chartLandlords: "New landlords",
      chartTickets: "Tickets",
      landlordsSeries: "New Landlords",
      ticketsSeries: "Tickets",
      emptyTitle: "No platform metrics yet",
      emptyDesc: "Metrics will appear once landlords, units, and tickets are recorded.",
      loadError: "Could not load platform statistics.",
    },
    landlords: {
      title: "Landlords",
      subtitle: "Review landlord registrations, verify accounts, and manage active status.",
      searchPlaceholder: "Search by name or email...",
      filterAll: "All",
      filterPending: "Pending",
      filterVerified: "Verified",
      filterSuspended: "Suspended",
      colName: "Landlord",
      colContact: "Contact",
      colStatus: "Status",
      colRegistered: "Registered",
      colActions: "Actions",
      statusPending: "Pending",
      statusVerified: "Verified",
      statusSuspended: "Suspended",
      verifyAction: "Verify",
      suspendAction: "Suspend",
      reactivateAction: "Reactivate",
      detailsAction: "Details",
      emptyTitle: "No landlords found",
      emptyDesc: "Try adjusting your search query or status filter.",
      loadError: "Could not load landlords list.",
      confirmVerifyTitle: "Verify landlord account?",
      confirmVerifyDesc:
        "{{name}} will be marked verified and allowed to access the landlord portal.",
      confirmSuspendTitle: "Suspend landlord account?",
      confirmSuspendDesc:
        "{{name}} will be logged out immediately and blocked from signing in.",
      suspendReasonLabel: "Suspension reason",
      suspendReasonPlaceholder: "Explain why this account is being suspended...",
      suspendReasonRequired: "Please provide a reason (at least 3 characters).",
      confirmReactivateTitle: "Reactivate landlord account?",
      confirmReactivateDesc:
        "{{name}} will regain access to their landlord account.",
      detailTitle: "Landlord Profile",
      buildingsCount: "Buildings",
      unitsCount: "Units",
      statusHistory: "Status History",
      noHistory: "No status changes recorded yet.",
      detailLoadError: "Could not load landlord details.",
      historyActionVerified: "Verified",
      historyActionUnverified: "Unverified",
      historyActionSuspended: "Suspended",
      historyActionReactivated: "Reactivated",
      changedBy: "by {{name}}",
      reasonLabel: "Reason:",
      toastVerified: "Landlord verified successfully.",
      toastSuspended: "Landlord suspended.",
      toastReactivated: "Landlord reactivated.",
    },
    categories: {
      title: "Ticket Categories",
      subtitle: "Manage English and Arabic maintenance categories used across repair tickets.",
      searchPlaceholder: "Search categories (EN or AR)...",
      addButton: "Add Category",
      editTitle: "Edit Category",
      createTitle: "New Ticket Category",
      colNameEn: "Name (English)",
      colNameAr: "Name (Arabic)",
      colStatus: "Status",
      colActions: "Actions",
      nameEnLabel: "English name",
      nameEnPlaceholder: "e.g. Plumbing",
      nameArLabel: "Arabic name",
      nameArPlaceholder: "مثال: سباكة",
      nameEnRequired: "English name must be at least 2 characters.",
      nameArRequired: "Arabic name must be at least 2 characters.",
      activate: "Activate",
      deactivate: "Deactivate",
      edit: "Edit",
      emptyTitle: "No ticket categories found",
      emptyDesc: "Add a category or clear your search filter.",
      loadError: "Could not load ticket categories.",
      confirmDeactivateTitle: "Deactivate category?",
      confirmDeactivateDesc:
        "\"{{name}}\" will be hidden from new ticket submissions, while existing tickets remain intact.",
      toastCreated: "Category created.",
      toastUpdated: "Category updated.",
      toastActivated: "Category activated.",
      toastDeactivated: "Category deactivated.",
      duplicateName: "A category with this name already exists.",
    },
  },
  technician: {
    badge: "Technician",
    headerTitle: "Technician workspace",
    languageLabel: "Switch language",
    nav: {
      jobs: "My jobs",
    },
    header: {
      openMenu: "Open navigation menu",
      skipToContent: "Skip to main content",
    },
    footer: {
      signOut: "Sign out",
    },
    errors: {
      forbiddenCode: "403",
      forbiddenTitle: "Technician access required",
      forbiddenMessage:
        "You are signed in, but your account does not have technician permissions to view this area.",
      jobsLoad: "Could not load your jobs.",
      detailLoad: "Could not load this job.",
    },
    jobs: {
      title: "My jobs",
      subtitle: "Review and manage maintenance jobs assigned to you.",
      emptyTitle: "No assigned jobs yet",
      emptyDesc: "Jobs assigned to you will appear here.",
    },
    details: {
      title: "Job details",
      subtitle: "Review the information for this assigned job.",
      emptyTitle: "Job details are coming soon",
      emptyDesc: "The job information and available actions will appear here.",
      backToJobs: "Back to my jobs",
    },
  },
} as const;

type DeepStringify<T> = {
  [K in keyof T]: T[K] extends string ? string : DeepStringify<T[K]>;
};

export type TranslationDictionary = DeepStringify<typeof en>;

export const ar: TranslationDictionary = {
  common: {
    brand: "بيت",
    loading: "جاري التحميل...",
    retry: "إعادة المحاولة",
    cancel: "إلغاء",
    confirm: "تأكيد",
    save: "حفظ",
    create: "إنشاء",
    close: "إغلاق",
    search: "بحث",
    actions: "الإجراءات",
    status: "الحالة",
    active: "نشط",
    inactive: "غير نشط",
    backHome: "العودة للرئيسية",
    backToLogin: "تسجيل الدخول",
    pageOf: "صفحة {{page}} من {{totalPages}}",
    showingRange: "عرض {{from}}–{{to}} من أصل {{total}}",
    previous: "السابق",
    next: "التالي",
    resetFilters: "إعادة ضبط التصفية",
    noPhone: "لا يوجد هاتف",
    clearSearch: "مسح البحث",
  },
  admin: {
    badge: "المسؤول",
    headerTitle: "إدارة المنصة",
    languageLabel: "تبديل اللغة",
    nav: {
      stats: "إحصائيات المنصة",
      landlords: "الملاك",
      categories: "فئات الصيانة",
    },
    header: {
      notifications: "التنبيهات",
      openMenu: "فتح قائمة التنقل",
      skipToContent: "تخطي إلى المحتوى الرئيسي",
      noNotifications: "لا توجد تنبيهات إدارية جديدة حالياً.",
      pendingAlert: "{{count}} حساب مالك بانتظار التوثيق",
    },
    footer: {
      signOut: "تسجيل الخروج",
    },
    errors: {
      forbiddenCode: "403",
      forbiddenTitle: "صلاحية المسؤول مطلوبة",
      forbiddenMessage:
        "تم تسجيل دخولك، لكن حسابك لا يملك صلاحيات المسؤول للوصول إلى هذه الصفحة.",
      notFoundCode: "404",
      notFoundTitle: "الصفحة غير موجودة",
      notFoundMessage: "صفحة الإدارة المطلوبة غير موجودة.",
    },
    stats: {
      title: "إحصائيات المنصة",
      subtitle: "نظرة عامة على الملاك والمباني ونسبة الإشغال وطلبات الصيانة.",
      totalLandlords: "إجمالي الملاك",
      verifiedPending: "{{verified}} موثق · {{pending}} قيد الانتظار",
      totalBuildings: "إجمالي المباني",
      acrossRegions: "في {{regions}}",
      noRegions: "لا توجد مناطق مسجلة بعد",
      totalUnits: "إجمالي الوحدات",
      occupiedPct: "{{pct}}٪ نسبة الإشغال",
      monthlyTickets: "طلبات الشهر",
      avgResolution: "متوسط الحل: {{days}} يوم",
      chartTitle: "تسجيل الملاك وحجم الطلبات (6 أشهر)",
      chartLandlords: "ملاك جدد",
      chartTickets: "الطلبات",
      landlordsSeries: "الملاك الجدد",
      ticketsSeries: "طلبات الصيانة",
      emptyTitle: "لا توجد إحصائيات بعد",
      emptyDesc: "ستظهر الإحصائيات عند تسجيل الملاك والوحدات وطلبات الصيانة.",
      loadError: "تعذر تحميل إحصائيات المنصة.",
    },
    landlords: {
      title: "الملاك",
      subtitle: "مراجعة حسابات الملاك وتوثيقها وإدارة حالة التفعيل.",
      searchPlaceholder: "ابحث بالاسم أو البريد الإلكتروني...",
      filterAll: "الكل",
      filterPending: "قيد الانتظار",
      filterVerified: "موثق",
      filterSuspended: "موقوف",
      colName: "المالك",
      colContact: "التواصل",
      colStatus: "الحالة",
      colRegistered: "تاريخ التسجيل",
      colActions: "الإجراءات",
      statusPending: "قيد الانتظار",
      statusVerified: "موثق",
      statusSuspended: "موقوف",
      verifyAction: "توثيق",
      suspendAction: "إيقاف",
      reactivateAction: "إعادة تفعيل",
      detailsAction: "التفاصيل",
      emptyTitle: "لا يوجد ملاك",
      emptyDesc: "جرّب تعديل البحث أو تصفية الحالة.",
      loadError: "تعذر تحميل قائمة الملاك.",
      confirmVerifyTitle: "توثيق حساب المالك؟",
      confirmVerifyDesc:
        "سيتم توثيق حساب {{name}} والسماح له بالدخول إلى بوابة المالك.",
      confirmSuspendTitle: "إيقاف حساب المالك؟",
      confirmSuspendDesc:
        "سيتم تسجيل خروج {{name}} فوراً ومنعه من تسجيل الدخول.",
      suspendReasonLabel: "سبب الإيقاف",
      suspendReasonPlaceholder: "اذكر سبب إيقاف هذا الحساب...",
      suspendReasonRequired: "يرجى إدخال سبب الإيقاف (3 أحرف على الأقل).",
      confirmReactivateTitle: "إعادة تفعيل حساب المالك؟",
      confirmReactivateDesc: "سيستعيد {{name}} إمكانية الدخول إلى حسابه.",
      detailTitle: "ملف المالك",
      buildingsCount: "المباني",
      unitsCount: "الوحدات",
      statusHistory: "سجل الحالات",
      noHistory: "لا يوجد سجل تغييرات حتى الآن.",
      detailLoadError: "تعذر تحميل تفاصيل المالك.",
      historyActionVerified: "تم التوثيق",
      historyActionUnverified: "إلغاء التوثيق",
      historyActionSuspended: "تم الإيقاف",
      historyActionReactivated: "إعادة تفعيل",
      changedBy: "بواسطة {{name}}",
      reasonLabel: "السبب:",
      toastVerified: "تم توثيق المالك بنجاح.",
      toastSuspended: "تم إيقاف حساب المالك.",
      toastReactivated: "تمت إعادة تفعيل حساب المالك.",
    },
    categories: {
      title: "فئات الصيانة",
      subtitle: "إدارة فئات الصيانة بالعربية والإنجليزية المستخدمة في الطلبات.",
      searchPlaceholder: "ابحث في الفئات (عربي أو إنجليزي)...",
      addButton: "إضافة فئة",
      editTitle: "تعديل الفئة",
      createTitle: "فئة صيانة جديدة",
      colNameEn: "الاسم (بالإنجليزية)",
      colNameAr: "الاسم (بالعربية)",
      colStatus: "الحالة",
      colActions: "الإجراءات",
      nameEnLabel: "الاسم بالإنجليزية",
      nameEnPlaceholder: "مثال: Plumbing",
      nameArLabel: "الاسم بالعربية",
      nameArPlaceholder: "مثال: سباكة",
      nameEnRequired: "يجب أن يكون الاسم الإنجليزي حرفين على الأقل.",
      nameArRequired: "يجب أن يكون الاسم العربي حرفين على الأقل.",
      activate: "تفعيل",
      deactivate: "تعطيل",
      edit: "تعديل",
      emptyTitle: "لا توجد فئات صيانة",
      emptyDesc: "أضف فئة جديدة أو امسح نص البحث.",
      loadError: "تعذر تحميل فئات الصيانة.",
      confirmDeactivateTitle: "تعطيل الفئة؟",
      confirmDeactivateDesc:
        "سيتم إخفاء \"{{name}}\" من الطلبات الجديدة مع بقاء الطلبات السابقة كما هي.",
      toastCreated: "تم إنشاء الفئة.",
      toastUpdated: "تم تحديث الفئة.",
      toastActivated: "تم تفعيل الفئة.",
      toastDeactivated: "تم تعطيل الفئة.",
      duplicateName: "توجد فئة بهذا الاسم بالفعل.",
    },
  },
  technician: {
    badge: "الفني",
    headerTitle: "بوابة الفني",
    languageLabel: "تبديل اللغة",
    nav: {
      jobs: "مهامي",
    },
    header: {
      openMenu: "فتح قائمة التنقل",
      skipToContent: "تخطي إلى المحتوى الرئيسي",
    },
    footer: {
      signOut: "تسجيل الخروج",
    },
    errors: {
      forbiddenCode: "403",
      forbiddenTitle: "يلزم حساب فني",
      forbiddenMessage:
        "تم تسجيل دخولك، لكن حسابك لا يملك صلاحية الفني للوصول إلى هذه الصفحة.",
      jobsLoad: "تعذر تحميل مهامك.",
      detailLoad: "تعذر تحميل تفاصيل هذه المهمة.",
    },
    jobs: {
      title: "مهامي",
      subtitle: "راجع مهام الصيانة المسندة إليك وأدرها.",
      emptyTitle: "لا توجد مهام مسندة بعد",
      emptyDesc: "ستظهر هنا المهام التي يتم إسنادها إليك.",
    },
    details: {
      title: "تفاصيل المهمة",
      subtitle: "راجع معلومات مهمة الصيانة المسندة إليك.",
      emptyTitle: "تفاصيل المهمة قريباً",
      emptyDesc: "ستظهر هنا معلومات المهمة والإجراءات المتاحة.",
      backToJobs: "العودة إلى مهامي",
    },
  },
};

export const DICTIONARIES: Record<Language, TranslationDictionary> = { en, ar };

type JoinPath<K extends string, P extends string> = `${K}.${P}`;

type Leaves<T> = {
  [K in keyof T & string]: T[K] extends string
    ? K
    : JoinPath<K, Leaves<T[K]>>;
}[keyof T & string];

export type TranslationKey = Leaves<TranslationDictionary>;

export function translate(
  dict: TranslationDictionary,
  key: TranslationKey,
  vars?: Record<string, string | number>
): string {
  const parts = key.split(".");
  let current: unknown = dict;

  for (const part of parts) {
    if (current && typeof current === "object" && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return key;
    }
  }

  if (typeof current !== "string") return key;
  if (!vars) return current;

  return current.replace(/\{\{(\w+)\}\}/g, (_, name: string) =>
    name in vars ? String(vars[name]) : ""
  );
}