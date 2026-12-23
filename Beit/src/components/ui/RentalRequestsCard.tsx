import { CheckCircle2, KeyRound, XCircle } from 'lucide-react';
import { useState } from 'react';
import type { RentalRequest } from '../../types/landlord';
import { formatLeaseDate } from '../../utils/leaseValidation';
import { formatCurrencyExact } from '../../utils/rentLedgerUtils';

interface RentalRequestsCardProps {
  requests: RentalRequest[];
  isRtl: boolean;
  onApproveAndRent: (request: RentalRequest) => Promise<void>;
  onReject: (request: RentalRequest) => Promise<void>;
  onOpenInWizard?: (request: RentalRequest) => void;
}

/**
 * Displays incoming tenant rental applications with full apartment & lease details
 * and gives the landlord the one-click "Approve & Rent" button once a tenant rents/requests a unit.
 */
export function RentalRequestsCard({
  requests,
  isRtl,
  onApproveAndRent,
  onReject,
  onOpenInWizard,
}: RentalRequestsCardProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pendingRequests = requests.filter((r) => r.status === 'pending');

  const handleApprove = async (req: RentalRequest) => {
    setBusyId(req.id);
    setError(null);
    try {
      await onApproveAndRent(req);
    } catch {
      setError(
        isRtl
          ? 'تعذر تأكيد الإيجار وتفعيل العقد.'
          : 'Could not approve and rent this unit. Check for overlapping active leases.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (req: RentalRequest) => {
    setBusyId(req.id);
    setError(null);
    try {
      await onReject(req);
    } catch {
      setError(
        isRtl
          ? 'تعذر رفض طلب الإيجار.'
          : 'Could not decline this rental request.'
      );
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
              ? 'عند اختيار المستأجر لوحدة وإرسال طلب الاستئجار، يظهر لك زر التأجير هنا لتفعيل العقد.'
              : 'Apartments selected by tenants for renting appear here with a button to approve & activate the lease.'}
          </p>
        </div>

        <span
          className={`ll-rent-req-count${
            pendingRequests.length > 0 ? ' is-pending' : ''
          }`}
        >
          {isRtl
            ? `${pendingRequests.length} بانتظار التأجير`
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
                    {isRtl ? 'المدة:' : 'Term:'}{' '}
                    {formatLeaseDate(req.startDate, isRtl)} –{' '}
                    {formatLeaseDate(req.endDate, isRtl)} ({req.durationMonths}{' '}
                    {isRtl ? 'أشهر' : 'months'}) ·{' '}
                    {isRtl ? 'التأمين:' : 'Deposit:'}{' '}
                    {formatCurrencyExact(req.deposit)}
                  </p>

                  {req.tenantSignature && (
                    <p className="ll-rent-req-sig">
                      <CheckCircle2 size={13} aria-hidden="true" />
                      <span>
                        {isRtl ? 'توقيع المستأجر:' : 'Signed by tenant:'}{' '}
                        {req.tenantSignature}
                      </span>
                    </p>
                  )}

                  {req.tenantNote && (
                    <p className="ll-rent-req-note">“{req.tenantNote}”</p>
                  )}
                </div>

                <div className="ll-rent-req-actions">
                  <button
                    type="button"
                    className="ll-btn-primary"
                    disabled={isBusy}
                    onClick={() => void handleApprove(req)}
                  >
                    <KeyRound size={15} strokeWidth={2} aria-hidden="true" />
                    <span>
                      {isBusy
                        ? isRtl
                          ? 'جاري التأجير...'
                          : 'Renting...'
                        : isRtl
                          ? 'موافقة وتأجير الوحدة'
                          : 'Approve & Rent Unit'}
                    </span>
                  </button>

                  {onOpenInWizard && (
                    <button
                      type="button"
                      className="ll-btn-secondary"
                      disabled={isBusy}
                      onClick={() => onOpenInWizard(req)}
                    >
                      {isRtl ? 'مراجعة في المعالج' : 'Review in Wizard'}
                    </button>
                  )}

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
