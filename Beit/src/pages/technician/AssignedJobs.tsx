import { ClipboardList } from "lucide-react";
import { useLanguage } from "../../features/i18n/useLanguage";

export default function AssignedJobs() {
  const { t } = useLanguage();

  return (
    <section className="space-y-5">
      <div>
        <h2 className="m-0 text-xl font-bold text-slate-900">
          {t("technician.jobs.title")}
        </h2>
        <p className="m-0 mt-1 text-sm text-slate-500">
          {t("technician.jobs.subtitle")}
        </p>
      </div>

      <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-6 text-center shadow-xs">
        <span className="flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
          <ClipboardList className="size-5" aria-hidden="true" />
        </span>
        <h3 className="mb-0 mt-3 text-sm font-semibold text-slate-900">
          {t("technician.jobs.emptyTitle")}
        </h3>
        <p className="mb-0 mt-1 max-w-sm text-sm text-slate-500">
          {t("technician.jobs.emptyDesc")}
        </p>
      </div>
    </section>
  );
}
