import { Download, Wrench } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { MaintenancePaySkeleton } from '../../components/ui/LandlordSkeleton';
import { MaintenanceReceiptModal } from '../../components/ui/MaintenanceReceiptModal';
import { RecordMaintenancePaymentModal } from '../../components/ui/RecordMaintenancePaymentModal';
import {
  fetchMaintenancePayments,
  markMaintenancePaymentUnpaid,
  recordMaintenancePayment,
} from '../../services/maintenancePayService';
import type {
  LandlordOutletContext,
  MaintenancePayData,
  MaintenancePayItem,
  MaintenancePaymentFilter,
  PaymentMethod,
  TicketStatus,
} from '../../types/landlord';
import {
  exportMaintenancePayCsv,
  getTicketPriorityLabel,
  getTicketStatusLabel,
} from '../../utils/maintenancePayUtils';
import {
  formatCurrencyCompact,
  formatCurrencyExact,
  formatPaymentDate,
} from '../../utils/rentLedgerUtils';

const TICKET_STATUSES: readonly TicketStatus[] = [
  'open',
  'assigned',
  'in_progress',
  'resolved',
  'closed',
  'reopened',
];

/**
 * Landlord Maintenance Pay workspace (`/landlord/maintenance-pay`):
 * lets the landlord inspect technician repair prices billed to tenants,
 * each ticket's maintenance status, which technician worked on it,
 * and whether the tenant has paid (with payment recording and receipts).
 */
export function LandlordMaintenancePayPage() {
  const { isRtl, searchQuery } = useOutletContext<LandlordOutletContext>();

  const [statusFilter, setStatusFilter] = useState<'all' | TicketStatus>('all');
  const [paymentFilter, setPaymentFilter] =
    useState<MaintenancePaymentFilter>('all');
  const [technicianFilter, setTechnicianFilter] = useState<string>('all');
  const [data, setData] = useState<MaintenancePayData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [payingItem, setPayingItem] = useState<MaintenancePayItem | null>(null);
  const [receiptItem, setReceiptItem] = useState<MaintenancePayItem | null>(
    null
  );

  const reloadPayments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = await fetchMaintenancePayments({
        status: statusFilter,
        paymentStatus: paymentFilter,
        technicianId: technicianFilter,
      });
      setData(payload);
    } catch {
      setError(
        isRtl
          ? 'تعذر تحميل مدفوعات الصيانة من قاعدة البيانات.'
          : 'Unable to load maintenance payments from the database.'
      );
    } finally {
      setLoading(false);
    }
  }, [isRtl, paymentFilter, statusFilter, technicianFilter]);

  useEffect(() => {
    let active = true;
    fetchMaintenancePayments({
      status: statusFilter,
      paymentStatus: paymentFilter,
      technicianId: technicianFilter,
    })
      .then((payload) => {
        if (!active) return;
        setData(payload);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError(
          isRtl
            ? 'تعذر تحميل مدفوعات الصيانة من قاعدة البيانات.'
            : 'Unable to load maintenance payments from the database.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isRtl, paymentFilter, statusFilter, technicianFilter]);

  const handleRecordPayment = async (
    ticketId: string,
    payload: { repairCost?: number; method: PaymentMethod; paidAt?: string }
  ) => {
    await recordMaintenancePayment(ticketId, payload);
    await reloadPayments();
  };

  const handleMarkUnpaid = async (ticketId: string) => {
    await markMaintenancePaymentUnpaid(ticketId);
    await reloadPayments();
  };

  const items = useMemo(() => {
    const raw = data?.items ?? [];
    const query = searchQuery.trim().toLowerCase();
    if (!query) return raw;
    return raw.filter(
      (item) =>
        item.title.toLowerCase().includes(query) ||
        item.tenantName.toLowerCase().includes(query) ||
        item.buildingName.toLowerCase().includes(query) ||
        item.unitNumber.toLowerCase().includes(query) ||
        (item.technicianName ?? '').toLowerCase().includes(query) ||
        item.categoryName.toLowerCase().includes(query)
    );
  }, [data, searchQuery]);

  const summary = data?.summary ?? {
    totalRepairCost: 0,
    collectedAmount: 0,
    unpaidAmount: 0,
    totalCount: 0,
    paidCount: 0,
    unpaidCount: 0,
  };
  const technicians = data?.technicians ?? [];

  return (
    <div className="ll-ledger-page">
      <header className="ll-page-header">
        <div>
          <h1 className="ll-page-title">
            {isRtl ? 'مدفوعات الصيانة' : 'Maintenance Pay'}
          </h1>
          <p className="ll-page-subtitle">
            {isRtl
              ? 'متابعة تكاليف إصلاحات الفنيين المستحقة على المستأجرين وحالة الصيانة والدفع'
              : 'View technician fix prices billed to tenants, repair status, assigned technician, and payment state'}
          </p>
        </div>

        <div className="ll-header-actions">
          <button
            type="button"
            className="ll-btn-secondary"
            onClick={() => exportMaintenancePayCsv(items)}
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
            onClick={() => void reloadPayments()}
          >
            {isRtl ? 'إعادة المحاولة' : 'Retry'}
          </button>
        </div>
      ) : null}

      {loading ? (
        <MaintenancePaySkeleton />
      ) : (
        <>
          <section
            className="ll-summary-strip ll-summary-3"
            aria-label={isRtl ? 'ملخص مدفوعات الصيانة' : 'Maintenance pay summary'}
          >
            <article className="ll-surface-card ll-summary-card">
              <span className="ll-summary-label">
                {isRtl ? 'إجمالي تكلفة الإصلاحات' : 'Total Fix Charges'}
              </span>
              <strong className="ll-summary-value">
                {formatCurrencyCompact(summary.totalRepairCost)}
              </strong>
              <span className="ll-summary-sub">
                {isRtl
                  ? `${summary.totalCount} طلبات صيانة`
                  : `${summary.totalCount} maintenance ${summary.totalCount === 1 ? 'ticket' : 'tickets'}`}
              </span>
            </article>

            <article className="ll-surface-card ll-summary-card">
              <span className="ll-summary-label">
                {isRtl ? 'المدفوع من المستأجرين' : 'Paid by Tenants'}
              </span>
              <strong className="ll-summary-value is-deep">
                {formatCurrencyCompact(summary.collectedAmount)}
              </strong>
              <span className="ll-summary-sub">
                {isRtl
                  ? `${summary.paidCount} إصلاحات مدفوعة`
                  : `${summary.paidCount} paid ${summary.paidCount === 1 ? 'fix' : 'fixes'}`}
              </span>
            </article>

            <article className="ll-surface-card ll-summary-card">
              <span className="ll-summary-label">
                {isRtl ? 'غير مدفوع' : 'Unpaid Balance'}
              </span>
              <strong
                className={`ll-summary-value${
                  summary.unpaidAmount > 0 ? ' is-accent' : ''
                }`}
              >
                {formatCurrencyCompact(summary.unpaidAmount)}
              </strong>
              <span className="ll-summary-sub">
                {isRtl
                  ? `${summary.unpaidCount} بانتظار السداد`
                  : `${summary.unpaidCount} awaiting payment`}
              </span>
            </article>
          </section>

          <section
            className="ll-surface-card ll-mpay-filter-bar"
            aria-label={isRtl ? 'تصفية مدفوعات الصيانة' : 'Filter maintenance payments'}
          >
            <label className="ll-field">
              <span className="ll-field-label">
                {isRtl ? 'حالة الدفع' : 'Payment Status'}
              </span>
              <select
                className="ll-select"
                value={paymentFilter}
                onChange={(e) => {
                  setLoading(true);
                  setPaymentFilter(e.target.value as MaintenancePaymentFilter);
                }}
              >
                <option value="all">
                  {isRtl ? 'الكل (مدفوع وغير مدفوع)' : 'All Payments'}
                </option>
                <option value="unpaid">{isRtl ? 'غير مدفوع' : 'Unpaid'}</option>
                <option value="paid">{isRtl ? 'مدفوع' : 'Paid'}</option>
              </select>
            </label>

            <label className="ll-field">
              <span className="ll-field-label">
                {isRtl ? 'حالة الصيانة' : 'Maintenance Status'}
              </span>
              <select
                className="ll-select"
                value={statusFilter}
                onChange={(e) => {
                  setLoading(true);
                  setStatusFilter(e.target.value as 'all' | TicketStatus);
                }}
              >
                <option value="all">
                  {isRtl ? 'جميع حالات الصيانة' : 'All Maintenance Statuses'}
                </option>
                {TICKET_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {getTicketStatusLabel(st, isRtl)}
                  </option>
                ))}
              </select>
            </label>

            <label className="ll-field">
              <span className="ll-field-label">
                {isRtl ? 'الفني' : 'Technician'}
              </span>
              <select
                className="ll-select"
                value={technicianFilter}
                onChange={(e) => {
                  setLoading(true);
                  setTechnicianFilter(e.target.value);
                }}
              >
                <option value="all">
                  {isRtl ? 'جميع الفنيين' : 'All Technicians'}
                </option>
                <option value="unassigned">
                  {isRtl ? 'غير معيّن لفني' : 'Unassigned'}
                </option>
                {technicians.map((tech) => (
                  <option key={tech.id} value={tech.id}>
                    {tech.fullName}
                  </option>
                ))}
              </select>
            </label>
          </section>

          <section className="ll-surface-card ll-ledger-table-card">
            {items.length === 0 ? (
              <div className="ll-empty-state">
                <span className="ll-empty-icon" aria-hidden="true">
                  <Wrench size={24} strokeWidth={1.75} />
                </span>
                <h2 className="ll-empty-title">
                  {isRtl
                    ? 'لا توجد طلبات صيانة مطابقة'
                    : 'No maintenance charges found'}
                </h2>
                <p className="ll-empty-desc">
                  {isRtl
                    ? 'ستظهر هنا تكاليف إصلاحات الفنيين وحالات الصيانة والدفع عند إضافة طلبات صيانة للوحدات.'
                    : 'Technician repair prices, ticket statuses, and tenant payment status will appear here once maintenance tickets are recorded.'}
                </p>
              </div>
            ) : (
              <div className="ll-table-wrap">
                <table className="ll-ledger-table">
                  <thead>
                    <tr>
                      <th>{isRtl ? 'الصيانة والمستأجر' : 'Fix & Tenant'}</th>
                      <th>{isRtl ? 'الفني المنفذ' : 'Technician'}</th>
                      <th>{isRtl ? 'حالة الصيانة' : 'Maintenance Status'}</th>
                      <th className="is-num">
                        {isRtl ? 'سعر الإصلاح' : 'Fix Price'}
                      </th>
                      <th>{isRtl ? 'حالة الدفع' : 'Payment'}</th>
                      <th className="is-actions">
                        {isRtl ? 'إجراءات' : 'Actions'}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div className="ll-cell-stack">
                            <span className="ll-cell-primary">{item.title}</span>
                            <span className="ll-cell-secondary">
                              {item.buildingName} ·{' '}
                              {isRtl
                                ? `وحدة ${item.unitNumber}`
                                : `Unit ${item.unitNumber}`}{' '}
                              · {item.tenantName}
                            </span>
                            <span className="ll-cell-secondary">
                              {isRtl ? item.categoryNameAr : item.categoryName} ·{' '}
                              {isRtl ? 'الأولوية: ' : 'Priority: '}
                              {getTicketPriorityLabel(item.priority, isRtl)}
                            </span>
                          </div>
                        </td>
                        <td>
                          <div className="ll-cell-stack">
                            <span className="ll-cell-primary">
                              {item.technicianName ??
                                (isRtl ? 'غير معيّن' : 'Unassigned')}
                            </span>
                            <span className="ll-cell-secondary">
                              {item.technicianEmail ??
                                (isRtl
                                  ? 'بانتظار تعيين فني'
                                  : 'Awaiting technician')}
                            </span>
                          </div>
                        </td>
                        <td>
                          <span className={`ll-ticket-pill is-${item.status}`}>
                            {getTicketStatusLabel(item.status, isRtl)}
                          </span>
                        </td>
                        <td className="is-num ll-ledger-money">
                          {item.repairCost !== null
                            ? formatCurrencyExact(item.repairCost)
                            : isRtl
                              ? 'غير مسعّر'
                              : 'Not priced'}
                        </td>
                        <td>
                          <div className="ll-cell-stack">
                            <div>
                              <span
                                className={`ll-mpay-badge ${
                                  item.tenantPaid ? 'is-paid' : 'is-unpaid'
                                }`}
                              >
                                {item.tenantPaid
                                  ? isRtl
                                    ? 'مدفوع'
                                    : 'Paid'
                                  : isRtl
                                    ? 'غير مدفوع'
                                    : 'Unpaid'}
                              </span>
                            </div>
                            {item.tenantPaid && item.tenantPaidAt ? (
                              <span className="ll-cell-secondary">
                                {formatPaymentDate(item.tenantPaidAt, isRtl)}
                              </span>
                            ) : null}
                          </div>
                        </td>
                        <td className="is-actions">
                          <div className="ll-ledger-actions-group">
                            {item.tenantPaid ? (
                              <button
                                type="button"
                                className="ll-btn-secondary ll-ledger-action-btn"
                                onClick={() => setReceiptItem(item)}
                              >
                                {isRtl ? 'عرض الإيصال' : 'View Receipt'}
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  className="ll-btn-secondary ll-mpay-details-btn"
                                  onClick={() => setReceiptItem(item)}
                                >
                                  {isRtl ? 'تفاصيل' : 'Details'}
                                </button>
                                <button
                                  type="button"
                                  className="ll-btn-primary ll-ledger-action-btn"
                                  onClick={() => setPayingItem(item)}
                                >
                                  {isRtl ? 'تسجيل الدفع' : 'Mark Paid'}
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
        </>
      )}

      <RecordMaintenancePaymentModal
        key={payingItem?.id ?? 'mpay-closed'}
        item={payingItem}
        isRtl={isRtl}
        onClose={() => setPayingItem(null)}
        onSubmit={handleRecordPayment}
      />

      <MaintenanceReceiptModal
        item={receiptItem}
        isRtl={isRtl}
        onClose={() => setReceiptItem(null)}
        onMarkUnpaid={handleMarkUnpaid}
      />
    </div>
  );
}
