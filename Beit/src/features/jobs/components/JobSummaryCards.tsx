import { CheckCircle2, ClipboardList, RotateCcw, Wrench } from "lucide-react";
import { useLanguage } from "../../i18n/useLanguage";
import { formatNumber } from "../../../utils/format";
import type { JobQuickFilter, JobSummary } from "../types";

type Props = {
  summary: JobSummary;
  activeFilter: JobQuickFilter | null;
  onFilterChange: (filter: JobQuickFilter) => void;
};

export default function JobSummaryCards({
  summary,
  activeFilter,
  onFilterChange,
}: Props) {
  const { lang, t } = useLanguage();
  const cards = [
    {
      filter: "assigned" as const,
      icon: ClipboardList,
      label: t("technician.summary.assigned"),
      value: summary.assigned,
    },
    {
      filter: "in_progress" as const,
      icon: Wrench,
      label: t("technician.summary.inProgress"),
      value: summary.inProgress,
    },
    {
      filter: "reopened" as const,
      icon: RotateCcw,
      label: t("technician.summary.reopened"),
      value: summary.reopened,
    },
    {
      filter: "completed_this_month" as const,
      icon: CheckCircle2,
      label: t("technician.summary.completedThisMonth"),
      value: summary.completedThisMonth,
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({ filter, icon: Icon, label, value }) => {
        const selected = activeFilter === filter;
        return (
          <button
            key={filter}
            type="button"
            aria-pressed={selected}
            onClick={() => onFilterChange(filter)}
            className={[
              "flex min-h-24 cursor-pointer items-center justify-between gap-3 rounded-xl border bg-white p-4 text-start shadow-xs transition hover:border-[#0d7a6c]/50 hover:shadow-sm",
              selected
                ? "border-[#0d7a6c] ring-2 ring-[#0d7a6c]/15"
                : "border-slate-200",
            ].join(" ")}
          >
            <div className="min-w-0">
              <p className="m-0 text-xs font-medium text-slate-500">{label}</p>
              <p className="m-0 mt-1 text-2xl font-bold text-[#0a1f44]">
                {formatNumber(value, lang)}
              </p>
            </div>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#0d7a6c]/10 text-[#0d7a6c]">
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <span className="sr-only">
              {t(selected ? "technician.summary.filterSelected" : "technician.summary.filterAction")}
            </span>
          </button>
        );
      })}
    </div>
  );
}
