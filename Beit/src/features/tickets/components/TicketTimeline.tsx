import { Clock3 } from "lucide-react";
import { useLanguage } from "../../i18n/useLanguage";
import type { TranslationKey } from "../../i18n/dictionaries";
import type { JobHistoryEntry } from "../../jobs/types";
import { formatDateTime } from "../../../utils/format";
import TicketStatusBadge from "./TicketStatusBadge";

const ROLE_LABELS: Record<string, TranslationKey> = {
  admin: "technician.roles.admin",
  landlord: "technician.roles.landlord",
  tenant: "technician.roles.tenant",
  technician: "technician.roles.technician",
};

type Props = {
  history: JobHistoryEntry[];
};

export default function TicketTimeline({ history }: Props) {
  const { lang, t } = useLanguage();

  if (history.length === 0) {
    return (
      <p className="m-0 rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
        {t("technician.timeline.empty")}
      </p>
    );
  }

  return (
    <ol className="m-0 list-none space-y-0 p-0">
      {history.map((entry, index) => (
        <li
          key={`${entry.newStatus}-${entry.changedAt}-${index}`}
          className="relative flex gap-3 pb-5 last:pb-0"
        >
          <div className="relative flex w-5 shrink-0 justify-center">
            {index < history.length - 1 && (
              <span
                className="absolute inset-y-5 w-px bg-slate-200"
                aria-hidden="true"
              />
            )}
            <span className="relative mt-1 flex size-5 items-center justify-center rounded-full bg-[#0d7a6c]/10 text-[#0d7a6c]">
              <Clock3 className="size-3" aria-hidden="true" />
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <TicketStatusBadge status={entry.newStatus} />
              <time
                dateTime={entry.changedAt}
                className="text-xs text-slate-500"
              >
                {formatDateTime(entry.changedAt, lang)}
              </time>
            </div>
            <p className="m-0 mt-1 text-sm text-slate-700">
              {t("technician.timeline.changedBy", {
                name: entry.changedByName,
                role: t(
                  ROLE_LABELS[entry.changedByRole] ??
                    "technician.roles.other"
                ),
              })}
            </p>
            {entry.note && (
              <p className="m-0 mt-1 whitespace-pre-wrap text-sm text-slate-600">
                {entry.note}
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
