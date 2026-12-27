import { useQuery } from '@tanstack/react-query';
import { Building2, Plus } from 'lucide-react';
import { Link, useOutletContext } from 'react-router-dom';
import { TaskList, type Task } from '../../components/common/TaskList';
import { DashboardSkeleton } from '../../components/ui/LandlordSkeleton';
import { useAuth } from '../../features/auth/useAuth';
import { useLanguage } from '../../features/i18n/useLanguage';
import { parseApiError } from '../../services/apiError';
import { fetchLandlordBuildings } from '../../services/buildingService';
import { fetchLandlordTickets } from '../../services/landlordTicketService';
import { fetchLandlordLeases } from '../../services/leaseService';
import { fetchRentLedger } from '../../services/rentLedgerService';
import { fetchLandlordRentalRequests } from '../../services/rentalRequestService';
import { fetchLandlordUnits } from '../../services/unitService';
import type { LandlordOutletContext, Lease } from '../../types/landlord';
import { formatPlace, joinFacts } from '../../utils/place';
import {
  formatCurrencyCompact,
  formatLedgerMonthLabel,
  formatPaymentDate,
  getRentStatusLabel,
} from '../../utils/rentLedgerUtils';
import {
  getUnitDisplayStatus,
  getUnitStatusLabel,
  type UnitDisplayStatus,
} from '../../utils/unitValidation';

const UNIT_STATUSES: readonly UnitDisplayStatus[] = [
  'occupied',
  'reserved',
  'vacant',
  'under_maintenance',
];
const DAYS_BEFORE_LEASE_ENDS = 60;

async function fetchDashboard() {
  const [buildings, units, leases, ledger, requests, tickets] = await Promise.all([
    fetchLandlordBuildings(),
    fetchLandlordUnits(),
    fetchLandlordLeases(),
    fetchRentLedger(),
    fetchLandlordRentalRequests(),
    fetchLandlordTickets(),
  ]);
  return { buildings, units, leases, ledger, requests, tickets };
}

function endsSoon(lease: Lease): boolean {
  const daysLeft = (Date.parse(lease.endDate) - Date.now()) / 86_400_000;
  return daysLeft >= -1 && daysLeft <= DAYS_BEFORE_LEASE_ENDS;
}

/** Landlord home (`/landlord`): what needs doing, this month's rent, then the properties. */
export function LandlordDashboardPage() {
  const { isRtl } = useOutletContext<LandlordOutletContext>();
  const { tx } = useLanguage();
  const { user } = useAuth();
  const dashboardQuery = useQuery({
    queryKey: ['landlord', 'dashboard'],
    queryFn: fetchDashboard,
  });
  const firstName = user?.full_name.trim().split(/\s+/)[0] ?? '';

  return (
    <>
      <header className="ll-page-header">
        <div>
          <h1 className="ll-page-title">{tx(`Hello, ${firstName}`, `مرحباً، ${firstName}`)}</h1>
          <p className="ll-page-subtitle">
            {tx('Here is how your properties are doing today.', 'هذا وضع عقاراتك اليوم.')}
          </p>
        </div>
      </header>

      {dashboardQuery.isPending ? (
        <DashboardSkeleton />
      ) : dashboardQuery.isError ? (
        <div className="ll-alert-error ll-alert-row" role="alert">
          <span>{parseApiError(dashboardQuery.error).message}</span>
          <button
            type="button"
            className="ll-btn-secondary"
            onClick={() => void dashboardQuery.refetch()}
          >
            {tx('Try again', 'حاول مرة أخرى')}
          </button>
        </div>
      ) : dashboardQuery.data.buildings.length === 0 ? (
        <section className="ll-surface-card ll-empty-state">
          <span className="ll-empty-icon" aria-hidden="true">
            <Building2 size={26} strokeWidth={1.75} />
          </span>
          <h2 className="ll-empty-title">
            {tx('Start by adding your first building', 'ابدأ بإضافة أول مبنى')}
          </h2>
          <p className="ll-empty-desc">
            {tx(
              'Then add its units, so tenants can find them and ask to rent.',
              'ثم أضف وحداته ليجدها المستأجرون ويطلبوا استئجارها.'
            )}
          </p>
          <Link to="/landlord/buildings" className="ll-btn-primary">
            <Plus size={18} strokeWidth={2} aria-hidden="true" />
            <span>{tx('Add a building', 'إضافة مبنى')}</span>
          </Link>
        </section>
      ) : (
        <Dashboard data={dashboardQuery.data} isRtl={isRtl} />
      )}
    </>
  );
}

function Dashboard({
  data,
  isRtl,
}: {
  data: Awaited<ReturnType<typeof fetchDashboard>>;
  isRtl: boolean;
}) {
  const { tx } = useLanguage();
  const { buildings, units, leases, ledger, requests, tickets } = data;
  const { totalDue, collected, outstanding } = ledger.summary;
  const monthLabel = formatLedgerMonthLabel(ledger.month, isRtl);
  const collectedPercent = totalDue > 0 ? Math.round((collected / totalDue) * 100) : 0;

  const pendingRequests = requests.filter((request) => request.status === 'pending');
  const overdue = ledger.items.filter((item) => item.status === 'overdue');
  const unpaid = ledger.items.filter((item) => item.status !== 'paid');
  const newRepairs = tickets.filter(
    (ticket) => ticket.status === 'open' || ticket.status === 'reopened'
  );
  const openLeases = leases.filter((lease) => lease.status === 'active');
  const waitingLeases = openLeases.filter((lease) => lease.awaitingTenant);
  const endingLeases = openLeases.filter(
    (lease) => !lease.awaitingTenant && endsSoon(lease)
  );

  const tasks: Task[] = [];
  if (pendingRequests.length > 0) {
    tasks.push({
      key: 'requests',
      to: '/landlord/rental-requests',
      urgent: true,
      title: tx(
        pendingRequests.length === 1
          ? '1 rental request to answer'
          : `${pendingRequests.length} rental requests to answer`,
        `طلبات إيجار بانتظار ردّك: ${pendingRequests.length}`
      ),
      detail: joinFacts(
        pendingRequests.slice(0, 3).map((request) => request.tenantName),
        isRtl
      ),
    });
  }
  if (overdue.length > 0) {
    const amount = formatCurrencyCompact(
      overdue.reduce((sum, item) => sum + item.balance, 0)
    );
    tasks.push({
      key: 'overdue',
      to: '/landlord/rent-ledger',
      urgent: true,
      title: tx(`${amount} of rent is overdue`, `إيجار متأخر بقيمة ${amount}`),
      detail: joinFacts(
        overdue.slice(0, 3).map((item) => item.tenantName),
        isRtl
      ),
    });
  }
  if (newRepairs.length > 0) {
    tasks.push({
      key: 'repairs',
      to: '/landlord/tickets',
      urgent: true,
      title: tx(
        newRepairs.length === 1
          ? '1 repair needs a technician'
          : `${newRepairs.length} repairs need a technician`,
        `طلبات صيانة تحتاج إلى فني: ${newRepairs.length}`
      ),
      detail: joinFacts(
        newRepairs.slice(0, 2).map((ticket) => ticket.title),
        isRtl
      ),
    });
  }
  if (endingLeases.length > 0) {
    tasks.push({
      key: 'ending',
      to: '/landlord/leases',
      title: tx(
        endingLeases.length === 1
          ? '1 lease ends within 60 days'
          : `${endingLeases.length} leases end within 60 days`,
        `عقود تنتهي خلال 60 يوماً: ${endingLeases.length}`
      ),
      detail: joinFacts(
        endingLeases.slice(0, 3).map((lease) => lease.tenantName),
        isRtl
      ),
    });
  }
  if (waitingLeases.length > 0) {
    tasks.push({
      key: 'waiting',
      to: '/landlord/leases',
      title: tx(
        waitingLeases.length === 1
          ? '1 lease is with the tenant'
          : `${waitingLeases.length} leases are with tenants`,
        `عقود لدى المستأجرين: ${waitingLeases.length}`
      ),
      detail: tx('You are waiting for their answer', 'أنت بانتظار ردّهم'),
    });
  }

  const unitCounts = UNIT_STATUSES.map((status) => ({
    status,
    count: units.filter((unit) => getUnitDisplayStatus(unit) === status).length,
  }));

  return (
    <>
      <section className="ll-dash-section" aria-labelledby="dash-tasks">
        <h2 id="dash-tasks" className="ll-section-title">
          {tx('What needs your attention', 'ما يحتاج إلى انتباهك')}
        </h2>
        <TaskList tasks={tasks} />
      </section>

      <div className="ll-dash-columns">
        <section className="ll-surface-card ll-dash-section" aria-labelledby="dash-rent">
          <div className="ll-dash-panel-head">
            <h2 id="dash-rent" className="ll-section-title">
              {tx(`Rent for ${monthLabel}`, `إيجار ${monthLabel}`)}
            </h2>
            <Link to="/landlord/rent-ledger" className="ll-dash-link-btn">
              {tx('Rent payments', 'مدفوعات الإيجار')}
            </Link>
          </div>

          {ledger.items.length === 0 ? (
            <p className="ll-cell-secondary">
              {tx('No rent is due this month.', 'لا يوجد إيجار مستحق هذا الشهر.')}
            </p>
          ) : (
            <>
              <p className="ll-dash-rent">
                <strong>{formatCurrencyCompact(collected)}</strong>{' '}
                {tx(
                  `collected of ${formatCurrencyCompact(totalDue)}`,
                  `محصّل من أصل ${formatCurrencyCompact(totalDue)}`
                )}
              </p>
              <div className="ll-dash-progress-track" aria-hidden="true">
                <div
                  className="ll-dash-progress-fill"
                  style={{ width: `${collectedPercent}%` }}
                />
              </div>
              {unpaid.length === 0 ? (
                <p className="ll-cell-secondary">
                  {tx('Everyone has paid.', 'دفع جميع المستأجرين.')}
                </p>
              ) : (
                <>
                  <p>
                    {tx(
                      `${formatCurrencyCompact(outstanding)} still to collect from:`,
                      `بقي تحصيل ${formatCurrencyCompact(outstanding)} من:`
                    )}
                  </p>
                  <ul className="ll-dash-list">
                    {unpaid.slice(0, 5).map((item) => (
                      <li key={item.id}>
                        <div>
                          <div className="ll-cell-primary">
                            <bdi>{item.tenantName}</bdi>
                          </div>
                          <div className="ll-cell-secondary">
                            {formatPlace(item.buildingName, item.unitNumber, isRtl)}
                          </div>
                          <div className="ll-cell-secondary">
                            {tx('Due', 'الاستحقاق')} {formatPaymentDate(item.dueDate, isRtl)}
                          </div>
                        </div>
                        <div className="ll-dash-amount">
                          <strong>{formatCurrencyCompact(item.balance)}</strong>
                          <span className={`ll-ledger-badge is-${item.status}`}>
                            {getRentStatusLabel(item.status, isRtl)}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </>
          )}
        </section>

        <section className="ll-surface-card ll-dash-section" aria-labelledby="dash-units">
          <div className="ll-dash-panel-head">
            <h2 id="dash-units" className="ll-section-title">
              {tx('Your units', 'وحداتك')}
            </h2>
            <Link to="/landlord/units" className="ll-dash-link-btn">
              {tx('All units', 'كل الوحدات')}
            </Link>
          </div>
          {units.length === 0 ? (
            <p className="ll-cell-secondary">
              {tx('You have not added any units yet.', 'لم تضف أي وحدات بعد.')}
            </p>
          ) : (
            <>
              <div className="ll-unit-bar" aria-hidden="true">
                {unitCounts.map(({ status, count }) => (
                  <span key={status} className={`is-${status}`} style={{ flexGrow: count }} />
                ))}
              </div>
              <ul className="ll-unit-key">
                {unitCounts
                  .filter(({ count }) => count > 0)
                  .map(({ status, count }) => (
                    <li key={status}>
                      <span className={`ll-unit-dot is-${status}`} aria-hidden="true" />
                      <span>{getUnitStatusLabel(status, isRtl)}</span>
                      <strong>{count}</strong>
                    </li>
                  ))}
              </ul>
            </>
          )}

          <h3 className="ll-dash-subtitle">{tx('By building', 'حسب المبنى')}</h3>
          <ul className="ll-dash-list">
            {buildings.map((building) => {
              const rented = units.filter(
                (unit) =>
                  unit.buildingId === building.id &&
                  getUnitDisplayStatus(unit) === 'occupied'
              ).length;
              return (
                <li key={building.id}>
                  <div>
                    <Link
                      to={`/landlord/units?buildingId=${building.id}`}
                      className="ll-dash-link-btn"
                    >
                      <bdi>{building.name}</bdi>
                    </Link>
                    <div className="ll-cell-secondary">
                      <bdi>{building.city}</bdi>
                    </div>
                  </div>
                  <span>
                    {tx(
                      `${rented} of ${building.unitCount} rented`,
                      `${rented} من ${building.unitCount} مؤجرة`
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </>
  );
}
