import { ExternalLink, X } from 'lucide-react';
import { resolveLeaseDocumentUrl } from '../../services/leaseService';
import type { Lease } from '../../types/landlord';
import {
  formatLeaseDate,
} from '../../utils/leaseValidation';
import { ModalBackdrop } from '../../features/modal/ModalBackdrop';
import { formatCurrencyExact } from '../../utils/rentLedgerUtils';
import { formatPlace } from '../../utils/place';
import { getLeaseStateLabel, getLeaseStateTone } from '../../utils/leaseState';
import { showLeaseRules } from '../discover/discoverText';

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
    <ModalBackdrop onClose={onClose}>
      <div
        className="ll-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="lease-details-title"
      >
        <div className="ll-modal-head">
          <div>
            <h2 id="lease-details-title" className="ll-modal-title">
              {formatPlace(lease.buildingName, lease.unitNumber, isRtl)}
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
          <div className="ll-unit-dl-item is-wide">
            <dt className="ll-unit-dt">{isRtl ? 'المدة' : 'Dates'}</dt>
            <dd className="ll-unit-dd is-num">
              {isRtl
                ? `من ${formatLeaseDate(lease.startDate, true)} إلى ${formatLeaseDate(lease.endDate, true)}`
                : `${formatLeaseDate(lease.startDate, false)} to ${formatLeaseDate(lease.endDate, false)}`}
            </dd>
          </div>

          <div className="ll-unit-dl-item">
            <dt className="ll-unit-dt">
              {isRtl ? 'الإيجار الشهري' : 'Monthly rent'}
            </dt>
            <dd className="ll-unit-dd is-num">
              {formatCurrencyExact(lease.monthlyRent)}
            </dd>
          </div>

          <div className="ll-unit-dl-item">
            <dt className="ll-unit-dt">{isRtl ? 'التأمين' : 'Deposit'}</dt>
            <dd className="ll-unit-dd is-num">{formatCurrencyExact(lease.deposit)}</dd>
          </div>

          <div className="ll-unit-dl-item">
            <dt className="ll-unit-dt">
              {isRtl ? 'موعد الدفع' : 'Rent is due'}
            </dt>
            <dd className="ll-unit-dd is-num">
              {isRtl
                ? `اليوم ${lease.paymentDueDay} من كل شهر`
                : `Day ${lease.paymentDueDay} of each month`}
            </dd>
          </div>

          <div className="ll-unit-dl-item">
            <dt className="ll-unit-dt">
              {isRtl ? 'الحالة' : 'Status'}
            </dt>
            <dd className="ll-unit-dd">
              <span className={`ll-ledger-badge is-${getLeaseStateTone(lease)}`}>
                {getLeaseStateLabel(lease, isRtl)}
              </span>
            </dd>
          </div>
        </dl>

        <div className="ll-lease-rules-preview">
          <h3 className="ll-lease-history-title">
            {isRtl ? 'شروط العقد' : 'Lease rules'}
          </h3>
          <pre className="ll-lease-rules-body" dir="auto">
            {showLeaseRules(lease.rules ?? '', isRtl) ||
              (isRtl ? 'لم يتم تحديد قواعد إضافية.' : 'No rules specified.')}
          </pre>
        </div>

        <div className="ll-lease-sig-box">
          <span className="ll-meta-label">
            {isRtl ? 'توقيع المستأجر' : "Tenant's signature"}
          </span>
          {lease.tenantAccepted && lease.tenantSignature ? (
            <p className="ll-lease-sig-value">{lease.tenantSignature}</p>
          ) : (
            <p className="ll-lease-sig-pending">
              {lease.declinedAt
                ? lease.declineReason
                  ? `${isRtl ? 'سبب الرفض:' : 'Reason for denying:'} ${lease.declineReason}`
                  : isRtl
                    ? 'رفض المستأجر العقد دون ذكر السبب.'
                    : 'The tenant denied this lease without giving a reason.'
                : lease.status === 'active'
                  ? isRtl
                    ? 'يراجع المستأجر هذا العقد في بوابته ويوقّعه للقبول أو يرفضه.'
                    : 'The tenant reviews this lease in their portal, then signs to accept or denies it.'
                  : isRtl
                    ? 'انتهى هذا العقد دون توقيع.'
                    : 'This lease ended without a signature.'}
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
    </ModalBackdrop>
  );
}
