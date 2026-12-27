import { X } from 'lucide-react';
import { useState } from 'react';
import type { Lease } from '../../types/landlord';

interface TerminateLeaseModalProps {
  lease: Lease | null;
  isRtl: boolean;
  onClose: () => void;
  onConfirm: (id: string) => Promise<void>;
}

/** Confirmation modal shown before terminating an active lease. */
export function TerminateLeaseModal({
  lease,
  isRtl,
  onClose,
  onConfirm,
}: TerminateLeaseModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!lease) return null;

  const handleClose = () => {
    if (submitting) return;
    setError(null);
    onClose();
  };

  const handleConfirm = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await onConfirm(lease.id);
      onClose();
    } catch {
      setError(
        isRtl
          ? 'تعذر إنهاء العقد في قاعدة البيانات.'
          : 'Could not terminate the lease in the database.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="ll-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        className="ll-modal ll-modal-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="terminate-lease-title"
      >
        <div className="ll-modal-head">
          <div>
            <h2 id="terminate-lease-title" className="ll-modal-title">
              {isRtl ? 'إنهاء عقد الإيجار' : 'Terminate Lease'}
            </h2>
            <p className="ll-modal-subtitle">
              {isRtl
                ? `هل تريد إنهاء عقد للوحدة ${lease.unitNumber}${lease.tenantName ? ` للمستأجر ${lease.tenantName}` : ''}؟`
                : `Terminate the lease for Unit ${lease.unitNumber}${lease.tenantName ? ` for ${lease.tenantName}` : ' (no tenant assigned)'}?`}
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

        {error && (
          <div className="ll-alert-error" role="alert">
            {error}
          </div>
        )}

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
            type="button"
            className="ll-btn-accent"
            onClick={() => void handleConfirm()}
            disabled={submitting}
          >
            {submitting
              ? isRtl
                ? 'جاري الإنهاء...'
                : 'Terminating...'
              : isRtl
                ? 'تأكيد الإنهاء'
                : 'Terminate'}
          </button>
        </div>
      </div>
    </div>
  );
}
