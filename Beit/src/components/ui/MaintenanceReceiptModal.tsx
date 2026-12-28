import { Printer, RotateCcw, X } from 'lucide-react';
import { useState } from 'react';
import { parseApiError } from '../../services/apiError';
import type { MaintenancePayItem } from '../../types/landlord';
import { getPaidLabel, getTicketStatusLabel } from '../../utils/maintenancePayUtils';
import {
  formatCurrencyExact,
  formatPaymentDate,
  getPaymentMethodLabel,
} from '../../utils/rentLedgerUtils';
import { ModalBackdrop } from '../../features/modal/ModalBackdrop';
import { formatPlace, joinFacts } from '../../utils/place';

interface MaintenanceReceiptModalProps {
  item: MaintenancePayItem | null;
  isRtl: boolean;
  onClose: () => void;
  onMarkUnpaid: (ticketId: string) => Promise<void>;
}

/** Modal displaying full details and payment receipt for a technician maintenance fix. */
export function MaintenanceReceiptModal({
  item,
  isRtl,
  onClose,
  onMarkUnpaid,
}: MaintenanceReceiptModalProps) {
  const [reverting, setReverting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!item) return null;

  const handleMarkUnpaid = async () => {
    setReverting(true);
    setError(null);
    try {
      await onMarkUnpaid(item.id);
      onClose();
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setReverting(false);
    }
  };

  return (
    <ModalBackdrop onClose={onClose} busy={reverting}>
      <div
        className="ll-modal ll-modal-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mpay-receipt-title"
      >
        <div className="ll-modal-head">
          <div>
            <h2 id="mpay-receipt-title" className="ll-modal-title">
              {isRtl ? 'تفاصيل الإصلاح' : 'Repair details'}
            </h2>
            <p className="ll-modal-subtitle">
              {joinFacts([item.title, formatPlace(item.buildingName, item.unitNumber, isRtl)], isRtl)}
            </p>
          </div>
          <button
            type="button"
            className="ll-modal-close"
            onClick={onClose}
            disabled={reverting}
            aria-label={isRtl ? 'إغلاق' : 'Close'}
          >
            <X size={20} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div className="ll-receipt-box">
          <div className="ll-receipt-grid">
            <div>
              <span className="ll-receipt-label">
                {isRtl ? 'المستأجر' : 'Tenant'}
              </span>
              <strong>{item.tenantName}</strong>
              <div className="ll-receipt-sub">{item.tenantEmail}</div>
            </div>

            <div>
              <span className="ll-receipt-label">
                {isRtl ? 'الفني المسؤول' : 'Technician'}
              </span>
              <strong>
                {item.technicianName ?? (isRtl ? 'لم يُحدد بعد' : 'Not assigned yet')}
              </strong>
              {item.technicianEmail ? (
                <div className="ll-receipt-sub">{item.technicianEmail}</div>
              ) : null}
            </div>

            <div>
              <span className="ll-receipt-label">
                {isRtl ? 'حالة الصيانة' : 'Repair status'}
              </span>
              <div>
                <span className={`ll-ticket-pill is-${item.status}`}>
                  {getTicketStatusLabel(item.status, isRtl)}
                </span>
              </div>
            </div>

            <div>
              <span className="ll-receipt-label">
                {isRtl ? 'حالة الدفع' : 'Payment'}
              </span>
              <div>
                <span
                  className={`ll-mpay-badge ${
                    item.tenantPaid ? 'is-paid' : 'is-unpaid'
                  }`}
                >
                  {getPaidLabel(item.tenantPaid, isRtl)}
                </span>
              </div>
            </div>

            <div>
              <span className="ll-receipt-label">
                {isRtl ? 'تكلفة الإصلاح' : 'Price'}
              </span>
              <strong className="is-success">
                {item.repairCost !== null
                  ? formatCurrencyExact(item.repairCost)
                  : isRtl
                    ? 'غير محدد'
                    : 'No price yet'}
              </strong>
              {item.lateFee > 0 && (
                <div className="ll-receipt-sub">
                  {isRtl
                    ? `غرامة تأخير ${formatCurrencyExact(item.lateFee)}، المجموع ${formatCurrencyExact(item.totalDue)}`
                    : `${formatCurrencyExact(item.lateFee)} late fee, ${formatCurrencyExact(item.totalDue)} in total`}
                </div>
              )}
            </div>

            <div>
              <span className="ll-receipt-label">
                {isRtl ? 'طريقة وتاريخ الدفع' : 'How and when'}
              </span>
              <strong>
                {item.tenantPaymentMethod
                  ? getPaymentMethodLabel(item.tenantPaymentMethod, isRtl)
                  : '—'}
              </strong>
              {item.tenantPaidAt ? (
                <div className="ll-receipt-sub">
                  {formatPaymentDate(item.tenantPaidAt, isRtl)}
                </div>
              ) : null}
            </div>
          </div>

          {item.description ? (
            <div className="ll-unit-notes-box" dir="auto">{item.description}</div>
          ) : null}

          {error ? (
            <div className="ll-alert-error" role="alert">
              {error}
            </div>
          ) : null}
        </div>

        <div className="ll-modal-foot">
          {item.tenantPaid && (
            <button
              type="button"
              className="ll-card-action-btn is-danger"
              onClick={() => void handleMarkUnpaid()}
              disabled={reverting}
            >
              <RotateCcw size={14} strokeWidth={1.75} aria-hidden="true" />
              <span>{isRtl ? 'التراجع عن الدفع' : 'Undo payment'}</span>
            </button>
          )}
          <button
            type="button"
            className="ll-btn-secondary"
            onClick={() => window.print()}
            disabled={reverting}
          >
            <Printer size={15} strokeWidth={1.75} aria-hidden="true" />
            <span>{isRtl ? 'طباعة' : 'Print'}</span>
          </button>
          <button
            type="button"
            className="ll-btn-primary"
            onClick={onClose}
            disabled={reverting}
          >
            {isRtl ? 'إغلاق' : 'Close'}
          </button>
        </div>
      </div>
    </ModalBackdrop>
  );
}
