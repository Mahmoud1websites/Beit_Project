import { Building2, ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { useLanguage } from "../../i18n/useLanguage";
import { formatNumber, formatRelativeTime } from "../../../utils/format";
import type { JobListItem } from "../types";
import PriorityBadge from "../../tickets/components/PriorityBadge";
import TicketStatusBadge from "../../tickets/components/TicketStatusBadge";

type Props = {
  job: JobListItem;
};

export default function JobCard({ job }: Props) {
  const { isRtl, lang, t } = useLanguage();
  const location = [job.address, job.city].filter(Boolean).join(", ");
  const assignedAt = job.assignedAt ?? job.createdAt;
  const unitAndFloor =
    job.floor === null
      ? job.unitNumber
      : t("technician.jobs.unitFloor", {
          unit: job.unitNumber,
          floor: formatNumber(job.floor, lang),
        });

  return (
    <Link
      to={`/technician/jobs/${encodeURIComponent(job.id)}`}
      aria-label={t("technician.jobs.openJob", { title: job.title })}
      className="group grid min-h-32 grid-cols-[5.5rem_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 text-start no-underline shadow-xs transition hover:border-[#0d7a6c]/45 hover:shadow-sm sm:grid-cols-[7rem_minmax(0,1fr)_auto] sm:gap-4 sm:p-4"
    >
      <div className="flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-slate-100 text-slate-400">
        {job.thumbnail ? (
          <img
            src={job.thumbnail}
            alt={t("technician.jobs.thumbnailAlt", { title: job.title })}
            loading="lazy"
            className="size-full object-cover"
          />
        ) : (
          <Building2 className="size-7" aria-hidden="true" />
        )}
      </div>

      <div className="min-w-0">
        <div className="mb-1.5 flex flex-wrap items-center gap-2">
          <PriorityBadge priority={job.priority} />
          <TicketStatusBadge status={job.status} />
        </div>
        <h3 className="m-0 line-clamp-2 text-sm font-bold text-slate-900 sm:text-base">
          {job.title}
        </h3>
        <p className="m-0 mt-1 truncate text-sm font-medium text-slate-700">
          {job.buildingName}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
          {location && (
            <span className="inline-flex min-w-0 items-center gap-1">
              <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{location}</span>
            </span>
          )}
          <span>{unitAndFloor}</span>
          <span>{isRtl ? job.categoryNameAr : job.categoryName}</span>
        </div>
        <time
          dateTime={assignedAt}
          className="mt-1.5 block text-xs text-slate-500"
        >
          {t("technician.jobs.assignedTime", {
            time: formatRelativeTime(assignedAt, lang),
          })}
        </time>
      </div>

      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg text-slate-400 transition group-hover:bg-[#0d7a6c]/10 group-hover:text-[#0d7a6c]">
        {isRtl ? (
          <ChevronLeft className="size-5" aria-hidden="true" />
        ) : (
          <ChevronRight className="size-5" aria-hidden="true" />
        )}
      </span>
    </Link>
  );
}
