import { CheckCircle2, Clock3, XCircle } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import type { LandlordOutletContext, RentalRequestStatus } from '../../types/landlord';
import {
  fetchLandlordRentalRequests,
  rejectLandlordRentalRequest,
} from '../../services/rentalRequestService';
import type { RentalRequest } from '../../services/rentalRequestService';
import { formatCurrencyCompact } from '../../utils/rentLedgerUtils';

function formatRequestDate(value: string, isRtl: boolean): string {
  return new Intl.DateTimeFormat(isRtl ? 'ar-LB' : 'en', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function getStatusLabel(status: RentalRequestStatus, isRtl: boolean): string {
  if (status === 'accepted' || status === 'approved') {
    return isRtl ? 'تم اختيار المستأجر' : 'Tenant selected';
  }
  if (status === 'rejected') return isRtl ? 'مرفوض' : 'Rejected';
  return isRtl ? 'بانتظار المراجعة' : 'Pending review';
}

export function LandlordRentalRequestsPage() {
  const { isRtl, searchQuery } = useOutletContext<LandlordOutletContext>();
  const navigate = useNavigate();
  const [requests, setRequests] = useState<RentalRequest[]>([]);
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
          ? 'تعذر تحميل طلبات الإيجار.'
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
              ? 'تعذر تحميل طلبات الإيجار.'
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

  const handleCreateLease = (request: RentalRequest) => {
    const params = new URLSearchParams({
      unitId: request.unitId,
      tenantId: request.tenantId,
      rentalRequestId: request.id,
    });
    navigate(`/landlord/leases?${params.toString()}`);
  };

  const handleReject = async (requestId: string) => {
    setActingRequestId(requestId);
    setActionError(null);
    try {
      await rejectLandlordRentalRequest(requestId);
      setRequests((current) =>
        current.map((request) =>
          request.id === requestId
            ? { ...request, status: 'rejected' }
            : request
        )
      );
    } catch {
      setActionError(
        isRtl
          ? 'تعذر رفض الطلب. حدّث القائمة وحاول مرة أخرى.'
          : 'Unable to reject the request. Refresh the list and try again.'
      );
    } finally {
      setActingRequestId(null);
    }
  };

  return (
    <>
      <section className="ll-page-header">
        <div>
          <h1 className="ll-page-title">
            {isRtl ? 'طلبات الإيجار' : 'Rental Requests'}
          </h1>
          <p className="ll-page-subtitle">
            {isRtl
              ? 'راجع طلبات المستأجرين واختر المستأجر عند إنشاء العقد.'
              : 'Review tenant applications and choose an applicant when creating a lease.'}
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
            {isRtl ? 'إعادة المحاولة' : 'Retry'}
          </button>
        </div>
      )}

      {actionError && (
        <div className="ll-alert-error" role="alert">
          {actionError}
        </div>
      )}

      {loading ? (
        <div className="ll-surface-card ll-empty-state" aria-busy="true">
          <span className="ll-empty-desc">
            {isRtl ? 'جارٍ تحميل الطلبات...' : 'Loading rental requests...'}
          </span>
        </div>
      ) : filteredRequests.length === 0 ? (
        <div className="ll-surface-card ll-empty-state">
          <span className="ll-empty-icon" aria-hidden="true">
            <Clock3 size={24} />
          </span>
          <h2 className="ll-empty-title">
            {isRtl ? 'لا توجد طلبات إيجار' : 'No rental requests yet'}
          </h2>
          <p className="ll-empty-desc">
            {isRtl
              ? 'ستظهر هنا طلبات المستأجرين للوحدات الشاغرة في مبانيك.'
              : 'Requests for vacant units in your buildings will appear here.'}
          </p>
        </div>
      ) : (
        <div className="ll-rental-request-list">
          {filteredRequests.map((request) => (
            <article key={request.id} className="ll-surface-card ll-rental-request">
              <div className="ll-rental-request-head">
                <div>
                  <h2 className="ll-rental-request-tenant">
                    {request.tenantName}
                  </h2>
                  <p className="ll-rental-request-contact">
                    <a href={`mailto:${request.tenantEmail}`}>
                      {request.tenantEmail}
                    </a>
                    {request.tenantPhone ? (
                      <a href={`tel:${request.tenantPhone}`}>
                        {request.tenantPhone}
                      </a>
                    ) : null}
                  </p>
                </div>
                <span
                  className={`ll-rental-request-status is-${request.status}`}
                >
                  {request.status === 'accepted' ||
                  request.status === 'approved' ? (
                    <CheckCircle2 size={14} aria-hidden="true" />
                  ) : request.status === 'rejected' ? (
                    <XCircle size={14} aria-hidden="true" />
                  ) : (
                    <Clock3 size={14} aria-hidden="true" />
                  )}
                  {getStatusLabel(request.status, isRtl)}
                </span>
              </div>

              <div className="ll-rental-request-details">
                <div>
                  <span className="ll-meta-label">
                    {isRtl ? 'الوحدة' : 'Requested unit'}
                  </span>
                  <strong className="ll-meta-value">
                    {request.buildingName} · {request.unitNumber}
                  </strong>
                </div>
                <div>
                  <span className="ll-meta-label">
                    {isRtl ? 'نوع الوحدة' : 'Unit type'}
                  </span>
                  <strong className="ll-meta-value">{request.unitType}</strong>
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
                    {isRtl ? 'تاريخ الطلب' : 'Requested on'}
                  </span>
                  <strong className="ll-meta-value">
                    {formatRequestDate(request.createdAt, isRtl)}
                  </strong>
                </div>
              </div>

              {request.status === 'pending' && (
                <div className="ll-rental-request-actions">
                  <button
                    type="button"
                    className="ll-btn-primary"
                    onClick={() => handleCreateLease(request)}
                  >
                    {isRtl ? 'اختيار المستأجر وإنشاء العقد' : 'Select tenant & create lease'}
                  </button>
                  <button
                    type="button"
                    className="ll-btn-secondary"
                    disabled={actingRequestId === request.id}
                    onClick={() => void handleReject(request.id)}
                  >
                    {actingRequestId === request.id
                      ? isRtl
                        ? 'جارٍ الرفض...'
                        : 'Rejecting...'
                      : isRtl
                        ? 'رفض الطلب'
                        : 'Reject request'}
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
