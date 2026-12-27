import { useState } from 'react';
import toast from 'react-hot-toast';
import { parseApiError } from '../../services/apiError';
import { formatCurrencyExact } from '../../utils/rentLedgerUtils';

interface LateFeeNoteProps {
  amount: number;
  isRtl: boolean;
  /** True when the fee comes on top of the amount shown next to it. */
  added?: boolean;
  /** Present when the landlord may still remove the fee. */
  onRemove?: () => Promise<void>;
}

/** Shows the late fee inside a bill's amount, with a button to remove it. */
export function LateFeeNote({ amount, isRtl, added = false, onRemove }: LateFeeNoteProps) {
  const [removing, setRemoving] = useState(false);
  if (amount <= 0) return null;

  const handleRemove = async () => {
    if (!onRemove) return;
    setRemoving(true);
    try {
      await onRemove();
      toast.success(isRtl ? 'تمت إزالة الغرامة.' : 'Late fee removed.');
    } catch (error) {
      toast.error(parseApiError(error).message);
      setRemoving(false);
    }
  };

  return (
    <div className="ll-late-fee-note">
      <span>
        {added
          ? isRtl
            ? `+ غرامة تأخير ${formatCurrencyExact(amount)}`
            : `+ ${formatCurrencyExact(amount)} late fee`
          : isRtl
            ? `تشمل غرامة تأخير ${formatCurrencyExact(amount)}`
            : `Includes ${formatCurrencyExact(amount)} late fee`}
      </span>
      {onRemove && (
        <button
          type="button"
          className="ticket-history-toggle"
          disabled={removing}
          onClick={() => void handleRemove()}
        >
          {isRtl ? 'إزالة الغرامة' : 'Remove fee'}
        </button>
      )}
    </div>
  );
}
