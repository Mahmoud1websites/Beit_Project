import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { TenantCardsSkeleton } from '../../components/ui/TenantSkeleton';
import { ViewTabs } from '../../components/ui/ViewTabs';
import {
  cancelTenantRentalRequest,
  fetchTenantPortalData,
} from '../../features/home/discoverApi';
import { useLanguage } from '../../features/i18n/useLanguage';
import { parseApiError } from '../../services/apiError';
import { formatLeaseDate } from '../../utils/leaseValidation';
import { formatCurrencyCompact } from '../../utils/rentLedgerUtils';
import { formatPlace } from '../../utils/place';
import { EmptyMessage, Fact, LoadError, PageTitle, Status } from './TenantParts';
import { getRequestStatus } from './tenantStatus';

export default function TenantRequests() {
  const { isRtl, tx } = useLanguage();
  const queryClient = useQueryClient();
  const [view, setView] = useState<'current' | 'history'>('current');
  const portalQuery = useQuery({
    queryKey: ['tenant', 'portal'],
    queryFn: fetchTenantPortalData,
  });

  const cancelMutation = useMutation({
    mutationFn: cancelTenantRentalRequest,
    onSuccess: () => {
      toast.success(tx('Request cancelled.', 'تم إلغاء الطلب.'));
      void queryClient.invalidateQueries({ queryKey: ['tenant', 'portal'] });
      void queryClient.invalidateQueries({ queryKey: ['public-buildings'] });
    },
    onError: (error) => toast.error(parseApiError(error).message),
  });

  const requests = portalQuery.data?.requests ?? [];
  const open = requests.filter(
    (request) => request.status === 'pending' || request.leaseAnswer === 'waiting'
  );
  const past = requests.filter((request) => !open.includes(request));
  const visible = view === 'current' ? open : past;
  const findHome = (
    <Link to="/discover" className="ui-button ui-button--primary">
      {tx('Find an apartment', 'ابحث عن شقة')}
    </Link>
  );

  return (
    <>
      <PageTitle
        title={tx('My requests', 'طلباتي')}
        description={tx(
          'The apartments you asked to rent and what the landlord answered.',
          'الشقق التي طلبت استئجارها وردّ المالك عليها.'
        )}
        action={requests.length > 0 ? findHome : undefined}
      />

      {portalQuery.isPending ? (
        <TenantCardsSkeleton label={tx('Loading your requests', 'جارٍ تحميل طلباتك')} />
      ) : portalQuery.isError ? (
        <LoadError
          message={tx("We couldn't load your requests.", 'تعذّر تحميل طلباتك.')}
          onRetry={() => void portalQuery.refetch()}
        />
      ) : requests.length === 0 ? (
        <EmptyMessage title={tx('No requests yet', 'لا توجد طلبات بعد')} action={findHome}>
          {tx(
            'When you ask to rent an apartment, you can follow it here.',
            'عندما تطلب استئجار شقة، يمكنك متابعة طلبك هنا.'
          )}
        </EmptyMessage>
      ) : (
        <>
          <ViewTabs
            label={tx('Requests view', 'عرض الطلبات')}
            value={view}
            onChange={setView}
            tabs={[
              { id: 'current', label: tx('Open', 'مفتوحة'), count: open.length },
              { id: 'history', label: tx('History', 'السابقة'), count: past.length },
            ]}
          />
          {visible.length === 0 && (
            <p className="tenant-none">
              {view === 'current'
                ? tx('No requests waiting for an answer.', 'لا توجد طلبات بانتظار الردّ.')
                : tx('No past requests yet.', 'لا توجد طلبات سابقة بعد.')}
            </p>
          )}
          {visible.map((request) => (
            <article key={request.id} className="tenant-card">
              <div className="tenant-card-head">
                <div>
                  <h2>
                    {formatPlace(request.buildingName, request.unitNumber, isRtl)}
                  </h2>
                  <p>
                    <bdi>
                      {request.buildingAddress}, {request.buildingCity}
                    </bdi>
                  </p>
                </div>
                <Status {...getRequestStatus(request, tx)} />
              </div>
              <dl className="tenant-facts">
                <Fact label={tx('Move-in date', 'تاريخ الانتقال')}>
                  {formatLeaseDate(request.startDate, isRtl)}
                </Fact>
                <Fact label={tx('Rent each month', 'الإيجار الشهري')}>
                  {formatCurrencyCompact(request.monthlyRent)}
                </Fact>
                <Fact label={tx('Deposit', 'التأمين')}>
                  {formatCurrencyCompact(request.deposit)}
                </Fact>
                <Fact label={tx('Landlord', 'المالك')}>
                  <bdi>{request.landlordName}</bdi>
                </Fact>
              </dl>
              {request.tenantNote && (
                <p className="tenant-quote">
                  <strong>{tx('Your message:', 'رسالتك:')}</strong>{' '}
                  <bdi>{request.tenantNote}</bdi>
                </p>
              )}
              {request.leaseAnswer === 'waiting' && (
                <div className="tenant-actions">
                  <a href="#my-leases" className="ui-button ui-button--primary">
                    {tx('Review the lease', 'مراجعة العقد')}
                  </a>
                </div>
              )}
              {request.status === 'pending' && (
                <div className="tenant-actions">
                  <button
                    type="button"
                    className="ui-button ui-button--secondary"
                    disabled={cancelMutation.isPending}
                    onClick={() => cancelMutation.mutate(request.id)}
                  >
                    {tx('Cancel request', 'إلغاء الطلب')}
                  </button>
                </div>
              )}
            </article>
          ))}
        </>
      )}
    </>
  );
}
