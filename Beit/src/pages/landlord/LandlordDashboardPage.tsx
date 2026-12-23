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
import { RentalRequestsCard } from '../../components/ui/RentalRequestsCard';
import { fetchLandlordBuildings } from '../../services/buildingService';
import {
  approveLandlordRentalRequest,
  fetchLandlordLeases,
  fetchLandlordRentalRequests,
  rejectLandlordRentalRequest,
} from '../../services/leaseService';
import { fetchRentLedger } from '../../services/rentLedgerService';
import { fetchLandlordUnits } from '../../services/unitService';
import type {
  Building,
  LandlordOutletContext,
  Lease,
  RentalRequest,
  RentLedgerData,
  Unit,
} from '../../types/landlord';
import { formatLeaseDate } from '../../utils/leaseValidation';
import {
  formatCurrencyCompact,
  formatCurrencyExact,
  formatLedgerMonthLabel,
  formatPaymentDate,
  getRentStatusLabel,
} from '../../utils/rentLedgerUtils';

interface DashboardSnapshot {
  buildings: Building[];
  units: Unit[];
  leases: Lease[];
  ledger: RentLedgerData;
  rentalRequests: RentalRequest[];
}

/**
 * Landlord Dashboard (`/landlord`):
 * interactive portfolio overview with clickable KPI cards, per-building unit occupancy,
 * monthly rent ledger status, active lease tracking, and quick action links.
 */
export function LandlordDashboardPage() {
  const { isRtl, searchQuery } = useOutletContext<LandlordOutletContext>();
  const navigate = useNavigate();

  const [snapshot, setSnapshot] = useState<DashboardSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSnapshot = useCallback(async (): Promise<DashboardSnapshot> => {
    const [buildings, units, leases, ledger] = await Promise.all([
      fetchLandlordBuildings(),
      fetchLandlordUnits(),
      fetchLandlordLeases(),
      fetchRentLedger(),
    ]);
    return { buildings, units, leases, ledger };
  }, []);

  const loadSnapshot = useCallback(async () => {
    try {
      setSnapshot(await fetchSnapshot());
      setError(null);
      const [buildings, units, leases, ledger, rentalRequests] =
        await Promise.all([
          fetchLandlordBuildings(),
          fetchLandlordUnits(),
          fetchLandlordLeases(),
          fetchRentLedger(),
          fetchLandlordRentalRequests(),
        ]);
      setSnapshot({ buildings, units, leases, ledger, rentalRequests });
    } catch {
      setError(
        isRtl
          ? 'تعذر تحميل ملخص لوحة التحكم من قاعدة البيانات.'
          : 'Unable to load dashboard overview from the database.'
      );
    } finally {
      setLoading(false);
    }
  }, [fetchSnapshot, isRtl]);

  useEffect(() => {
    let active = true;
    fetchSnapshot()
      .then((data) => {
        if (!active) return;
        setSnapshot(data);
    Promise.all([
      fetchLandlordBuildings(),
      fetchLandlordUnits(),
      fetchLandlordLeases(),
      fetchRentLedger(),
      fetchLandlordRentalRequests(),
    ])
      .then(([buildings, units, leases, ledger, rentalRequests]) => {
        if (!active) return;
        setSnapshot({ buildings, units, leases, ledger, rentalRequests });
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
  }, [fetchSnapshot, isRtl]);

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

    const buildingSummaries = snapshot.buildings
      .filter((b) =>
        !query
          ? true
          : b.name.toLowerCase().includes(query) ||
            b.city.toLowerCase().includes(query)
      )
      .map((building) => {
        const buildingUnits = snapshot.units.filter(
          (u) => u.buildingId === building.id
        );
        const occupied = buildingUnits.filter(
          (u) => u.status === 'occupied'
        ).length;
        return {
          ...building,
          occupiedCount: occupied,
          vacantCount: buildingUnits.filter((u) => u.status === 'vacant')
            .length,
        };
      });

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

    const pendingRequests = snapshot.rentalRequests.filter(
      (req) => req.status === 'pending'
    );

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
      buildingSummaries,
      recentRentItems,
      attentionLeases,
      pendingRequests,
    };
  }, [isRtl, searchQuery, snapshot]);

  const handleApproveDashboardRequest = async (req: RentalRequest) => {
    await approveLandlordRentalRequest(req.id);
    await loadSnapshot();
  };

  const handleRejectDashboardRequest = async (req: RentalRequest) => {
    await rejectLandlordRentalRequest(req.id);
    await loadSnapshot();
  };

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
              : 'Clear overview of your buildings, unit occupancy, active leases, and rent collection'}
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
            onClick={() => {
              setLoading(true);
              setError(null);
              void loadSnapshot();
            }}
          >
            {isRtl ? 'إعادة المحاولة' : 'Retry'}
          </button>
        </div>
      )}

      {loading || !metrics ? (
        <DashboardSkeleton />
      ) : (
        <>
          <section
            className="ll-dash-kpi-grid"
            aria-label={isRtl ? 'المؤشرات الرئيسية' : 'Key metrics'}
          >
            <button
              type="button"
              className="ll-surface-card ll-dash-kpi-card ll-dash-kpi-btn"
              onClick={() => navigate('/landlord/buildings')}
            >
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
            </button>

            <button
              type="button"
              className="ll-surface-card ll-dash-kpi-card ll-dash-kpi-btn"
              onClick={() => navigate('/landlord/units')}
            >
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
            </button>

            <button
              type="button"
              className="ll-surface-card ll-dash-kpi-card ll-dash-kpi-btn"
              onClick={() => navigate('/landlord/leases')}
            >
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
            </button>

            <button
              type="button"
              className="ll-surface-card ll-dash-kpi-card ll-dash-kpi-btn"
              onClick={() => navigate('/landlord/rent-ledger')}
            >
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
            </button>
          </section>

          {metrics.pendingRequests.length > 0 && (
            <RentalRequestsCard
              requests={metrics.pendingRequests}
              isRtl={isRtl}
              onApproveAndRent={handleApproveDashboardRequest}
              onReject={handleRejectDashboardRequest}
            />
          )}

          <section className="ll-row-split">
            <div className="ll-surface-card ll-col-8 ll-dash-panel">
              <div className="ll-dash-panel-head">
                <h2 className="ll-section-title">
                  {isRtl ? 'المباني وحالة الوحدات' : 'Properties & Unit Status'}
                </h2>
                <button
                  type="button"
                  className="ll-dash-link-btn"
                  onClick={() => navigate('/landlord/buildings')}
                >
                  <span>{isRtl ? 'إدارة المباني' : 'Manage Buildings'}</span>
                  <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
                </button>
              </div>

              {metrics.buildingSummaries.length === 0 ? (
                <div className="ll-units-empty-table">
                  {isRtl
                    ? 'لم تتم إضافة أي مبانٍ بعد.'
                    : 'No buildings added yet.'}
                </div>
              ) : (
                <ul className="ll-dash-list">
                  {metrics.buildingSummaries.map((b) => (
                    <li key={b.id} className="ll-dash-list-item">
                      <div>
                        <div className="ll-dash-list-title">{b.name}</div>
                        <div className="ll-dash-list-sub">
                          {b.address}, {b.city} ·{' '}
                          {b.floors !== null
                            ? isRtl
                              ? `${b.floors} طوابق`
                              : `${b.floors} floors`
                            : '—'}
                        </div>
                      </div>
                      <div className="ll-ledger-actions-group">
                        <span className="ll-type-badge">
                          {isRtl
                            ? `${b.occupiedCount}/${b.unitCount} مؤجرة`
                            : `${b.occupiedCount}/${b.unitCount} occupied`}
                        </span>
                        <button
                          type="button"
                          className="ll-lease-btn"
                          onClick={() =>
                            navigate(`/landlord/units?buildingId=${b.id}`)
                          }
                        >
                          {isRtl ? 'الوحدات' : 'Units'}
                        </button>
                      </div>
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
                  <span>{isRtl ? 'إدارة المباني' : 'Buildings'}</span>
                </button>
                <button
                  type="button"
                  className="ll-dash-quick-btn"
                  onClick={() => navigate('/landlord/units')}
                >
                  <DoorOpen size={17} strokeWidth={1.75} aria-hidden="true" />
                  <span>{isRtl ? 'إدارة الوحدات' : 'Units'}</span>
                </button>
                <button
                  type="button"
                  className="ll-dash-quick-btn"
                  onClick={() => navigate('/landlord/leases')}
                >
                  <FileText size={17} strokeWidth={1.75} aria-hidden="true" />
                  <span>{isRtl ? 'إنشاء عقد' : 'New Lease'}</span>
                </button>
                <button
                  type="button"
                  className="ll-dash-quick-btn"
                  onClick={() => navigate('/landlord/rent-ledger')}
                >
                  <Wallet size={17} strokeWidth={1.75} aria-hidden="true" />
                  <span>{isRtl ? 'تسجيل دفعة' : 'Rent Ledger'}</span>
                </button>
              </div>
            </div>
          </section>

          <section className="ll-row-split">
            <div className="ll-surface-card ll-col-6 ll-dash-panel">
              <div className="ll-dash-panel-head">
                <h2 className="ll-section-title">
                  {isRtl
                    ? `سجل الإيجارات — ${metrics.monthLabel}`
                    : `Rent Ledger — ${metrics.monthLabel}`}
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
                          {item.buildingName} ·{' '}
                          {isRtl
                            ? `وحدة ${item.unitNumber}`
                            : `Unit ${item.unitNumber}`}{' '}
                          · {isRtl ? 'الاستحقاق' : 'Due'}{' '}
                          {formatPaymentDate(item.dueDate, isRtl)} ·{' '}
                          {formatCurrencyExact(item.amountPaid)} /{' '}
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

            <div className="ll-surface-card ll-col-6 ll-dash-panel">
              <div className="ll-dash-panel-head">
                <h2 className="ll-section-title">
                  {isRtl ? 'العقود النشطة' : 'Active Leases'}
                </h2>
                <button
                  type="button"
                  className="ll-dash-link-btn"
                  onClick={() => navigate('/landlord/leases')}
                >
                  <span>{isRtl ? 'إدارة العقود' : 'Manage'}</span>
                  <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
                </button>
              </div>

              {metrics.attentionLeases.length === 0 ? (
                <div className="ll-units-empty-table">
                  {isRtl ? 'لا توجد عقود نشطة حالياً.' : 'No active leases yet.'}
                </div>
              ) : (
                <ul className="ll-dash-list">
                  {metrics.attentionLeases.map((lease) => (
                    <li key={lease.id} className="ll-dash-list-item">
                      <div>
                        <div className="ll-dash-list-title">
                          {lease.buildingName} ·{' '}
                          {isRtl
                            ? `وحدة ${lease.unitNumber}`
                            : `Unit ${lease.unitNumber}`}
                        </div>
                        <div className="ll-dash-list-sub">
                          {lease.tenantName} ·{' '}
                          {formatCurrencyExact(lease.monthlyRent)}/mo ·{' '}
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
