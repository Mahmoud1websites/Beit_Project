import { X } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { INITIAL_BUILDING_FORM } from '../../assets/landlordLayoutData';
import { parseApiError } from '../../services/apiError';
import type {
  Building,
  BuildingFormErrors,
  BuildingFormValues,
} from '../../types/landlord';
import { validateBuildingForm } from '../../utils/buildingValidation';
import { resolveBuildingImageUrl } from '../../services/buildingService';
import { ModalBackdrop } from '../../features/modal/ModalBackdrop';

interface AddBuildingModalProps {
  isOpen: boolean;
  isRtl: boolean;
  initialBuilding?: Building | null;
  onClose: () => void;
  onSave: (values: BuildingFormValues) => Promise<void>;
}

function toFormValues(building?: Building | null): BuildingFormValues {
  if (!building) return INITIAL_BUILDING_FORM;
  return {
    name: building.name,
    address: building.address,
    city: building.city,
    floors: building.floors !== null ? String(building.floors) : '',
    imageFile: null,
  };
}

export function AddBuildingModal({
  isOpen,
  isRtl,
  initialBuilding,
  onClose,
  onSave,
}: AddBuildingModalProps) {
  const isEditing = Boolean(initialBuilding);
  const [values, setValues] = useState<BuildingFormValues>(() =>
    toFormValues(initialBuilding)
  );
  const [errors, setErrors] = useState<BuildingFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const updateField = <K extends keyof BuildingFormValues>(
    field: K,
    value: BuildingFormValues[K]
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
    if (submitting) return;
    setValues(INITIAL_BUILDING_FORM);
    setErrors({});
    setSubmitError(null);
    onClose();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validateBuildingForm(values, isRtl);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      await onSave(values);
      setValues(INITIAL_BUILDING_FORM);
      setErrors({});
      onClose();
    } catch (err) {
      setSubmitError(parseApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalBackdrop onClose={resetAndClose} busy={submitting}>
      <div
        className="ll-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="building-modal-title"
      >
        <div className="ll-modal-head">
          <div>
            <h2 id="building-modal-title" className="ll-modal-title">
              {isEditing
                ? isRtl
                  ? 'تعديل بيانات المبنى'
                  : 'Edit building'
                : isRtl
                  ? 'إضافة مبنى جديد'
                  : 'Add a building'}
            </h2>
            <p className="ll-modal-subtitle">
              {isEditing
                ? isRtl
                  ? 'عدّل ما تريد ثم احفظ.'
                  : 'Change what you need, then save.'
                : isRtl
                  ? 'يمكنك إضافة وحداته بعد ذلك.'
                  : 'You can add its units afterwards.'}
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
                {isRtl ? 'اسم المبنى' : 'Building name'}
              </span>
              <input
                type="text"
                className={`ll-input${errors.name ? ' is-invalid' : ''}`}
                placeholder={isRtl ? 'مثال: بناية المنارة' : 'e.g., Al-Manara Residence'}
                value={values.name}
                onChange={(e) => updateField('name', e.target.value)}
              />
              {errors.name && <span className="ll-field-error">{errors.name}</span>}
            </label>

            <label className="ll-field">
              <span className="ll-field-label">
                {isRtl ? 'الشارع أو المنطقة' : 'Street or area'}
              </span>
              <input
                type="text"
                className={`ll-input${errors.address ? ' is-invalid' : ''}`}
                placeholder={isRtl ? 'مثال: الحمرا' : 'e.g., Hamra'}
                value={values.address}
                onChange={(e) => updateField('address', e.target.value)}
              />
              {errors.address && (
                <span className="ll-field-error">{errors.address}</span>
              )}
            </label>

            <label className="ll-field">
              <span className="ll-field-label">{isRtl ? 'المدينة' : 'City'}</span>
              <input
                type="text"
                className={`ll-input${errors.city ? ' is-invalid' : ''}`}
                placeholder={isRtl ? 'مثال: بيروت' : 'e.g., Beirut'}
                value={values.city}
                onChange={(e) => updateField('city', e.target.value)}
              />
              {errors.city && <span className="ll-field-error">{errors.city}</span>}
            </label>

            <label className="ll-field is-full">
              <span className="ll-field-label">
                {isRtl ? 'عدد الطوابق (اختياري)' : 'Number of floors (optional)'}
              </span>
              <input
                type="number"
                min={1}
                className={`ll-input${errors.floors ? ' is-invalid' : ''}`}
                placeholder="6"
                value={values.floors}
                onChange={(e) => updateField('floors', e.target.value)}
              />
              {errors.floors && (
                <span className="ll-field-error">{errors.floors}</span>
              )}
            </label>

            <label className="ll-field is-full">
              <span className="ll-field-label">
                {isRtl ? 'صورة (اختياري)' : 'Photo (optional)'}
              </span>
              {initialBuilding?.imageUrl && (
                <img
                  src={resolveBuildingImageUrl(initialBuilding.imageUrl) ?? ''}
                  alt={isRtl ? 'صورة المبنى الحالية' : 'Current building'}
                  style={{
                    width: '100%',
                    maxHeight: 160,
                    objectFit: 'cover',
                    borderRadius: 8,
                    marginBottom: 8,
                  }}
                />
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="ll-input"
                onChange={(e) =>
                  updateField('imageFile', e.target.files?.[0] ?? null)
                }
              />
              <span className="ll-field-help">
                {values.imageFile?.name ??
                  (isRtl
                    ? 'JPEG أو PNG أو WebP، حتى 5 ميغابايت.'
                    : 'JPEG, PNG or WebP, up to 5 MB.')}
              </span>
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
                    : 'Save changes'
                  : isRtl
                    ? 'إضافة المبنى'
                    : 'Add building'}
            </button>
          </div>
        </form>
      </div>
    </ModalBackdrop>
  );
}
