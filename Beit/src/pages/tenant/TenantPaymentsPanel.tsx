import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { TenantCardsSkeleton } from '../../components/ui/TenantSkeleton';
import { ViewTabs } from '../../components/ui/ViewTabs';
import { useLanguage } from '../../features/i18n/useLanguage';
import { parseApiError } from '../../services/apiError';
import {
  fetchTenantPayments,
  type TenantBill,
  type TenantPayment,
} from '../../services/tenantPaymentService';
import {
  formatCurrencyCompact,
  formatLedgerMonthLabel,
  formatPaymentDate,
  getPaymentMethodLabel,
} from '../../utils/rentLedgerUtils';
import { formatPlace } from '../../utils/place';
import { LoadError, PageTitle, Status } from './TenantParts';
import type { StatusInfo } from './tenantStatus';

/** What the tenant still owes for rent and repairs, and everything already paid. */
export default function TenantPaymentsPanel() {
  const { isRtl, tx } = useLanguage();
  const [view, setView] = useState<'due' | 'history'>('due');
  const paymentsQuery = useQuery({
    queryKey: ['tenant', 'payments'],
    queryFn: fetchTenantPayments,
  });

  const bills = paymentsQuery.data?.bills ?? [];
  const payments = paymentsQuery.data?.payments ?? [];
  const owed = bills.reduce((sum, bill) => sum + bill.balance, 0);

  function describeBill(bill: TenantBill): string[] {
    const lines = [
      bill.dueDate
        ? tx(
            `Due ${formatPaymentDate(bill.dueDate, false)}`,
            `يستحق في ${formatPaymentDate(bill.dueDate, true)}`
          )
        : tx('No due date', 'بدون تاريخ استحقاق'),
    ];
    if (bill.lateFee > 0) {
      lines.push(
        tx(
          `Includes a ${formatCurrencyCompact(bill.lateFee)} late fee`,
          `تشمل غرامة تأخير ${formatCurrencyCompact(bill.lateFee)}`
        )
      );
    }
    if (bill.amountPaid > 0) {
      lines.push(
        tx(
          `${formatCurrencyCompact(bill.amountPaid)} already paid`,
          `دُفع منها ${formatCurrencyCompact(bill.amountPaid)}`
        )
      );
    }
    return lines;
  }

  function describePayment(payment: TenantPayment): string[] {
    const lines: string[] = [];
    if (payment.paidAt) {
      const date = formatPaymentDate(payment.paidAt, isRtl);
      lines.push(tx(`Paid ${date}`, `دُفع في ${date}`));
    }
    if (payment.method) lines.push(getPaymentMethodLabel(payment.method, isRtl));
    return lines;
  }

  return (
    <>
      <PageTitle
        title={tx('Payments', 'المدفوعات')}
        description={tx(
          'Pay your landlord directly. They record each payment here.',
          'ادفع للمالك مباشرة، وسيسجّل كل دفعة هنا.'
        )}
      />

      {paymentsQuery.isPending ? (
        <TenantCardsSkeleton label={tx('Loading your payments', 'جارٍ تحميل مدفوعاتك')} />
      ) : paymentsQuery.isError ? (
        <LoadError
          message={parseApiError(paymentsQuery.error).message}
          onRetry={() => void paymentsQuery.refetch()}
        />
      ) : (
        <>
          <p className="tenant-owed">
            <span>{tx('You owe', 'المبلغ المستحق عليك')}</span>
            <strong>{formatCurrencyCompact(owed)}</strong>
          </p>
          <ViewTabs
            label={tx('Payments view', 'عرض المدفوعات')}
            value={view}
            onChange={setView}
            tabs={[
              { id: 'due', label: tx('To pay', 'للدفع'), count: bills.length },
              { id: 'history', label: tx('History', 'السابقة'), count: payments.length },
            ]}
          />
          {(view === 'due' ? bills : payments).length === 0 ? (
            <p className="tenant-none">
              {view === 'due'
                ? tx('You have nothing to pay.', 'لا يوجد ما تدفعه.')
                : tx('No payments recorded yet.', 'لم تُسجّل أي دفعات بعد.')}
            </p>
          ) : (
            <ul className="tenant-bills">
              {view === 'due'
                ? bills.map((bill) => (
                    <BillRow
                      key={`${bill.kind}-${bill.id}`}
                      item={bill}
                      amount={bill.balance}
                      lines={describeBill(bill)}
                      status={
                        bill.isOverdue
                          ? { label: tx('Overdue', 'متأخر'), tone: 'danger' }
                          : { label: tx('To pay', 'للدفع'), tone: 'pending' }
                      }
                    />
                  ))
                : payments.map((payment) => (
                    <BillRow
                      key={`${payment.kind}-${payment.id}`}
                      item={payment}
                      amount={payment.amount}
                      lines={describePayment(payment)}
                      status={{ label: tx('Paid', 'مدفوع'), tone: 'success' }}
                    />
                  ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}

function BillRow({
  item,
  amount,
  lines,
  status,
}: {
  item: TenantBill | TenantPayment;
  amount: number;
  lines: string[];
  status: StatusInfo;
}) {
  const { isRtl, tx } = useLanguage();
  return (
    <li>
      <div>
        <h2>
          {item.kind === 'rent' ? (
            <>
              {tx('Rent for', 'إيجار')}{' '}
              {formatLedgerMonthLabel(item.label.slice(0, 7), isRtl)}
            </>
          ) : (
            <>
              {tx('Repair:', 'إصلاح:')} <bdi>{item.label}</bdi>
            </>
          )}
        </h2>
        <p>
          {formatPlace(item.buildingName, item.unitNumber, isRtl)}
        </p>
        {lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
      <div className="tenant-bill-amount">
        <strong>{formatCurrencyCompact(amount)}</strong>
        <Status {...status} />
      </div>
    </li>
  );
}
