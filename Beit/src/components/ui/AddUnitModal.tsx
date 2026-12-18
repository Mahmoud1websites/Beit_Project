import axios from 'axios';
import { X } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import {
  INITIAL_UNIT_FORM,
  UNIT_STATUS_OPTIONS,
  UNIT_TYPE_OPTIONS,
} from '../../assets/landlordLayoutData';
import type {
  Building,
  Unit,
  UnitFormErrors,
  UnitFormValues,
  UnitStatus,
  UnitType,
} from '../../types/landlord';
import { validateUnitForm } from '../../utils/unitValidation';

interface AddUnitModalProps {
  isOpen: boolean;
  isRtl: boolean;
  buildings: Building[];
  defaultBuildingId: string;
  /** When provided, switches the modal into Edit mode pre-filled with this unit's data. */
  initialUnit?: Unit | null;
  onClose: () => void;
  onSave: (values: UnitFormValues) => Promise<void>;
}

/** Builds initial string form values for either create mode or editing an existing unit. */
function toInitialValues(
  defaultBuildingId: string,
  buildings: Building[],
  unit?: Unit | null
): UnitFormValues {
  if (!unit) {
    return {
      ...INITIAL_UNIT_FORM,
      buildingId: defaultBuildingId || buildings[0]?.id || '',
    };
  }
  return {
    buildingId: unit.buildingId,
    unitNumber: unit.unitNumber,
    unitType: unit.unitType,
    floor: String(unit.floor),
    sizeM2: unit.sizeM2 !== null ? String(unit.sizeM2) : '',
    bedrooms: unit.bedrooms !== null ? String(unit.bedrooms) : '',
    monthlyRent: String(unit.monthlyRent),
    status: unit.status,
    description: unit.description ?? '',
  };
}

/**
 * Shared modal dialog for adding a new unit or editing an existing unit.
 * Parent components pass a `key` so form state resets cleanly whenever the target unit changes.
 */
export function AddUnitModal({
  isOpen,
  isRtl,
  buildings,
  defaultBuildingId,
  initialUnit,
  onClose,
  onSave,
}: AddUnitModalProps) {
  const isEditing = Boolean(initialUnit);
  const [values, setValues] = useState<UnitFormValues>(() =>
    toInitialValues(defaultBuildingId, buildings, initialUnit)
  );
  const [errors, setErrors] = useState<UnitFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const updateField = <K extends keyof UnitFormValues>(
    field: K,
    value: UnitFormValues[K]
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (submitError) {
      setSubmitError(null);
    }
  };

  const resetAndClose = () => {
    // Prevent closing mid-request so the user doesn't lose track of an in-flight save.
    if (submitting) return;
    setValues(toInitialValues(defaultBuildingId, buildings, initialUnit));
    setErrors({});
    setSubmitError(null);
    onClose();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validateUnitForm(values, isRtl);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      await onSave(values);
      onClose();
    } catch (err) {
      // 409 Conflict is returned when (building_id, unit_number) violates the unique constraint.
      if (axios.isAxiosError(err) && err.response?.status === 409) {
        setSubmitError(
          isRtl
            ? 'يوجد وحدة بنفس الرقم في هذا المبنى بالفعل.'
            : 'A unit with this number already exists in the selected building.'
        );
      } else {
        setSubmitError(
          isRtl
            ? 'تعذر حفظ بيانات الوحدة في قاعدة البيانات.'
            : 'Could not save the unit to the database.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="ll-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) resetAndClose();
      }}
    >
      <div
        className="ll-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="unit-modal-title"
      >
        <div className="ll-modal-head">
          <div>
            <h2 id="unit-modal-title" className="ll-modal-title">
              {isEditing
                ? isRtl
                  ? 'تعديل بيانات الوحدة'
                  : 'Edit Unit'
                : isRtl
                  ? 'إضافة وحدة جديدة'
                  : 'Add New Unit'}
            </h2>
            <p className="ll-modal-subtitle">
              {isEditing
                ? isRtl
                  ? 'حدّث معلومات الوحدة واحفظ التغييرات.'
                  : 'Update the unit details and save your changes.'
                : isRtl
                  ? 'أدخل تفاصيل الوحدة لإضافتها إلى أحد المباني المملوكة.'
                  : 'Enter the unit details to add it to one of the buildings you own.'}
            </p>
          </div>
          <button
            type="button"
            className="ll-modal-close"
            onClick={resetAndClose}
            disabled={submitting}
            aria-label={isRtl ? 'إغلاق' : 'Close'}
          >
            <X size={20} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <form className="ll-form" onSubmit={handleSubmit} noValidate>
          {submitError && (
            <div className="ll-alert-error" role="alert">
              {submitError}
            </div>
          )}

          <div className="ll-form-grid">
            <label className="ll-field is-full">
              <span className="ll-field-label">
                {isRtl ? 'المبنى' : 'Building'}
              </span>
              <select
                className={`ll-select${errors.buildingId ? ' is-invalid' : ''}`}
                value={values.buildingId}
                onChange={(e) => updateField('buildingId', e.target.value)}
              >
                {buildings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} — {b.city}
                  </option>
                ))}
              </select>
              {errors.buildingId && (
                <span className="ll-field-error">{errors.buildingId}</span>
              )}
            </label>

            <label className="ll-field">
              <span className="ll-field-label">
                {isRtl ? 'رقم الوحدة' : 'Unit Number'}
              </span>
              <input
                type="text"
                className={`ll-input${errors.unitNumber ? ' is-invalid' : ''}`}
                placeholder={isRtl ? 'مثال: 3A' : 'e.g., 3A'}
                value={values.unitNumber}
                onChange={(e) => updateField('unitNumber', e.target.value)}
              />
              {errors.unitNumber && (
                <span className="ll-field-error">{errors.unitNumber}</span>
              )}
            </label>

            <label className="ll-field">
              <span className="ll-field-label">
                {isRtl ? 'نوع الوحدة' : 'Unit Type'}
              </span>
              <select
                className="ll-select"
                value={values.unitType}
                onChange={(e) =>
                  updateField('unitType', e.target.value as UnitType)
                }
              >
                {UNIT_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {isRtl ? opt.labelAr : opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="ll-field">
              <span className="ll-field-label">
                {isRtl ? 'الطابق' : 'Floor'}
              </span>
              <input
                type="number"
                className={`ll-input${errors.floor ? ' is-invalid' : ''}`}
                placeholder="3"
                value={values.floor}
                onChange={(e) => updateField('floor', e.target.value)}
              />
              {errors.floor && (
                <span className="ll-field-error">{errors.floor}</span>
              )}
            </label>

            <label className="ll-field">
              <span className="ll-field-label">
                {isRtl ? 'المساحة (م²)' : 'Area (m²)'}
              </span>
              <input
                type="number"
                min={1}
                step="0.5"
                className={`ll-input${errors.sizeM2 ? ' is-invalid' : ''}`}
                placeholder="140"
                value={values.sizeM2}
                onChange={(e) => updateField('sizeM2', e.target.value)}
              />
              {errors.sizeM2 && (
                <span className="ll-field-error">{errors.sizeM2}</span>
              )}
            </label>

            <label className="ll-field">
              <span className="ll-field-label">
                {isRtl ? 'الإيجار الشهري ($)' : 'Monthly Rent ($)'}
              </span>
              <input
                type="number"
                min={1}
                step="0.01"
                className={`ll-input${errors.monthlyRent ? ' is-invalid' : ''}`}
                placeholder="850"
                value={values.monthlyRent}
                onChange={(e) => updateField('monthlyRent', e.target.value)}
              />
              {errors.monthlyRent && (
                <span className="ll-field-error">{errors.monthlyRent}</span>
              )}
            </label>

            <label className="ll-field">
              <span className="ll-field-label">
                {isRtl ? 'الغرف (اختياري)' : 'Bedrooms (Optional)'}
              </span>
              <input
                type="number"
                min={0}
                className={`ll-input${errors.bedrooms ? ' is-invalid' : ''}`}
                placeholder="2"
                value={values.bedrooms}
                onChange={(e) => updateField('bedrooms', e.target.value)}
              />
              {errors.bedrooms && (
                <span className="ll-field-error">{errors.bedrooms}</span>
              )}
            </label>

            <label className="ll-field is-full">
              <span className="ll-field-label">
                {isRtl ? 'الحالة' : 'Status'}
              </span>
              <select
                className="ll-select"
                value={values.status}
                onChange={(e) =>
                  updateField('status', e.target.value as UnitStatus)
                }
              >
                {UNIT_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {isRtl ? opt.labelAr : opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="ll-field is-full">
              <span className="ll-field-label">
                {isRtl ? 'وصف الوحدة (اختياري)' : 'Description (Optional)'}
              </span>
              <textarea
                className="ll-textarea"
                placeholder={
                  isRtl
                    ? 'تفاصيل إضافية عن الوحدة...'
                    : 'Additional details about this unit...'
                }
                value={values.description}
                onChange={(e) => updateField('description', e.target.value)}
              />
            </label>
          </div>

          <div className="ll-modal-foot">
            <button
              type="button"
              className="ll-btn-secondary"
              onClick={resetAndClose}
              disabled={submitting}
            >
              {isRtl ? 'إلغاء' : 'Cancel'}
            </button>
            <button type="submit" className="ll-btn-primary" disabled={submitting}>
              {submitting
                ? isRtl
                  ? 'جاري الحفظ...'
                  : 'Saving...'
                : isEditing
                  ? isRtl
                    ? 'حفظ التغييرات'
                    : 'Save Changes'
                  : isRtl
                    ? 'حفظ الوحدة'
                    : 'Save Unit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
