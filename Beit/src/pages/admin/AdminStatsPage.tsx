import { useQuery } from "@tanstack/react-query";
import { AlertCircle, BarChart2, Building2, DoorOpen, Users, Wrench } from "lucide-react";
import MonthlyChart from "../../components/admin/MonthlyChart";
import { fetchAdminStats } from "../../features/admin/statsApi";
import { useLanguage } from "../../features/i18n/useLanguage";
import { parseApiError } from "../../services/apiError";
import { getLocale } from "../../utils/locale";

export default function AdminStatsPage() {
  const { lang, t } = useLanguage();
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["admin", "stats"],
    queryFn: fetchAdminStats,
  });

  const number = new Intl.NumberFormat(getLocale(lang === "ar"));

  const isEmpty =
    data !== undefined &&
    data.landlords.total === 0 &&
    data.buildings.total === 0 &&
    data.units.total === 0 &&
    data.tickets.this_month === 0 &&
    data.monthly.every((m) => m.new_landlords === 0 && m.tickets === 0);

  const regions = data?.buildings.by_region
    .slice(0, 3)
    .map((item) => `${item.region} (${number.format(item.count)})`)
    .join(lang === "ar" ? "، " : ", ");

  const cards = data
    ? [
        {
          icon: Users,
          label: t("admin.stats.totalLandlords"),
          value: data.landlords.total,
          detail: t("admin.stats.verifiedPending", {
            verified: number.format(data.landlords.verified),
            pending: number.format(data.landlords.pending),
          }),
        },
        {
          icon: Building2,
          label: t("admin.stats.totalBuildings"),
          value: data.buildings.total,
          detail: regions
            ? t("admin.stats.acrossRegions", { regions })
            : t("admin.stats.noRegions"),
        },
        {
          icon: DoorOpen,
          label: t("admin.stats.totalUnits"),
          value: data.units.total,
          detail: t("admin.stats.occupiedPct", {
            pct: number.format(data.units.occupancy_pct),
          }),
        },
        {
          icon: Wrench,
          label: t("admin.stats.monthlyTickets"),
          value: data.tickets.this_month,
          detail: t("admin.stats.avgResolution", {
            days: number.format(data.tickets.avg_resolution_days),
          }),
        },
      ]
    : [];

  return (
    <section className="space-y-5">
      <div>
        <h2 className="m-0 text-xl font-bold text-slate-900">{t("admin.stats.title")}</h2>
        <p className="m-0 mt-1 text-sm text-slate-500">{t("admin.stats.subtitle")}</p>
      </div>

      {isLoading ? (
        <div
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          role="status"
          aria-label={t("common.loading")}
        >
          {[0, 1, 2, 3].map((card) => (
            <div key={card} className="h-32 animate-pulse rounded-xl bg-slate-200/70" />
          ))}
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-slate-200 bg-white p-10 text-center shadow-xs">
          <div className="flex size-11 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <AlertCircle className="size-5" aria-hidden="true" />
          </div>
          <div>
            <p className="m-0 text-sm font-semibold text-slate-900">
              {t("admin.stats.loadError")}
            </p>
            <p className="m-0 mt-1 text-xs text-slate-500">{parseApiError(error).message}</p>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            className="cursor-pointer rounded-lg bg-[#0a1f44] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#132f63]"
          >
            {t("common.retry")}
          </button>
        </div>
      ) : isEmpty ? (
        <div className="flex flex-col items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-10 text-center shadow-xs">
          <div className="flex size-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <BarChart2 className="size-5" aria-hidden="true" />
          </div>
          <p className="m-0 text-sm font-semibold text-slate-900">{t("admin.stats.emptyTitle")}</p>
          <p className="m-0 text-xs text-slate-500">{t("admin.stats.emptyDesc")}</p>
        </div>
      ) : (
        <>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map(({ icon: Icon, label, value, detail }) => (
            <article
              key={label}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="m-0 text-sm font-medium text-slate-500">{label}</h3>
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#0d7a6c]/10 text-[#0d7a6c]">
                  <Icon className="size-4.5" aria-hidden="true" />
                </span>
              </div>
              <p className="m-0 mt-2 text-3xl font-bold text-[#0a1f44]">{number.format(value)}</p>
              <p className="m-0 mt-1 text-xs text-slate-500">{detail}</p>
            </article>
          ))}
        </div>
        {data && <MonthlyChart data={data.monthly} />}
        </>
      )}
    </section>
  );
}