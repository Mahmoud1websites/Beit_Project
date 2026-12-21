import {
  ArrowRight,
  Building2,
  DoorOpen,
  FileText,
  Plus,
  Wallet,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { DashboardSkeleton } from '../../components/ui/LandlordSkeleton';
import { fetchLandlordBuildings } from '../../services/buildingService';
import { fetchLandlordLeases } from '../../services/leaseService';
import { fetchRentLedger } from '../../services/rentLedgerService';
import { fetchLandlordUnits } from '../../services/unitService';
import type {
  Building,
  LandlordOutletContext,
  Lease,
  RentLedgerData,
  Unit,
} from '../../types/landlord';
import { formatLeaseDate } from '../../utils/leaseValidation';
import {
  formatCurrencyCompact,
  formatCurrencyExact,
  formatLedgerMonthLabel,
  getRentStatusLabel,
} from '../../utils/rentLedgerUtils';

interface DashboardSnapshot {
  buildings: Building[];
  units: Unit[];
  leases: Lease[];
  ledger: RentLedgerData;
}

/**
 * Landlord Dashboard (`/landlord`):
 * aggregates owned buildings, units occupancy, active leases, and monthly rent
 * collection from Supabase with full skeleton loading and one-click shortcuts.
 */
export function LandlordDashboardPage() {
  const { isRtl, searchQuery } = useOutletContext<LandlordOutletContext>();
  const navigate = useNavigate();

  const [snapshot, setSnapshot] = useState<DashboardSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSnapshot = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [buildings, units, leases, ledger] = await Promise.all([
        fetchLandlordBuildings(),
        fetchLandlordUnits(),
        fetchLandlordLeases(),
        fetchRentLedger(),
      ]);
      setSnapshot({ buildings, units, leases, ledger });
    } catch {
      setError(
        isRtl
          ? 'تعذر تحميل ملخص لوحة التحكم من قاعدة البيانات.'
          : 'Unable to load dashboard overview from the database.'
      );
    } finally {
      setLoading(false);
    }
  }, [isRtl]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchLandlordBuildings(),
      fetchLandlordUnits(),
      fetchLandlordLeases(),
      fetchRentLedger(),
    ])
      .then(([buildings, units, leases, ledger]) => {
        if (!active) return;
        setSnapshot({ buildings, units, leases, ledger });
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError(
          isRtl
            ? 'تعذر تحميل ملخص لوحة التحكم من قاعدة البيانات.'
            : 'Unable to load dashboard overview from the database.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isRtl]);

  const metrics = useMemo(() => {
    if (!snapshot) return null;
    const totalBuildings = snapshot.buildings.length;
    const totalUnits = snapshot.units.length;
    const occupiedUnits = snapshot.units.filter(
      (u) => u.status === 'occupied'
    ).length;
    const vacantUnits = snapshot.units.filter(
      (u) => u.status === 'vacant'
    ).length;
    const occupancyRate =
      totalUnits > 0 ? Math.round((occupiedUnits / totalUnits) * 100) : 0;

    const activeLeases = snapshot.leases.filter((l) => l.status === 'active');
    const pendingSignatures = activeLeases.filter(
      (l) => !l.tenantAccepted
    ).length;

    const { totalDue, collected, outstanding } = snapshot.ledger.summary;
    const collectionRate =
      totalDue > 0 ? Math.round((collected / totalDue) * 100) : 0;

    const query = searchQuery.trim().toLowerCase();
    const recentRentItems = snapshot.ledger.items
      .filter((item) =>
        !query
          ? true
          : item.tenantName.toLowerCase().includes(query) ||
            item.buildingName.toLowerCase().includes(query) ||
            item.unitNumber.toLowerCase().includes(query)
      )
      .slice(0, 5);

    const attentionLeases = activeLeases
      .filter((lease) =>
        !query
          ? true
          : lease.tenantName.toLowerCase().includes(query) ||
            lease.buildingName.toLowerCase().includes(query) ||
            lease.unitNumber.toLowerCase().includes(query)
      )
      .slice(0, 4);

    return {
      totalBuildings,
      totalUnits,
      occupiedUnits,
      vacantUnits,
      occupancyRate,
      activeLeaseCount: activeLeases.length,
      pendingSignatures,
      totalDue,
      collected,
      outstanding,
      collectionRate,
      monthLabel: formatLedgerMonthLabel(snapshot.ledger.month, isRtl),
      recentRentItems,
      attentionLeases,
    };
  }, [isRtl, searchQuery, snapshot]);

  return (
    <>
      <section className="ll-page-header">
        <div>
          <h1 className="ll-page-title">
            {isRtl ? 'نظرة عامة على المحفظة' : 'Portfolio Overview'}
          </h1>
          <p className="ll-page-subtitle">
            {isRtl
              ? 'ملخص فوري للمباني والوحدات والعقود وتحصيل الإيجارات'
              : 'Live snapshot of your buildings, occupancy, leases, and monthly rent collection'}
          </p>
        </div>

        <div className="ll-header-actions">
          <button
            type="button"
            className="ll-btn-secondary"
            onClick={() => navigate('/landlord/rent-ledger')}
          >
            <Wallet size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>{isRtl ? 'سجل الإيجارات' : 'Open Rent Ledger'}</span>
          </button>
          <button
            type="button"
            className="ll-btn-primary"
            onClick={() => navigate('/landlord/leases')}
          >
            <Plus size={18} strokeWidth={2} aria-hidden="true" />
            <span>{isRtl ? 'عقد جديد' : 'Create Lease'}</span>
          </button>
        </div>
      </section>

      {error && (
        <div className="ll-alert-error ll-alert-row" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="ll-btn-secondary"
            onClick={() => void loadSnapshot()}
          >
            {isRtl ? 'إعادة المحاولة' : 'Retry'}
          </button>
        </div>
      )}

      {loading || !metrics ? (
        <DashboardSkeleton />
      ) : (
        <>
          <section className="ll-dash-kpi-grid" aria-label={isRtl ? 'المؤشرات الرئيسية' : 'Key metrics'}>
            <article className="ll-surface-card ll-dash-kpi-card">
              <div className="ll-dash-kpi-top">
                <span className="ll-dash-kpi-label">
                  {isRtl ? 'المباني والوحدات' : 'Buildings & Units'}
                </span>
                <span className="ll-dash-kpi-icon" aria-hidden="true">
                  <Building2 size={18} strokeWidth={1.75} />
                </span>
              </div>
              <strong className="ll-dash-kpi-value">
                {metrics.totalBuildings} / {metrics.totalUnits}
              </strong>
              <span className="ll-dash-kpi-meta">
                {isRtl
                  ? `${metrics.occupiedUnits} مؤجرة · ${metrics.vacantUnits} شاغرة`
                  : `${metrics.occupiedUnits} occupied · ${metrics.vacantUnits} vacant`}
              </span>
            </article>

            <article className="ll-surface-card ll-dash-kpi-card">
              <div className="ll-dash-kpi-top">
                <span className="ll-dash-kpi-label">
                  {isRtl ? 'نسبة الإشغال' : 'Occupancy Rate'}
                </span>
                <span className="ll-dash-kpi-icon" aria-hidden="true">
                  <DoorOpen size={18} strokeWidth={1.75} />
                </span>
              </div>
              <strong className="ll-dash-kpi-value">
                {metrics.occupancyRate}%
              </strong>
              <div className="ll-dash-progress-track" aria-hidden="true">
                <div
                  className="ll-dash-progress-fill"
                  style={{ width: `${metrics.occupancyRate}%` }}
                />
              </div>
            </article>

            <article className="ll-surface-card ll-dash-kpi-card">
              <div className="ll-dash-kpi-top">
                <span className="ll-dash-kpi-label">
                  {isRtl ? 'العقود النشطة' : 'Active Leases'}
                </span>
                <span className="ll-dash-kpi-icon" aria-hidden="true">
                  <FileText size={18} strokeWidth={1.75} />
                </span>
              </div>
              <strong className="ll-dash-kpi-value">
                {metrics.activeLeaseCount}
              </strong>
              <span className="ll-dash-kpi-meta">
                {metrics.pendingSignatures > 0
                  ? isRtl
                    ? `${metrics.pendingSignatures} بانتظار توقيع المستأجر`
                    : `${metrics.pendingSignatures} awaiting tenant signature`
                  : isRtl
                    ? 'جميع العقود النشطة موقّعة'
                    : 'All active leases signed'}
              </span>
            </article>

            <article className="ll-surface-card ll-dash-kpi-card">
              <div className="ll-dash-kpi-top">
                <span className="ll-dash-kpi-label">
                  {isRtl
                    ? `تحصيل ${metrics.monthLabel}`
                    : `${metrics.monthLabel} Collected`}
                </span>
                <span
                  className={`ll-dash-kpi-icon${
                    metrics.outstanding > 0 ? ' is-accent' : ''
                  }`}
                  aria-hidden="true"
                >
                  <Wallet size={18} strokeWidth={1.75} />
                </span>
              </div>
              <strong
                className={`ll-dash-kpi-value${
                  metrics.outstanding > 0 ? ' is-accent' : ''
                }`}
              >
                {formatCurrencyCompact(metrics.collected)}
              </strong>
              <span className="ll-dash-kpi-meta">
                {isRtl
                  ? `المتبقي ${formatCurrencyCompact(metrics.outstanding)} (${metrics.collectionRate}%)`
                  : `${formatCurrencyCompact(metrics.outstanding)} outstanding (${metrics.collectionRate}%)`}
              </span>
            </article>
          </section>

          <section className="ll-row-split">
            <div className="ll-surface-card ll-col-8 ll-dash-panel">
              <div className="ll-dash-panel-head">
                <h2 className="ll-section-title">
                  {isRtl
                    ? `سجل الإيجارات — ${metrics.monthLabel}`
                    : `Rent Status — ${metrics.monthLabel}`}
                </h2>
                <button
                  type="button"
                  className="ll-dash-link-btn"
                  onClick={() => navigate('/landlord/rent-ledger')}
                >
                  <span>{isRtl ? 'عرض الكل' : 'View all'}</span>
                  <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
                </button>
              </div>

              {metrics.recentRentItems.length === 0 ? (
                <div className="ll-units-empty-table">
                  {isRtl
                    ? 'لا توجد سجلات إيجار لهذا الشهر بعد.'
                    : 'No monthly rent records generated yet.'}
                </div>
              ) : (
                <ul className="ll-dash-list">
                  {metrics.recentRentItems.map((item) => (
                    <li key={item.id} className="ll-dash-list-item">
                      <div>
                        <div className="ll-dash-list-title">
                          {item.tenantName}
                        </div>
                        <div className="ll-dash-list-sub">
                          {item.buildingName} · {item.unitNumber} ·{' '}
                          {isRtl ? 'المستحق' : 'Due'}{' '}
                          {formatCurrencyExact(item.amountDue)}
                        </div>
                      </div>
                      <span className={`ll-ledger-badge is-${item.status}`}>
                        {getRentStatusLabel(item.status, isRtl)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="ll-surface-card ll-col-4 ll-dash-panel">
              <div className="ll-dash-panel-head">
                <h2 className="ll-section-title">
                  {isRtl ? 'إجراءات سريعة' : 'Quick Actions'}
                </h2>
              </div>

              <div className="ll-dash-quick-grid">
                <button
                  type="button"
                  className="ll-dash-quick-btn"
                  onClick={() => navigate('/landlord/buildings')}
                >
                  <Building2 size={17} strokeWidth={1.75} aria-hidden="true" />
                  <span>{isRtl ? 'إدارة المباني' : 'Manage Buildings'}</span>
                </button>
                <button
                  type="button"
                  className="ll-dash-quick-btn"
                  onClick={() => navigate('/landlord/units')}
                >
                  <DoorOpen size={17} strokeWidth={1.75} aria-hidden="true" />
                  <span>{isRtl ? 'إدارة الوحدات' : 'Manage Units'}</span>
                </button>
                <button
                  type="button"
                  className="ll-dash-quick-btn"
                  onClick={() => navigate('/landlord/leases')}
                >
                  <FileText size={17} strokeWidth={1.75} aria-hidden="true" />
                  <span>{isRtl ? 'إنشاء عقد إيجار' : 'New Lease'}</span>
                </button>
                <button
                  type="button"
                  className="ll-dash-quick-btn"
                  onClick={() => navigate('/landlord/rent-ledger')}
                >
                  <Wallet size={17} strokeWidth={1.75} aria-hidden="true" />
                  <span>{isRtl ? 'تسجيل دفعة' : 'Record Rent'}</span>
                </button>
              </div>

              <div className="ll-dash-panel-head" style={{ marginTop: 4 }}>
                <h3 className="ll-lease-history-title">
                  {isRtl ? 'العقود النشطة' : 'Active Leases'}
                </h3>
                <button
                  type="button"
                  className="ll-dash-link-btn"
                  onClick={() => navigate('/landlord/leases')}
                >
                  <span>{isRtl ? 'إدارة' : 'Manage'}</span>
                </button>
              </div>

              {metrics.attentionLeases.length === 0 ? (
                <p className="ll-lease-history-empty">
                  {isRtl ? 'لا توجد عقود نشطة حالياً.' : 'No active leases yet.'}
                </p>
              ) : (
                <ul className="ll-dash-list">
                  {metrics.attentionLeases.map((lease) => (
                    <li key={lease.id} className="ll-dash-list-item">
                      <div>
                        <div className="ll-dash-list-title">
                          {lease.buildingName} · {lease.unitNumber}
                        </div>
                        <div className="ll-dash-list-sub">
                          {lease.tenantName} ·{' '}
                          {isRtl ? 'ينتهي' : 'Ends'}{' '}
                          {formatLeaseDate(lease.endDate, isRtl)}
                        </div>
                      </div>
                      <span
                        className={`ll-sign-badge${
                          lease.tenantAccepted ? ' is-signed' : ''
                        }`}
                      >
                        {lease.tenantAccepted
                          ? isRtl
                            ? 'موقّع'
                            : 'Signed'
                          : isRtl
                            ? 'بانتظار التوقيع'
                            : 'Pending'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </>
      )}
    </>
  );
}
