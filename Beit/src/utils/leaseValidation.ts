import type {
  Lease,
  LeaseFormErrors,
  LeaseFormValues,
  LeaseOverlapInfo,
} from '../types/landlord';
import { getLocale } from './locale';

/** Adds N years minus 1 day to a `YYYY-MM-DD` start date (standard 1-year lease term). */
export function computeOneYearEndDate(startDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) return '';
  const [y, m, d] = startDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y + 1, (m ?? 1) - 1, (d ?? 1) - 1));
  return dt.toISOString().slice(0, 10);
}

/** Computes an inclusive lease end date for a month/year duration. */
export function computeLeaseEndDate(
  startDate: string,
  durationValue: number,
  durationUnit: 'months' | 'years',
): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) return '';
  if (!Number.isInteger(durationValue) || durationValue <= 0) return '';
  const [y, m, d] = startDate.split('-').map(Number);
  const end = new Date(
    Date.UTC(
      y + (durationUnit === 'years' ? durationValue : 0),
      (m ?? 1) - 1 + (durationUnit === 'months' ? durationValue : 0),
      d,
    ),
  );
  end.setUTCDate(end.getUTCDate() - 1);
  return end.toISOString().slice(0, 10);
}

/** Adds one calendar day to a `YYYY-MM-DD` date string without timezone shift. */
export function addOneDayIso(isoDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m ?? 1) - 1, (d ?? 1) + 1));
  return dt.toISOString().slice(0, 10);
}

/** Formats a `YYYY-MM-DD` date string cleanly (e.g., `01 Jul 2027`). */
export function formatLeaseDate(isoDate: string, isRtl: boolean): string {
  if (!isoDate) return '—';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat(getLocale(isRtl), {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

/** Formats file byte size into a compact KB/MB label for the uploaded PDF preview. */
export function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** Client-side check matching the PostgreSQL inclusive `daterange` overlap constraint. */
export function detectActiveLeaseOverlap(
  leases: Lease[],
  unitId: string,
  startDate: string,
  endDate: string,
): LeaseOverlapInfo | null {
  if (!unitId || !startDate || !endDate || endDate <= startDate) {
    return null;
  }

  const activeForUnit = leases.filter(
    (l) => l.unitId === unitId && l.status === 'active',
  );
  const overlapping = activeForUnit.filter(
    (l) => l.startDate <= endDate && l.endDate >= startDate,
  );

  if (overlapping.length === 0) return null;

  const latestEnd = activeForUnit.reduce(
    (max, l) => (l.endDate > max ? l.endDate : max),
    activeForUnit[0].endDate,
  );

  return {
    conflictingLeaseId: overlapping[0].id,
    existingEndDate: latestEnd,
    suggestedStartDate: addOneDayIso(latestEnd),
  };
}

/** Validates Step 1 (Unit & Tenant) of the Lease Creation Wizard. */
export function validateLeaseStep1(
  values: LeaseFormValues,
  isRtl: boolean,
): LeaseFormErrors {
  const errors: LeaseFormErrors = {};
  if (!values.buildingId) {
    errors.buildingId = isRtl
      ? 'اختر المبنى أولاً.'
      : 'Please select a building.';
  }
  if (values.scope === 'unit' && !values.unitId) {
    errors.unitId = isRtl ? 'اختر الوحدة أولاً.' : 'Please select a unit.';
  }
  if (values.mode === 'lease' && !values.tenantId) {
    errors.tenantId = isRtl ? 'اختر المستأجر أولاً.' : 'Please select a tenant.';
  }
  return errors;
}

/** Validates Step 2 (Dates, Rent & Deposit) of the Lease Creation Wizard. */
export function validateLeaseStep2(
  values: LeaseFormValues,
  isRtl: boolean,
): LeaseFormErrors {
  const errors: LeaseFormErrors = {};
  if (values.mode === 'lease') {
    if (!values.startDate) {
      errors.startDate = isRtl
        ? 'تاريخ البداية مطلوب.'
        : 'Start date is required.';
    }
    if (!values.endDate) {
      errors.endDate = isRtl ? 'تاريخ النهاية مطلوب.' : 'End date is required.';
    } else if (values.startDate && values.endDate <= values.startDate) {
      errors.endDate = isRtl
        ? 'تاريخ النهاية يجب أن يكون بعد تاريخ البداية.'
        : 'End date must be after start date.';
    }
  }
  const durationNum = Number(values.durationValue);
  if (
    !values.durationValue.trim() ||
    !Number.isInteger(durationNum) ||
    durationNum <= 0
  ) {
    errors.durationValue = isRtl
      ? 'مدة العقد يجب أن تكون أكبر من 0.'
      : 'Lease duration must be greater than 0.';
  } else if (
    values.mode === 'offer' &&
    durationNum * (values.durationUnit === 'years' ? 12 : 1) > 60
  ) {
    errors.durationValue = isRtl
      ? 'مدة العرض لا تتجاوز 5 سنوات.'
      : 'Offered terms can last up to 5 years.';
  }

  const rentNum = Number(values.monthlyRent);
  if (
    values.scope === 'unit' &&
    (!values.monthlyRent.trim() || !Number.isFinite(rentNum) || rentNum <= 0)
  ) {
    errors.monthlyRent = isRtl
      ? 'أدخل قيمة إيجار شهري أكبر من 0.'
      : 'Monthly rent must be greater than 0.';
  }

  const depNum = Number(values.deposit);
  const depositMonths = Number(values.depositMonths);
  if (values.scope === 'building') {
    if (
      values.depositMonths.trim() === '' ||
      !Number.isFinite(depositMonths) ||
      depositMonths < 0 ||
      depositMonths > 24
    ) {
      errors.depositMonths = isRtl
        ? 'أدخل عدد أشهر بين 0 و 24.'
        : 'Enter between 0 and 24 months of rent.';
    }
  } else if (
    values.deposit.trim() === '' ||
    !Number.isFinite(depNum) ||
    depNum < 0
  ) {
    errors.deposit = isRtl
      ? 'مبلغ التأمين يجب أن يكون 0 أو أكثر.'
      : 'Security deposit must be 0 or more.';
  }

  const dueNum = Number(values.paymentDueDay);
  if (
    !values.paymentDueDay.trim() ||
    !Number.isInteger(dueNum) ||
    dueNum < 1 ||
    dueNum > 28
  ) {
    errors.paymentDueDay = isRtl
      ? 'يوم الاستحقاق يجب أن يكون بين 1 و 28.'
      : 'Payment due day must be between 1 and 28.';
  }

  return errors;
}

/** Validates Step 3 (Lease Rules & optional PDF) before creating the lease. */
export function validateLeaseStep3(
  values: LeaseFormValues,
  isRtl: boolean,
): LeaseFormErrors {
  const errors: LeaseFormErrors = {};
  if (!values.rules.trim()) {
    errors.rules = isRtl
      ? 'أدخل شروط وقواعد العقد ليطّلع عليها المستأجر ويوافق عليها.'
      : 'Please enter the lease rules and terms for the tenant to review and sign.';
  }
  return errors;
}
