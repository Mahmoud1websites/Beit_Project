import { Printer, X } from 'lucide-react';
import { LateFeeNote } from './LateFeeNote';
import type { RentLedgerItem } from '../../types/landlord';
import {
  formatCurrencyExact,
  formatLedgerMonthLabel,
  formatPaymentDate,
  getPaymentMethodLabel,
  getRentStatusLabel,
} from '../../utils/rentLedgerUtils';
import { ModalBackdrop } from '../../features/modal/ModalBackdrop';
import { formatPlace, joinFacts } from '../../utils/place';

interface RentReceiptModalProps {
  item: RentLedgerItem | null;
  isRtl: boolean;
  onClose: () => void;
}

/** Modal displaying the official rent payment receipt and transaction history. */
export function RentReceiptModal({
  item,
  isRtl,
  onClose,
}: RentReceiptModalProps) {
  if (!item) return null;

  // Payments are ordered newest-first from the API; use the latest one for summary date/ref.
  const latestPayment = item.payments[0];
  const periodLabel = formatLedgerMonthLabel(item.periodMonth.slice(0, 7), isRtl);

  return (
    <ModalBackdrop onClose={onClose}>
      <div
        className="ll-modal ll-modal-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rent-receipt-title"
      >
        <div className="ll-modal-head">
          <div>
            <h2 id="rent-receipt-title" className="ll-modal-title">
              {isRtl ? 'إيصال دفع الإيجار' : 'Rent receipt'}
            </h2>
            <p className="ll-modal-subtitle">
              {joinFacts([periodLabel, formatPlace(item.buildingName, item.unitNumber, isRtl)], isRtl)}
            </p>
          </div>
          <button
            type="button"
            className="ll-modal-close"
            onClick={onClose}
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
                {isRtl ? 'الحالة' : 'Status'}
              </span>
              <div>
                <span className={`ll-ledger-badge is-${item.status}`}>
                  {getRentStatusLabel(item.status, isRtl)}
                </span>
              </div>
            </div>
            <div>
              <span className="ll-receipt-label">
                {isRtl ? 'المبلغ المستحق' : 'Rent due'}
              </span>
              <strong>{formatCurrencyExact(item.amountDue)}</strong>
              <LateFeeNote amount={item.lateFee} isRtl={isRtl} />
            </div>
            <div>
              <span className="ll-receipt-label">
                {isRtl ? 'إجمالي المدفوع' : 'Paid'}
              </span>
              <strong className="is-success">
                {formatCurrencyExact(item.amountPaid)}
              </strong>
            </div>
            <div>
              <span className="ll-receipt-label">
                {isRtl ? 'آخر دفعة' : 'Last payment'}
              </span>
              <strong>
                {latestPayment
                  ? formatPaymentDate(latestPayment.paidAt, isRtl)
                  : '—'}
              </strong>
            </div>
            <div>
              <span className="ll-receipt-label">
                {isRtl ? 'رقم الإيصال' : 'Receipt number'}
              </span>
              <strong className="ll-receipt-mono">
                {latestPayment
                  ? `#${latestPayment.id.slice(0, 8).toUpperCase()}`
                  : `#${item.id.slice(0, 8).toUpperCase()}`}
              </strong>
            </div>
          </div>

          {item.payments.length > 0 ? (
            <div className="ll-receipt-history">
              <h3 className="ll-receipt-history-title">
                {isRtl ? 'الدفعات' : 'Payments'}
              </h3>
              <ul className="ll-receipt-list">
                {item.payments.map((payment) => (
                  <li key={payment.id} className="ll-receipt-list-item">
                    <div>
                      <strong>{formatCurrencyExact(payment.amount)}</strong>
                      <span>
                        {' '}
                        ({getPaymentMethodLabel(payment.method, isRtl)})
                      </span>
                      <div className="ll-receipt-sub">
                        {isRtl ? 'سجّلها ' : 'Recorded by '}
                        {payment.recordedByName}
                      </div>
                    </div>
                    <span className="ll-receipt-date">
                      {formatPaymentDate(payment.paidAt, isRtl)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        <div className="ll-modal-foot">
          <button
            type="button"
            className="ll-btn-secondary"
            onClick={() => window.print()}
          >
            <Printer size={15} strokeWidth={1.75} aria-hidden="true" />
            <span>{isRtl ? 'طباعة' : 'Print'}</span>
          </button>
          <button type="button" className="ll-btn-primary" onClick={onClose}>
            {isRtl ? 'تم' : 'Close'}
          </button>
        </div>
      </div>
    </ModalBackdrop>
  );
}
