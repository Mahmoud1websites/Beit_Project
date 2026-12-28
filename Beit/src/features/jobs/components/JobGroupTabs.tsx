import { useLanguage } from "../../i18n/useLanguage";
import type { JobGroup } from "../types";

type Props = {
  group: JobGroup;
  onChange: (group: "active" | "completed") => void;
};

export default function JobGroupTabs({ group, onChange }: Props) {
  const { t } = useLanguage();
  const tabs = [
    { id: "active" as const, label: t("technician.groups.active") },
    { id: "completed" as const, label: t("technician.groups.completed") },
  ];

  return (
    <div
      role="group"
      aria-label={t("technician.groups.label")}
      className="inline-flex max-w-full rounded-lg border border-slate-200 bg-white p-1"
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          aria-pressed={group === tab.id}
          onClick={() => onChange(tab.id)}
          className={[
            "min-h-11 cursor-pointer rounded-md px-4 text-sm font-semibold transition",
            group === tab.id
              ? "bg-[#0a1f44] text-white"
              : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
          ].join(" ")}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
