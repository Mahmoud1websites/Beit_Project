import { X } from 'lucide-react';
import { useState } from 'react';
import { parseApiError } from '../../services/apiError';
import type { Lease } from '../../types/landlord';
import { ModalBackdrop } from '../../features/modal/ModalBackdrop';

interface TerminateLeaseModalProps {
  lease: Lease | null;
  isRtl: boolean;
  onClose: () => void;
  onConfirm: (id: string) => Promise<void>;
}

/** Confirmation modal shown before terminating an active lease or withdrawing an unanswered one. */
export function TerminateLeaseModal({
  lease,
  isRtl,
  onClose,
  onConfirm,
}: TerminateLeaseModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!lease) return null;

  const isWithdrawal = lease.awaitingTenant;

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
    } catch (err) {
      setError(parseApiError(err).message);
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
        aria-labelledby="terminate-lease-title"
      >
        <div className="ll-modal-head">
          <div>
            <h2 id="terminate-lease-title" className="ll-modal-title">
              {isWithdrawal
                ? isRtl
                  ? 'هل تريد سحب هذا العقد؟'
                  : 'Withdraw this lease?'
                : isRtl
                  ? 'هل تريد إنهاء هذا العقد الآن؟'
                  : 'End this lease now?'}
            </h2>
            <p className="ll-modal-subtitle">
              {isWithdrawal
                ? isRtl
                  ? `لم يرد ${lease.tenantName ?? 'المستأجر'} بعد. سحب العقد يلغي حجز الوحدة ${lease.unitNumber}.`
                  : `${lease.tenantName ?? 'The tenant'} has not answered yet. Withdrawing the lease stops holding unit ${lease.unitNumber} for them.`
                : isRtl
                ? `سينتهي عقد ${lease.tenantName ?? 'المستأجر'} في الوحدة ${lease.unitNumber}، وتصبح الوحدة شاغرة.`
                : `${lease.tenantName ?? 'The tenant'}'s lease of unit ${lease.unitNumber} ends, and the unit becomes vacant.`}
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
            className="ll-btn-danger"
            onClick={() => void handleConfirm()}
            disabled={submitting}
          >
            {submitting
              ? isRtl
                ? 'جاري الحفظ...'
                : 'Saving...'
              : isWithdrawal
                ? isRtl
                  ? 'سحب العقد'
                  : 'Withdraw lease'
                : isRtl
                  ? 'إنهاء العقد'
                  : 'End lease'}
          </button>
        </div>
      </div>
    </ModalBackdrop>
  );
}
