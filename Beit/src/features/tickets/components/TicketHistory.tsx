import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { SkeletonBlock } from '../../../components/ui/LandlordSkeleton';
import { translateMessage } from '../../i18n/serverMessages';
import { parseApiError } from '../../../services/apiError';
import {
  fetchTicketHistory,
  type TicketHistoryViewer,
} from '../../../services/ticketHistoryService';
import type { TicketStatus } from '../../jobs/types';
import { getTicketStatusLabel } from '../../../utils/maintenancePayUtils';
import { getLocale } from '../../../utils/locale';

interface TicketHistoryProps {
  ticketId: string;
  viewer: TicketHistoryViewer;
  isRtl?: boolean;
}

const ROLE_LABELS: Record<string, [en: string, ar: string]> = {
  admin: ['Admin', 'مسؤول'],
  landlord: ['Landlord', 'مالك'],
  tenant: ['Tenant', 'مستأجر'],
  technician: ['Technician', 'فني'],
};

function formatWhen(value: string, isRtl: boolean): string {
  return new Intl.DateTimeFormat(getLocale(isRtl), {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

/** Button that opens the list of status changes recorded for one ticket. */
export function TicketHistory({
  ticketId,
  viewer,
  isRtl = false,
}: TicketHistoryProps) {
  const [open, setOpen] = useState(false);
  const historyQuery = useQuery({
    queryKey: [viewer, 'ticket-history', ticketId],
    queryFn: () => fetchTicketHistory(viewer, ticketId),
    enabled: open,
  });

  return (
    <div className="ticket-history">
      <button
        type="button"
        className="ticket-history-toggle"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        {open
          ? isRtl
            ? 'إخفاء السجل'
            : 'Hide history'
          : isRtl
            ? 'عرض السجل'
            : 'Show history'}
      </button>

      {open &&
        (historyQuery.isPending ? (
          <div
            className="ticket-history-list"
            role="status"
            aria-label={isRtl ? 'جارٍ تحميل السجل' : 'Loading history'}
          >
            <SkeletonBlock className="ll-sk-sub" />
            <SkeletonBlock className="ll-sk-sub" />
          </div>
        ) : historyQuery.isError ? (
          <p className="ll-field-error" role="alert">
            {parseApiError(historyQuery.error).message}
          </p>
        ) : historyQuery.data.length === 0 ? (
          <p className="ll-field-help">
            {isRtl ? 'لا توجد تغييرات مسجلة بعد.' : 'No changes recorded yet.'}
          </p>
        ) : (
          <ol className="ticket-history-list">
            {historyQuery.data.map((entry, index) => (
              <li key={`${entry.changedAt}-${index}`}>
                <strong>
                  {getTicketStatusLabel(entry.newStatus as TicketStatus, isRtl)}
                </strong>{' '}
                {formatWhen(entry.changedAt, isRtl)}
                <span>
                  <bdi>{entry.changedByName}</bdi>
                  {ROLE_LABELS[entry.changedByRole] &&
                    ` (${ROLE_LABELS[entry.changedByRole][isRtl ? 1 : 0]})`}
                </span>
                {entry.note && <span dir="auto">{translateMessage(entry.note)}</span>}
              </li>
            ))}
          </ol>
        ))}
    </div>
  );
}
