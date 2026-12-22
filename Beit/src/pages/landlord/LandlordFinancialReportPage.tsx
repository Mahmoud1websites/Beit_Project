import {
  Building2,
  Download,
  FileCheck2,
  Percent,
  Printer,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { FinancialReportSkeleton } from '../../components/ui/LandlordSkeleton';
import { fetchFinancialReport } from '../../services/financialReportService';
import type {
  FinancialReportData,
  LandlordOutletContext,
  RentStatus,
} from '../../types/landlord';
import {
  exportFinancialReportCsv,
  formatPercent,
  formatShortMonthLabel,
} from '../../utils/financialReportUtils';
import {
  formatCurrencyCompact,
  formatCurrencyExact,
  getPaymentMethodLabel,
  getRentStatusLabel,
} from '../../utils/rentLedgerUtils';
import { getUnitStatusLabel } from '../../utils/unitValidation';

const RENT_STATUS_COLORS: Record<RentStatus, string> = {
  paid: '#0f3d3e',
  partial: '#7fb3b8',
  overdue: '#c6601f',
  pending: '#2e6f73',
};

const WINDOW_OPTIONS = [
  { value: 3, en: 'Last 3 Months', ar: 'آخر 3 أشهر' },
  { value: 6, en: 'Last 6 Months', ar: 'آخر 6 أشهر' },
  { value: 12, en: 'Last 12 Months', ar: 'آخر 12 شهراً' },
] as const;

/**
 * Landlord Financial Report (`/landlord/financial-report`):
 * interactive financial analytics dashboard with collection ratios, occupancy percentages,
 * Recharts monthly cash-flow & status charts, payment methods, and per-building performance.
 */
export function LandlordFinancialReportPage() {
  const { isRtl, searchQuery } = useOutletContext<LandlordOutletContext>();

  const [buildingId, setBuildingId] = useState<string>('all');
  const [months, setMonths] = useState<number>(6);
  const [report, setReport] = useState<FinancialReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reloadReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = await fetchFinancialReport({ buildingId, months });
      setReport(payload);
    } catch {
      setError(
        isRtl
          ? 'تعذر تحميل التقرير المالي من قاعدة البيانات.'
          : 'Unable to load financial report data from the database.'
      );
    } finally {
      setLoading(false);
    }
  }, [buildingId, isRtl, months]);

  useEffect(() => {
    let active = true;
    fetchFinancialReport({ buildingId, months })
      .then((payload) => {
        if (!active) return;
        setReport(payload);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError(
          isRtl
            ? 'تعذر تحميل التقرير المالي من قاعدة البيانات.'
            : 'Unable to load financial report data from the database.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [buildingId, isRtl, months]);

  const chartTrendData = useMemo(() => {
    if (!report) return [];
    return report.monthlyTrend.map((point) => ({
      ...point,
      label: formatShortMonthLabel(point.month, isRtl),
    }));
  }, [isRtl, report]);

  const nonZeroRentSlices = useMemo(() => {
    if (!report) return [];
    return report.rentStatusBreakdown.filter((s) => s.count > 0);
  }, [report]);

  const filteredBuildings = useMemo(() => {
    const rows = report?.buildingPerformance ?? [];
    const query = searchQuery.trim().toLowerCase();
    if (!query) return rows;
    return rows.filter(
      (b) =>
        b.buildingName.toLowerCase().includes(query) ||
        b.city.toLowerCase().includes(query)
    );
  }, [report, searchQuery]);

  const summary = report?.summary;
  const uncollectedRate = summary
    ? Number(Math.max(0, 100 - summary.overallCollectionRate).toFixed(1))
    : 0;
  const rentRollUtilization =
    summary && summary.potentialMonthlyRent > 0
      ? Number(
          (
            (summary.monthlyContractedRent / summary.potentialMonthlyRent) *
            100
          ).toFixed(1)
        )
      : 0;

  return (
    <div className="ll-ledger-page">
      <header className="ll-page-header">
        <div>
          <h1 className="ll-page-title">
            {isRtl ? 'التقرير المالي والتحليلات' : 'Financial Report'}
          </h1>
          <p className="ll-page-subtitle">
            {isRtl
              ? 'الإيرادات ونسب التحصيل ومعدلات الإشغال وأداء العقارات'
              : 'Portfolio revenue, collection percentages, occupancy ratios, and per-building performance'}
          </p>
        </div>

        <div className="ll-header-actions ll-fin-controls">
          <select
            aria-label={isRtl ? 'العقار' : 'Filter by building'}
            className="ll-select ll-select-compact"
            value={buildingId}
            onChange={(e) => {
              setLoading(true);
              setBuildingId(e.target.value);
            }}
            disabled={loading && !report}
          >
            <option value="all">
              {isRtl ? 'جميع المباني' : 'All Buildings'}
            </option>
            {(report?.buildings ?? []).map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          <select
            aria-label={isRtl ? 'الفترة الزمنية' : 'Reporting window'}
            className="ll-select ll-select-compact"
            value={months}
            onChange={(e) => {
              setLoading(true);
              setMonths(Number(e.target.value));
            }}
          >
            {WINDOW_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {isRtl ? opt.ar : opt.en}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="ll-btn-secondary"
            onClick={() => window.print()}
            disabled={loading || !report}
          >
            <Printer size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>{isRtl ? 'طباعة' : 'Print'}</span>
          </button>

          <button
            type="button"
            className="ll-btn-secondary"
            onClick={() => report && exportFinancialReportCsv(report)}
            disabled={loading || !report}
          >
            <Download size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>{isRtl ? 'تصدير CSV' : 'Export CSV'}</span>
          </button>
        </div>
      </header>

      {error ? (
        <div className="ll-alert-error ll-alert-row" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="ll-btn-secondary"
            onClick={() => void reloadReport()}
          >
            {isRtl ? 'إعادة المحاولة' : 'Retry'}
          </button>
        </div>
      ) : null}

      {loading || !report || !summary ? (
        <FinancialReportSkeleton />
      ) : (
        <>
          <section
            className="ll-dash-kpi-grid"
            aria-label={isRtl ? 'المؤشرات المالية الرئيسية' : 'Executive financial KPIs'}
          >
            <article className="ll-surface-card ll-dash-kpi-card">
              <div className="ll-dash-kpi-top">
                <span className="ll-dash-kpi-label">
                  {isRtl ? 'إجمالي المحصل' : 'Total Collected'}
                </span>
                <span className="ll-dash-kpi-icon" aria-hidden="true">
                  <Wallet size={18} strokeWidth={1.75} />
                </span>
              </div>
              <strong className="ll-dash-kpi-value">
                {formatCurrencyCompact(summary.totalCollected)}
              </strong>
              <div className="ll-dash-progress-track" aria-hidden="true">
                <div
                  className="ll-dash-progress-fill"
                  style={{ width: `${summary.overallCollectionRate}%` }}
                />
              </div>
              <span className="ll-dash-kpi-meta">
                {formatPercent(summary.overallCollectionRate)}{' '}
                {isRtl ? 'من إجمالي الفواتير' : 'collection rate'} (
                {formatCurrencyCompact(summary.totalBilled)})
              </span>
            </article>

            <article className="ll-surface-card ll-dash-kpi-card">
              <div className="ll-dash-kpi-top">
                <span className="ll-dash-kpi-label">
                  {isRtl ? 'المبالغ المستحقة المتبقية' : 'Outstanding Receivables'}
                </span>
                <span
                  className={`ll-dash-kpi-icon${
                    summary.totalOutstanding > 0 ? ' is-accent' : ''
                  }`}
                  aria-hidden="true"
                >
                  <Percent size={18} strokeWidth={1.75} />
                </span>
              </div>
              <strong
                className={`ll-dash-kpi-value${
                  summary.totalOutstanding > 0 ? ' is-accent' : ''
                }`}
              >
                {formatCurrencyCompact(summary.totalOutstanding)}
              </strong>
              <span className="ll-dash-kpi-meta">
                {formatPercent(uncollectedRate)}{' '}
                {isRtl
                  ? 'غير محصل (إيجار + صيانة)'
                  : 'uncollected across rent & maintenance'}
              </span>
            </article>

            <article className="ll-surface-card ll-dash-kpi-card">
              <div className="ll-dash-kpi-top">
                <span className="ll-dash-kpi-label">
                  {isRtl ? 'نسبة الإشغال والعائد' : 'Occupancy & Rent Roll'}
                </span>
                <span className="ll-dash-kpi-icon" aria-hidden="true">
                  <Building2 size={18} strokeWidth={1.75} />
                </span>
              </div>
              <strong className="ll-dash-kpi-value">
                {formatPercent(summary.occupancyRate)}
              </strong>
              <div className="ll-dash-progress-track" aria-hidden="true">
                <div
                  className="ll-dash-progress-fill"
                  style={{ width: `${summary.occupancyRate}%` }}
                />
              </div>
              <span className="ll-dash-kpi-meta">
                {summary.occupiedUnits}/{summary.totalUnits}{' '}
                {isRtl ? 'وحدات مؤجرة' : 'units'} ·{' '}
                {formatCurrencyCompact(summary.monthlyContractedRent)}/mo (
                {formatPercent(rentRollUtilization)}{' '}
                {isRtl ? 'من السعة' : 'capacity'})
              </span>
            </article>

            <article className="ll-surface-card ll-dash-kpi-card">
              <div className="ll-dash-kpi-top">
                <span className="ll-dash-kpi-label">
                  {isRtl ? 'التأمينات والعقود' : 'Deposits & Leases'}
                </span>
                <span className="ll-dash-kpi-icon" aria-hidden="true">
                  <ShieldCheck size={18} strokeWidth={1.75} />
                </span>
              </div>
              <strong className="ll-dash-kpi-value">
                {formatCurrencyCompact(summary.totalSecurityDeposits)}
              </strong>
              <span className="ll-dash-kpi-meta">
                {summary.activeLeasesCount}{' '}
                {isRtl ? 'عقود نشطة' : 'active leases'} ·{' '}
                {formatPercent(summary.leaseSignatureRate)}{' '}
                {isRtl ? 'موقّعة' : 'signed'}
              </span>
            </article>
          </section>

          <section className="ll-row-split">
            <div className="ll-surface-card ll-col-8 ll-dash-panel">
              <div className="ll-dash-panel-head">
                <div>
                  <h2 className="ll-section-title">
                    {isRtl
                      ? 'التدفق النقدي الشهري والتحصيل'
                      : 'Monthly Cash Flow & Billing'}
                  </h2>
                  <p className="ll-cell-secondary">
                    {isRtl
                      ? `مقارنة الإيجار المستحق والمحصل وتكاليف الصيانة خلال آخر ${report.monthsWindow} أشهر`
                      : `Rent billed vs. collected and maintenance charges over the last ${report.monthsWindow} months`}
                  </p>
                </div>
              </div>

              <div className="ll-fin-chart-wrap">
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart
                    data={chartTrendData}
                    margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(46, 111, 115, 0.16)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: '#2e6f73', fontSize: 12 }}
                      axisLine={{ stroke: 'rgba(46, 111, 115, 0.25)' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: '#2e6f73', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(val: number) => `$${val}`}
                    />
                    <Tooltip
                      formatter={(value) =>
                        formatCurrencyExact(Number(value ?? 0))
                      }
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderColor: 'rgba(46, 111, 115, 0.35)',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar
                      dataKey="rentBilled"
                      name={isRtl ? 'الإيجار المستحق' : 'Rent Billed'}
                      fill="#7fb3b8"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="rentCollected"
                      name={isRtl ? 'الإيجار المحصل' : 'Rent Collected'}
                      fill="#0f3d3e"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="maintenanceBilled"
                      name={isRtl ? 'فواتير الصيانة' : 'Maintenance Billed'}
                      fill="#c6601f"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="ll-surface-card ll-col-4 ll-dash-panel">
              <div className="ll-dash-panel-head">
                <div>
                  <h2 className="ll-section-title">
                    {isRtl ? 'توزيع حالات الإيجار' : 'Rent Status Breakdown'}
                  </h2>
                  <p className="ll-cell-secondary">
                    {isRtl
                      ? 'نسبة كل حالة من سجلات الإيجار'
                      : 'Share of monthly rent records by status'}
                  </p>
                </div>
              </div>

              {nonZeroRentSlices.length === 0 ? (
                <div className="ll-units-empty-table">
                  {isRtl
                    ? 'لا توجد سجلات إيجار في هذه الفترة.'
                    : 'No rent records in this reporting period.'}
                </div>
              ) : (
                <>
                  <div className="ll-fin-pie-wrap">
                    <ResponsiveContainer width="100%" height={180}>
                      <PieChart>
                        <Pie
                          data={nonZeroRentSlices}
                          dataKey="count"
                          nameKey="status"
                          innerRadius={48}
                          outerRadius={74}
                          paddingAngle={3}
                        >
                          {nonZeroRentSlices.map((slice) => (
                            <Cell
                              key={slice.status}
                              fill={RENT_STATUS_COLORS[slice.status]}
                            />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value, name) => [
                            `${value} ${isRtl ? 'سجل' : 'records'}`,
                            getRentStatusLabel(String(name) as RentStatus, isRtl),
                          ]}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <ul className="ll-fin-stat-list">
                    {report.rentStatusBreakdown.map((slice) => (
                      <li key={slice.status} className="ll-fin-stat-item">
                        <div className="ll-fin-stat-left">
                          <span
                            className="ll-fin-dot"
                            style={{
                              background: RENT_STATUS_COLORS[slice.status],
                            }}
                            aria-hidden="true"
                          />
                          <span>{getRentStatusLabel(slice.status, isRtl)}</span>
                          <span className="ll-cell-secondary">
                            ({slice.count})
                          </span>
                        </div>
                        <div className="ll-fin-stat-right">
                          <strong>{formatPercent(slice.percentage)}</strong>
                          <span className="ll-cell-secondary">
                            {formatCurrencyExact(slice.amountDue)}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </section>

          <section className="ll-row-split">
            <div className="ll-surface-card ll-col-6 ll-dash-panel">
              <div className="ll-dash-panel-head">
                <div>
                  <h2 className="ll-section-title">
                    {isRtl ? 'الإشغال والقدرة الإيجارية' : 'Occupancy & Rent Capacity'}
                  </h2>
                  <p className="ll-cell-secondary">
                    {isRtl
                      ? 'توزيع الوحدات والقيمة الإيجارية المحتملة لكل حالة'
                      : 'Unit distribution and potential monthly rent per status'}
                  </p>
                </div>
              </div>

              <div className="ll-fin-bars-list">
                {report.occupancyBreakdown.map((slice) => (
                  <div key={slice.status} className="ll-fin-bar-row">
                    <div className="ll-fin-bar-head">
                      <span className="ll-cell-primary">
                        {getUnitStatusLabel(slice.status, isRtl)} ({slice.count})
                      </span>
                      <span className="ll-fin-bar-meta">
                        <strong>{formatPercent(slice.percentage)}</strong> ·{' '}
                        {formatCurrencyExact(slice.potentialRent)}/mo
                      </span>
                    </div>
                    <div className="ll-dash-progress-track">
                      <div
                        className={`ll-dash-progress-fill${
                          slice.status === 'under_maintenance'
                            ? ' is-accent'
                            : slice.status === 'vacant'
                              ? ' is-aqua'
                              : ''
                        }`}
                        style={{ width: `${slice.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="ll-surface-card ll-col-6 ll-dash-panel">
              <div className="ll-dash-panel-head">
                <div>
                  <h2 className="ll-section-title">
                    {isRtl
                      ? 'طرق الدفع وكفاءة الصيانة'
                      : 'Payment Methods & Key Ratios'}
                  </h2>
                  <p className="ll-cell-secondary">
                    {isRtl
                      ? 'توزيع المدفوعات المسجلة ومؤشرات الالتزام'
                      : 'Recorded payment channel mix and operational ratios'}
                  </p>
                </div>
                <FileCheck2
                  size={18}
                  strokeWidth={1.75}
                  className="ll-profile-chev"
                  aria-hidden="true"
                />
              </div>

              <div className="ll-fin-ratios-grid">
                <div className="ll-fin-ratio-box">
                  <span className="ll-summary-label">
                    {isRtl ? 'تحصيل الإيجارات' : 'Rent Collection'}
                  </span>
                  <strong>{formatPercent(summary.rentCollectionRate)}</strong>
                  <span className="ll-cell-secondary">
                    {formatCurrencyCompact(summary.totalRentCollected)} /{' '}
                    {formatCurrencyCompact(summary.totalRentBilled)}
                  </span>
                </div>

                <div className="ll-fin-ratio-box">
                  <span className="ll-summary-label">
                    {isRtl ? 'استرداد الصيانة' : 'Maint. Recovery'}
                  </span>
                  <strong>
                    {formatPercent(summary.maintenanceRecoveryRate)}
                  </strong>
                  <span className="ll-cell-secondary">
                    {formatCurrencyCompact(summary.totalMaintenancePaid)} /{' '}
                    {formatCurrencyCompact(summary.totalMaintenanceBilled)}
                  </span>
                </div>

                <div className="ll-fin-ratio-box">
                  <span className="ll-summary-label">
                    {isRtl ? 'توقيع العقود' : 'Lease Acceptance'}
                  </span>
                  <strong>{formatPercent(summary.leaseSignatureRate)}</strong>
                  <span className="ll-cell-secondary">
                    {summary.signedLeasesCount}/{summary.activeLeasesCount}{' '}
                    {isRtl ? 'موقّع' : 'signed'}
                  </span>
                </div>
              </div>

              <div className="ll-fin-bars-list">
                {report.paymentMethods.map((pm) => (
                  <div key={pm.method} className="ll-fin-bar-row">
                    <div className="ll-fin-bar-head">
                      <span className="ll-cell-primary">
                        {getPaymentMethodLabel(pm.method, isRtl)} ({pm.count})
                      </span>
                      <span className="ll-fin-bar-meta">
                        <strong>{formatPercent(pm.percentage)}</strong> ·{' '}
                        {formatCurrencyExact(pm.amount)}
                      </span>
                    </div>
                    <div className="ll-dash-progress-track">
                      <div
                        className="ll-dash-progress-fill"
                        style={{ width: `${pm.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="ll-surface-card ll-ledger-table-card">
            <div className="ll-fin-table-head">
              <div>
                <h2 className="ll-section-title">
                  {isRtl ? 'الأداء المالي حسب المبنى' : 'Performance by Building'}
                </h2>
                <p className="ll-cell-secondary">
                  {isRtl
                    ? 'تفصيل الإشغال وعوائد الإيجار وتكاليف الصيانة لكل مبنى'
                    : 'Unit occupancy, monthly rent roll, rent collection rate, and maintenance totals per property'}
                </p>
              </div>
            </div>

            {filteredBuildings.length === 0 ? (
              <div className="ll-units-empty-table">
                {isRtl
                  ? 'لا توجد مبانٍ مطابقة لعرضها.'
                  : 'No buildings found for this filter.'}
              </div>
            ) : (
              <div className="ll-table-wrap">
                <table className="ll-ledger-table">
                  <thead>
                    <tr>
                      <th>{isRtl ? 'المبنى' : 'Building'}</th>
                      <th>{isRtl ? 'الإشغال' : 'Occupancy'}</th>
                      <th className="is-num">
                        {isRtl ? 'العائد الشهري' : 'Rent Roll'}
                      </th>
                      <th className="is-num">
                        {isRtl ? 'الإيجار المستحق' : 'Rent Billed'}
                      </th>
                      <th className="is-num">
                        {isRtl ? 'المحصل' : 'Collected'}
                      </th>
                      <th className="is-num">
                        {isRtl ? 'نسبة التحصيل' : 'Collection %'}
                      </th>
                      <th className="is-num">
                        {isRtl ? 'المتبقي' : 'Outstanding'}
                      </th>
                      <th className="is-num">
                        {isRtl ? 'الصيانة (مدفوع/إجمالي)' : 'Maint. Paid / Billed'}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBuildings.map((b) => (
                      <tr key={b.buildingId}>
                        <td>
                          <div className="ll-cell-stack">
                            <span className="ll-cell-primary">
                              {b.buildingName}
                            </span>
                            <span className="ll-cell-secondary">
                              {b.city} · {b.activeLeases}{' '}
                              {isRtl ? 'عقود نشطة' : 'active leases'}
                            </span>
                          </div>
                        </td>
                        <td>
                          <div className="ll-cell-stack">
                            <span className="ll-cell-primary">
                              {formatPercent(b.occupancyRate)} (
                              {b.occupiedUnits}/{b.totalUnits})
                            </span>
                            <div
                              className="ll-ledger-mini-bar"
                              aria-hidden="true"
                            >
                              <div
                                className="ll-ledger-mini-fill"
                                style={{ width: `${b.occupancyRate}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="is-num ll-ledger-money">
                          {formatCurrencyExact(b.monthlyRentRoll)}/mo
                        </td>
                        <td className="is-num ll-ledger-money">
                          {formatCurrencyExact(b.rentBilled)}
                        </td>
                        <td className="is-num ll-ledger-money">
                          {formatCurrencyExact(b.rentCollected)}
                        </td>
                        <td className="is-num">
                          <span
                            className={`ll-ledger-badge ${
                              b.collectionRate >= 80
                                ? 'is-paid'
                                : b.rentBilled > 0
                                  ? 'is-overdue'
                                  : 'is-pending'
                            }`}
                          >
                            {formatPercent(b.collectionRate)}
                          </span>
                        </td>
                        <td
                          className={`is-num ll-ledger-money ${
                            b.rentOutstanding > 0 ? 'll-ledger-balance is-overdue' : ''
                          }`}
                        >
                          {formatCurrencyExact(b.rentOutstanding)}
                        </td>
                        <td className="is-num ll-ledger-money">
                          {formatCurrencyExact(b.maintenanceCollected)} /{' '}
                          {formatCurrencyExact(b.maintenanceBilled)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
