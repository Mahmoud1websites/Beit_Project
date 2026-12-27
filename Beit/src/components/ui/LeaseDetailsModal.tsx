import { CheckCircle2, Clock, ExternalLink, X } from 'lucide-react';
import { resolveLeaseDocumentUrl } from '../../services/leaseService';
import type { Lease } from '../../types/landlord';
import {
  formatLeaseDate,
  formatRentDepositSummary,
} from '../../utils/leaseValidation';

interface LeaseDetailsModalProps {
  lease: Lease | null;
  isRtl: boolean;
  onClose: () => void;
}

/**
 * Displays full lease terms, landlord-defined rules, contract PDF link,
 * and the tenant's digital signature / acceptance state.
 */
export function LeaseDetailsModal({
  lease,
  isRtl,
  onClose,
}: LeaseDetailsModalProps) {
  if (!lease) return null;

  return (
    <div
      className="ll-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="ll-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="lease-details-title"
      >
        <div className="ll-modal-head">
          <div>
            <h2 id="lease-details-title" className="ll-modal-title">
              {lease.buildingName} ·{' '}
              {isRtl
                ? `وحدة ${lease.unitNumber}`
                : `Unit ${lease.unitNumber}`}
            </h2>
            <p className="ll-modal-subtitle">
              {lease.tenantName
                ? `${lease.tenantName} (${lease.tenantEmail})`
                : isRtl
                  ? 'لا يوجد مستأجر معين بعد'
                  : 'No tenant assigned yet'}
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

        <dl className="ll-unit-dl">
          <div className="ll-unit-dl-item">
            <dt className="ll-unit-dt">{isRtl ? 'المدة' : 'Term'}</dt>
            <dd className="ll-unit-dd is-num">
              {formatLeaseDate(lease.startDate, isRtl)} –{' '}
              {formatLeaseDate(lease.endDate, isRtl)}
            </dd>
          </div>

          <div className="ll-unit-dl-item">
            <dt className="ll-unit-dt">
              {isRtl ? 'الإيجار والتأمين' : 'Rent & Deposit'}
            </dt>
            <dd className="ll-unit-dd is-num">
              {formatRentDepositSummary(
                lease.monthlyRent,
                lease.deposit,
                isRtl
              )}
            </dd>
          </div>

          <div className="ll-unit-dl-item">
            <dt className="ll-unit-dt">
              {isRtl ? 'يوم الاستحقاق' : 'Payment Due Day'}
            </dt>
            <dd className="ll-unit-dd is-num">
              {isRtl
                ? `اليوم ${lease.paymentDueDay} من كل شهر`
                : `Day ${lease.paymentDueDay} of each month`}
            </dd>
          </div>

          <div className="ll-unit-dl-item">
            <dt className="ll-unit-dt">
              {isRtl ? 'موافقة وتوقيع المستأجر' : 'Tenant Acceptance'}
            </dt>
            <dd className="ll-unit-dd">
              <span
                className={`ll-sign-badge${
                  lease.tenantAccepted ? ' is-signed' : ''
                }`}
              >
                {lease.tenantAccepted ? (
                  <CheckCircle2 size={13} strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Clock size={13} strokeWidth={2} aria-hidden="true" />
                )}
                <span>
                  {lease.tenantAccepted
                    ? isRtl
                      ? 'تم القبول والتوقيع'
                      : 'Accepted & Signed'
                    : isRtl
                      ? 'بانتظار توقيع المستأجر'
                      : 'Awaiting Tenant Signature'}
                </span>
              </span>
            </dd>
          </div>
        </dl>

        <div className="ll-lease-rules-preview">
          <h3 className="ll-lease-history-title">
            {isRtl ? 'قواعد وشروط العقد' : 'Lease Rules & Terms'}
          </h3>
          <pre className="ll-lease-rules-body">
            {lease.rules ||
              (isRtl ? 'لم يتم تحديد قواعد إضافية.' : 'No rules specified.')}
          </pre>
        </div>

        <div className="ll-lease-sig-box">
          <span className="ll-meta-label">
            {isRtl ? 'توقيع المستأجر' : 'Tenant Signature'}
          </span>
          {lease.tenantAccepted && lease.tenantSignature ? (
            <p className="ll-lease-sig-value">{lease.tenantSignature}</p>
          ) : (
            <p className="ll-lease-sig-pending">
              {isRtl
                ? 'سيقوم المستأجر بمراجعة هذه القواعد وإضافة توقيعه للقبول من بوابة المستأجر.'
                : 'The tenant will review these rules and add their signature to accept from the Tenant Portal.'}
            </p>
          )}
        </div>

        <div className="ll-modal-foot">
          {lease.documentUrl && (
            <a
              href={resolveLeaseDocumentUrl(lease.documentUrl)}
              target="_blank"
              rel="noreferrer"
              className="ll-btn-secondary"
            >
              <ExternalLink size={15} strokeWidth={1.75} aria-hidden="true" />
              <span>
                {lease.documentName || (isRtl ? 'عرض ملف PDF' : 'View PDF')}
              </span>
            </a>
          )}
          <button type="button" className="ll-btn-primary" onClick={onClose}>
            {isRtl ? 'إغلاق' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
}
