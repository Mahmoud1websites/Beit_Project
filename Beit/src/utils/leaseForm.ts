import { INITIAL_LEASE_FORM } from '../assets/landlordLayoutData';
import type { LeaseFormValues, Unit } from '../types/landlord';
import { computeOneYearEndDate } from './leaseValidation';

/** Security deposit suggested by default, in months of rent. */
export const DEFAULT_DEPOSIT_MONTHS = 2;

/** True when nobody rents the unit now or has a signed lease on it. */
export function isUnitFree(unit: Unit): boolean {
  return unit.status === 'vacant' && !unit.activeLeaseId;
}

/** Rent and deposit fields that follow the selected unit. */
export function unitPriceFields(
  unit: Unit | undefined,
): Pick<LeaseFormValues, 'monthlyRent' | 'deposit'> {
  return {
    monthlyRent: unit ? String(unit.monthlyRent) : '',
    deposit: unit ? String(unit.monthlyRent * DEFAULT_DEPOSIT_MONTHS) : '0',
  };
}

/** One-year form starting today for `unit`, or for the first free unit. */
export function createLeaseForm(units: Unit[], unit?: Unit): LeaseFormValues {
  const target = unit ?? units.find(isUnitFree) ?? units[0];
  const today = new Date().toISOString().slice(0, 10);
  return {
    ...INITIAL_LEASE_FORM,
    buildingId: target?.buildingId ?? '',
    unitId: target?.id ?? '',
    startDate: today,
    endDate: computeOneYearEndDate(today),
    ...unitPriceFields(target),
  };
}

/** Splits a term in months into the wizard's duration value and unit. */
export function toDurationFields(
  months: number,
): Pick<LeaseFormValues, 'durationValue' | 'durationUnit'> {
  return months % 12 === 0
    ? { durationValue: String(months / 12), durationUnit: 'years' }
    : { durationValue: String(months), durationUnit: 'months' };
}
