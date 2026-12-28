import { CheckCircle2, Clock3, XCircle } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { RequestCardsSkeleton } from '../../components/ui/LandlordSkeleton';
import { ViewTabs } from '../../components/ui/ViewTabs';
import { parseApiError } from '../../services/apiError';
import type {
  LandlordOutletContext,
  RentalRequest,
} from '../../types/landlord';
import {
  fetchLandlordRentalRequests,
  rejectLandlordRentalRequest,
} from '../../services/rentalRequestService';
import { formatPlace } from '../../utils/place';
import { formatLeaseDate } from '../../utils/leaseValidation';
import { formatCurrencyCompact } from '../../utils/rentLedgerUtils';
import { getLocale } from '../../utils/locale';

function formatRequestDate(value: string, isRtl: boolean): string {
  return new Intl.DateTimeFormat(getLocale(isRtl), {
    dateStyle: 'medium',
  }).format(new Date(value));
}

/** The status to show: once a lease was sent, what the tenant did with it. */
function getDisplayStatus(request: RentalRequest) {
  if (request.leaseAnswer) return request.leaseAnswer;
  return request.status === 'approved' ? 'accepted' : request.status;
}

function getStatusLabel(request: RentalRequest, isRtl: boolean): string {
  switch (getDisplayStatus(request)) {
    case 'waiting':
      return isRtl ? 'العقد مرسل، بانتظار المستأجر' : 'Lease sent, waiting for tenant';
    case 'accepted':
      return isRtl ? 'قبل المستأجر العقد' : 'Tenant accepted the lease';
    case 'denied':
      return isRtl ? 'رفض المستأجر العقد' : 'Tenant denied the lease';
    case 'withdrawn':
      return isRtl ? 'تم سحب العقد' : 'Lease withdrawn';
    case 'cancelled':
      return isRtl ? 'ألغاه المستأجر' : 'Withdrawn by tenant';
    case 'rejected':
      return isRtl ? 'مرفوض' : 'Rejected';
    default:
      return isRtl ? 'بانتظار ردّك' : 'Waiting for you';
  }
}

/** Requests that still need an answer from the landlord or the tenant. */
function isOpenRequest(request: RentalRequest): boolean {
  return request.status === 'pending' || request.leaseAnswer === 'waiting';
}

export function LandlordRentalRequestsPage() {
  const { isRtl, searchQuery } = useOutletContext<LandlordOutletContext>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [requests, setRequests] = useState<RentalRequest[]>([]);
  const [view, setView] = useState<'pending' | 'history'>('pending');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actingRequestId, setActingRequestId] = useState<string | null>(null);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setRequests(await fetchLandlordRentalRequests());
    } catch {
      setLoadError(
        isRtl
          ? 'تعذّر تحميل طلبات الإيجار.'
          : 'Unable to load rental requests.'
      );
    } finally {
      setLoading(false);
    }
  }, [isRtl]);

  useEffect(() => {
    let active = true;
    fetchLandlordRentalRequests()
      .then((items) => {
        if (active) {
          setRequests(items);
          setLoadError(null);
        }
      })
      .catch(() => {
        if (active) {
          setLoadError(
            isRtl
              ? 'تعذّر تحميل طلبات الإيجار.'
              : 'Unable to load rental requests.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isRtl]);

  const filteredRequests = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return requests;
    return requests.filter((request) =>
      [
        request.tenantName,
        request.tenantEmail,
        request.buildingName,
        request.unitNumber,
      ].some((value) => value.toLowerCase().includes(query))
    );
  }, [requests, searchQuery]);

  const pendingRequests = filteredRequests.filter(isOpenRequest);
  const pastRequests = filteredRequests.filter((r) => !isOpenRequest(r));
  const visibleRequests = view === 'pending' ? pendingRequests : pastRequests;

  const handleAccept = (request: RentalRequest) => {
    const params = new URLSearchParams({
      unitId: request.unitId,
      rentalRequestId: request.id,
    });
    navigate(`/landlord/leases?${params.toString()}`);
  };

  const runAction = async (requestId: string, action: () => Promise<string>) => {
    setActingRequestId(requestId);
    setActionError(null);
    try {
      toast.success(await action());
      setRequests(await fetchLandlordRentalRequests());
      void queryClient.invalidateQueries({ queryKey: ['landlord', 'menu-counts'] });
    } catch (error) {
      setActionError(parseApiError(error).message);
    } finally {
      setActingRequestId(null);
    }
  };

  const handleReject = (request: RentalRequest) =>
    runAction(request.id, async () => {
      await rejectLandlordRentalRequest(request.id);
      return isRtl ? 'تم رفض الطلب.' : 'Request rejected.';
    });

  return (
    <>
      <section className="ll-page-header">
        <div>
          <h1 className="ll-page-title">
            {isRtl ? 'طلبات الإيجار' : 'Rental requests'}
          </h1>
          <p className="ll-page-subtitle">
            {isRtl
              ? 'اقبل الطلب وحدد شروط العقد، ثم يصل العقد إلى المستأجر ليقبله أو يرفضه.'
              : 'Accept a request and set the lease. The tenant then reads it and accepts or denies.'}
          </p>
        </div>
      </section>

      {loadError && (
        <div className="ll-alert-error ll-alert-row" role="alert">
          <span>{loadError}</span>
          <button
            type="button"
            className="ll-btn-secondary"
            onClick={() => void loadRequests()}
          >
            {isRtl ? 'إعادة المحاولة' : 'Try again'}
          </button>
        </div>
      )}

      {actionError && (
        <div className="ll-alert-error" role="alert">
          {actionError}
        </div>
      )}

      {!loading && (
        <ViewTabs
          label={isRtl ? 'عرض الطلبات' : 'Requests view'}
          value={view}
          onChange={setView}
          tabs={[
            {
              id: 'pending',
              label: isRtl ? 'مفتوحة' : 'Open',
              count: pendingRequests.length,
            },
            {
              id: 'history',
              label: isRtl ? 'السابقة' : 'History',
              count: pastRequests.length,
            },
          ]}
        />
      )}

      {loading ? (
        <RequestCardsSkeleton isRtl={isRtl} />
      ) : visibleRequests.length === 0 ? (
        <div className="ll-surface-card ll-empty-state">
          <span className="ll-empty-icon" aria-hidden="true">
            <Clock3 size={24} />
          </span>
          <h2 className="ll-empty-title">
            {view === 'pending'
              ? isRtl
                ? 'لا توجد طلبات بانتظار المراجعة'
                : 'No requests waiting for you'
              : isRtl
                ? 'لا توجد طلبات سابقة'
                : 'No past requests'}
          </h2>
          <p className="ll-empty-desc">
            {view === 'pending'
              ? isRtl
                ? 'ستظهر هنا طلبات المستأجرين للوحدات الشاغرة في مبانيك.'
                : 'Requests for vacant units in your buildings will appear here.'
              : isRtl
                ? 'ستظهر هنا الطلبات التي انتهت.'
                : 'Requests you or the tenant have closed will appear here.'}
          </p>
        </div>
      ) : (
        <div className="ll-rental-request-list">
          {visibleRequests.map((request) => (
            <article key={request.id} className="ll-surface-card ll-rental-request">
              <div className="ll-rental-request-head">
                <div>
                  <h2 className="ll-rental-request-tenant">
                    <bdi>{request.tenantName}</bdi>
                  </h2>
                  <p className="ll-rental-request-contact">
                    <a href={`mailto:${request.tenantEmail}`} dir="ltr">
                      {request.tenantEmail}
                    </a>
                    {request.tenantPhone ? (
                      <a href={`tel:${request.tenantPhone}`} dir="ltr">
                        {request.tenantPhone}
                      </a>
                    ) : null}
                  </p>
                </div>
                <span
                  className={`ll-rental-request-status is-${getDisplayStatus(request)}`}
                >
                  {isOpenRequest(request) ? (
                    <Clock3 size={14} aria-hidden="true" />
                  ) : getDisplayStatus(request) === 'accepted' ? (
                    <CheckCircle2 size={14} aria-hidden="true" />
                  ) : (
                    <XCircle size={14} aria-hidden="true" />
                  )}
                  {getStatusLabel(request, isRtl)}
                </span>
              </div>

              <div className="ll-rental-request-details">
                <div>
                  <span className="ll-meta-label">
                    {isRtl ? 'الوحدة' : 'Unit'}
                  </span>
                  <strong className="ll-meta-value">
                    {formatPlace(request.buildingName, request.unitNumber, isRtl)}
                  </strong>
                </div>
                <div>
                  <span className="ll-meta-label">
                    {isRtl ? 'تاريخ الانتقال' : 'Move-in date'}
                  </span>
                  <strong className="ll-meta-value">
                    {formatLeaseDate(request.startDate, isRtl)}
                  </strong>
                </div>
                <div>
                  <span className="ll-meta-label">
                    {isRtl ? 'الإيجار الشهري' : 'Monthly rent'}
                  </span>
                  <strong className="ll-meta-value">
                    {formatCurrencyCompact(request.monthlyRent)}
                  </strong>
                </div>
                <div>
                  <span className="ll-meta-label">
                    {isRtl ? 'تاريخ الطلب' : 'Asked on'}
                  </span>
                  <strong className="ll-meta-value">
                    {formatRequestDate(request.createdAt, isRtl)}
                  </strong>
                </div>
              </div>

              {request.tenantNote && (
                <p className="ll-rent-req-note">
                  <strong>{isRtl ? 'رسالة المستأجر:' : 'Message:'}</strong>{' '}
                  <bdi>{request.tenantNote}</bdi>
                </p>
              )}

              {request.status === 'pending' && request.unitOnHold && (
                <p className="ll-cell-secondary">
                  {isRtl
                    ? 'مستأجر آخر يراجع عقداً لهذه الوحدة. يمكنك قبول هذا الطلب إذا رفض.'
                    : 'Another tenant is reviewing a lease for this unit. You can accept this request if they deny it.'}
                </p>
              )}

              {request.leaseId && (
                <div className="ll-rental-request-actions">
                  <button
                    type="button"
                    className="ll-btn-secondary"
                    onClick={() =>
                      navigate(`/landlord/leases?leaseId=${request.leaseId}`)
                    }
                  >
                    {isRtl ? 'عرض العقد' : 'View lease'}
                  </button>
                </div>
              )}

              {request.status === 'pending' && (
                <div className="ll-rental-request-actions">
                  <button
                    type="button"
                    className="ll-btn-primary"
                    disabled={actingRequestId !== null || request.unitOnHold}
                    onClick={() => handleAccept(request)}
                  >
                    {isRtl ? 'قبول وإعداد العقد' : 'Accept and set lease'}
                  </button>
                  <button
                    type="button"
                    className="ll-btn-secondary"
                    disabled={actingRequestId !== null}
                    onClick={() => void handleReject(request)}
                  >
                    {isRtl ? 'رفض' : 'Reject'}
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </>
  );
}
