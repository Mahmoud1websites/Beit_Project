import { useState } from 'react';
import { parseApiError } from '../../services/apiError';
import { resolveLeaseDocumentUrl } from '../../services/leaseService';
import type { LeaseTerms } from '../../types/landlord';
import { formatPlace } from '../../utils/place';
import { formatCurrencyExact } from '../../utils/rentLedgerUtils';

interface OfferedTermsCardProps {
  terms: LeaseTerms[];
  isRtl: boolean;
  onEdit: (terms: LeaseTerms) => void;
  onRemove: (terms: LeaseTerms) => Promise<void>;
}

function formatDeposit(terms: LeaseTerms, isRtl: boolean): string {
  if (terms.deposit !== null) return formatCurrencyExact(terms.deposit);
  const months = terms.depositMonths ?? 0;
  if (isRtl) return `${months} × الإيجار الشهري`;
  return `${months} ${months === 1 ? 'month' : 'months'} of rent`;
}

/** Lists the lease terms tenants see on Discover before requesting a unit. */
export function OfferedTermsCard({
  terms,
  isRtl,
  onEdit,
  onRemove,
}: OfferedTermsCardProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (terms.length === 0) return null;

  const handleRemove = async (item: LeaseTerms) => {
    setBusyId(item.id);
    setError(null);
    try {
      await onRemove(item);
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="ll-surface-card ll-leases-list-card">
      <div className="ll-leases-list-head">
        <div>
          <h2 className="ll-section-title">
            {isRtl
              ? 'الشروط المعروضة على المستأجرين'
              : 'Terms you offer to tenants'}
          </h2>
          <p className="ll-cell-secondary">
            {isRtl
              ? 'يرى المستأجر هذه الشروط قبل طلب وحدة شاغرة. شروط الوحدة تتقدم على شروط المبنى.'
              : 'Tenants see these before requesting a vacant unit. A unit’s own terms replace the building’s.'}
          </p>
        </div>
      </div>

      {error && (
        <div className="ll-alert-error" role="alert">
          {error}
        </div>
      )}

      <div className="ll-table-wrap">
        <table className="ll-leases-table">
          <thead>
            <tr>
              <th>{isRtl ? 'تنطبق على' : 'Applies to'}</th>
              <th>{isRtl ? 'المدة' : 'Duration'}</th>
              <th>{isRtl ? 'التأمين' : 'Deposit'}</th>
              <th>{isRtl ? 'موعد الدفع' : 'Rent is due'}</th>
              <th className="is-end">{isRtl ? 'الإجراءات' : 'Actions'}</th>
            </tr>
          </thead>
          <tbody>
            {terms.map((item) => (
              <tr key={item.id}>
                <td>
                  <div className="ll-cell-stack">
                    <span className="ll-cell-primary">
                      {item.unitNumber
                        ? formatPlace(item.buildingName, item.unitNumber, isRtl)
                        : isRtl
                          ? `كل وحدات ${item.buildingName}`
                          : `All units in ${item.buildingName}`}
                    </span>
                    {item.documentUrl && (
                      <a
                        className="ll-cell-secondary"
                        href={resolveLeaseDocumentUrl(item.documentUrl)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {item.documentName ?? 'PDF'}
                      </a>
                    )}
                  </div>
                </td>
                <td data-label={isRtl ? 'المدة' : 'Duration'}>
                  {isRtl
                    ? `${item.durationMonths} شهراً`
                    : `${item.durationMonths} months`}
                </td>
                <td className="is-num" data-label={isRtl ? 'التأمين' : 'Deposit'}>
                  {formatDeposit(item, isRtl)}
                </td>
                <td className="is-num" data-label={isRtl ? 'موعد الدفع' : 'Rent is due'}>
                  {isRtl
                    ? `اليوم ${item.paymentDueDay} من الشهر`
                    : `Day ${item.paymentDueDay} of the month`}
                </td>
                <td className="is-end">
                  <div className="ll-lease-actions">
                    <button
                      type="button"
                      className="ll-lease-btn"
                      onClick={() => onEdit(item)}
                    >
                      {isRtl ? 'تعديل' : 'Edit'}
                    </button>
                    <button
                      type="button"
                      className="ll-lease-btn"
                      disabled={busyId === item.id}
                      onClick={() => void handleRemove(item)}
                    >
                      {isRtl ? 'إزالة' : 'Remove'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
