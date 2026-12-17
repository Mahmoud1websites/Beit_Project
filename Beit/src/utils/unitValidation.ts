import type {
  UnitFormErrors,
  UnitFormValues,
  UnitStatus,
} from '../types/landlord';

export function validateUnitForm(
  values: UnitFormValues,
  isRtl: boolean
): UnitFormErrors {
  const errors: UnitFormErrors = {};

  if (!values.buildingId.trim()) {
    errors.buildingId = isRtl ? 'اختر المبنى أولاً.' : 'Please select a building.';
  }

  if (!values.unitNumber.trim()) {
    errors.unitNumber = isRtl
      ? 'رقم الوحدة مطلوب.'
      : 'Unit number is required.';
  }

  const floorNum = Number(values.floor);
  if (
    !values.floor.trim() ||
    !Number.isInteger(floorNum) ||
    floorNum < -5 ||
    floorNum > 200
  ) {
    errors.floor = isRtl
      ? 'أدخل رقم طابق صحيح.'
      : 'Enter a valid floor number.';
  }

  const rentNum = Number(values.monthlyRent);
  if (!values.monthlyRent.trim() || !Number.isFinite(rentNum) || rentNum <= 0) {
    errors.monthlyRent = isRtl
      ? 'أدخل قيمة إيجار شهري أكبر من 0.'
      : 'Monthly rent must be greater than 0.';
  }

  if (values.sizeM2.trim()) {
    const sizeNum = Number(values.sizeM2);
    if (!Number.isFinite(sizeNum) || sizeNum <= 0) {
      errors.sizeM2 = isRtl
        ? 'المساحة يجب أن تكون أكبر من 0.'
        : 'Area must be greater than 0.';
    }
  }

  if (values.bedrooms.trim()) {
    const bedsNum = Number(values.bedrooms);
    if (!Number.isInteger(bedsNum) || bedsNum < 0) {
      errors.bedrooms = isRtl
        ? 'عدد الغرف يجب أن يكون 0 أو أكثر.'
        : 'Bedrooms must be 0 or more.';
    }
  }

  return errors;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatFloorLabel(floor: number, isRtl: boolean): string {
  if (isRtl) {
    return floor === 0 ? 'الطابق الأرضي' : `الطابق ${floor}`;
  }
  if (floor === 0) return 'Ground Floor';
  const abs = Math.abs(floor);
  const mod100 = abs % 100;
  let suffix = 'th';
  if (mod100 < 11 || mod100 > 13) {
    if (abs % 10 === 1) suffix = 'st';
    else if (abs % 10 === 2) suffix = 'nd';
    else if (abs % 10 === 3) suffix = 'rd';
  }
  return `${floor}${suffix} Floor`;
}

export function formatShortDate(isoDate: string, isRtl: boolean): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat(isRtl ? 'ar-LB' : 'en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatMonthYear(isoDate: string, isRtl: boolean): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat(isRtl ? 'ar-LB' : 'en-GB', {
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function getUnitStatusLabel(status: UnitStatus, isRtl: boolean): string {
  if (status === 'occupied') return isRtl ? 'مؤجرة' : 'Occupied';
  if (status === 'under_maintenance') {
    return isRtl ? 'قيد الصيانة' : 'Under Maintenance';
  }
  return isRtl ? 'شاغرة' : 'Vacant';
}
