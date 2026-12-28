import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { TaskList, type Task } from '../../components/common/TaskList';
import { TenantCardsSkeleton } from '../../components/ui/TenantSkeleton';
import { useAuth } from '../../features/auth/useAuth';
import { fetchTenantPortalData } from '../../features/home/discoverApi';
import { useLanguage } from '../../features/i18n/useLanguage';
import { parseApiError } from '../../services/apiError';
import { fetchTenantPayments } from '../../services/tenantPaymentService';
import { fetchTenantTickets } from '../../services/tenantTicketService';
import { formatLeaseDate } from '../../utils/leaseValidation';
import { formatPlace } from '../../utils/place';
import { formatCurrencyCompact } from '../../utils/rentLedgerUtils';
import { EmptyMessage, Fact, LoadError, PageTitle, Status } from './TenantParts';
import { getLeaseStatus } from './tenantStatus';

/** The first thing a tenant sees: what needs doing, then the home they rent. */
export default function TenantOverview() {
  const { user } = useAuth();
  const { isRtl, tx } = useLanguage();
  const portalQuery = useQuery({
    queryKey: ['tenant', 'portal'],
    queryFn: fetchTenantPortalData,
  });
  const paymentsQuery = useQuery({
    queryKey: ['tenant', 'payments'],
    queryFn: fetchTenantPayments,
  });
  const ticketsQuery = useQuery({
    queryKey: ['tenant', 'tickets'],
    queryFn: fetchTenantTickets,
  });

  const leases = (portalQuery.data?.leases ?? []).filter(
    (lease) => lease.status === 'active'
  );
  const homes = leases.filter((lease) => !lease.awaitingTenant);
  const waitingRequests = (portalQuery.data?.requests ?? []).filter(
    (request) => request.status === 'pending'
  );
  const bills = paymentsQuery.data?.bills ?? [];
  const overdue = bills.filter((bill) => bill.isOverdue);
  const upcoming = bills.filter((bill) => !bill.isOverdue);
  const openRepairs = (ticketsQuery.data ?? []).filter(
    (ticket) => ticket.status !== 'resolved' && ticket.status !== 'closed'
  );
  const sum = (items: typeof bills) =>
    formatCurrencyCompact(items.reduce((total, bill) => total + bill.balance, 0));
  const nextDue = upcoming
    .map((bill) => bill.dueDate)
    .filter((date): date is string => date !== null)
    .sort()[0];

  const tasks: Task[] = [];
  for (const lease of leases.filter((item) => item.awaitingTenant)) {
    tasks.push({
      key: lease.id,
      to: '#my-leases',
      urgent: true,
      title: tx('Answer the lease you were sent', 'ردّ على العقد المرسل إليك'),
      detail: formatPlace(lease.buildingName, lease.unitNumber, isRtl),
    });
  }
  if (overdue.length > 0) {
    tasks.push({
      key: 'overdue',
      to: '#payments',
      urgent: true,
      title: tx(`${sum(overdue)} is overdue`, `${sum(overdue)} متأخرة`),
      detail: tx('Pay your landlord to avoid late fees', 'ادفع للمالك لتجنّب غرامات التأخير'),
    });
  }
  if (upcoming.length > 0) {
    tasks.push({
      key: 'upcoming',
      to: '#payments',
      urgent: false,
      title: tx(`${sum(upcoming)} to pay`, `${sum(upcoming)} للدفع`),
      detail: nextDue
        ? tx(
            `Next payment is due ${formatLeaseDate(nextDue.slice(0, 10), false)}`,
            `الدفعة القادمة تستحق في ${formatLeaseDate(nextDue.slice(0, 10), true)}`
          )
        : tx('No due date', 'بدون تاريخ استحقاق'),
    });
  }
  if (waitingRequests.length > 0) {
    tasks.push({
      key: 'requests',
      to: '#requests',
      urgent: false,
      title: tx('Your rental request is with the landlord', 'طلب الإيجار لدى المالك'),
      detail: tx(`${waitingRequests.length} waiting for an answer`, `${waitingRequests.length} بانتظار الردّ`),
    });
  }
  if (openRepairs.length > 0) {
    tasks.push({
      key: 'repairs',
      to: '#maintenance-tickets',
      urgent: false,
      title: tx('Repairs in progress', 'إصلاحات جارية'),
      detail: tx(`${openRepairs.length} not finished yet`, `${openRepairs.length} لم تنتهِ بعد`),
    });
  }

  const isLoading =
    portalQuery.isPending || paymentsQuery.isPending || ticketsQuery.isPending;
  const failed = [portalQuery, paymentsQuery, ticketsQuery].find((query) => query.isError);
  const firstName = user?.full_name.trim().split(/\s+/)[0] ?? '';

  return (
    <>
      <PageTitle
        title={tx(`Hello, ${firstName}`, `مرحباً، ${firstName}`)}
        description={tx("Here is what's happening with your home.", 'هذا ملخص عن منزلك.')}
      />

      {isLoading ? (
        <TenantCardsSkeleton label={tx('Loading your home', 'جارٍ التحميل')} count={3} />
      ) : failed ? (
        <LoadError
          message={parseApiError(failed.error).message}
          onRetry={() => void failed.refetch()}
        />
      ) : (
        <>
          <section aria-labelledby="tenant-tasks">
            <h2 id="tenant-tasks" className="tenant-heading">
              {tx('What needs your attention', 'ما يحتاج إلى انتباهك')}
            </h2>
            <TaskList tasks={tasks} />
          </section>

          <section aria-labelledby="tenant-home">
            <h2 id="tenant-home" className="tenant-heading">
              {tx('Your home', 'منزلك')}
            </h2>
            {homes.length === 0 ? (
              <EmptyMessage
                title={tx("You don't rent a home here yet", 'لم تستأجر منزلاً هنا بعد')}
                action={
                  <Link to="/discover" className="ui-button ui-button--primary">
                    {tx('Find an apartment', 'ابحث عن شقة')}
                  </Link>
                }
              >
                {tx(
                  'Look through the available apartments and send a request.',
                  'تصفّح الشقق المتاحة وأرسل طلباً.'
                )}
              </EmptyMessage>
            ) : (
              homes.map((lease) => (
                <article key={lease.id} className="tenant-card">
                  <div className="tenant-card-head">
                    <h3>
                      {formatPlace(lease.buildingName, lease.unitNumber, isRtl)}
                    </h3>
                    <Status {...getLeaseStatus(lease, tx)} />
                  </div>
                  <dl className="tenant-facts">
                    <Fact label={tx('Rent each month', 'الإيجار الشهري')}>
                      {formatCurrencyCompact(lease.monthlyRent)}
                    </Fact>
                    <Fact label={tx('Rent is due', 'موعد الدفع')}>
                      {tx(
                        `Day ${lease.paymentDueDay} of the month`,
                        `اليوم ${lease.paymentDueDay} من الشهر`
                      )}
                    </Fact>
                    <Fact label={tx('Lease ends', 'ينتهي العقد')}>
                      {formatLeaseDate(lease.endDate, isRtl)}
                    </Fact>
                  </dl>
                  <a href="#my-leases" className="tenant-link">
                    {tx('See the full lease', 'عرض العقد كاملاً')}
                  </a>
                </article>
              ))
            )}
          </section>
        </>
      )}
    </>
  );
}
