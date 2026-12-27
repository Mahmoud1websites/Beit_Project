import { useState } from 'react';
import type { Lease } from '../../types/landlord';
import { getLeaseStateLabel, getLeaseStateTone } from '../../utils/leaseState';
import { formatLeaseDate } from '../../utils/leaseValidation';
import { formatPlace } from '../../utils/place';
import { formatCurrencyExact } from '../../utils/rentLedgerUtils';
import { ViewTabs } from './ViewTabs';

interface LeaseListCardProps {
  leases: Lease[];
  isRtl: boolean;
  onView: (lease: Lease) => void;
  onRenew: (lease: Lease) => void;
  onTerminate: (lease: Lease) => void;
}

type LeaseTab = 'active' | 'waiting' | 'history';

/** The landlord's leases: running ones, ones the tenant has not answered, and past ones. */
export function LeaseListCard({
  leases,
  isRtl,
  onView,
  onRenew,
  onTerminate,
}: LeaseListCardProps) {
  const [tab, setTab] = useState<LeaseTab>('active');

  // Split leases into current ones and history for the segmented tabs.
  const openLeases = leases.filter((l) => l.status === 'active');
  const activeLeases = openLeases.filter((l) => !l.awaitingTenant);
  const waitingLeases = openLeases.filter((l) => l.awaitingTenant);
  const historyLeases = leases.filter((l) => l.status !== 'active');
  const visibleLeases = {
    active: activeLeases,
    waiting: waitingLeases,
    history: historyLeases,
  }[tab];

  return (
    <section className="ll-surface-card ll-leases-list-card">
      <ViewTabs
        label={isRtl ? 'عرض العقود' : 'Leases view'}
        value={tab}
        onChange={setTab}
        tabs={[
          {
            id: 'active',
            label: isRtl ? 'السارية' : 'Active',
            count: activeLeases.length,
          },
          {
            id: 'waiting',
            label: isRtl ? 'بانتظار المستأجر' : 'Waiting for the tenant',
            count: waitingLeases.length,
          },
          {
            id: 'history',
            label: isRtl ? 'السابقة' : 'History',
            count: historyLeases.length,
          },
        ]}
      />

      {visibleLeases.length === 0 ? (
        <div className="ll-units-empty-table">
          {tab === 'active'
            ? isRtl
              ? 'لا توجد عقود سارية. اضغط «عقد جديد» لإنشاء أول عقد.'
              : 'No active leases yet. Choose "New lease" to create one.'
            : tab === 'waiting'
              ? isRtl
                ? 'لا توجد عقود بانتظار رد المستأجر.'
                : 'No leases are waiting for a tenant to answer.'
              : isRtl
                ? 'لا توجد عقود سابقة بعد.'
                : 'No past leases yet.'}
        </div>
      ) : (
        <div className="ll-table-wrap">
          <table className="ll-leases-table">
            <thead>
              <tr>
                <th>{isRtl ? 'المستأجر والوحدة' : 'Tenant and unit'}</th>
                <th>{isRtl ? 'المدة' : 'Dates'}</th>
                <th className="is-end">{isRtl ? 'الإيجار الشهري' : 'Monthly rent'}</th>
                <th>{isRtl ? 'الحالة' : 'Status'}</th>
                <th className="is-end">{isRtl ? 'الإجراءات' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody>
              {visibleLeases.map((lease) => (
                <tr key={lease.id}>
                  <td>
                    <div className="ll-cell-stack">
                      <span className="ll-cell-primary">
                        <bdi>
                          {lease.tenantName || (isRtl ? 'لا يوجد مستأجر' : 'No tenant')}
                        </bdi>
                      </span>
                      <span className="ll-cell-secondary">
                        {formatPlace(lease.buildingName, lease.unitNumber, isRtl)}
                      </span>
                    </div>
                  </td>
                  <td className="is-num" data-label={isRtl ? 'المدة' : 'Dates'}>
                    {isRtl
                      ? `من ${formatLeaseDate(lease.startDate, true)} إلى ${formatLeaseDate(lease.endDate, true)}`
                      : `${formatLeaseDate(lease.startDate, false)} to ${formatLeaseDate(lease.endDate, false)}`}
                  </td>
                  <td
                    className="is-end is-num"
                    data-label={isRtl ? 'الإيجار الشهري' : 'Monthly rent'}
                  >
                    {formatCurrencyExact(lease.monthlyRent)}
                  </td>
                  <td data-label={isRtl ? 'الحالة' : 'Status'}>
                    <span className={`ll-ledger-badge is-${getLeaseStateTone(lease)}`}>
                      {getLeaseStateLabel(lease, isRtl)}
                    </span>
                  </td>
                  <td className="is-end">
                    <div className="ll-lease-actions">
                      <button
                        type="button"
                        className="ll-lease-btn"
                        onClick={() => onView(lease)}
                      >
                        {isRtl ? 'عرض' : 'View'}
                      </button>
                      {lease.status === 'active' && (
                        <>
                          {!lease.awaitingTenant && (
                            <button
                              type="button"
                              className="ll-lease-btn"
                              onClick={() => onRenew(lease)}
                            >
                              {isRtl ? 'تجديد' : 'Renew'}
                            </button>
                          )}
                          <button
                            type="button"
                            className="ll-lease-btn is-danger"
                            onClick={() => onTerminate(lease)}
                          >
                            {lease.awaitingTenant
                              ? isRtl
                                ? 'سحب العقد'
                                : 'Withdraw lease'
                              : isRtl
                                ? 'إنهاء'
                                : 'End lease'}
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
