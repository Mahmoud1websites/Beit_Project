import { X } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { parseApiError } from '../../services/apiError';
import type {
  MaintenancePayItem,
  MaintenancePaymentFormErrors,
  MaintenancePaymentFormValues,
  PaymentMethod,
} from '../../types/landlord';
import { getTicketStatusLabel, validateMaintenancePaymentForm } from '../../utils/maintenancePayUtils';
import { formatCurrencyExact, getPaymentMethodLabel } from '../../utils/rentLedgerUtils';
import { ModalBackdrop } from '../../features/modal/ModalBackdrop';
import { formatPlace, joinFacts } from '../../utils/place';

interface RecordMaintenancePaymentModalProps {
  item: MaintenancePayItem | null;
  isRtl: boolean;
  onClose: () => void;
  onSubmit: (
    ticketId: string,
    payload: { repairCost?: number; method: PaymentMethod; paidAt?: string }
  ) => Promise<void>;
}

const PAYMENT_METHODS: readonly PaymentMethod[] = [
  'cash',
  'bank_transfer',
  'card',
  'other',
];

/** Modal allowing the landlord to confirm/record tenant payment for a technician's repair. */
export function RecordMaintenancePaymentModal({
  item,
  isRtl,
  onClose,
  onSubmit,
}: RecordMaintenancePaymentModalProps) {
  const [values, setValues] = useState<MaintenancePaymentFormValues>(() => ({
    repairCost:
      item && item.repairCost !== null ? item.repairCost.toFixed(2) : '',
    method: 'cash',
    paidAt: new Date().toISOString().slice(0, 10),
  }));
  const [errors, setErrors] = useState<MaintenancePaymentFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!item) return null;

  const handleClose = () => {
    if (submitting) return;
    onClose();
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const validationErrors = validateMaintenancePaymentForm(values, isRtl);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      await onSubmit(item.id, {
        repairCost: Number(Number(values.repairCost).toFixed(2)),
        method: values.method,
        paidAt: values.paidAt,
      });
      onClose();
    } catch (err) {
      setSubmitError(parseApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalBackdrop onClose={handleClose} busy={submitting}>
      <div
        className="ll-modal ll-modal-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="record-mpay-title"
      >
        <div className="ll-modal-head">
          <div>
            <h2 id="record-mpay-title" className="ll-modal-title">
              {isRtl ? 'تسجيل دفع الصيانة' : 'Record a repair payment'}
            </h2>
            <p className="ll-modal-subtitle">
              {joinFacts([item.title, formatPlace(item.buildingName, item.unitNumber, isRtl)], isRtl)}
            </p>
          </div>
          <button
            type="button"
            className="ll-modal-close"
            onClick={handleClose}
            disabled={submitting}
            aria-label={isRtl ? 'إغلاق' : 'Close'}
          >
            <X size={20} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <form className="ll-form" onSubmit={handleSubmit} noValidate>
          <div className="ll-ledger-modal-summary">
            <div>
              <span className="ll-ledger-modal-label">
                {isRtl ? 'المستأجر' : 'Tenant'}
              </span>
              <strong>{item.tenantName}</strong>
            </div>
            <div>
              <span className="ll-ledger-modal-label">
                {isRtl ? 'الفني' : 'Technician'}
              </span>
              <strong>
                {item.technicianName ?? (isRtl ? 'لم يُحدد بعد' : 'Not assigned yet')}
              </strong>
            </div>
            <div>
              <span className="ll-ledger-modal-label">
                {isRtl ? 'حالة الصيانة' : 'Repair status'}
              </span>
              <strong>{getTicketStatusLabel(item.status, isRtl)}</strong>
            </div>
          </div>

          <div className="ll-field">
            <label className="ll-field-label" htmlFor="mpay-repair-cost">
              {isRtl ? 'سعر الإصلاح (USD)' : 'Price of the repair (USD)'}
            </label>
            <input
              id="mpay-repair-cost"
              type="number"
              step="0.01"
              min="0.01"
              className={`ll-input${errors.repairCost ? ' is-invalid' : ''}`}
              placeholder={
                item.repairCost !== null
                  ? formatCurrencyExact(item.repairCost)
                  : '150.00'
              }
              value={values.repairCost}
              onChange={(e) => {
                setValues((prev) => ({ ...prev, repairCost: e.target.value }));
                setErrors((prev) => ({ ...prev, repairCost: undefined }));
              }}
              disabled={submitting}
            />
            {errors.repairCost ? (
              <span className="ll-field-error">{errors.repairCost}</span>
            ) : null}
            {item.lateFee > 0 && (
              <p className="ll-field-help">
                {isRtl
                  ? `تُضاف غرامة تأخير ${formatCurrencyExact(item.lateFee)}. المجموع ${formatCurrencyExact(Number(values.repairCost) + item.lateFee)}.`
                  : `Plus ${formatCurrencyExact(item.lateFee)} late fee. Total to collect: ${formatCurrencyExact(Number(values.repairCost) + item.lateFee)}.`}
              </p>
            )}
          </div>

          <div className="ll-form-grid">
            <div className="ll-field">
              <label className="ll-field-label" htmlFor="mpay-method">
                {isRtl ? 'طريقة الدفع' : 'How they paid'}
              </label>
              <select
                id="mpay-method"
                className="ll-select"
                value={values.method}
                onChange={(e) =>
                  setValues((prev) => ({
                    ...prev,
                    method: e.target.value as PaymentMethod,
                  }))
                }
                disabled={submitting}
              >
                {PAYMENT_METHODS.map((method) => (
                  <option key={method} value={method}>
                    {getPaymentMethodLabel(method, isRtl)}
                  </option>
                ))}
              </select>
            </div>

            <div className="ll-field">
              <label className="ll-field-label" htmlFor="mpay-date">
                {isRtl ? 'التاريخ' : 'Date'}
              </label>
              <input
                id="mpay-date"
                type="date"
                className={`ll-input${errors.paidAt ? ' is-invalid' : ''}`}
                value={values.paidAt}
                onChange={(e) => {
                  setValues((prev) => ({ ...prev, paidAt: e.target.value }));
                  setErrors((prev) => ({ ...prev, paidAt: undefined }));
                }}
                disabled={submitting}
              />
              {errors.paidAt ? (
                <span className="ll-field-error">{errors.paidAt}</span>
              ) : null}
            </div>
          </div>

          {submitError ? (
            <div className="ll-alert-error" role="alert">
              {submitError}
            </div>
          ) : null}

          <div className="ll-modal-foot">
            <button
              type="button"
              className="ll-btn-secondary"
              onClick={handleClose}
              disabled={submitting}
            >
              {isRtl ? 'إلغاء' : 'Cancel'}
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
                : isRtl
                  ? 'تسجيل الدفعة'
                  : 'Record payment'}
            </button>
          </div>
        </form>
      </div>
    </ModalBackdrop>
  );
}
