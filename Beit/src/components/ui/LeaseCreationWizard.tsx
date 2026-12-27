import axios from 'axios';
import {
  CalendarX2,
  Check,
  FileText,
  FileUp,
  Plus,
} from 'lucide-react';
import { type ChangeEvent, type FormEvent, useMemo, useRef, useState } from 'react';
import {
  INITIAL_LEASE_FORM,
  LEASE_RULE_PRESETS,
} from '../../assets/landlordLayoutData';
import type {
  Building,
  Lease,
  LeaseFormErrors,
  LeaseFormValues,
  LeaseOverlapInfo,
  TenantOption,
  Unit,
} from '../../types/landlord';
import {
  computeLeaseEndDate,
  computeOneYearEndDate,
  detectActiveLeaseOverlap,
  formatFileSize,
  formatLeaseDate,
  validateLeaseStep1,
  validateLeaseStep2,
  validateLeaseStep3,
} from '../../utils/leaseValidation';

export interface LeaseWizardPreset {
  key: string;
  initialStep: 1 | 2 | 3;
  values: LeaseFormValues;
  renewLeaseId?: string;
}

interface LeaseCreationWizardProps {
  isRtl: boolean;
  buildings: Building[];
  units: Unit[];
  tenants: TenantOption[];
  leases: Lease[];
  preset: LeaseWizardPreset | null;
  onCreateLease: (values: LeaseFormValues) => Promise<void>;
}

const STEP_LABELS = [
  { step: 1 as const, en: '1. Unit & Tenant', ar: '1. الوحدة والمستأجر' },
  { step: 2 as const, en: '2. Dates & Rent', ar: '2. التواريخ والإيجار' },
  {
    step: 3 as const,
    en: '3. Rules & Upload PDF',
    ar: '3. القواعد ورفع PDF',
  },
];

function getSubmitErrorMessage(error: unknown, isRtl: boolean): string {
  if (axios.isAxiosError(error)) {
    const body: unknown = error.response?.data;
    if (typeof body === 'object' && body !== null) {
      if ('message' in body && typeof body.message === 'string') {
        return body.message;
      }
      if ('error' in body && typeof body.error === 'string') {
        return body.error;
      }
    }

    if (!error.response) {
      return isRtl
        ? 'تعذر الاتصال بالخادم. تحقق من اتصالك وحاول مرة أخرى.'
        : 'Cannot reach the server. Check your connection and try again.';
    }
  }

  return isRtl
    ? 'تعذر إنشاء العقد في قاعدة البيانات.'
    : 'Could not create the lease in the database.';
}

/**
 * 3-step Lease Creation Wizard matching the Stitch design:
 * Step 1: Select Building/Unit & Tenant
 * Step 2: Set Dates, Monthly Rent, Deposit & Due Day with live Overlap Detection
 * Step 3: Define Lease Rules (for tenant view & signature) and upload optional PDF contract
 */
export function LeaseCreationWizard({
  isRtl,
  buildings,
  units,
  tenants,
  leases,
  preset,
  onCreateLease,
}: LeaseCreationWizardProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [step, setStep] = useState<1 | 2 | 3>(() => preset?.initialStep ?? 1);
  const [values, setValues] = useState<LeaseFormValues>(() => {
    if (preset) return preset.values;
    const firstUnit = units[0];
    const today = new Date().toISOString().slice(0, 10);
    return {
      ...INITIAL_LEASE_FORM,
      buildingId: firstUnit?.buildingId ?? '',
      unitId: firstUnit?.id ?? '',
      tenantId: tenants[0]?.id ?? '',
      startDate: today,
      endDate: computeOneYearEndDate(today),
      monthlyRent: firstUnit ? String(firstUnit.monthlyRent) : '',
      deposit: firstUnit ? String(firstUnit.monthlyRent * 2) : '0',
    };
  });
  const [errors, setErrors] = useState<LeaseFormErrors>({});
  const [serverOverlap, setServerOverlap] = useState<LeaseOverlapInfo | null>(
    null
  );
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selectedUnit = useMemo(
    () => units.find((u) => u.id === values.unitId) ?? null,
    [units, values.unitId]
  );

  // Instant client-side overlap check matching PostgreSQL's inclusive daterange constraint.
  const clientOverlap = useMemo(
    () =>
      detectActiveLeaseOverlap(
        leases,
        values.unitId,
        values.startDate,
        values.endDate,
        preset?.renewLeaseId
      ),
    [leases, values.unitId, values.startDate, values.endDate]
  );

  // Prefer server-reported overlap if a concurrent request caused a 409 conflict.
  const activeOverlap = serverOverlap ?? clientOverlap;

  const visibleUnits = useMemo(
    () =>
      values.buildingId
        ? units.filter((unit) => unit.buildingId === values.buildingId)
        : units,
    [units, values.buildingId]
  );

  const updateField = <K extends keyof LeaseFormValues>(
    field: K,
    value: LeaseFormValues[K]
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (field === 'unitId' || field === 'startDate' || field === 'endDate') {
      setServerOverlap(null);
    }
    if (submitError) {
      setSubmitError(null);
    }
  };

  // Auto-populate monthly rent and 2x deposit when switching units.
  const handleSelectUnit = (unitId: string) => {
    const unit = units.find((u) => u.id === unitId);
    setValues((prev) => ({
      ...prev,
      buildingId: unit?.buildingId ?? prev.buildingId,
      unitId,
      monthlyRent: unit ? String(unit.monthlyRent) : prev.monthlyRent,
      deposit: unit ? String(unit.monthlyRent * 2) : prev.deposit,
    }));
    setErrors((prev) => ({ ...prev, unitId: undefined }));
    setServerOverlap(null);
  };

  const handleSelectBuilding = (buildingId: string) => {
    const firstUnit = units.find((unit) => unit.buildingId === buildingId);
    setValues((prev) => ({
      ...prev,
      buildingId,
      unitId: firstUnit?.id ?? '',
      monthlyRent: firstUnit ? String(firstUnit.monthlyRent) : '',
      deposit: firstUnit ? String(firstUnit.monthlyRent * 2) : '0',
    }));
    setErrors((prev) => ({ ...prev, unitId: undefined }));
    setServerOverlap(null);
  };

  const handleStartDateChange = (startDate: string) => {
    setValues((prev) => ({
      ...prev,
      startDate,
      endDate: computeLeaseEndDate(
        startDate,
        Number(prev.durationValue),
        prev.durationUnit
      ),
    }));
    setErrors((prev) => ({ ...prev, startDate: undefined, endDate: undefined }));
    setServerOverlap(null);
  };

  const handleDurationChange = (
    durationValue: string,
    durationUnit: 'months' | 'years'
  ) => {
    setValues((prev) => ({
      ...prev,
      durationValue,
      durationUnit,
      endDate: computeLeaseEndDate(
        prev.startDate,
        Number(durationValue),
        durationUnit
      ),
    }));
  };

  // One-click resolution from the overlap alert banner: shifts start date after existing lease.
  const handleApplySuggestedStart = () => {
    if (!activeOverlap) return;
    const suggested = activeOverlap.suggestedStartDate;
    setValues((prev) => ({
      ...prev,
      startDate: suggested,
      endDate: computeOneYearEndDate(suggested),
    }));
    setErrors((prev) => ({ ...prev, startDate: undefined, endDate: undefined }));
    setServerOverlap(null);
  };

  // Appends a standard numbered clause to the landlord's editable rules box if not already present.
  const handleAppendRulePreset = (clause: string) => {
    setValues((prev) => {
      const current = prev.rules.trim();
      if (current.includes(clause)) return prev;
      const nextLineNumber = current ? current.split('\n').length + 1 : 1;
      const nextRules = current
        ? `${current}\n${nextLineNumber}. ${clause}`
        : `1. ${clause}`;
      return { ...prev, rules: nextRules };
    });
    if (errors.rules) {
      setErrors((prev) => ({ ...prev, rules: undefined }));
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    updateField('documentFile', file);
  };

  const handleGoToStep = (targetStep: 1 | 2 | 3) => {
    if (targetStep <= step) {
      setStep(targetStep);
      return;
    }
    if (step === 1) {
      const step1Errors = validateLeaseStep1(values, isRtl);
      if (Object.keys(step1Errors).length > 0) {
        setErrors(step1Errors);
        return;
      }
      setStep(targetStep === 3 ? 2 : targetStep);
      return;
    }
    if (step === 2 && targetStep === 3) {
      const step2Errors = validateLeaseStep2(values, isRtl);
      if (Object.keys(step2Errors).length > 0) {
        setErrors(step2Errors);
        return;
      }
      setStep(3);
    }
  };

  const handleNext = () => {
    if (step === 1) {
      const step1Errors = validateLeaseStep1(values, isRtl);
      if (Object.keys(step1Errors).length > 0) {
        setErrors(step1Errors);
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      const step2Errors = validateLeaseStep2(values, isRtl);
      if (Object.keys(step2Errors).length > 0) {
        setErrors(step2Errors);
        return;
      }
      setStep(3);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const s1 = validateLeaseStep1(values, isRtl);
    if (Object.keys(s1).length > 0) {
      setErrors(s1);
      setStep(1);
      return;
    }
    const s2 = validateLeaseStep2(values, isRtl);
    if (Object.keys(s2).length > 0) {
      setErrors(s2);
      setStep(2);
      return;
    }
    if (activeOverlap) {
      setStep(2);
      return;
    }
    const s3 = validateLeaseStep3(values, isRtl);
    if (Object.keys(s3).length > 0) {
      setErrors(s3);
      setStep(3);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      await onCreateLease(values);
      const firstUnit = units[0];
      const today = new Date().toISOString().slice(0, 10);
      setValues({
        ...INITIAL_LEASE_FORM,
        buildingId: firstUnit?.buildingId ?? '',
        unitId: firstUnit?.id ?? '',
        tenantId: tenants[0]?.id ?? '',
        startDate: today,
        endDate: computeOneYearEndDate(today),
        monthlyRent: firstUnit ? String(firstUnit.monthlyRent) : '',
        deposit: firstUnit ? String(firstUnit.monthlyRent * 2) : '0',
      });
      setErrors({});
      setServerOverlap(null);
      setStep(1);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 409) {
        const overlap = (err.response.data as { overlap?: LeaseOverlapInfo })
          ?.overlap;
        if (overlap) {
          setServerOverlap(overlap);
          setStep(2);
          return;
        }
      }
      setSubmitError(getSubmitErrorMessage(err, isRtl));
    } finally {
      setSubmitting(false);
    }
  };

  const stepSubtitle =
    step === 1
      ? isRtl
        ? 'الخطوة 1 من 3: اختيار الوحدة والمستأجر'
        : 'Step 1 of 3: Select Unit & Tenant'
      : step === 2
        ? isRtl
          ? 'الخطوة 2 من 3: التواريخ والإيجار وتاريخ الاستحقاق'
          : 'Step 2 of 3: Dates, Rent & Contract Terms'
        : isRtl
          ? 'الخطوة 3 من 3: شروط وقواعد العقد وملف PDF'
          : 'Step 3 of 3: Lease Rules & Contract PDF';

  return (
    <section
      id="lease-wizard-section"
      className="ll-surface-card ll-wizard-card"
    >
      <div className="ll-wizard-head">
        <div>
          <h2 className="ll-section-title">
            {isRtl ? 'إنشاء عقد إيجار جديد' : 'Create New Lease'}
          </h2>
          <p className="ll-wizard-sub">{stepSubtitle}</p>
        </div>

        <ol className="ll-stepper" aria-label="Lease creation steps">
          {STEP_LABELS.map((item) => {
            const isCompleted = step > item.step;
            const isCurrent = step === item.step;
            return (
              <li key={item.step}>
                <button
                  type="button"
                  className={`ll-step-pill${
                    isCompleted
                      ? ' is-done'
                      : isCurrent
                        ? ' is-active'
                        : ''
                  }`}
                  onClick={() => handleGoToStep(item.step)}
                >
                  <span>{isRtl ? item.ar : item.en}</span>
                  {isCompleted && <Check size={14} strokeWidth={2.5} aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      <form className="ll-form" onSubmit={handleSubmit} noValidate>
        {submitError && (
          <div className="ll-alert-error" role="alert">
            {submitError}
          </div>
        )}

        {step === 1 && (
          <div className="ll-wizard-step">
            <div className="ll-wizard-grid-2">
              <label className="ll-field">
                <span className="ll-field-label">
                  {isRtl ? 'المبنى' : 'Building'}
                </span>
                <select
                  className="ll-select"
                  value={values.buildingId}
                  onChange={(e) => handleSelectBuilding(e.target.value)}
                >
                  <option value="">
                    {isRtl ? 'اختر مبنى...' : 'Select a building...'}
                  </option>
                  {buildings.map((building) => (
                    <option key={building.id} value={building.id}>
                      {building.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="ll-field">
                <span className="ll-field-label">
                  {isRtl ? 'الوحدة السكنية' : 'Unit'}
                </span>
                <select
                  className={`ll-select${errors.unitId ? ' is-invalid' : ''}`}
                  value={values.unitId}
                  onChange={(e) => handleSelectUnit(e.target.value)}
                >
                  <option value="">
                    {isRtl ? 'اختر وحدة...' : 'Select a unit...'}
                  </option>
                  {visibleUnits.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.buildingName} ·{' '}
                      {isRtl ? `وحدة ${u.unitNumber}` : `Unit ${u.unitNumber}`} ($
                      {u.monthlyRent}/mo)
                    </option>
                  ))}
                </select>
                {errors.unitId && (
                  <span className="ll-field-error">{errors.unitId}</span>
                )}
              </label>

            </div>

            <div className="ll-wizard-foot">
              <button
                type="button"
                className="ll-btn-primary"
                onClick={handleNext}
              >
                <span>
                  {isRtl ? 'التالي: التواريخ والإيجار' : 'Next: Dates & Rent'}
                </span>
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="ll-wizard-step">
            {activeOverlap && (
              <div className="ll-overlap-alert" role="alert">
                <div className="ll-overlap-body">
                  <CalendarX2
                    size={20}
                    strokeWidth={2}
                    className="ll-overlap-icon"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="ll-overlap-title">
                      {isRtl
                        ? 'تم اكتشاف تعارض في تواريخ العقد'
                        : 'Lease Date Overlap Detected'}
                    </p>
                    <p className="ll-overlap-desc">
                      {isRtl
                        ? `الوحدة ${selectedUnit?.unitNumber ?? ''} لديها عقد نشط ينتهي في ${formatLeaseDate(activeOverlap.existingEndDate, true)}. تاريخ البداية المقترح: `
                        : `Unit ${selectedUnit?.unitNumber ?? ''} already has an active lease ending ${formatLeaseDate(activeOverlap.existingEndDate, false)}. Suggested start date: `}
                      <strong>
                        {formatLeaseDate(activeOverlap.suggestedStartDate, isRtl)}
                      </strong>
                      .
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="ll-btn-accent"
                  onClick={handleApplySuggestedStart}
                >
                  {isRtl
                    ? `استخدام ${formatLeaseDate(activeOverlap.suggestedStartDate, true)}`
                    : `Use ${formatLeaseDate(activeOverlap.suggestedStartDate, false)}`}
                </button>
              </div>
            )}

            <div className="ll-wizard-grid-4">
              <label className="ll-field">
                <span className="ll-field-label">
                  {isRtl ? 'تاريخ البداية' : 'Start Date'}
                </span>
                <input
                  type="date"
                  className={`ll-input${
                    errors.startDate || activeOverlap ? ' is-invalid' : ''
                  }`}
                  value={values.startDate}
                  onChange={(e) => handleStartDateChange(e.target.value)}
                />
                {errors.startDate && (
                  <span className="ll-field-error">{errors.startDate}</span>
                )}
              </label>

              <label className="ll-field">
                <span className="ll-field-label">
                  {isRtl ? 'تاريخ النهاية' : 'End Date'}
                </span>
                <input
                  type="date"
                  className={`ll-input${errors.endDate ? ' is-invalid' : ''}`}
                  value={values.endDate}
                  onChange={(e) => updateField('endDate', e.target.value)}
                />
                {errors.endDate && (
                  <span className="ll-field-error">{errors.endDate}</span>
                )}
              </label>

              <div className="ll-field">
                <span className="ll-field-label">
                  {isRtl ? 'مدة العقد' : 'Lease Duration'}
                </span>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="number"
                    min={1}
                    max={values.durationUnit === 'years' ? 50 : 600}
                    className="ll-input"
                    value={values.durationValue}
                    onChange={(e) =>
                      handleDurationChange(e.target.value, values.durationUnit)
                    }
                  />
                  <select
                    className="ll-select"
                    value={values.durationUnit}
                    onChange={(e) =>
                      handleDurationChange(
                        values.durationValue,
                        e.target.value as 'months' | 'years'
                      )
                    }
                  >
                    <option value="months">{isRtl ? 'أشهر' : 'Months'}</option>
                    <option value="years">{isRtl ? 'سنوات' : 'Years'}</option>
                  </select>
                </div>
              </div>

              <label className="ll-field">
                <span className="ll-field-label">
                  {isRtl ? 'الإيجار الشهري (USD)' : 'Monthly Rent (USD)'}
                </span>
                <input
                  type="number"
                  min={1}
                  step="0.01"
                  className={`ll-input${errors.monthlyRent ? ' is-invalid' : ''}`}
                  value={values.monthlyRent}
                  onChange={(e) => updateField('monthlyRent', e.target.value)}
                />
                {errors.monthlyRent && (
                  <span className="ll-field-error">{errors.monthlyRent}</span>
                )}
              </label>

              <label className="ll-field">
                <span className="ll-field-label">
                  {isRtl ? 'مبلغ التأمين (USD)' : 'Security Deposit (USD)'}
                </span>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  className={`ll-input${errors.deposit ? ' is-invalid' : ''}`}
                  value={values.deposit}
                  onChange={(e) => updateField('deposit', e.target.value)}
                />
                {errors.deposit && (
                  <span className="ll-field-error">{errors.deposit}</span>
                )}
              </label>
            </div>

            <div className="ll-wizard-grid-4">
              <label className="ll-field">
                <span className="ll-field-label">
                  {isRtl ? 'يوم استحقاق الدفع (1–28)' : 'Payment Due Day (1–28)'}
                </span>
                <input
                  type="number"
                  min={1}
                  max={28}
                  className={`ll-input${
                    errors.paymentDueDay ? ' is-invalid' : ''
                  }`}
                  value={values.paymentDueDay}
                  onChange={(e) => updateField('paymentDueDay', e.target.value)}
                />
                {errors.paymentDueDay && (
                  <span className="ll-field-error">{errors.paymentDueDay}</span>
                )}
              </label>
            </div>

            <div className="ll-wizard-foot">
              <button
                type="button"
                className="ll-btn-secondary"
                onClick={() => setStep(1)}
              >
                {isRtl ? 'السابق' : 'Back'}
              </button>
              <button
                type="button"
                className="ll-btn-primary"
                onClick={handleNext}
              >
                {isRtl
                  ? 'التالي: القواعد وملف PDF'
                  : 'Next: Rules & Upload PDF'}
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="ll-wizard-step">
            <div className="ll-rules-box">
              <div className="ll-rules-head">
                <div>
                  <h3 className="ll-rules-title">
                    {isRtl
                      ? 'شروط وقواعد العقد (يوقّع عليها المستأجر للموافقة)'
                      : 'Lease Rules & Terms (Tenant Views & Signs to Accept)'}
                  </h3>
                  <p className="ll-rules-sub">
                    {isRtl
                      ? 'أضف جميع القواعد والشروط الخاصة بالعقد. سيتمكن المستأجر من قراءتها وإضافة توقيعه عند التفعيل.'
                      : 'Set all house rules and agreement terms here. The tenant will view these rules and add their signature to accept.'}
                  </p>
                </div>
              </div>

              <div className="ll-rule-chips">
                {LEASE_RULE_PRESETS.map((presetRule) => (
                  <button
                    key={presetRule.id}
                    type="button"
                    className="ll-rule-chip"
                    onClick={() =>
                      handleAppendRulePreset(
                        isRtl ? presetRule.clauseAr : presetRule.clause
                      )
                    }
                  >
                    <Plus size={13} strokeWidth={2} aria-hidden="true" />
                    <span>{isRtl ? presetRule.labelAr : presetRule.label}</span>
                  </button>
                ))}
              </div>

              <label className="ll-field">
                <textarea
                  className={`ll-textarea ll-rules-textarea${
                    errors.rules ? ' is-invalid' : ''
                  }`}
                  placeholder={
                    isRtl
                      ? 'اكتب شروط وقواعد عقد الإيجار هنا...'
                      : 'Enter the lease rules and terms here...'
                  }
                  value={values.rules}
                  onChange={(e) => updateField('rules', e.target.value)}
                />
                {errors.rules && (
                  <span className="ll-field-error">{errors.rules}</span>
                )}
              </label>
            </div>

            <div className="ll-upload-box">
              <div className="ll-upload-meta">
                <span className="ll-upload-icon" aria-hidden="true">
                  {values.documentFile ? (
                    <FileText size={22} strokeWidth={1.75} />
                  ) : (
                    <FileUp size={22} strokeWidth={1.75} />
                  )}
                </span>
                <div>
                  <p className="ll-upload-title">
                    {isRtl
                      ? 'عقد الإيجار (PDF) — اختياري'
                      : 'Signed Lease Agreement (PDF)'}
                  </p>
                  <p className="ll-upload-sub">
                    {values.documentFile
                      ? `${values.documentFile.name} (${formatFileSize(values.documentFile.size)})`
                      : isRtl
                        ? 'اختر ملف PDF مرفق أو اكتفِ بالشروط الرقمية للتوقيع.'
                        : 'Attach a PDF agreement (optional) or use the digital rules above for tenant signature.'}
                  </p>
                </div>
              </div>

              <div className="ll-upload-actions">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  className="ll-sr-only"
                  id="lease-pdf-input"
                  onChange={handleFileChange}
                />
                <label htmlFor="lease-pdf-input" className="ll-btn-secondary">
                  {values.documentFile
                    ? isRtl
                      ? 'تغيير الملف'
                      : 'Change PDF'
                    : isRtl
                      ? 'اختيار PDF'
                      : 'Choose PDF'}
                </label>
                <button
                  type="button"
                  className="ll-btn-secondary"
                  onClick={() => setStep(2)}
                  disabled={submitting}
                >
                  {isRtl ? 'السابق' : 'Back'}
                </button>
                <button
                  type="submit"
                  className="ll-btn-primary"
                  disabled={submitting}
                >
                  {submitting
                    ? isRtl
                      ? 'جاري الإنشاء...'
                      : 'Creating...'
                    : isRtl
                      ? 'إنشاء العقد'
                      : 'Create Lease'}
                </button>
              </div>
            </div>
          </div>
        )}
      </form>
    </section>
  );
}
