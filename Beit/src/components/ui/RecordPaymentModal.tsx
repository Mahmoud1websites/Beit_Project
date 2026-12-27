import { X } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { parseApiError } from '../../services/apiError';
import { LateFeeNote } from './LateFeeNote';
import type {
  PaymentMethod,
  RecordPaymentErrors,
  RecordPaymentValues,
  RentLedgerItem,
} from '../../types/landlord';
import {
  formatCurrencyExact,
  formatLedgerMonthLabel,
  getPaymentMethodLabel,
  validateRecordPaymentForm,
} from '../../utils/rentLedgerUtils';
import { ModalBackdrop } from '../../features/modal/ModalBackdrop';
import { formatPlace, joinFacts } from '../../utils/place';

interface RecordPaymentModalProps {
  item: RentLedgerItem | null;
  isRtl: boolean;
  onClose: () => void;
  onSubmit: (
    rentRecordId: string,
    payload: { amount: number; method: PaymentMethod; paidAt?: string }
  ) => Promise<void>;
}

const PAYMENT_METHODS: readonly PaymentMethod[] = [
  'cash',
  'bank_transfer',
  'card',
  'other',
];

/** Modal allowing the landlord to record a full or partial rent payment. */
export function RecordPaymentModal({
  item,
  isRtl,
  onClose,
  onSubmit,
}: RecordPaymentModalProps) {
  // Pre-fill the input with the remaining balance (component re-mounts per row via `key`).
  const [values, setValues] = useState<RecordPaymentValues>(() => ({
    amount: item ? item.balance.toFixed(2) : '',
    method: 'cash',
    paidAt: new Date().toISOString().slice(0, 10),
  }));
  const [errors, setErrors] = useState<RecordPaymentErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!item) return null;

  const handleClose = () => {
    if (submitting) return;
    onClose();
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const validationErrors = validateRecordPaymentForm(
      values,
      item.balance,
      isRtl
    );
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      await onSubmit(item.id, {
        amount: Number(Number(values.amount).toFixed(2)),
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

  const periodLabel = formatLedgerMonthLabel(item.periodMonth.slice(0, 7), isRtl);

  return (
    <ModalBackdrop onClose={handleClose} busy={submitting}>
      <div
        className="ll-modal ll-modal-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="record-payment-title"
      >
        <div className="ll-modal-head">
          <div>
            <h2 id="record-payment-title" className="ll-modal-title">
              {isRtl ? 'تسجيل دفعة إيجار' : 'Record a rent payment'}
            </h2>
            <p className="ll-modal-subtitle">
              {joinFacts([item.tenantName, formatPlace(item.buildingName, item.unitNumber, isRtl), periodLabel], isRtl)}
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
                {isRtl ? 'المستحق' : 'Due'}
              </span>
              <strong>{formatCurrencyExact(item.amountDue)}</strong>
            </div>
            <div>
              <span className="ll-ledger-modal-label">
                {isRtl ? 'المدفوع' : 'Paid'}
              </span>
              <strong>{formatCurrencyExact(item.amountPaid)}</strong>
            </div>
            <div>
              <span className="ll-ledger-modal-label">
                {isRtl ? 'المتبقي' : 'Left to pay'}
              </span>
              <strong className="is-danger">
                {formatCurrencyExact(item.balance)}
              </strong>
            </div>
          </div>
          <LateFeeNote amount={item.lateFee} isRtl={isRtl} />

          <div className="ll-field">
            <div className="ll-ledger-field-head">
              <label className="ll-field-label" htmlFor="payment-amount">
                {isRtl ? 'المبلغ المستلم (USD)' : 'Amount received (USD)'}
              </label>
              <button
                type="button"
                className="ll-ledger-fill-btn"
                onClick={() => {
                  setValues((prev) => ({
                    ...prev,
                    amount: item.balance.toFixed(2),
                  }));
                  setErrors((prev) => ({ ...prev, amount: undefined }));
                }}
              >
                {isRtl ? 'كامل المبلغ' : 'Use the full amount'}
              </button>
            </div>
            <input
              id="payment-amount"
              type="number"
              step="0.01"
              min="0.01"
              max={item.balance}
              className={`ll-input${errors.amount ? ' is-invalid' : ''}`}
              value={values.amount}
              onChange={(e) => {
                setValues((prev) => ({ ...prev, amount: e.target.value }));
                setErrors((prev) => ({ ...prev, amount: undefined }));
              }}
              disabled={submitting}
            />
            {errors.amount ? (
              <span className="ll-field-error">{errors.amount}</span>
            ) : null}
          </div>

          <div className="ll-form-grid">
            <div className="ll-field">
              <label className="ll-field-label" htmlFor="payment-method">
                {isRtl ? 'طريقة الدفع' : 'How they paid'}
              </label>
              <select
                id="payment-method"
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
              <label className="ll-field-label" htmlFor="payment-date">
                {isRtl ? 'التاريخ' : 'Date'}
              </label>
              <input
                id="payment-date"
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
