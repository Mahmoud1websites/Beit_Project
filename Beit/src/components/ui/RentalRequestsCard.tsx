import { KeyRound, XCircle } from 'lucide-react';
import { useState } from 'react';
import { parseApiError } from '../../services/apiError';
import type { RentalRequest } from '../../types/landlord';
import { formatLeaseDate } from '../../utils/leaseValidation';
import { formatCurrencyExact } from '../../utils/rentLedgerUtils';

interface RentalRequestsCardProps {
  requests: RentalRequest[];
  isRtl: boolean;
  onAccept: (request: RentalRequest) => void;
  onReject: (request: RentalRequest) => Promise<void>;
}

/**
 * Displays incoming tenant rental applications with full apartment & lease details
 * and lets the landlord decline, or accept and set the lease to send to the tenant.
 */
export function RentalRequestsCard({
  requests,
  isRtl,
  onAccept,
  onReject,
}: RentalRequestsCardProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pendingRequests = requests.filter((r) => r.status === 'pending');

  const handleReject = async (req: RentalRequest) => {
    setBusyId(req.id);
    setError(null);
    try {
      await onReject(req);
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="ll-surface-card ll-leases-list-card">
      <div className="ll-leases-list-head">
        <div>
          <h2 className="ll-section-title">
            {isRtl ? 'طلبات الإيجار من المستأجرين' : 'Tenant Rent Requests'}
          </h2>
          <p className="ll-cell-secondary">
            {isRtl
              ? 'اقبل الطلب وحدد شروط العقد، ثم يصل العقد إلى المستأجر ليقبله أو يرفضه.'
              : 'Accept a request and set its lease. The tenant then reviews it and accepts or denies.'}
          </p>
        </div>

        <span
          className={`ll-rent-req-count${
            pendingRequests.length > 0 ? ' is-pending' : ''
          }`}
        >
          {isRtl
            ? `${pendingRequests.length} بانتظار المراجعة`
            : `${pendingRequests.length} Pending`}
        </span>
      </div>

      {error && (
        <div className="ll-alert-error" role="alert">
          {error}
        </div>
      )}

      {pendingRequests.length === 0 ? (
        <div className="ll-units-empty-table">
          {isRtl
            ? 'لا توجد طلبات إيجار جديدة من المستأجرين حالياً.'
            : 'No pending tenant rent requests right now.'}
        </div>
      ) : (
        <div className="ll-rent-req-list">
          {pendingRequests.map((req) => {
            const isBusy = busyId === req.id;
            return (
              <article key={req.id} className="ll-rent-req-item">
                <div className="ll-rent-req-main">
                  <div className="ll-rent-req-head">
                    <strong>
                      {req.buildingName} ·{' '}
                      {isRtl
                        ? `وحدة ${req.unitNumber}`
                        : `Unit ${req.unitNumber}`}
                    </strong>
                    <span className="ll-type-badge">
                      {formatCurrencyExact(req.monthlyRent)}
                      {isRtl ? '/شهر' : '/mo'}
                    </span>
                  </div>

                  <p className="ll-cell-secondary">
                    {isRtl ? 'المستأجر:' : 'Tenant:'}{' '}
                    <strong>{req.tenantName}</strong> ({req.tenantEmail}
                    {req.tenantPhone ? ` · ${req.tenantPhone}` : ''})
                  </p>

                  <p className="ll-cell-secondary">
                    {isRtl ? 'تاريخ الانتقال:' : 'Move-in:'}{' '}
                    {formatLeaseDate(req.startDate, isRtl)} ·{' '}
                    {isRtl ? 'التأمين:' : 'Deposit:'}{' '}
                    {formatCurrencyExact(req.deposit)}
                  </p>

                  {req.tenantNote && (
                    <p className="ll-rent-req-note">“{req.tenantNote}”</p>
                  )}

                  {req.unitOnHold && (
                    <p className="ll-cell-secondary">
                      {isRtl
                        ? 'مستأجر آخر يراجع عقداً لهذه الوحدة. يمكنك قبول هذا الطلب إذا رفض.'
                        : 'Another tenant is reviewing a lease for this unit. You can accept this request if they deny it.'}
                    </p>
                  )}
                </div>

                <div className="ll-rent-req-actions">
                  <button
                    type="button"
                    className="ll-btn-primary"
                    disabled={isBusy || req.unitOnHold}
                    onClick={() => onAccept(req)}
                  >
                    <KeyRound size={15} strokeWidth={2} aria-hidden="true" />
                    <span>
                      {isRtl ? 'قبول وإعداد العقد' : 'Accept & Set Lease'}
                    </span>
                  </button>

                  <button
                    type="button"
                    className="ll-card-action-btn is-danger"
                    disabled={isBusy}
                    onClick={() => void handleReject(req)}
                  >
                    <XCircle size={14} strokeWidth={1.75} aria-hidden="true" />
                    <span>{isRtl ? 'رفض' : 'Decline'}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
