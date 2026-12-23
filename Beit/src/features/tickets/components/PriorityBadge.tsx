import type { TranslationKey } from "../../i18n/dictionaries";
import { useLanguage } from "../../i18n/useLanguage";
import type { TicketPriority } from "../../jobs/types";

const LABELS: Record<TicketPriority, TranslationKey> = {
  low: "technician.priority.low",
  medium: "technician.priority.medium",
  high: "technician.priority.high",
  urgent: "technician.priority.urgent",
};

const CLASSES: Record<TicketPriority, string> = {
  low: "bg-slate-100 text-slate-700",
  medium: "bg-sky-50 text-sky-700",
  high: "bg-orange-50 text-orange-800",
  urgent: "bg-rose-100 text-rose-800 ring-1 ring-inset ring-rose-300",
};

export default function PriorityBadge({
  priority,
}: {
  priority: TicketPriority;
}) {
  const { t } = useLanguage();

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${CLASSES[priority]}`}
    >
      {t(LABELS[priority])}
    </span>
  );
}
