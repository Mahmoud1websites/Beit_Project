import { Download } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useOutletContext } from 'react-router-dom';
import { RentLedgerSkeleton } from '../../components/ui/LandlordSkeleton';
import { LateFeeNote } from '../../components/ui/LateFeeNote';
import { RecordPaymentModal } from '../../components/ui/RecordPaymentModal';
import { RentPaymentHistory } from '../../components/ui/RentPaymentHistory';
import { RentReceiptModal } from '../../components/ui/RentReceiptModal';
import { ViewTabs } from '../../components/ui/ViewTabs';
import { waiveRentLateFee } from '../../services/lateFeeService';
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
import { formatPlace } from '../../utils/place';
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

  const queryClient = useQueryClient();
  const [view, setView] = useState<'month' | 'history'>('month');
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
            ? 'تعذّر تحميل مدفوعات الإيجار.'
            : 'The rent payments could not be loaded.'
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
            ? 'تعذّر تحميل مدفوعات الإيجار.'
            : 'The rent payments could not be loaded.'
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
    void queryClient.invalidateQueries({
      queryKey: ['landlord', 'rent-payment-history'],
    });
    await loadLedger(selectedMonth, statusFilter);
  };

  const handleRemoveLateFee = async (rentRecordId: string) => {
    await waiveRentLateFee(rentRecordId);
    await loadLedger(selectedMonth, statusFilter);
  };

  const monthOptions = [
    ...new Set([...(ledger?.availableMonths ?? []), selectedMonth]),
  ]
    .sort()
    .reverse();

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

  return (
    <div className="ll-ledger-page">
      <header className="ll-page-header">
        <div>
          <h1 className="ll-page-title">
            {isRtl ? 'مدفوعات الإيجار' : 'Rent payments'}
          </h1>
          <p className="ll-page-subtitle">
            {isRtl
              ? 'اعرف من دفع إيجاره، وسجّل كل دفعة تصلك.'
              : 'See who has paid, and record each payment you receive.'}
          </p>
        </div>
        <div className="ll-header-actions">
          <button
            type="button"
            className="ll-btn-secondary"
            onClick={() => exportRentLedgerCsv(selectedMonth, items, isRtl)}
            disabled={loading || view === 'history' || items.length === 0}
          >
            <Download size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>{isRtl ? 'تنزيل كملف Excel' : 'Download for Excel'}</span>
          </button>
        </div>
      </header>

      <ViewTabs
        label={isRtl ? 'عرض المدفوعات' : 'Payments view'}
        value={view}
        onChange={setView}
        tabs={[
          { id: 'month', label: isRtl ? 'حسب الشهر' : 'By month' },
          { id: 'history', label: isRtl ? 'كل الدفعات' : 'All payments received' },
        ]}
      />

      {view === 'month' && error ? (
        <div className="ll-alert-error ll-alert-row" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="ll-btn-secondary"
            onClick={() => void loadLedger(selectedMonth, statusFilter)}
          >
            {isRtl ? 'إعادة المحاولة' : 'Try again'}
          </button>
        </div>
      ) : null}

      {view === 'history' ? (
        <RentPaymentHistory isRtl={isRtl} searchQuery={searchQuery} />
      ) : loading ? (
        <RentLedgerSkeleton />
      ) : (
        <>
          <div className="ll-toolbar-group">
            <select
              aria-label={isRtl ? 'الشهر' : 'Month'}
              className="ll-select ll-select-compact"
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
              aria-label={isRtl ? 'الحالة' : 'Status'}
              className="ll-select ll-select-compact"
              value={statusFilter}
              onChange={(e) => {
                setLoading(true);
                setStatusFilter(e.target.value as 'all' | RentStatus);
              }}
            >
              <option value="all">
                {isRtl ? 'كل الحالات' : 'All statuses'}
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

          <section
            className="ll-summary-strip ll-summary-3"
            aria-label={isRtl ? 'ملخص الإيجارات' : 'Rent summary'}
          >
            <article className="ll-surface-card ll-ledger-kpi-card">
              <span className="ll-ledger-kpi-label">
                {isRtl ? 'الإيجار المطلوب' : 'Rent to receive'}
              </span>
              <strong className="ll-ledger-kpi-value">
                {formatCurrencyCompact(summary.totalDue)}
              </strong>
              <span className="ll-ledger-kpi-sub">
                {isRtl
                  ? `فواتير الشهر: ${items.length}`
                  : `${items.length} ${items.length === 1 ? 'bill' : 'bills'} this month`}
              </span>
            </article>

            <article className="ll-surface-card ll-ledger-kpi-card">
              <span className="ll-ledger-kpi-label">
                {isRtl ? 'المحصّل' : 'Collected'}
              </span>
              <strong className="ll-ledger-kpi-value is-collected">
                {formatCurrencyCompact(summary.collected)}
              </strong>
              <span className="ll-ledger-kpi-sub">
                {isRtl ? `${collectionRate}% من المطلوب` : `${collectionRate}% of the rent`}
              </span>
            </article>

            <article className="ll-surface-card ll-ledger-kpi-card">
              <span className="ll-ledger-kpi-label">
                {isRtl ? 'بقي للتحصيل' : 'Still to collect'}
              </span>
              <strong className={`ll-ledger-kpi-value${summary.outstanding > 0 ? ' is-outstanding' : ''}`}>
                {formatCurrencyCompact(summary.outstanding)}
              </strong>
              <span className="ll-ledger-kpi-sub">
                {isRtl
                  ? `دفع ${paidCount} من ${items.length}`
                  : `${paidCount} of ${items.length} paid in full`}
              </span>
            </article>
          </section>

          <section className="ll-surface-card ll-ledger-table-card">
            {items.length === 0 ? (
              <div className="ll-units-empty-table">
                {isRtl
                  ? 'لا توجد فواتير إيجار لهذا الشهر والحالة.'
                  : 'No rent bills for this month and status.'}
              </div>
            ) : (
              <div className="ll-table-wrap">
                <table className="ll-ledger-table">
                  <thead>
                    <tr>
                      <th>{isRtl ? 'المستأجر والوحدة' : 'Tenant and unit'}</th>
                      <th className="is-num">{isRtl ? 'المستحق' : 'Due'}</th>
                      <th className="is-num">{isRtl ? 'المدفوع' : 'Paid'}</th>
                      <th className="is-num">{isRtl ? 'الباقي' : 'Left to pay'}</th>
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
                                <bdi>{item.tenantName}</bdi>
                              </span>
                              <span className="ll-ledger-unit-sub">
                                {formatPlace(item.buildingName, item.unitNumber, isRtl)}
                              </span>
                              <span className="ll-ledger-unit-sub">
                                {isRtl ? 'يستحق' : 'Due'}{' '}
                                {formatPaymentDate(item.dueDate, isRtl)}
                              </span>
                            </div>
                          </td>
                          <td
                            className="is-num ll-ledger-money"
                            data-label={isRtl ? 'المستحق' : 'Due'}
                          >
                            {formatCurrencyExact(item.amountDue)}
                            <LateFeeNote
                              amount={item.lateFee}
                              isRtl={isRtl}
                              onRemove={
                                item.canWaiveLateFee
                                  ? () => handleRemoveLateFee(item.id)
                                  : undefined
                              }
                            />
                          </td>
                          <td
                            className="is-num ll-ledger-money"
                            data-label={isRtl ? 'المدفوع' : 'Paid'}
                          >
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
                            data-label={isRtl ? 'الباقي' : 'Left to pay'}
                          >
                            {formatCurrencyExact(item.balance)}
                          </td>
                          <td data-label={isRtl ? 'الحالة' : 'Status'}>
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
                                  {isRtl ? 'عرض الإيصال' : 'See receipt'}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="ll-btn-primary ll-ledger-action-btn"
                                  onClick={() => setPayingItem(item)}
                                >
                                  {isRtl ? 'تسجيل دفعة' : 'Record payment'}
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
