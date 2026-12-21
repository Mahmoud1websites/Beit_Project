import { CheckCircle2, Clock } from 'lucide-react';
import { useState } from 'react';
import type { Lease } from '../../types/landlord';
import {
  formatLeaseDate,
  formatRentDepositSummary,
} from '../../utils/leaseValidation';

interface LeaseListCardProps {
  leases: Lease[];
  loading: boolean;
  isRtl: boolean;
  onView: (lease: Lease) => void;
  onRenew: (lease: Lease) => void;
  onTerminate: (lease: Lease) => void;
}

type LeaseTab = 'active' | 'expired';

/**
 * Top card displaying Active and Expired/Terminated leases with
 * tenant acceptance status and View / Renew / Terminate actions.
 */
export function LeaseListCard({
  leases,
  loading,
  isRtl,
  onView,
  onRenew,
  onTerminate,
}: LeaseListCardProps) {
  const [tab, setTab] = useState<LeaseTab>('active');

  // Split leases into Active vs Expired/Terminated for the segmented tabs.
  const activeLeases = leases.filter((l) => l.status === 'active');
  const expiredLeases = leases.filter((l) => l.status !== 'active');
  const visibleLeases = tab === 'active' ? activeLeases : expiredLeases;

  return (
    <section className="ll-surface-card ll-leases-list-card">
      <div className="ll-leases-list-head">
        <h2 className="ll-section-title">
          {isRtl ? 'العقود النشطة والمنتهية' : 'Active & Expired Leases'}
        </h2>

        <div className="ll-seg-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'active'}
            className={`ll-seg-tab${tab === 'active' ? ' is-active' : ''}`}
            onClick={() => setTab('active')}
          >
            {isRtl
              ? `نشطة (${activeLeases.length})`
              : `Active (${activeLeases.length})`}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'expired'}
            className={`ll-seg-tab${tab === 'expired' ? ' is-active' : ''}`}
            onClick={() => setTab('expired')}
          >
            {isRtl
              ? `منتهية (${expiredLeases.length})`
              : `Expired (${expiredLeases.length})`}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="ll-units-empty-table">
          {isRtl ? 'جاري تحميل العقود...' : 'Loading leases...'}
        </div>
      ) : visibleLeases.length === 0 ? (
        <div className="ll-units-empty-table">
          {tab === 'active'
            ? isRtl
              ? 'لا توجد عقود نشطة حالياً. استخدم نموذج إنشاء عقد جديد أدناه.'
              : 'No active leases yet. Use the Create New Lease wizard below.'
            : isRtl
              ? 'لا توجد عقود منتهية أو ملغاة.'
              : 'No expired or terminated leases.'}
        </div>
      ) : (
        <div className="ll-table-wrap">
          <table className="ll-leases-table">
            <thead>
              <tr>
                <th>{isRtl ? 'الوحدة والمستأجر' : 'Unit & Tenant'}</th>
                <th>{isRtl ? 'المدة' : 'Term'}</th>
                <th className="is-end">
                  {isRtl ? 'الإيجار / التأمين' : 'Rent / Deposit'}
                </th>
                <th className="is-end">{isRtl ? 'الإجراءات' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody>
              {visibleLeases.map((lease) => (
                <tr key={lease.id}>
                  <td>
                    <div className="ll-lease-primary">
                      {lease.buildingName} ·{' '}
                      {isRtl
                        ? `وحدة ${lease.unitNumber}`
                        : `Unit ${lease.unitNumber}`}
                    </div>
                    <div className="ll-lease-subrow">
                      <span>{lease.tenantName}</span>
                      <span
                        className={`ll-sign-badge${
                          lease.tenantAccepted ? ' is-signed' : ''
                        }`}
                      >
                        {lease.tenantAccepted ? (
                          <CheckCircle2 size={12} strokeWidth={2} aria-hidden="true" />
                        ) : (
                          <Clock size={12} strokeWidth={2} aria-hidden="true" />
                        )}
                        <span>
                          {lease.tenantAccepted
                            ? isRtl
                              ? 'موقّع من المستأجر'
                              : 'Signed'
                            : isRtl
                              ? 'بانتظار توقيع المستأجر'
                              : 'Awaiting Signature'}
                        </span>
                      </span>
                    </div>
                  </td>
                  <td className="is-num">
                    {formatLeaseDate(lease.startDate, isRtl)} –{' '}
                    {formatLeaseDate(lease.endDate, isRtl)}
                  </td>
                  <td className="is-end is-num">
                    {formatRentDepositSummary(
                      lease.monthlyRent,
                      lease.deposit,
                      isRtl
                    )}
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
                      {lease.status === 'active' ? (
                        <>
                          <button
                            type="button"
                            className="ll-lease-btn"
                            onClick={() => onRenew(lease)}
                          >
                            {isRtl ? 'تجديد' : 'Renew'}
                          </button>
                          <button
                            type="button"
                            className="ll-lease-btn is-danger"
                            onClick={() => onTerminate(lease)}
                          >
                            {isRtl ? 'إنهاء' : 'Terminate'}
                          </button>
                        </>
                      ) : (
                        <span className="ll-status-pill is-under_maintenance">
                          {lease.status === 'terminated'
                            ? isRtl
                              ? 'منتهي مبكراً'
                              : 'Terminated'
                            : isRtl
                              ? 'منتهي'
                              : 'Expired'}
                        </span>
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
