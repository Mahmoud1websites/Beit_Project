import { useQuery } from '@tanstack/react-query';
import { parseApiError } from '../../services/apiError';
import { fetchRentPaymentHistory } from '../../services/rentLedgerService';
import {
  formatCurrencyExact,
  formatLedgerMonthLabel,
  formatPaymentDate,
  getPaymentMethodLabel,
} from '../../utils/rentLedgerUtils';
import { formatPlace } from '../../utils/place';
import { UnitsTableRowsSkeleton } from './LandlordSkeleton';

interface RentPaymentHistoryProps {
  isRtl: boolean;
  searchQuery: string;
}

/** Every rent payment received, across all months, newest first. */
export function RentPaymentHistory({
  isRtl,
  searchQuery,
}: RentPaymentHistoryProps) {
  const historyQuery = useQuery({
    queryKey: ['landlord', 'rent-payment-history'],
    queryFn: fetchRentPaymentHistory,
  });

  const query = searchQuery.trim().toLowerCase();
  const payments = (historyQuery.data ?? []).filter((payment) =>
    [payment.tenantName, payment.buildingName, payment.unitNumber].some(
      (value) => value.toLowerCase().includes(query)
    )
  );

  return (
    <section className="ll-surface-card ll-ledger-table-card">
      {historyQuery.isPending ? (
        <UnitsTableRowsSkeleton />
      ) : historyQuery.isError ? (
        <div className="ll-alert-error ll-alert-row" role="alert">
          <span>{parseApiError(historyQuery.error).message}</span>
          <button
            type="button"
            className="ll-btn-secondary"
            onClick={() => void historyQuery.refetch()}
          >
            {isRtl ? 'إعادة المحاولة' : 'Try again'}
          </button>
        </div>
      ) : payments.length === 0 ? (
        <div className="ll-units-empty-table">
          {isRtl ? 'لا توجد دفعات مسجلة.' : 'No rent payments recorded yet.'}
        </div>
      ) : (
        <div className="ll-table-wrap">
          <table className="ll-ledger-table">
            <thead>
              <tr>
                <th>{isRtl ? 'المستأجر والوحدة' : 'Tenant and unit'}</th>
                <th>{isRtl ? 'عن' : 'For'}</th>
                <th>{isRtl ? 'تاريخ الدفع' : 'Paid on'}</th>
                <th>{isRtl ? 'الطريقة' : 'Method'}</th>
                <th className="is-num">{isRtl ? 'المبلغ' : 'Amount'}</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((payment) => (
                <tr key={payment.id}>
                  <td>
                    <div className="ll-cell-stack">
                      <span className="ll-ledger-tenant">
                        <bdi>{payment.tenantName}</bdi>
                      </span>
                      <span className="ll-ledger-unit-sub">
                        {formatPlace(payment.buildingName, payment.unitNumber, isRtl)}
                      </span>
                    </div>
                  </td>
                  <td data-label={isRtl ? 'عن' : 'For'}>
                    {formatLedgerMonthLabel(
                      payment.periodMonth.slice(0, 7),
                      isRtl
                    )}
                  </td>
                  <td data-label={isRtl ? 'تاريخ الدفع' : 'Paid on'}>{formatPaymentDate(payment.paidAt, isRtl)}</td>
                  <td data-label={isRtl ? 'الطريقة' : 'Method'}>
                    {getPaymentMethodLabel(payment.method, isRtl)}
                  </td>
                  <td
                    className="is-num ll-ledger-money"
                    data-label={isRtl ? 'المبلغ' : 'Amount'}
                  >
                    {formatCurrencyExact(payment.amount)}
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
