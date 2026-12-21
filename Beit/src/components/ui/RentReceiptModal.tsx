import { Printer, X } from 'lucide-react';
import type { RentLedgerItem } from '../../types/landlord';
import {
  formatCurrencyExact,
  formatLedgerMonthLabel,
  formatPaymentDate,
  getPaymentMethodLabel,
  getRentStatusLabel,
} from '../../utils/rentLedgerUtils';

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
    <div
      className="ll-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="ll-modal ll-modal-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rent-receipt-title"
      >
        <div className="ll-modal-head">
          <div>
            <h2 id="rent-receipt-title" className="ll-modal-title">
              {isRtl ? 'إيصال دفع الإيجار' : 'Rent Payment Receipt'}
            </h2>
            <p className="ll-modal-subtitle">
              {periodLabel} · {item.buildingName} · {item.unitNumber}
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
                {isRtl ? 'المبلغ المستحق' : 'Amount Due'}
              </span>
              <strong>{formatCurrencyExact(item.amountDue)}</strong>
            </div>
            <div>
              <span className="ll-receipt-label">
                {isRtl ? 'إجمالي المدفوع' : 'Total Paid'}
              </span>
              <strong className="is-success">
                {formatCurrencyExact(item.amountPaid)}
              </strong>
            </div>
            <div>
              <span className="ll-receipt-label">
                {isRtl ? 'آخر دفعة' : 'Last Payment Date'}
              </span>
              <strong>
                {latestPayment
                  ? formatPaymentDate(latestPayment.paidAt, isRtl)
                  : '—'}
              </strong>
            </div>
            <div>
              <span className="ll-receipt-label">
                {isRtl ? 'المرجع' : 'Receipt Ref'}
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
                {isRtl ? 'سجل الدفعات' : 'Payment Breakdown'}
              </h3>
              <ul className="ll-receipt-list">
                {item.payments.map((payment) => (
                  <li key={payment.id} className="ll-receipt-list-item">
                    <div>
                      <strong>{formatCurrencyExact(payment.amount)}</strong>
                      <span>
                        {' '}
                        · {getPaymentMethodLabel(payment.method, isRtl)}
                      </span>
                      <div className="ll-receipt-sub">
                        {isRtl ? 'سجل بواسطة: ' : 'Recorded by '}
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

        <div className="ll-modal-actions">
          <button
            type="button"
            className="ll-secondary-btn"
            onClick={() => window.print()}
          >
            <Printer size={15} strokeWidth={1.75} aria-hidden="true" />
            <span>{isRtl ? 'طباعة' : 'Print Receipt'}</span>
          </button>
          <button type="button" className="ll-primary-btn" onClick={onClose}>
            {isRtl ? 'تم' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
}
