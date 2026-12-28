import { Download, Wrench } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { MaintenancePaySkeleton } from '../../components/ui/LandlordSkeleton';
import { LateFeeNote } from '../../components/ui/LateFeeNote';
import { MaintenanceReceiptModal } from '../../components/ui/MaintenanceReceiptModal';
import { RecordMaintenancePaymentModal } from '../../components/ui/RecordMaintenancePaymentModal';
import { formatPlace } from '../../utils/place';
import { ViewTabs } from '../../components/ui/ViewTabs';
import { waiveRepairLateFee } from '../../services/lateFeeService';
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
  getPaidLabel,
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
    useState<MaintenancePaymentFilter>('unpaid');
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
          ? 'تعذّر تحميل مدفوعات الصيانة.'
          : 'The repair payments could not be loaded.'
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
            ? 'تعذّر تحميل مدفوعات الصيانة.'
            : 'The repair payments could not be loaded.'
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

  const handleRemoveLateFee = async (ticketId: string) => {
    await waiveRepairLateFee(ticketId);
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
            {isRtl ? 'مدفوعات الصيانة' : 'Repair payments'}
          </h1>
          <p className="ll-page-subtitle">
            {isRtl
              ? 'ما يدين به المستأجرون مقابل الإصلاحات، وما دفعوه.'
              : 'What tenants owe for repairs, and what they have paid.'}
          </p>
        </div>

        <div className="ll-header-actions">
          <button
            type="button"
            className="ll-btn-secondary"
            onClick={() => exportMaintenancePayCsv(items, isRtl)}
            disabled={loading || items.length === 0}
          >
            <Download size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>{isRtl ? 'تنزيل كملف Excel' : 'Download for Excel'}</span>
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
            {isRtl ? 'إعادة المحاولة' : 'Try again'}
          </button>
        </div>
      ) : null}

      <ViewTabs
        label={isRtl ? 'عرض المدفوعات' : 'Payments view'}
        value={paymentFilter}
        onChange={(filter) => {
          if (filter === paymentFilter) return;
          setLoading(true);
          setPaymentFilter(filter);
        }}
        tabs={[
          { id: 'unpaid', label: isRtl ? 'للتحصيل' : 'To collect' },
          { id: 'paid', label: isRtl ? 'المدفوعة' : 'Paid' },
          { id: 'all', label: isRtl ? 'الكل' : 'All' },
        ]}
      />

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
                {isRtl ? 'كلفة الإصلاحات' : 'Total for repairs'}
              </span>
              <strong className="ll-summary-value">
                {formatCurrencyCompact(summary.totalRepairCost)}
              </strong>
              <span className="ll-summary-sub">
                {isRtl
                  ? `الإصلاحات: ${summary.totalCount}`
                  : `${summary.totalCount} ${summary.totalCount === 1 ? 'repair' : 'repairs'}`}
              </span>
            </article>

            <article className="ll-surface-card ll-summary-card">
              <span className="ll-summary-label">
                {isRtl ? 'المدفوع' : 'Paid'}
              </span>
              <strong className="ll-summary-value is-deep">
                {formatCurrencyCompact(summary.collectedAmount)}
              </strong>
              <span className="ll-summary-sub">
                {isRtl
                  ? `المدفوعة: ${summary.paidCount}`
                  : `${summary.paidCount} paid`}
              </span>
            </article>

            <article className="ll-surface-card ll-summary-card">
              <span className="ll-summary-label">
                {isRtl ? 'بقي للتحصيل' : 'Still to collect'}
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
                  ? `غير المدفوعة: ${summary.unpaidCount}`
                  : `${summary.unpaidCount} not paid yet`}
              </span>
            </article>
          </section>

          <section
            className="ll-toolbar-group"
            aria-label={isRtl ? 'تصفية مدفوعات الصيانة' : 'Filter maintenance payments'}
          >
            <label className="ll-field">
              <span className="ll-field-label">
                {isRtl ? 'حالة الإصلاح' : 'Repair status'}
              </span>
              <select
                className="ll-select ll-select-compact"
                value={statusFilter}
                onChange={(e) => {
                  setLoading(true);
                  setStatusFilter(e.target.value as 'all' | TicketStatus);
                }}
              >
                <option value="all">
                  {isRtl ? 'كل الحالات' : 'All statuses'}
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
                className="ll-select ll-select-compact"
                value={technicianFilter}
                onChange={(e) => {
                  setLoading(true);
                  setTechnicianFilter(e.target.value);
                }}
              >
                <option value="all">
                  {isRtl ? 'جميع الفنيين' : 'All technicians'}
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
                    ? 'لا شيء هنا'
                    : 'Nothing here'}
                </h2>
                <p className="ll-empty-desc">
                  {isRtl
                    ? 'تظهر الإصلاحات هنا بعد الإبلاغ عنها. جرّب تبويباً أو تصفية أخرى.'
                    : 'Repairs appear here once they are reported. Try another tab or filter.'}
                </p>
              </div>
            ) : (
              <div className="ll-table-wrap">
                <table className="ll-ledger-table">
                  <thead>
                    <tr>
                      <th>{isRtl ? 'الإصلاح والمستأجر' : 'Repair and tenant'}</th>
                      <th>{isRtl ? 'الفني' : 'Technician'}</th>
                      <th>{isRtl ? 'حالة الإصلاح' : 'Repair status'}</th>
                      <th className="is-num">
                        {isRtl ? 'السعر' : 'Price'}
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
                            <span className="ll-cell-primary">
                              <bdi>{item.title}</bdi>
                            </span>
                            <span className="ll-cell-secondary">
                              <bdi>{item.tenantName}</bdi>
                            </span>
                            <span className="ll-cell-secondary">
                              {formatPlace(item.buildingName, item.unitNumber, isRtl)}
                            </span>
                          </div>
                        </td>
                        <td data-label={isRtl ? 'الفني' : 'Technician'}>
                          <bdi>
                            {item.technicianName ??
                              (isRtl ? 'لم يُحدد بعد' : 'Not assigned yet')}
                          </bdi>
                        </td>
                        <td data-label={isRtl ? 'حالة الإصلاح' : 'Repair status'}>
                          <span className={`ll-ticket-pill is-${item.status}`}>
                            {getTicketStatusLabel(item.status, isRtl)}
                          </span>
                        </td>
                        <td
                          className="is-num ll-ledger-money"
                          data-label={isRtl ? 'السعر' : 'Price'}
                        >
                          {item.repairCost !== null
                            ? formatCurrencyExact(item.repairCost)
                            : isRtl
                              ? 'لا سعر بعد'
                              : 'No price yet'}
                          <LateFeeNote
                            amount={item.lateFee}
                            isRtl={isRtl}
                            added
                            onRemove={
                              item.tenantPaid
                                ? undefined
                                : () => handleRemoveLateFee(item.id)
                            }
                          />
                        </td>
                        <td data-label={isRtl ? 'الدفع' : 'Payment'}>
                          <div className="ll-cell-stack">
                            <div>
                              <span
                                className={`ll-mpay-badge ${
                                  item.tenantPaid ? 'is-paid' : 'is-unpaid'
                                }`}
                              >
                                {getPaidLabel(item.tenantPaid, isRtl)}
                              </span>
                            </div>
                            {!item.tenantPaid && item.paymentDueDate ? (
                              <span className="ll-cell-secondary">
                                {isRtl ? 'الاستحقاق' : 'Due'}{' '}
                                {formatPaymentDate(item.paymentDueDate, isRtl)}
                              </span>
                            ) : null}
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
                                {isRtl ? 'عرض الإيصال' : 'See receipt'}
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
                                  {isRtl ? 'تسجيل دفعة' : 'Record payment'}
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
