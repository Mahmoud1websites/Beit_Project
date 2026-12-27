import type {
  UnitFormErrors,
  UnitFormValues,
  Unit,
  UnitStatus,
  UnitType,
} from '../types/landlord';
import { getLocale } from './locale';
import { keepAmountOrder } from './place';

/** Validates unit form inputs before calling the backend API, returning localized messages. */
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

/** Formats a numeric rent amount as USD currency (e.g. `$850`, `$850.50`). */
export function formatCurrency(amount: number): string {
  return keepAmountOrder(
    new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    trailingZeroDisplay: 'stripIfInteger',
  }).format(amount)
  );
}

/** Formats an integer floor number into a localized display label (e.g. `3rd floor`). */
export function formatFloorLabel(floor: number, isRtl: boolean): string {
  if (isRtl) {
    return floor === 0 ? 'الطابق الأرضي' : `الطابق ${floor}`;
  }
  if (floor === 0) return 'Ground floor';
  const abs = Math.abs(floor);
  const mod100 = abs % 100;
  let suffix = 'th';
  // Handle 11th, 12th, 13th exceptions before checking 1st/2nd/3rd.
  if (mod100 < 11 || mod100 > 13) {
    if (abs % 10 === 1) suffix = 'st';
    else if (abs % 10 === 2) suffix = 'nd';
    else if (abs % 10 === 3) suffix = 'rd';
  }
  return `${floor}${suffix} floor`;
}

/** Formats an ISO date string as `DD MMM YYYY` for lease end dates. */
export function formatShortDate(isoDate: string, isRtl: boolean): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat(getLocale(isRtl), {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

/** Formats an ISO date string as `MMM YYYY` for compact lease history ranges. */
export function formatMonthYear(isoDate: string, isRtl: boolean): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat(getLocale(isRtl), {
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export type UnitDisplayStatus = UnitStatus | 'reserved';

/** A unit held for a tenant who has not answered yet shows as reserved. */
export function getUnitDisplayStatus(unit: Unit): UnitDisplayStatus {
  return unit.status === 'occupied' && unit.awaitingTenant
    ? 'reserved'
    : unit.status;
}

/** Maps a unit's status to its English or Arabic UI label. */
export function getUnitStatusLabel(
  status: UnitDisplayStatus,
  isRtl: boolean
): string {
  if (status === 'reserved') return isRtl ? 'محجوزة' : 'Reserved';
  if (status === 'occupied') return isRtl ? 'مؤجرة' : 'Occupied';
  if (status === 'under_maintenance') {
    return isRtl ? 'قيد الصيانة' : 'Under maintenance';
  }
  return isRtl ? 'شاغرة' : 'Vacant';
}

/** Maps a `UnitType` enum value to its English or Arabic UI label. */
export function getUnitTypeLabel(unitType: UnitType, isRtl: boolean): string {
  if (unitType === 'studio') return isRtl ? 'ستوديو' : 'Studio';
  if (unitType === 'office') return isRtl ? 'مكتب' : 'Office';
  if (unitType === 'shop') return isRtl ? 'محل تجاري' : 'Shop';
  return isRtl ? 'شقة' : 'Apartment';
}
