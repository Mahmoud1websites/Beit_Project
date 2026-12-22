import { Download } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { RentLedgerSkeleton } from '../../components/ui/LandlordSkeleton';
import { RecordPaymentModal } from '../../components/ui/RecordPaymentModal';
import { RentReceiptModal } from '../../components/ui/RentReceiptModal';
import {
  fetchRentLedger,
  recordRentPayment,
} from '../../services/rentLedgerService';
import type {
  LandlordOutletContext,
  PaymentMethod,
  RentLedgerData,
  RentLedgerItem,
  RentStatus,
} from '../../types/landlord';
import {
  exportRentLedgerCsv,
  formatCurrencyCompact,
  formatCurrencyExact,
  formatLedgerMonthLabel,
  formatPaymentDate,
  getRentStatusLabel,
} from '../../utils/rentLedgerUtils';

/** Returns the current local billing month formatted as `YYYY-MM`. */
function getCurrentYearMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * Landlord Rent Ledger & Receipts workspace (`/landlord/rent-ledger`):
 * displays monthly rent collection KPIs, period/status filters, CSV export,
 * and per-tenant payment recording & receipt viewing.
 */
export function LandlordRentLedgerPage() {
  const { isRtl, searchQuery } = useOutletContext<LandlordOutletContext>();

  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentYearMonth);
  const [statusFilter, setStatusFilter] = useState<'all' | RentStatus>('all');
  const [ledger, setLedger] = useState<RentLedgerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [payingItem, setPayingItem] = useState<RentLedgerItem | null>(null);
  const [receiptItem, setReceiptItem] = useState<RentLedgerItem | null>(null);

  // Reload ledger rows when a payment is submitted so KPIs, balances, and receipt state update.
  const loadLedger = useCallback(
    async (month: string, status: 'all' | RentStatus) => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchRentLedger(month, status);
        setLedger(data);
      } catch {
        setError(
          isRtl
            ? 'تعذر تحميل سجل الإيجارات من قاعدة البيانات.'
            : 'Unable to load rent ledger data from the database.'
        );
      } finally {
        setLoading(false);
      }
    },
    [isRtl]
  );

  // Fetch monthly rent records whenever the selected billing month or status filter changes.
  useEffect(() => {
    let active = true;
    fetchRentLedger(selectedMonth, statusFilter)
      .then((data) => {
        if (!active) return;
        setLedger(data);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError(
          isRtl
            ? 'تعذر تحميل سجل الإيجارات من قاعدة البيانات.'
            : 'Unable to load rent ledger data from the database.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isRtl, selectedMonth, statusFilter]);

  const handleRecordPayment = async (
    rentRecordId: string,
    payload: { amount: number; method: PaymentMethod; paidAt?: string }
  ) => {
    await recordRentPayment(rentRecordId, payload);
    await loadLedger(selectedMonth, statusFilter);
  };

  const monthOptions = ledger?.availableMonths.length
    ? ledger.availableMonths
    : [selectedMonth];

  const items = useMemo(() => {
    const rawItems = ledger?.items ?? [];
    const query = searchQuery.trim().toLowerCase();
    if (!query) return rawItems;
    return rawItems.filter(
      (item) =>
        item.tenantName.toLowerCase().includes(query) ||
        item.buildingName.toLowerCase().includes(query) ||
        item.unitNumber.toLowerCase().includes(query)
    );
  }, [ledger, searchQuery]);

  const summary = ledger?.summary ?? {
    totalDue: 0,
    collected: 0,
    outstanding: 0,
  };

  const collectionRate =
    summary.totalDue > 0
      ? Math.round((summary.collected / summary.totalDue) * 100)
      : 0;
  const paidCount = items.filter((i) => i.status === 'paid').length;
  const unpaidCount = items.length - paidCount;

  const formattedMonthTitle = formatLedgerMonthLabel(selectedMonth, isRtl);

  return (
    <div className="ll-ledger-page">
      <header className="ll-page-header">
        <div>
          <h1 className="ll-page-title">
            {isRtl
              ? `سجل الإيجارات — ${formattedMonthTitle}`
              : `Rent Ledger — ${formattedMonthTitle}`}
          </h1>
          <p className="ll-page-subtitle">
            {isRtl
              ? 'متابعة التحصيل الشهري وتسجيل الدفعات وعرض الإيصالات'
              : 'Track monthly collections, record payments, and view receipts'}
          </p>
        </div>
        <div className="ll-header-actions">
          <button
            type="button"
            className="ll-btn-secondary"
            onClick={() => exportRentLedgerCsv(selectedMonth, items)}
            disabled={loading || items.length === 0}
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
            onClick={() => void loadLedger(selectedMonth, statusFilter)}
          >
            {isRtl ? 'إعادة المحاولة' : 'Retry'}
          </button>
        </div>
      ) : null}

      {loading ? (
        <RentLedgerSkeleton />
      ) : (
        <>
          <section
            className="ll-ledger-top-grid"
            aria-label={isRtl ? 'ملخص الإيجارات' : 'Rent summary'}
          >
            <article className="ll-surface-card ll-ledger-kpi-card">
              <span className="ll-ledger-kpi-label">
                {isRtl ? 'إجمالي المستحق' : 'Total Due'}
              </span>
              <strong className="ll-ledger-kpi-value">
                {formatCurrencyCompact(summary.totalDue)}
              </strong>
              <span className="ll-ledger-kpi-sub">
                {isRtl
                  ? `${items.length} سجلات إيجار`
                  : `${items.length} rent ${items.length === 1 ? 'record' : 'records'}`}
              </span>
            </article>

            <article className="ll-surface-card ll-ledger-kpi-card">
              <span className="ll-ledger-kpi-label">
                {isRtl ? 'المحصل' : 'Collected'}
              </span>
              <strong className="ll-ledger-kpi-value is-collected">
                {formatCurrencyCompact(summary.collected)}
              </strong>
              <span className="ll-ledger-kpi-sub">
                {isRtl
                  ? `${collectionRate}% نسبة التحصيل · ${paidCount} مدفوعة`
                  : `${collectionRate}% collection rate · ${paidCount} paid`}
              </span>
            </article>

            <article className="ll-surface-card ll-ledger-kpi-card">
              <span className="ll-ledger-kpi-label">
                {isRtl ? 'المتبقي' : 'Outstanding'}
              </span>
              <strong className="ll-ledger-kpi-value is-outstanding">
                {formatCurrencyCompact(summary.outstanding)}
              </strong>
              <span className="ll-ledger-kpi-sub">
                {isRtl
                  ? `${unpaidCount} غير مكتملة الدفع`
                  : `${unpaidCount} pending / partial / overdue`}
              </span>
            </article>

            <div className="ll-surface-card ll-ledger-filter-card">
              <select
                aria-label={isRtl ? 'الشهر' : 'Billing Month'}
                className="ll-select"
                value={selectedMonth}
                onChange={(e) => {
                  setLoading(true);
                  setSelectedMonth(e.target.value);
                }}
              >
                {monthOptions.map((ym) => (
                  <option key={ym} value={ym}>
                    {formatLedgerMonthLabel(ym, isRtl)}
                  </option>
                ))}
              </select>

              <select
                aria-label={isRtl ? 'الحالة' : 'Status Filter'}
                className="ll-select"
                value={statusFilter}
                onChange={(e) => {
                  setLoading(true);
                  setStatusFilter(e.target.value as 'all' | RentStatus);
                }}
              >
                <option value="all">
                  {isRtl ? 'جميع الحالات' : 'All Statuses'}
                </option>
                <option value="paid">{getRentStatusLabel('paid', isRtl)}</option>
                <option value="partial">
                  {getRentStatusLabel('partial', isRtl)}
                </option>
                <option value="overdue">
                  {getRentStatusLabel('overdue', isRtl)}
                </option>
                <option value="pending">
                  {getRentStatusLabel('pending', isRtl)}
                </option>
              </select>
            </div>
          </section>

          <section className="ll-surface-card ll-ledger-table-card">
            {items.length === 0 ? (
              <div className="ll-units-empty-table">
                {isRtl
                  ? 'لا توجد سجلات إيجار لهذا الشهر أو الفلتر المحدد.'
                  : 'No rent records found for this month and filter.'}
              </div>
            ) : (
              <div className="ll-table-wrap">
                <table className="ll-ledger-table">
                  <thead>
                    <tr>
                      <th>{isRtl ? 'المستأجر والوحدة' : 'Tenant & Unit'}</th>
                      <th className="is-num">{isRtl ? 'المستحق' : 'Due'}</th>
                      <th className="is-num">{isRtl ? 'المدفوع' : 'Paid'}</th>
                      <th className="is-num">{isRtl ? 'الرصيد' : 'Balance'}</th>
                      <th>{isRtl ? 'الحالة' : 'Status'}</th>
                      <th className="is-actions">{isRtl ? 'إجراءات' : 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => {
                      const pctPaid =
                        item.amountDue > 0
                          ? Math.min(
                              100,
                              Math.round((item.amountPaid / item.amountDue) * 100)
                            )
                          : 0;

                      return (
                        <tr key={item.id}>
                          <td>
                            <div className="ll-cell-stack">
                              <span className="ll-ledger-tenant">
                                {item.tenantName}
                              </span>
                              <span className="ll-ledger-unit-sub">
                                {item.buildingName} ·{' '}
                                {isRtl
                                  ? `وحدة ${item.unitNumber}`
                                  : `Unit ${item.unitNumber}`}{' '}
                                · {isRtl ? 'الاستحقاق' : 'Due'}{' '}
                                {formatPaymentDate(item.dueDate, isRtl)}
                              </span>
                            </div>
                          </td>
                          <td className="is-num ll-ledger-money">
                            {formatCurrencyExact(item.amountDue)}
                          </td>
                          <td className="is-num ll-ledger-money">
                            <div className="ll-ledger-paid-cell">
                              <span>{formatCurrencyExact(item.amountPaid)}</span>
                              <div
                                className="ll-ledger-mini-bar"
                                aria-hidden="true"
                              >
                                <div
                                  className="ll-ledger-mini-fill"
                                  style={{ width: `${pctPaid}%` }}
                                />
                              </div>
                            </div>
                          </td>
                          <td
                            className={`is-num ll-ledger-money ll-ledger-balance is-${item.status}`}
                          >
                            {formatCurrencyExact(item.balance)}
                          </td>
                          <td>
                            <span className={`ll-ledger-badge is-${item.status}`}>
                              {getRentStatusLabel(item.status, isRtl)}
                            </span>
                          </td>
                          <td className="is-actions">
                            {/* Paid rows show View Receipt; partial rows show both Receipt and Record Payment. */}
                            <div className="ll-ledger-actions-group">
                              {item.amountPaid > 0 && item.status !== 'paid' && (
                                <button
                                  type="button"
                                  className="ll-btn-secondary ll-ledger-action-btn"
                                  onClick={() => setReceiptItem(item)}
                                >
                                  {isRtl ? 'الإيصال' : 'Receipt'}
                                </button>
                              )}
                              {item.status === 'paid' ? (
                                <button
                                  type="button"
                                  className="ll-btn-secondary ll-ledger-action-btn"
                                  onClick={() => setReceiptItem(item)}
                                >
                                  {isRtl ? 'عرض الإيصال' : 'View Receipt'}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="ll-btn-primary ll-ledger-action-btn"
                                  onClick={() => setPayingItem(item)}
                                >
                                  {isRtl ? 'تسجيل دفعة' : 'Record Payment'}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      <RecordPaymentModal
        key={payingItem?.id ?? 'closed'}
        item={payingItem}
        isRtl={isRtl}
        onClose={() => setPayingItem(null)}
        onSubmit={handleRecordPayment}
      />

      <RentReceiptModal
        item={receiptItem}
        isRtl={isRtl}
        onClose={() => setReceiptItem(null)}
      />
    </div>
  );
}
