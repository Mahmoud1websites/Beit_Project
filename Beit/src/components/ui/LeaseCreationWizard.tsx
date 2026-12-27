import axios from 'axios';
import { CalendarX2, Check, FileText, FileUp, Plus } from 'lucide-react';
import {
  type ChangeEvent,
  type FormEvent,
  useMemo,
  useRef,
  useState,
} from 'react';
import { LEASE_RULE_PRESETS } from '../../assets/landlordLayoutData';
import type {
  Building,
  Lease,
  LeaseFormErrors,
  LeaseFormValues,
  LeaseMode,
  LeaseOverlapInfo,
  LeaseScope,
  TenantOption,
  Unit,
} from '../../types/landlord';
import {
  computeLeaseEndDate,
  detectActiveLeaseOverlap,
  formatFileSize,
  formatLeaseDate,
  validateLeaseStep1,
  validateLeaseStep2,
  validateLeaseStep3,
} from '../../utils/leaseValidation';
import {
  createLeaseForm,
  isUnitFree,
  unitPriceFields,
} from '../../utils/leaseForm';
import { showLeaseRules } from '../discover/discoverText';
import { formatPlace } from '../../utils/place';
import { formatCurrencyExact } from '../../utils/rentLedgerUtils';
import { parseApiError } from '../../services/apiError';

export interface LeaseWizardPreset {
  key: string;
  initialStep: 1 | 2 | 3;
  values: LeaseFormValues;
  /** Set when the form renews this lease. */
  renewLeaseId?: string;
  /** Set when the form answers this tenant request. */
  rentalRequestId?: string;
  /** Contract already attached to the tenant's request; it is kept unless replaced. */
  documentName?: string | null;
}

interface LeaseCreationWizardProps {
  isRtl: boolean;
  buildings: Building[];
  units: Unit[];
  tenants: TenantOption[];
  leases: Lease[];
  preset: LeaseWizardPreset | null;
  onSubmitLease: (values: LeaseFormValues) => Promise<void>;
}

const STEP_LABELS = [
  { step: 1 as const, en: '1. Unit and tenant', ar: '1. الوحدة والمستأجر' },
  { step: 2 as const, en: '2. Dates and rent', ar: '2. التواريخ والإيجار' },
  {
    step: 3 as const,
    en: '3. Rules and contract',
    ar: '3. الشروط والعقد',
  },
];

/** Select value for leaving the unit or building open for tenant requests. */
const OPEN_FOR_REQUESTS = 'open-for-requests';

/**
 * 3-step Lease Creation Wizard matching the Stitch design:
 * Step 1: Select one unit or a whole building, and a tenant or "open for requests"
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
  onSubmitLease,
}: LeaseCreationWizardProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [step, setStep] = useState<1 | 2 | 3>(() => preset?.initialStep ?? 1);
  const [values, setValues] = useState<LeaseFormValues>(() => {
    const initial = preset?.values ?? createLeaseForm(units);
    return { ...initial, rules: showLeaseRules(initial.rules, isRtl) };
  });
  const [errors, setErrors] = useState<LeaseFormErrors>({});
  const [serverOverlap, setServerOverlap] = useState<LeaseOverlapInfo | null>(
    null,
  );
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selectedUnit = useMemo(
    () => units.find((u) => u.id === values.unitId) ?? null,
    [units, values.unitId],
  );

  // Instant client-side overlap check matching PostgreSQL's inclusive daterange constraint.
  const clientOverlap = useMemo(
    () =>
      detectActiveLeaseOverlap(
        leases,
        values.unitId,
        values.startDate,
        values.endDate,
      ),
    [leases, values.unitId, values.startDate, values.endDate],
  );

  const isRenewal = Boolean(preset?.renewLeaseId);
  // A renewal or a tenant request already names the unit and the tenant.
  const partiesLocked = isRenewal || Boolean(preset?.rentalRequestId);
  const isBuildingScope = values.scope === 'building';
  const isOffer = values.mode === 'offer';

  // Prefer server-reported overlap if a concurrent request caused a 409 conflict.
  const activeOverlap =
    isBuildingScope || isOffer ? null : (serverOverlap ?? clientOverlap);

  const visibleUnits = useMemo(
    () =>
      values.buildingId
        ? units.filter((unit) => unit.buildingId === values.buildingId)
        : units,
    [units, values.buildingId],
  );

  // A building lease needs every unit to be vacant and free for the whole term.
  const blockedUnits = useMemo(
    () =>
      isBuildingScope && !isOffer
        ? visibleUnits.filter(
            (unit) =>
              unit.status !== 'vacant' ||
              detectActiveLeaseOverlap(
                leases,
                unit.id,
                values.startDate,
                values.endDate,
              ) !== null,
          )
        : [],
    [
      isBuildingScope,
      isOffer,
      leases,
      values.endDate,
      values.startDate,
      visibleUnits,
    ],
  );
  const buildingRent = visibleUnits.reduce(
    (sum, unit) => sum + unit.monthlyRent,
    0,
  );

  const updateField = <K extends keyof LeaseFormValues>(
    field: K,
    value: LeaseFormValues[K],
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
      ...(unit ? unitPriceFields(unit) : {}),
    }));
    setErrors((prev) => ({
      ...prev,
      buildingId: undefined,
      unitId: undefined,
    }));
    setServerOverlap(null);
  };

  const handleSelectBuilding = (buildingId: string) => {
    const buildingUnits = units.filter(
      (unit) => unit.buildingId === buildingId,
    );
    const firstUnit = buildingUnits.find(isUnitFree) ?? buildingUnits[0];
    setValues((prev) => ({
      ...prev,
      buildingId,
      unitId: firstUnit?.id ?? '',
      ...unitPriceFields(firstUnit),
    }));
    setErrors((prev) => ({
      ...prev,
      buildingId: undefined,
      unitId: undefined,
    }));
    setServerOverlap(null);
  };

  const handleSelectScope = (scope: LeaseScope) => {
    setValues((prev) => ({ ...prev, scope }));
    setErrors({});
    setSubmitError(null);
  };

  const handleSelectTenant = (value: string) => {
    const mode: LeaseMode = value === OPEN_FOR_REQUESTS ? 'offer' : 'lease';
    setValues((prev) => ({
      ...prev,
      mode,
      tenantId: mode === 'offer' ? '' : value,
    }));
    setErrors((prev) => ({ ...prev, tenantId: undefined }));
    setSubmitError(null);
  };

  const handleStartDateChange = (startDate: string) => {
    setValues((prev) => ({
      ...prev,
      startDate,
      endDate: computeLeaseEndDate(
        startDate,
        Number(prev.durationValue),
        prev.durationUnit,
      ),
    }));
    setErrors((prev) => ({
      ...prev,
      startDate: undefined,
      endDate: undefined,
    }));
    setServerOverlap(null);
  };

  const handleDurationChange = (
    durationValue: string,
    durationUnit: 'months' | 'years',
  ) => {
    setValues((prev) => ({
      ...prev,
      durationValue,
      durationUnit,
      endDate: computeLeaseEndDate(
        prev.startDate,
        Number(durationValue),
        durationUnit,
      ),
    }));
    setErrors((prev) => ({
      ...prev,
      durationValue: undefined,
      endDate: undefined,
    }));
    setServerOverlap(null);
  };

  // One-click resolution from the overlap alert banner: shifts start date after existing lease.
  const handleApplySuggestedStart = () => {
    if (!activeOverlap) return;
    const suggested = activeOverlap.suggestedStartDate;
    setValues((prev) => ({
      ...prev,
      startDate: suggested,
      endDate: computeLeaseEndDate(
        suggested,
        Number(prev.durationValue),
        prev.durationUnit,
      ),
    }));
    setErrors((prev) => ({
      ...prev,
      startDate: undefined,
      endDate: undefined,
    }));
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
    if (activeOverlap || blockedUnits.length > 0) {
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
      await onSubmitLease(values);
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
      setSubmitError(parseApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="lease-wizard-section"
      className="ll-surface-card ll-wizard-card"
    >
      <div className="ll-wizard-head">
        <div>
          <h1 className="ll-section-title">
            {isRenewal
              ? isRtl
                ? 'تجديد العقد'
                : 'Renew the lease'
              : isOffer
                ? isRtl
                  ? 'عرض شروط على المستأجرين'
                  : 'Offer terms to tenants'
                : isRtl
                  ? 'عقد إيجار جديد'
                  : 'New lease'}
          </h1>
          <p className="ll-wizard-sub">
            {isRtl
              ? 'لا يبدأ أي عقد قبل أن يقبله المستأجر.'
              : 'A lease starts only after the tenant accepts it.'}
          </p>
        </div>

        <ol className="ll-stepper" aria-label={isRtl ? 'خطوات العقد' : 'Lease steps'}>
          {STEP_LABELS.map((item) => {
            const isCompleted = step > item.step;
            const isCurrent = step === item.step;
            return (
              <li key={item.step}>
                <button
                  type="button"
                  className={`ll-step-pill${
                    isCompleted ? ' is-done' : isCurrent ? ' is-active' : ''
                  }`}
                  aria-current={isCurrent ? 'step' : undefined}
                  onClick={() => handleGoToStep(item.step)}
                >
                  <span>{isRtl ? item.ar : item.en}</span>
                  {isCompleted && (
                    <Check size={14} strokeWidth={2.5} aria-hidden="true" />
                  )}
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
            {!partiesLocked && (
              <div className="ll-field">
                <span className="ll-field-label">
                  {isRtl ? 'ماذا تريد أن تؤجّر؟' : 'What are you leasing?'}
                </span>
                <div className="ll-seg-tabs" role="group">
                  <button
                    type="button"
                    className={`ll-seg-tab${isBuildingScope ? '' : ' is-active'}`}
                    aria-pressed={!isBuildingScope}
                    onClick={() => handleSelectScope('unit')}
                  >
                    {isRtl ? 'وحدة واحدة' : 'One unit'}
                  </button>
                  <button
                    type="button"
                    className={`ll-seg-tab${isBuildingScope ? ' is-active' : ''}`}
                    aria-pressed={isBuildingScope}
                    onClick={() => handleSelectScope('building')}
                  >
                    {isRtl ? 'المبنى بالكامل' : 'Whole building'}
                  </button>
                </div>
              </div>
            )}

            <div className="ll-wizard-grid-2">
              <label className="ll-field">
                <span className="ll-field-label">
                  {isRtl ? 'المبنى' : 'Building'}
                </span>
                <select
                  className={`ll-select${errors.buildingId ? ' is-invalid' : ''}`}
                  value={values.buildingId}
                  disabled={partiesLocked}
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
                {errors.buildingId && (
                  <span className="ll-field-error">{errors.buildingId}</span>
                )}
              </label>

              {!isBuildingScope && (
                <label className="ll-field">
                  <span className="ll-field-label">
                    {isRtl ? 'الوحدة السكنية' : 'Unit'}
                  </span>
                  <select
                    className={`ll-select${errors.unitId ? ' is-invalid' : ''}`}
                    value={values.unitId}
                    disabled={partiesLocked}
                    onChange={(e) => handleSelectUnit(e.target.value)}
                  >
                    <option value="">
                      {isRtl ? 'اختر وحدة...' : 'Select a unit...'}
                    </option>
                    {visibleUnits.map((u) => (
                      <option key={u.id} value={u.id}>
                        {formatPlace(u.buildingName, u.unitNumber, isRtl)} (
                        {formatCurrencyExact(u.monthlyRent)}
                        {isUnitFree(u) ? '' : isRtl ? '، غير شاغرة' : ', not vacant'})
                      </option>
                    ))}
                  </select>
                  {errors.unitId && (
                    <span className="ll-field-error">{errors.unitId}</span>
                  )}
                </label>
              )}

              <label className="ll-field">
                <span className="ll-field-label">
                  {isRtl ? 'المستأجر' : 'Tenant'}
                </span>
                <select
                  className={`ll-select${errors.tenantId ? ' is-invalid' : ''}`}
                  value={isOffer ? OPEN_FOR_REQUESTS : values.tenantId}
                  disabled={partiesLocked}
                  onChange={(e) => handleSelectTenant(e.target.value)}
                >
                  <option value="">
                    {isRtl ? 'اختر مستأجراً...' : 'Select a tenant...'}
                  </option>
                  <option value={OPEN_FOR_REQUESTS}>
                    {isRtl
                      ? 'لا يوجد مستأجر بعد، متاح للطلبات'
                      : 'No tenant yet, open for requests'}
                  </option>
                  {tenants.map((tenant) => (
                    <option key={tenant.id} value={tenant.id}>
                      {tenant.fullName} ({tenant.email})
                    </option>
                  ))}
                </select>
                {errors.tenantId && (
                  <span className="ll-field-error">{errors.tenantId}</span>
                )}
                {!partiesLocked && !isOffer && !values.tenantId && (
                  <span className="ll-field-help">
                    {isRtl
                      ? 'يظهر المستأجر هنا بعد أن يطلب إحدى وحداتك.'
                      : 'Tenants appear here after they request one of your units.'}
                  </span>
                )}
              </label>
            </div>

            <p className="ll-field-help">
              {isOffer
                ? isBuildingScope
                  ? isRtl
                    ? 'تُعرض هذه الشروط على كل وحدة في المبنى ليس لها شروط خاصة. يطلب المستأجر الشقة التي يريدها ثم تقبل الطلب وترسل العقد.'
                    : 'These terms are offered on every unit in the building that has no terms of its own. Tenants request the apartment they want, and you accept a request and send its lease.'
                  : isRtl
                    ? 'تُعرض هذه الشروط على هذه الوحدة فقط. يطلبها المستأجر ثم تقبل الطلب وترسل العقد.'
                    : 'These terms are offered on this unit only. Tenants request it, and you accept a request and send its lease.'
                : isBuildingScope
                  ? isRtl
                    ? 'يحصل المستأجر على عقد منفصل لكل وحدة بإيجارها. يجب أن تكون كل الوحدات شاغرة.'
                    : 'The tenant gets a separate lease for each unit at its own rent. Every unit must be vacant.'
                  : isRtl
                    ? 'لكل وحدة مستأجر واحد فقط في الفترة نفسها.'
                    : 'A unit can have only one tenant for the same dates.'}
            </p>

            <div className="ll-wizard-foot">
              <button
                type="button"
                className="ll-btn-primary"
                onClick={handleNext}
              >
                <span>
                  {isRtl ? 'التالي' : 'Next'}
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
                        ? 'الوحدة مؤجرة في هذه التواريخ'
                        : 'This unit is taken on these dates'}
                    </p>
                    <p className="ll-overlap-desc">
                      {isRtl
                        ? `الوحدة ${selectedUnit?.unitNumber ?? ''} مؤجرة حتى ${formatLeaseDate(activeOverlap.existingEndDate, true)}. أقرب تاريخ بداية هو `
                        : `Unit ${selectedUnit?.unitNumber ?? ''} is leased until ${formatLeaseDate(activeOverlap.existingEndDate, false)}. The earliest start date is `}
                      <strong>
                        {formatLeaseDate(
                          activeOverlap.suggestedStartDate,
                          isRtl,
                        )}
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

            {blockedUnits.length > 0 && (
              <div className="ll-alert-error" role="alert">
                {isRtl
                  ? `لا يمكن تأجير المبنى بالكامل لهذه الفترة. الوحدات غير المتاحة: ${blockedUnits.map((unit) => unit.unitNumber).join('، ')}.`
                  : `The whole building is not free for these dates. Unavailable units: ${blockedUnits.map((unit) => unit.unitNumber).join(', ')}.`}
              </div>
            )}

            <div className="ll-wizard-grid-4">
              {!isOffer && (
                <>
                  <label className="ll-field">
                    <span className="ll-field-label">
                      {isRtl ? 'تاريخ البداية' : 'Start date'}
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
                      {isRtl ? 'تاريخ النهاية' : 'End date'}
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
                </>
              )}

              <div className="ll-field">
                <span className="ll-field-label">
                  {isRtl ? 'مدة العقد' : 'Lease duration'}
                </span>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="number"
                    min={1}
                    max={values.durationUnit === 'years' ? 50 : 600}
                    className={`ll-input${
                      errors.durationValue ? ' is-invalid' : ''
                    }`}
                    aria-label={isRtl ? 'مدة العقد' : 'Lease duration'}
                    value={values.durationValue}
                    onChange={(e) =>
                      handleDurationChange(e.target.value, values.durationUnit)
                    }
                  />
                  <select
                    className="ll-select"
                    aria-label={isRtl ? 'وحدة المدة' : 'Duration unit'}
                    value={values.durationUnit}
                    onChange={(e) =>
                      handleDurationChange(
                        values.durationValue,
                        e.target.value as 'months' | 'years',
                      )
                    }
                  >
                    <option value="months">{isRtl ? 'أشهر' : 'Months'}</option>
                    <option value="years">{isRtl ? 'سنوات' : 'Years'}</option>
                  </select>
                </div>
                {errors.durationValue && (
                  <span className="ll-field-error">{errors.durationValue}</span>
                )}
              </div>

              {isBuildingScope ? (
                <label className="ll-field">
                  <span className="ll-field-label">
                    {isRtl
                      ? 'التأمين (عدد أشهر الإيجار)'
                      : 'Deposit (months of rent)'}
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={24}
                    step="0.5"
                    className={`ll-input${
                      errors.depositMonths ? ' is-invalid' : ''
                    }`}
                    value={values.depositMonths}
                    onChange={(e) =>
                      updateField('depositMonths', e.target.value)
                    }
                  />
                  {errors.depositMonths && (
                    <span className="ll-field-error">
                      {errors.depositMonths}
                    </span>
                  )}
                </label>
              ) : (
                <>
                  <label className="ll-field">
                    <span className="ll-field-label">
                      {isRtl ? 'الإيجار الشهري (USD)' : 'Monthly rent (USD)'}
                    </span>
                    <input
                      type="number"
                      min={1}
                      step="0.01"
                      className={`ll-input${errors.monthlyRent ? ' is-invalid' : ''}`}
                      value={values.monthlyRent}
                      onChange={(e) =>
                        updateField('monthlyRent', e.target.value)
                      }
                    />
                    {errors.monthlyRent && (
                      <span className="ll-field-error">
                        {errors.monthlyRent}
                      </span>
                    )}
                  </label>

                  <label className="ll-field">
                    <span className="ll-field-label">
                      {isRtl ? 'مبلغ التأمين (USD)' : 'Deposit (USD)'}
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
                </>
              )}

              <label className="ll-field">
                <span className="ll-field-label">
                  {isRtl
                    ? 'يوم دفع الإيجار (1 إلى 28)'
                    : 'Rent is due on day (1 to 28)'}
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

            {isBuildingScope && (
              <p className="ll-field-help">
                {isRtl
                  ? `${visibleUnits.length} وحدات، مجموع الإيجار ${formatCurrencyExact(buildingRent)} شهرياً. يبقى إيجار كل وحدة كما هو محدد في صفحة الوحدات.`
                  : `${visibleUnits.length} units, ${formatCurrencyExact(buildingRent)} a month in total. Each unit keeps the rent set on the Units page.`}
              </p>
            )}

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
                  ? 'التالي'
                  : 'Next'}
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
                      ? 'شروط العقد'
                      : 'Lease rules'}
                  </h3>
                  <p className="ll-rules-sub">
                    {isRtl
                      ? 'يقرأ المستأجر هذه الشروط قبل أن يوقّع. اضغط على شرط لإضافته، أو اكتب شروطك.'
                      : 'The tenant reads these before signing. Click a rule to add it, or write your own.'}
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
                        isRtl ? presetRule.clauseAr : presetRule.clause,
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
                  dir="auto"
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
              {!isRenewal && (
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
                        ? 'ملف العقد PDF (اختياري)'
                        : 'Contract PDF (optional)'}
                    </p>
                    <p className="ll-upload-sub">
                      {values.documentFile
                        ? `${values.documentFile.name} (${formatFileSize(values.documentFile.size)})`
                        : preset?.documentName
                          ? isRtl
                            ? `سيُرفق الملف ${preset.documentName}. اختر ملفاً آخر لاستبداله.`
                            : `${preset.documentName} will be attached. Choose another PDF to replace it.`
                        : isRtl
                          ? 'أرفق عقداً مكتوباً إن كان لديك.'
                          : 'Attach a written contract if you have one.'}
                    </p>
                  </div>
                </div>
              )}

              <div className="ll-upload-actions">
                {!isRenewal && (
                  <>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="application/pdf,.pdf"
                      className="ll-sr-only"
                      id="lease-pdf-input"
                      onChange={handleFileChange}
                    />
                    <label
                      htmlFor="lease-pdf-input"
                      className="ll-btn-secondary"
                    >
                      {values.documentFile
                        ? isRtl
                          ? 'تغيير الملف'
                          : 'Change PDF'
                        : isRtl
                          ? 'اختيار PDF'
                          : 'Choose PDF'}
                    </label>
                  </>
                )}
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
                      ? 'جاري الحفظ...'
                      : 'Saving...'
                    : isOffer
                      ? isRtl
                        ? 'عرض الشروط للمستأجرين'
                        : 'Offer to tenants'
                      : isRenewal
                        ? isRtl
                          ? 'إرسال التجديد إلى المستأجر'
                          : 'Send renewal to tenant'
                        : isBuildingScope
                          ? isRtl
                            ? 'إرسال عقود المبنى إلى المستأجر'
                            : 'Send leases to tenant'
                          : isRtl
                            ? 'إرسال العقد إلى المستأجر'
                            : 'Send lease to tenant'}
                </button>
              </div>
            </div>
          </div>
        )}
      </form>
    </section>
  );
}
