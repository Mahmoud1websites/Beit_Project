import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import toast from 'react-hot-toast';
import { useOutletContext } from 'react-router-dom';
import { SkeletonBlock } from '../../components/ui/LandlordSkeleton';
import { parseApiError } from '../../services/apiError';
import {
  fetchLateFeePolicy,
  saveLateFeePolicy,
} from '../../services/lateFeeService';
import type { LandlordOutletContext, LateFeePolicy } from '../../types/landlord';
import { formatCurrencyExact } from '../../utils/rentLedgerUtils';

const POLICY_KEY = ['landlord', 'late-fee-policy'];
const EXAMPLE_RENT = 1000;

function LateFeeForm({
  policy,
  isRtl,
}: {
  policy: LateFeePolicy;
  isRtl: boolean;
}) {
  const queryClient = useQueryClient();
  const [enabled, setEnabled] = useState(policy.enabled);
  const [feeType, setFeeType] = useState(policy.feeType);
  const [amount, setAmount] = useState(String(policy.amount));
  const [graceDays, setGraceDays] = useState(String(policy.graceDays));

  const saveMutation = useMutation({
    mutationFn: saveLateFeePolicy,
    onSuccess: (saved) => {
      queryClient.setQueryData(POLICY_KEY, saved);
      toast.success(isRtl ? 'تم حفظ الإعدادات.' : 'Late fee settings saved.');
    },
  });

  const parsedAmount = Number(amount);
  const parsedDays = Number(graceDays);
  const amountIsValid =
    parsedAmount > 0 && (feeType === 'fixed' || parsedAmount <= 100);
  const daysAreValid =
    graceDays.trim() !== '' &&
    Number.isInteger(parsedDays) &&
    parsedDays >= 0 &&
    parsedDays <= 60;
  const exampleFee =
    feeType === 'fixed' ? parsedAmount : (EXAMPLE_RENT * parsedAmount) / 100;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!amountIsValid || !daysAreValid) return;
    saveMutation.mutate({
      enabled,
      feeType,
      amount: parsedAmount,
      graceDays: parsedDays,
    });
  };

  return (
    <form className="ll-form" onSubmit={handleSubmit} noValidate>
      <label className="ll-check-row">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(event) => setEnabled(event.target.checked)}
        />
        <span>
          {isRtl
            ? 'إضافة غرامة على الدفعات المتأخرة'
            : 'Charge a fee on late payments'}
        </span>
      </label>

      <div className="ll-form-grid">
        <label className="ll-field">
          <span className="ll-field-label">
            {isRtl ? 'نوع الغرامة' : 'Fee type'}
          </span>
          <select
            className="ll-select"
            value={feeType}
            disabled={!enabled}
            onChange={(event) =>
              setFeeType(event.target.value as LateFeePolicy['feeType'])
            }
          >
            <option value="percent">
              {isRtl ? 'نسبة من الدفعة' : 'Percent of the payment'}
            </option>
            <option value="fixed">
              {isRtl ? 'مبلغ ثابت (USD)' : 'Fixed amount (USD)'}
            </option>
          </select>
        </label>

        <label className="ll-field">
          <span className="ll-field-label">
            {feeType === 'percent'
              ? isRtl
                ? 'النسبة (%)'
                : 'Percent (%)'
              : isRtl
                ? 'المبلغ (USD)'
                : 'Amount (USD)'}
          </span>
          <input
            type="number"
            min="0.01"
            step="0.01"
            className={`ll-input${amountIsValid ? '' : ' is-invalid'}`}
            value={amount}
            disabled={!enabled}
            onChange={(event) => setAmount(event.target.value)}
          />
          {!amountIsValid && (
            <span className="ll-field-error">
              {feeType === 'percent'
                ? isRtl
                  ? 'أدخل نسبة بين 0 و 100.'
                  : 'Enter a percent above 0 and up to 100.'
                : isRtl
                  ? 'أدخل مبلغاً أكبر من 0.'
                  : 'Enter an amount above 0.'}
            </span>
          )}
        </label>

        <label className="ll-field">
          <span className="ll-field-label">
            {isRtl ? 'أيام السماح بعد الاستحقاق' : 'Days allowed after the due date'}
          </span>
          <input
            type="number"
            min="0"
            max="60"
            className={`ll-input${daysAreValid ? '' : ' is-invalid'}`}
            value={graceDays}
            disabled={!enabled}
            onChange={(event) => setGraceDays(event.target.value)}
          />
          {!daysAreValid && (
            <span className="ll-field-error">
              {isRtl ? 'أدخل عدداً بين 0 و 60.' : 'Enter a number from 0 to 60.'}
            </span>
          )}
        </label>
      </div>

      {enabled && amountIsValid && daysAreValid && (
        <p className="ll-field-help">
          {isRtl
            ? `مثال: إيجار ${formatCurrencyExact(EXAMPLE_RENT)} غير مدفوع بعد ${parsedDays} أيام من الاستحقاق يصبح ${formatCurrencyExact(EXAMPLE_RENT + exampleFee)}. تُضاف الغرامة مرة واحدة، ويمكنك إزالتها من أي فاتورة.`
            : `Example: a ${formatCurrencyExact(EXAMPLE_RENT)} rent still unpaid ${parsedDays} days after its due date becomes ${formatCurrencyExact(EXAMPLE_RENT + exampleFee)}. The fee is added once, and you can remove it from any bill.`}
        </p>
      )}

      {saveMutation.isError && (
        <div className="ll-alert-error" role="alert">
          {parseApiError(saveMutation.error).message}
        </div>
      )}

      <div className="ll-wizard-foot">
        <button
          type="submit"
          className="ll-btn-primary"
          disabled={saveMutation.isPending || !amountIsValid || !daysAreValid}
        >
          {saveMutation.isPending
            ? isRtl
              ? 'جاري الحفظ...'
              : 'Saving...'
            : isRtl
              ? 'حفظ'
              : 'Save'}
        </button>
      </div>
    </form>
  );
}

/** Landlord settings (`/landlord/settings`): the penalty for late payments. */
export function LandlordSettingsPage() {
  const { isRtl } = useOutletContext<LandlordOutletContext>();
  const policyQuery = useQuery({
    queryKey: POLICY_KEY,
    queryFn: fetchLateFeePolicy,
  });

  return (
    <>
      <section className="ll-page-header">
        <div>
          <h1 className="ll-page-title">{isRtl ? 'الإعدادات' : 'Settings'}</h1>
          <p className="ll-page-subtitle">
            {isRtl
              ? 'حدد غرامة التأخير على الإيجار وفواتير الصيانة.'
              : 'Set the late fee for rent and repair bills.'}
          </p>
        </div>
      </section>

      <section className="ll-surface-card ll-wizard-card ll-settings-card">
        <h2 className="ll-section-title">
          {isRtl ? 'غرامة التأخير' : 'Late payment fee'}
        </h2>
        {policyQuery.isPending ? (
          <div
            className="ll-skeleton-stack"
            role="status"
            aria-label={isRtl ? 'جارٍ تحميل الإعدادات' : 'Loading settings'}
          >
            <SkeletonBlock className="ll-sk-heading" />
            <SkeletonBlock className="ll-sk-input" />
            <SkeletonBlock className="ll-sk-input" />
          </div>
        ) : policyQuery.isError ? (
          <div className="ll-alert-error ll-alert-row" role="alert">
            <span>{parseApiError(policyQuery.error).message}</span>
            <button
              type="button"
              className="ll-btn-secondary"
              onClick={() => void policyQuery.refetch()}
            >
              {isRtl ? 'إعادة المحاولة' : 'Try again'}
            </button>
          </div>
        ) : (
          <LateFeeForm policy={policyQuery.data} isRtl={isRtl} />
        )}
      </section>
    </>
  );
}
