import { useParams } from "react-router-dom";
import { ArrowLeft, AlertCircle, Clock3 } from "lucide-react";
import { Link } from "react-router-dom";
import { useJobDetail } from "../../features/jobs/hooks";
import JobTransitionActions from "../../features/jobs/components/JobTransitionActions";
import JobInfoPanel from "../../features/jobs/components/JobInfoPanel";
import PriorityBadge from "../../features/tickets/components/PriorityBadge";
import PhotoGallery from "../../features/tickets/components/PhotoGallery";
import TicketStatusBadge from "../../features/tickets/components/TicketStatusBadge";
import TicketTimeline from "../../features/tickets/components/TicketTimeline";
import { useLanguage } from "../../features/i18n/useLanguage";
import { formatCurrency, formatDateTime } from "../../utils/format";
import { parseApiError } from "../../services/apiError";

export default function JobDetails() {
  const { id = "" } = useParams();
  const { isRtl, lang, t } = useLanguage();
  const jobQuery = useJobDetail(id);
  const job = jobQuery.data;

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

      {jobQuery.isLoading ? (
        <div
          role="status"
          aria-label={t("common.loading")}
          className="space-y-4"
        >
          <div className="h-24 animate-pulse rounded-xl bg-slate-200/70" />
          <div className="h-48 animate-pulse rounded-xl bg-slate-200/70" />
          <div className="h-40 animate-pulse rounded-xl bg-slate-200/70" />
        </div>
      ) : jobQuery.isError ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-slate-200 bg-white p-8 text-center shadow-xs">
          <AlertCircle className="size-8 text-rose-600" aria-hidden="true" />
          <div>
            <p className="m-0 text-sm font-semibold text-slate-900">
              {t("technician.errors.detailLoad")}
            </p>
            <p className="m-0 mt-1 text-sm text-slate-600">
              {parseApiError(jobQuery.error).message}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void jobQuery.refetch()}
            className="min-h-11 cursor-pointer rounded-lg bg-[#0a1f44] px-4 text-sm font-semibold text-white transition hover:bg-[#132f63]"
          >
            {t("common.retry")}
          </button>
        </div>
      ) : job ? (
        <>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="m-0 break-words text-xl font-bold text-slate-900">
                {job.title}
              </h2>
              <p className="m-0 mt-1 text-sm text-slate-500">
                {t("technician.details.updatedAt", {
                  date: formatDateTime(job.updatedAt, lang),
                })}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <PriorityBadge priority={job.priority} />
              <TicketStatusBadge status={job.status} />
            </div>
          </div>

          <JobTransitionActions job={job} />

          {job.status === "reopened" && (
            <div
              role="status"
              className="rounded-xl border border-amber-200 bg-amber-50 p-4"
            >
              <h3 className="m-0 text-sm font-semibold text-amber-900">
                {t("technician.details.reopenedTitle")}
              </h3>
              <p className="m-0 mt-1 whitespace-pre-wrap text-sm text-amber-900">
                {job.lastReopenReason ||
                  t("technician.details.noReopenReason")}
              </p>
            </div>
          )}

          {job.status === "resolved" && (
            <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <div>
                <h3 className="m-0 text-sm font-semibold text-emerald-900">
                  {t("technician.details.waitingForTenant")}
                </h3>
                <p className="m-0 mt-1 text-sm text-emerald-900">
                  {t("technician.details.repairCost", {
                    amount:
                      job.repairCost === null
                        ? t("technician.details.unknownCost")
                        : formatCurrency(job.repairCost, lang),
                  })}
                </p>
              </div>
              <div>
                <h4 className="m-0 mb-2 text-sm font-semibold text-emerald-950">
                  {t("technician.details.afterPhotos")}
                </h4>
                <PhotoGallery
                  images={job.images.filter((image) => image.type === "after")}
                  title={t("technician.details.afterPhotos")}
                />
              </div>
            </div>
          )}

          {job.status === "closed" && (
            <div
              role="status"
              className="rounded-xl border border-slate-200 bg-slate-100 p-4"
            >
              <h3 className="m-0 text-sm font-semibold text-slate-800">
                {t("technician.details.closedTitle")}
              </h3>
            </div>
          )}

          <JobInfoPanel job={job} />

          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
            <h3 className="m-0 text-sm font-semibold text-slate-900">
              {t("technician.details.description")}
            </h3>
            <p className="m-0 mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700">
              {job.description}
            </p>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
            <h3 className="m-0 mb-3 text-sm font-semibold text-slate-900">
              {t("technician.details.beforePhotos")}
            </h3>
            <PhotoGallery
              images={job.images.filter((image) => image.type === "before")}
              title={t("technician.details.beforePhotos")}
            />
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
            <div className="mb-4 flex items-center gap-2">
              <Clock3 className="size-4 text-[#0d7a6c]" aria-hidden="true" />
              <h3 className="m-0 text-sm font-semibold text-slate-900">
                {t("technician.details.timeline")}
              </h3>
            </div>
            <TicketTimeline history={job.history} />
          </section>
        </>
      ) : null}
    </section>
  );
}
