import { Building2, MapPin, Phone, Tag } from "lucide-react";
import { useLanguage } from "../../i18n/useLanguage";
import type { JobDetail } from "../types";
import { formatNumber } from "../../../utils/format";

type Props = {
  job: JobDetail;
};

export default function JobInfoPanel({ job }: Props) {
  const { isRtl, lang, t } = useLanguage();
  const address = [job.address, job.city].filter(Boolean).join(", ");
  const mapUrl = address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
    : null;
  const unitAndFloor =
    job.floor === null
      ? t("technician.info.unit", { unit: job.unitNumber })
      : t("technician.info.unitFloor", {
          unit: job.unitNumber,
          floor: formatNumber(job.floor, lang),
        });

  return (
    <section
      aria-labelledby="job-location-title"
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
    >
      <h3
        id="job-location-title"
        className="m-0 text-sm font-semibold text-slate-900"
      >
        {t("technician.info.locationTitle")}
      </h3>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="flex min-w-0 gap-3">
          <Building2
            className="mt-0.5 size-4 shrink-0 text-[#0d7a6c]"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="m-0 text-xs font-medium text-slate-500">
              {t("technician.info.building")}
            </p>
            <p className="m-0 mt-0.5 break-words text-sm font-semibold text-slate-800">
              {job.buildingName}
            </p>
            <p className="m-0 mt-0.5 text-sm text-slate-600">{unitAndFloor}</p>
          </div>
        </div>

        <div className="flex min-w-0 gap-3">
          <MapPin
            className="mt-0.5 size-4 shrink-0 text-[#0d7a6c]"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="m-0 text-xs font-medium text-slate-500">
              {t("technician.info.address")}
            </p>
            {address ? (
              <p className="m-0 mt-0.5 break-words text-sm text-slate-700">
                {address}
              </p>
            ) : (
              <p className="m-0 mt-0.5 text-sm text-slate-500">
                {t("technician.info.noAddress")}
              </p>
            )}
            {mapUrl && (
              <a
                href={mapUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-[#0d7a6c] underline-offset-4 hover:underline"
              >
                {t("technician.info.openMaps")}
              </a>
            )}
          </div>
        </div>

        <div className="flex min-w-0 gap-3">
          <Tag
            className="mt-0.5 size-4 shrink-0 text-[#0d7a6c]"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="m-0 text-xs font-medium text-slate-500">
              {t("technician.info.category")}
            </p>
            <p className="m-0 mt-0.5 break-words text-sm font-semibold text-slate-800">
              {isRtl ? job.categoryNameAr : job.categoryName}
            </p>
          </div>
        </div>

        <div className="flex min-w-0 gap-3">
          <Phone
            className="mt-0.5 size-4 shrink-0 text-[#0d7a6c]"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="m-0 text-xs font-medium text-slate-500">
              {t("technician.info.tenant")}
            </p>
            <p className="m-0 mt-0.5 break-words text-sm font-semibold text-slate-800">
              {job.tenant.fullName}
            </p>
            {job.tenant.phone ? (
              <a
                href={`tel:${job.tenant.phone}`}
                className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-[#0d7a6c] underline-offset-4 hover:underline"
              >
                <bdi dir="ltr">{job.tenant.phone}</bdi>
              </a>
            ) : (
              <p className="m-0 mt-0.5 text-sm text-slate-500">
                {t("common.noPhone")}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
