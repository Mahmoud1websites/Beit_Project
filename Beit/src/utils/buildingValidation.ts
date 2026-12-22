import type {
  BuildingFormErrors,
  BuildingFormValues,
} from '../types/landlord';

export function validateBuildingForm(
  values: BuildingFormValues,
  isRtl: boolean
): BuildingFormErrors {
  const errors: BuildingFormErrors = {};

  if (!values.name.trim()) {
    errors.name = isRtl ? 'اسم المبنى مطلوب.' : 'Building name is required.';
  }

  if (!values.address.trim()) {
    errors.address = isRtl
      ? 'العنوان أو المنطقة مطلوب.'
      : 'Address or district is required.';
  }

  if (!values.city.trim()) {
    errors.city = isRtl ? 'المدينة مطلوبة.' : 'City is required.';
  }

  if (values.floors.trim()) {
    const floorsNum = Number(values.floors);
    if (!Number.isInteger(floorsNum) || floorsNum < 1) {
      errors.floors = isRtl
        ? 'أدخل عدد طوابق صحيح (1 أو أكثر).'
        : 'Enter a valid number of floors (1 or more).';
    }
  }

  return errors;
}
