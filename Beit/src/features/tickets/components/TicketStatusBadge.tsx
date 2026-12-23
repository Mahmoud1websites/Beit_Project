import type { TranslationKey } from "../../i18n/dictionaries";
import { useLanguage } from "../../i18n/useLanguage";
import type { TicketStatus } from "../../jobs/types";

const LABELS: Record<TicketStatus, TranslationKey> = {
  open: "technician.status.open",
  assigned: "technician.status.assigned",
  in_progress: "technician.status.inProgress",
  resolved: "technician.status.resolved",
  closed: "technician.status.closed",
  reopened: "technician.status.reopened",
};

const CLASSES: Record<TicketStatus, string> = {
  open: "bg-slate-100 text-slate-700 ring-slate-200",
  assigned: "bg-blue-50 text-blue-700 ring-blue-200",
  in_progress: "bg-amber-50 text-amber-800 ring-amber-200",
  resolved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  closed: "bg-slate-100 text-slate-600 ring-slate-200",
  reopened: "bg-rose-50 text-rose-700 ring-rose-200",
};

export default function TicketStatusBadge({ status }: { status: TicketStatus }) {
  const { t } = useLanguage();

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${CLASSES[status]}`}
    >
      {t(LABELS[status])}
    </span>
  );
}
