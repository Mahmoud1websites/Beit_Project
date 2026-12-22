import { ArrowLeft, Wrench } from "lucide-react";
import { Link } from "react-router-dom";
import { useLanguage } from "../../features/i18n/useLanguage";

export default function JobDetails() {
  const { isRtl, t } = useLanguage();

  return (
    <section className="space-y-5">
      <Link
        to="/technician/jobs"
        className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-semibold text-[#0a1f44] underline-offset-4 hover:underline"
      >
        <ArrowLeft
          className={`size-4 ${isRtl ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
        <span>{t("technician.details.backToJobs")}</span>
      </Link>

      <div>
        <h2 className="m-0 text-xl font-bold text-slate-900">
          {t("technician.details.title")}
        </h2>
        <p className="m-0 mt-1 text-sm text-slate-500">
          {t("technician.details.subtitle")}
        </p>
      </div>

      <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-6 text-center shadow-xs">
        <span className="flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
          <Wrench className="size-5" aria-hidden="true" />
        </span>
        <h3 className="mb-0 mt-3 text-sm font-semibold text-slate-900">
          {t("technician.details.emptyTitle")}
        </h3>
        <p className="mb-0 mt-1 max-w-sm text-sm text-slate-500">
          {t("technician.details.emptyDesc")}
        </p>
      </div>
    </section>
  );
}
