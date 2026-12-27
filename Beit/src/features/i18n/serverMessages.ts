/**
 * Arabic for the messages that come from the server and from form checks.
 * They arrive in English; a message without an entry here stays in English.
 */
const MESSAGES: Record<string, string> = {
  // General
  'Cannot reach the server. Check your connection and try again.':
    'تعذّر الاتصال بالخادم. تحقق من اتصالك وحاول مرة أخرى.',
  'Something went wrong. Please try again.': 'حدث خطأ ما. حاول مرة أخرى.',
  'Internal server error': 'حدث خطأ في الخادم. حاول مرة أخرى.',
  'Validation failed': 'بعض المعلومات غير صحيحة. راجعها وحاول مرة أخرى.',
  'Invalid query parameters': 'خيارات البحث غير صحيحة.',
  'Too many requests. Please try again in 15 minutes.':
    'طلبات كثيرة جداً. حاول مرة أخرى بعد 15 دقيقة.',
  'You do not have permission to do this': 'ليس لديك إذن للقيام بذلك',
  'Send at least one field to update': 'غيّر معلومة واحدة على الأقل',

  // Accounts
  'Authentication required': 'يرجى تسجيل الدخول أولاً',
  'Invalid or expired token': 'انتهت جلستك. سجّل الدخول من جديد.',
  'Invalid refresh token': 'انتهت جلستك. سجّل الدخول من جديد.',
  'Invalid email or password': 'البريد الإلكتروني أو كلمة المرور غير صحيحة',
  'Too many login attempts. Please try again in 15 minutes.':
    'محاولات دخول كثيرة جداً. حاول مرة أخرى بعد 15 دقيقة.',
  'Email is already registered': 'هذا البريد الإلكتروني مسجّل من قبل',
  'Your account is inactive': 'حسابك غير نشط',
  'Your account cannot be used right now': 'لا يمكن استخدام حسابك حالياً',
  'Your account is waiting for admin approval': 'حسابك بانتظار موافقة الإدارة',
  'Registration successful. You can now log in.':
    'تم إنشاء الحساب. يمكنك تسجيل الدخول الآن.',
  'Registration successful. An admin must approve your account before you can log in.':
    'تم إنشاء الحساب. يجب أن توافق الإدارة عليه قبل أن تتمكن من تسجيل الدخول.',
  'Account created. An admin must approve your landlord account before you can log in.':
    'تم إنشاء الحساب. يجب أن توافق الإدارة على حساب المالك قبل أن تتمكن من تسجيل الدخول.',
  'If that email is registered, a reset link has been sent.':
    'إذا كان هذا البريد مسجّلاً، فقد أرسلنا إليه رابطاً لتغيير كلمة المرور.',
  'Invalid or expired reset link': 'رابط تغيير كلمة المرور غير صالح أو انتهت مدته',
  'Password has been reset. You can now log in.':
    'تم تغيير كلمة المرور. يمكنك تسجيل الدخول الآن.',
  'Google sign-in is not configured': 'الدخول عبر Google غير مفعّل',
  'Invalid Google credential': 'تعذّر التحقق من حساب Google',
  'Google account email is not verified': 'بريد حساب Google غير موثّق',
  'Google credential is required': 'تعذّر التحقق من حساب Google',
  'Current password is incorrect': 'كلمة المرور الحالية غير صحيحة',
  'Current password is required': 'كلمة المرور الحالية مطلوبة',
  'Current password is required to set a new password':
    'أدخل كلمة المرور الحالية لتغييرها',
  'Password is required': 'كلمة المرور مطلوبة',
  'Enter your password': 'أدخل كلمة المرور',
  'Confirm your password': 'أكّد كلمة المرور',
  'Passwords do not match': 'كلمتا المرور غير متطابقتين',
  'Password must be at least 8 characters': 'يجب ألا تقل كلمة المرور عن 8 أحرف',
  'Password must be at most 72 characters': 'يجب ألا تزيد كلمة المرور على 72 حرفاً',
  'Password must contain an uppercase letter':
    'يجب أن تحتوي كلمة المرور على حرف إنجليزي كبير',
  'Password must contain a lowercase letter':
    'يجب أن تحتوي كلمة المرور على حرف إنجليزي صغير',
  'Password must contain a number': 'يجب أن تحتوي كلمة المرور على رقم',
  'Enter a valid email address': 'أدخل بريداً إلكترونياً صحيحاً',
  'Email is too long': 'البريد الإلكتروني طويل جداً',
  'Enter a valid phone number': 'أدخل رقم هاتف صحيحاً',
  'Full name must be at least 2 characters': 'يجب ألا يقل الاسم الكامل عن حرفين',
  'Full name is too long': 'الاسم الكامل طويل جداً',
  'Choose your role': 'اختر نوع حسابك',
  'Landlord not found': 'لم يتم العثور على المالك',
  'A suspension reason of at least 3 characters is required':
    'اكتب سبب الإيقاف (3 أحرف على الأقل)',

  // Buildings and units
  'Building not found': 'لم يتم العثور على المبنى',
  'Building or unit was not found': 'لم يتم العثور على المبنى أو الوحدة',
  'Building name is required': 'اسم المبنى مطلوب',
  'Address or district is required': 'العنوان أو الحي مطلوب',
  'City is required': 'المدينة مطلوبة',
  'Floors must be at least 1': 'يجب ألا يقل عدد الطوابق عن 1',
  'Building images must be 5 MB or smaller':
    'يجب ألا يزيد حجم صورة المبنى على 5 ميغابايت',
  'Upload a JPEG, PNG, or WebP image': 'ارفع صورة بصيغة JPEG أو PNG أو WebP',
  'This building has active leases. End them before deleting the building':
    'في هذا المبنى عقود نشطة. أنهِها قبل حذف المبنى',
  'This building has no units to lease': 'لا توجد وحدات للتأجير في هذا المبنى',
  'Unit not found': 'لم يتم العثور على الوحدة',
  'Unit number is required': 'رقم الوحدة مطلوب',
  'Area must be greater than 0': 'يجب أن تكون المساحة أكبر من 0',
  'Bedrooms cannot be negative': 'لا يمكن أن يكون عدد الغرف سالباً',
  'Monthly rent must be greater than 0': 'يجب أن يكون الإيجار الشهري أكبر من 0',
  'Valid building selection is required': 'اختر مبنى',
  'Valid unit selection is required': 'اختر وحدة',
  'Selected building was not found': 'لم يتم العثور على المبنى المختار',
  'Selected unit was not found': 'لم يتم العثور على الوحدة المختارة',
  'This unit has an active lease. End the lease before deleting it':
    'لهذه الوحدة عقد نشط. أنهِ العقد قبل حذفها',
  'This unit has an active lease. End the lease before marking the unit vacant':
    'لهذه الوحدة عقد نشط. أنهِ العقد قبل جعلها شاغرة',

  // Requests and leases
  'Apartment not found': 'لم يتم العثور على الشقة',
  'This apartment is currently not vacant': 'هذه الشقة ليست شاغرة حالياً',
  'This apartment is no longer vacant for renting':
    'لم تعد هذه الشقة متاحة للإيجار',
  'This unit is no longer available for rent': 'لم تعد هذه الوحدة متاحة للإيجار',
  'You already have a pending rental request for this apartment':
    'لديك طلب إيجار قيد المراجعة لهذه الشقة',
  'Start date cannot be in the past': 'لا يمكن أن يكون تاريخ البداية في الماضي',
  'Start date is not a real date': 'تاريخ البداية غير صحيح',
  'Start date must be YYYY-MM-DD': 'اختر تاريخ بداية صحيحاً',
  'End date must be YYYY-MM-DD': 'اختر تاريخ نهاية صحيحاً',
  'End date must be after start date':
    'يجب أن يكون تاريخ النهاية بعد تاريخ البداية',
  'Rental request not found': 'لم يتم العثور على طلب الإيجار',
  'Rental request was not found': 'لم يتم العثور على طلب الإيجار',
  'Pending rental request not found': 'لم يعد طلب الإيجار قيد المراجعة',
  'Rental request is no longer pending': 'لم يعد طلب الإيجار قيد المراجعة',
  'Rental request does not match the selected tenant and unit':
    'طلب الإيجار لا يطابق المستأجر والوحدة المختارين',
  'This unit is under maintenance. Mark it vacant before accepting the request':
    'هذه الوحدة قيد الصيانة. اجعلها شاغرة قبل قبول الطلب',
  'Another tenant is still deciding on a lease for this unit. Wait for their answer or withdraw that lease first':
    'مستأجر آخر لم يردّ بعد على عقد لهذه الوحدة. انتظر ردّه أو اسحب ذلك العقد أولاً',
  'Selected tenant was not found': 'لم يتم العثور على المستأجر المختار',
  'Choose a tenant for this lease': 'اختر مستأجراً لهذا العقد',
  'Please specify at least one lease rule or term':
    'اكتب شرطاً واحداً على الأقل للعقد',
  'Security deposit cannot be negative': 'لا يمكن أن يكون مبلغ التأمين سالباً',
  'Payment due day must be between 1 and 28':
    'يجب أن يكون يوم الاستحقاق بين 1 و 28',
  'Lease terms not found': 'لم يتم العثور على شروط الإيجار',
  'Active lease not found': 'لم يتم العثور على عقد نشط',
  'This lease is no longer waiting for your answer':
    'لم يعد هذا العقد بانتظار ردّك',
  'Please type your full name to sign': 'اكتب اسمك الكامل للتوقيع',
  'Reason is too long': 'السبب طويل جداً',
  'Reason cannot exceed 500 characters': 'يجب ألا يزيد السبب على 500 حرف',
  'The renewal must start after the current lease ends and must not overlap another lease on this unit':
    'يجب أن يبدأ التجديد بعد انتهاء العقد الحالي وألا يتداخل مع عقد آخر لهذه الوحدة',
  'Only PDF files are allowed for lease contracts': 'يُقبل ملف PDF فقط لعقد الإيجار',

  // Payments
  'Rent record not found': 'لم يتم العثور على سجل الإيجار',
  'This rent record is already fully paid': 'هذا الإيجار مدفوع بالكامل',
  'This bill has no late fee that can be removed':
    'لا توجد غرامة تأخير يمكن إزالتها من هذه الفاتورة',
  'Amount must be a valid number': 'أدخل مبلغاً صحيحاً',
  'Payment amount must be greater than zero': 'يجب أن يكون المبلغ أكبر من صفر',
  'Invalid payment date': 'تاريخ الدفع غير صحيح',
  'The fee must be greater than 0': 'يجب أن تكون الغرامة أكبر من 0',
  'A percentage cannot be more than 100': 'لا يمكن أن تزيد النسبة على 100',
  'Use 60 days or fewer': 'أدخل 60 يوماً أو أقل',

  // Repairs
  'Maintenance ticket not found': 'لم يتم العثور على طلب الصيانة',
  'Ticket not found': 'لم يتم العثور على طلب الصيانة',
  'An active lease is required to submit a maintenance ticket':
    'تحتاج إلى عقد نشط لإرسال طلب صيانة',
  'Selected tenant does not have an active lease in this unit':
    'ليس للمستأجر المختار عقد نشط في هذه الوحدة',
  'Selected ticket category is unavailable': 'نوع المشكلة المختار غير متاح',
  'Selected technician is unavailable': 'الفني المختار غير متاح',
  'Technician is not available for this landlord': 'الفني المختار غير متاح',
  'Technician not found': 'لم يتم العثور على الفني',
  'This ticket can no longer be assigned': 'لم يعد ممكناً تعيين فني لهذا الطلب',
  'This job cannot be moved to the selected status':
    'لا يمكن نقل هذه المهمة إلى الحالة المختارة',
  'Repair cost is required to resolve a job': 'أدخل كلفة الإصلاح لإتمام المهمة',
  'Repair cost must be a valid number': 'أدخل كلفة إصلاح صحيحة',
  'Repair cost must be greater than zero': 'يجب أن تكون كلفة الإصلاح أكبر من صفر',
  'Repair cost must be set before marking a ticket as paid':
    'أدخل كلفة الإصلاح قبل تسجيل الدفع',
  'Upload JPEG, PNG, or WebP image files only':
    'ارفع صوراً بصيغة JPEG أو PNG أو WebP فقط',

  // Repair categories
  'Category not found': 'لم يتم العثور على الفئة',
  'A category with this name already exists': 'توجد فئة بهذا الاسم',
  'Cannot delete category because it is used by existing tickets. Deactivate it instead.':
    'لا يمكن حذف الفئة لأنها مستخدمة في طلبات حالية. عطّلها بدلاً من ذلك.',
  'English name must be at least 2 characters':
    'يجب ألا يقل الاسم الإنجليزي عن حرفين',
  'English name must be at most 100 characters':
    'يجب ألا يزيد الاسم الإنجليزي على 100 حرف',
  'Arabic name must be at least 2 characters': 'يجب ألا يقل الاسم العربي عن حرفين',
  'Arabic name must be at most 100 characters':
    'يجب ألا يزيد الاسم العربي على 100 حرف',

  // Notes the system writes in a repair's history
  'Assigned to a technician by landlord': 'عيّن المالك فنياً',
  'Technician reassigned by landlord': 'غيّر المالك الفني',
  'Ticket created by tenant': 'أرسل المستأجر الطلب',
  'Ticket created by landlord': 'أنشأ المالك الطلب',
  'Ticket created and assigned by landlord': 'أنشأ المالك الطلب وعيّن فنياً',
};

/** Messages that carry a number, a date or a name. */
const PATTERNS: readonly [RegExp, (...parts: string[]) => string][] = [
  [
    /^Payment amount exceeds remaining balance \((.+)\)$/,
    (balance) => `المبلغ أكبر من الرصيد المتبقي (${balance})`,
  ],
  [
    /^Unit already has an active lease ending (.+)\. Suggested start date: (.+)\.$/,
    (end, start) =>
      `للوحدة عقد نشط ينتهي في ${end}. تاريخ البداية المقترح: ${start}.`,
  ],
  [
    /^These units are not available for those dates: (.+)$/,
    (units) => `هذه الوحدات غير متاحة في هذه التواريخ: ${units}`,
  ],
  [
    /^Cannot (?:cancel|decline) a request that is already .+$/,
    () => 'تم الردّ على هذا الطلب من قبل',
  ],
];

/** Shows a server or form message in the language the website is in. */
export function translateMessage(message: string): string {
  if (document.documentElement.lang !== 'ar') return message;
  const known = MESSAGES[message];
  if (known) return known;
  for (const [pattern, toArabic] of PATTERNS) {
    const match = pattern.exec(message);
    if (match) return toArabic(...match.slice(1));
  }
  return message;
}
