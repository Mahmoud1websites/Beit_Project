import { Download, Printer } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { FinancialReportSkeleton } from '../../components/ui/LandlordSkeleton';
import { useLanguage } from '../../features/i18n/useLanguage';
import { fetchFinancialReport } from '../../services/financialReportService';
import type {
  FinancialReportData,
  LandlordOutletContext,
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

const WINDOW_OPTIONS = [
  { value: 3, en: 'Last 3 months', ar: 'آخر 3 أشهر' },
  { value: 6, en: 'Last 6 months', ar: 'آخر 6 أشهر' },
  { value: 12, en: 'Last 12 months', ar: 'آخر 12 شهراً' },
] as const;

/** Landlord financial report (`/landlord/financial-report`): rent and repair money over the last months. */
export function LandlordFinancialReportPage() {
  const { isRtl, searchQuery } = useOutletContext<LandlordOutletContext>();
  const { tx } = useLanguage();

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
          ? 'تعذّر تحميل التقرير المالي.'
          : 'The financial report could not be loaded.'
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
            ? 'تعذّر تحميل التقرير المالي.'
            : 'The financial report could not be loaded.'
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
  const columns = {
    rented: tx('Units rented', 'الوحدات المؤجرة'),
    due: tx('Rent due', 'الإيجار المستحق'),
    received: tx('Rent received', 'الإيجار المستلم'),
    owed: tx('Still owed', 'بقي للتحصيل'),
    repairs: tx('Repairs paid', 'المدفوع من الإصلاحات'),
  };

  return (
    <div className="ll-ledger-page">
      <header className="ll-page-header">
        <div>
          <h1 className="ll-page-title">{tx('Financial report', 'التقرير المالي')}</h1>
          <p className="ll-page-subtitle">
            {tx(
              'The money that came in, and what tenants still owe you.',
              'الأموال التي وصلتك وما بقي على المستأجرين.'
            )}
          </p>
        </div>

        <div className="ll-header-actions">
          <button
            type="button"
            className="ll-btn-secondary"
            onClick={() => window.print()}
            disabled={loading || !report}
          >
            <Printer size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>{tx('Print', 'طباعة')}</span>
          </button>
          <button
            type="button"
            className="ll-btn-secondary"
            onClick={() => report && exportFinancialReportCsv(report, isRtl)}
            disabled={loading || !report}
          >
            <Download size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>{tx('Download for Excel', 'تنزيل كملف Excel')}</span>
          </button>
        </div>
      </header>

      <div className="ll-toolbar-group">
        <select
          aria-label={tx('Building', 'المبنى')}
          className="ll-select ll-select-compact"
          value={buildingId}
          onChange={(e) => {
            setLoading(true);
            setBuildingId(e.target.value);
          }}
          disabled={loading && !report}
        >
          <option value="all">{tx('All buildings', 'كل المباني')}</option>
          {(report?.buildings ?? []).map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>

        <select
          aria-label={tx('Period', 'الفترة')}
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
      </div>

      {error ? (
        <div className="ll-alert-error ll-alert-row" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="ll-btn-secondary"
            onClick={() => void reloadReport()}
          >
            {tx('Try again', 'إعادة المحاولة')}
          </button>
        </div>
      ) : loading || !report || !summary ? (
        <FinancialReportSkeleton />
      ) : (
        <>
          <section
            className="ll-summary-strip ll-summary-4"
            aria-label={tx('Summary', 'الملخص')}
          >
            <article className="ll-surface-card ll-ledger-kpi-card">
              <span className="ll-ledger-kpi-label">{tx('Received', 'وصلك')}</span>
              <strong className="ll-ledger-kpi-value">
                {formatCurrencyCompact(summary.totalCollected)}
              </strong>
              <span className="ll-ledger-kpi-sub">
                {tx(
                  `of ${formatCurrencyCompact(summary.totalBilled)} for rent and repairs`,
                  `من ${formatCurrencyCompact(summary.totalBilled)} للإيجار والإصلاحات`
                )}
              </span>
            </article>

            <article className="ll-surface-card ll-ledger-kpi-card">
              <span className="ll-ledger-kpi-label">
                {tx('Still to collect', 'بقي للتحصيل')}
              </span>
              <strong
                className={`ll-ledger-kpi-value${summary.totalOutstanding > 0 ? ' is-outstanding' : ''}`}
              >
                {formatCurrencyCompact(summary.totalOutstanding)}
              </strong>
              <span className="ll-ledger-kpi-sub">
                {tx(
                  `${formatCurrencyCompact(summary.totalRentOutstanding)} rent, ${formatCurrencyCompact(summary.totalMaintenanceUnpaid)} repairs`,
                  `${formatCurrencyCompact(summary.totalRentOutstanding)} إيجار، ${formatCurrencyCompact(summary.totalMaintenanceUnpaid)} إصلاحات`
                )}
              </span>
            </article>

            <article className="ll-surface-card ll-ledger-kpi-card">
              <span className="ll-ledger-kpi-label">
                {tx('Units rented now', 'الوحدات المؤجرة الآن')}
              </span>
              <strong className="ll-ledger-kpi-value">
                {tx(
                  `${summary.occupiedUnits} of ${summary.totalUnits}`,
                  `${summary.occupiedUnits} من ${summary.totalUnits}`
                )}
              </strong>
              <span className="ll-ledger-kpi-sub">
                {tx(
                  `${formatCurrencyCompact(summary.monthlyContractedRent)} rent each month`,
                  `${formatCurrencyCompact(summary.monthlyContractedRent)} إيجار كل شهر`
                )}
              </span>
            </article>

            <article className="ll-surface-card ll-ledger-kpi-card">
              <span className="ll-ledger-kpi-label">
                {tx('Deposits', 'مبالغ التأمين')}
              </span>
              <strong className="ll-ledger-kpi-value">
                {formatCurrencyCompact(summary.totalSecurityDeposits)}
              </strong>
              <span className="ll-ledger-kpi-sub">
                {tx(
                  summary.activeLeasesCount === 1
                    ? 'from 1 active lease'
                    : `from ${summary.activeLeasesCount} active leases`,
                  `عقود سارية: ${summary.activeLeasesCount}`
                )}
              </span>
            </article>
          </section>

          <section className="ll-surface-card ll-dash-section">
            <h2 className="ll-section-title">
              {tx('Rent month by month', 'الإيجار شهراً بشهر')}
            </h2>
            <div className="ll-fin-chart-wrap" dir="ltr">
              <ResponsiveContainer width="100%" height={280}>
                <BarChart
                  data={chartTrendData}
                  margin={{ top: 10, right: 12, left: 12, bottom: 0 }}
                  barGap={2}
                >
                  <CartesianGrid stroke="rgba(46, 111, 115, 0.16)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    reversed={isRtl}
                    tick={{ fill: '#4a5f63', fontSize: 13 }}
                    axisLine={{ stroke: 'rgba(46, 111, 115, 0.25)' }}
                    tickLine={false}
                  />
                  <YAxis
                    orientation={isRtl ? 'right' : 'left'}
                    tick={{ fill: '#4a5f63', fontSize: 13 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(value: number) => formatCurrencyCompact(value)}
                  />
                  <Tooltip
                    formatter={(value) => formatCurrencyExact(Number(value ?? 0))}
                    cursor={{ fill: 'rgba(46, 111, 115, 0.08)' }}
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: 'rgba(46, 111, 115, 0.35)',
                      borderRadius: '8px',
                      fontSize: '13px',
                      direction: isRtl ? 'rtl' : 'ltr',
                    }}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: '13px' }}
                    formatter={(label: string) => (
                      <span className="ll-fin-legend">{label}</span>
                    )}
                  />
                  <Bar
                    dataKey="rentBilled"
                    name={tx('Rent due', 'الإيجار المستحق')}
                    fill="#7fb3b8"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={36}
                  />
                  <Bar
                    dataKey="rentCollected"
                    name={tx('Rent received', 'الإيجار المستلم')}
                    fill="#0f3d3e"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={36}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <div className="ll-dash-columns">
            <section className="ll-surface-card ll-dash-section">
              <h2 className="ll-section-title">{tx('Rent bills', 'فواتير الإيجار')}</h2>
              <ShareBars
                empty={tx(
                  'There are no rent bills in this period.',
                  'لا توجد فواتير إيجار في هذه الفترة.'
                )}
                rows={report.rentStatusBreakdown.map((slice) => ({
                  key: slice.status,
                  label: getRentStatusLabel(slice.status, isRtl),
                  count: slice.count,
                  amount: slice.amountDue,
                  percentage: slice.percentage,
                }))}
              />
            </section>

            <section className="ll-surface-card ll-dash-section">
              <h2 className="ll-section-title">
                {tx('How tenants paid', 'كيف دفع المستأجرون')}
              </h2>
              <ShareBars
                empty={tx(
                  'No payments were recorded in this period.',
                  'لم تُسجَّل أي دفعات في هذه الفترة.'
                )}
                rows={report.paymentMethods.map((method) => ({
                  key: method.method,
                  label: getPaymentMethodLabel(method.method, isRtl),
                  count: method.count,
                  amount: method.amount,
                  percentage: method.percentage,
                }))}
              />
            </section>
          </div>

          <section className="ll-surface-card ll-ledger-table-card">
            <div className="ll-fin-table-head">
              <h2 className="ll-section-title">{tx('By building', 'حسب المبنى')}</h2>
            </div>

            {filteredBuildings.length === 0 ? (
              <div className="ll-units-empty-table">
                {tx('No matching buildings.', 'لا توجد مبانٍ مطابقة.')}
              </div>
            ) : (
              <div className="ll-table-wrap">
                <table className="ll-ledger-table">
                  <thead>
                    <tr>
                      <th scope="col">{tx('Building', 'المبنى')}</th>
                      <th scope="col">{columns.rented}</th>
                      <th scope="col" className="is-num">
                        {columns.due}
                      </th>
                      <th scope="col" className="is-num">
                        {columns.received}
                      </th>
                      <th scope="col" className="is-num">
                        {columns.owed}
                      </th>
                      <th scope="col" className="is-num">
                        {columns.repairs}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBuildings.map((b) => (
                      <tr key={b.buildingId}>
                        <td>
                          <div className="ll-cell-stack">
                            <bdi className="ll-cell-primary">{b.buildingName}</bdi>
                            <bdi className="ll-cell-secondary">{b.city}</bdi>
                          </div>
                        </td>
                        <td data-label={columns.rented}>
                          {tx(
                            `${b.occupiedUnits} of ${b.totalUnits}`,
                            `${b.occupiedUnits} من ${b.totalUnits}`
                          )}
                        </td>
                        <td data-label={columns.due} className="is-num ll-ledger-money">
                          {formatCurrencyExact(b.rentBilled)}
                        </td>
                        <td data-label={columns.received} className="is-num ll-ledger-money">
                          {formatCurrencyExact(b.rentCollected)}
                        </td>
                        <td
                          data-label={columns.owed}
                          className={`is-num ll-ledger-money${
                            b.rentOutstanding > 0 ? ' ll-ledger-balance is-overdue' : ''
                          }`}
                        >
                          {formatCurrencyExact(b.rentOutstanding)}
                        </td>
                        <td data-label={columns.repairs} className="is-num ll-ledger-money">
                          {tx(
                            `${formatCurrencyExact(b.maintenanceCollected)} of ${formatCurrencyExact(b.maintenanceBilled)}`,
                            `${formatCurrencyExact(b.maintenanceCollected)} من ${formatCurrencyExact(b.maintenanceBilled)}`
                          )}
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

interface ShareRow {
  key: string;
  label: string;
  count: number;
  amount: number;
  percentage: number;
}

/** One labelled bar per row that has records, showing its amount and share. */
function ShareBars({ rows, empty }: { rows: ShareRow[]; empty: string }) {
  const shown = rows.filter((row) => row.count > 0);
  if (shown.length === 0) return <p className="ll-cell-secondary">{empty}</p>;

  return (
    <ul className="ll-fin-bars-list">
      {shown.map((row) => (
        <li key={row.key} className="ll-fin-bar-row">
          <div className="ll-fin-bar-head">
            <span className="ll-cell-primary">
              {row.label} ({row.count})
            </span>
            <span className="ll-fin-bar-meta">
              <strong>{formatCurrencyExact(row.amount)}</strong>{' '}
              {formatPercent(row.percentage)}
            </span>
          </div>
          <div className="ll-dash-progress-track" aria-hidden="true">
            <div className="ll-dash-progress-fill" style={{ width: `${row.percentage}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
