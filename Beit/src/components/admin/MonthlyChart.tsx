import { useLanguage } from "../../features/i18n/useLanguage";
import { getLocale } from "../../utils/locale";

type MonthlyPoint = { month: string; new_landlords: number; tickets: number };

type Props = { data: MonthlyPoint[] };

const LANDLORD_COLOR = "bg-[#0a1f44]";
const TICKET_COLOR = "bg-[#0d7a6c]";

// Round the top of the scale up to a tidy number so the grid lines are even.
function niceMax(value: number): number {
  if (value <= 4) return 4;
  const step = Math.pow(10, Math.floor(Math.log10(value)));
  return Math.ceil(value / step) * step;
}

// Grouped bars built with flexbox, so the month order and the value axis
// flip automatically in RTL.
export default function MonthlyChart({ data }: Props) {
  const { lang, t } = useLanguage();
  const locale = getLocale(lang === "ar");
  const number = new Intl.NumberFormat(locale);
  const monthFormatter = new Intl.DateTimeFormat(locale, {
    month: "short",
    timeZone: "UTC",
  });

  const max = niceMax(
    Math.max(0, ...data.flatMap((point) => [point.new_landlords, point.tickets]))
  );
  const ticks = [1, 0.75, 0.5, 0.25, 0].map((fraction) => Math.round(max * fraction));

  const series = [
    { key: "new_landlords" as const, label: t("admin.stats.chartLandlords"), color: LANDLORD_COLOR },
    { key: "tickets" as const, label: t("admin.stats.chartTickets"), color: TICKET_COLOR },
  ];

  const monthLabel = (month: string) =>
    monthFormatter.format(new Date(`${month}-01T00:00:00Z`));

  return (
    <figure className="m-0 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <figcaption className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="m-0 text-sm font-semibold text-slate-900">
          {t("admin.stats.chartTitle")}
        </h3>
        <ul className="m-0 flex list-none items-center gap-4 p-0 text-xs text-slate-600">
          {series.map((item) => (
            <li key={item.key} className="flex items-center gap-1.5">
              <span className={`size-2.5 rounded-sm ${item.color}`} aria-hidden="true" />
              {item.label}
            </li>
          ))}
        </ul>
      </figcaption>

      <div className="mt-5 flex gap-3" aria-hidden="true">
        <div className="flex h-56 flex-col justify-between pb-0 text-xs text-slate-400">
          {ticks.map((tick, index) => (
            <span key={index} className="-my-1.5 leading-none">
              {number.format(tick)}
            </span>
          ))}
        </div>

        <div className="relative min-w-0 flex-1">
          <div className="absolute inset-x-0 top-0 flex h-56 flex-col justify-between">
            {ticks.map((_, index) => (
              <div key={index} className="border-t border-slate-100" />
            ))}
          </div>

          <div className="relative flex h-56 items-end gap-2 sm:gap-4">
            {data.map((point) => (
              <div
                key={point.month}
                className="flex h-full min-w-0 flex-1 items-end justify-center gap-1"
              >
                {series.map((item) => (
                  <div
                    key={item.key}
                    title={`${monthLabel(point.month)}, ${item.label}: ${number.format(point[item.key])}`}
                    className={`w-full max-w-7 rounded-t ${item.color}`}
                    style={{
                      height: `${(point[item.key] / max) * 100}%`,
                      minHeight: point[item.key] > 0 ? 2 : 0,
                    }}
                  />
                ))}
              </div>
            ))}
          </div>

          <div className="mt-2 flex gap-2 sm:gap-4">
            {data.map((point) => (
              <span
                key={point.month}
                className="min-w-0 flex-1 text-center text-xs text-slate-500"
              >
                {monthLabel(point.month)}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* The same numbers for screen readers */}
      <div className="sr-only">
        <table>
          <caption>{t("admin.stats.chartTitle")}</caption>
          <thead>
            <tr>
              <th scope="col" />
              {series.map((item) => (
                <th key={item.key} scope="col">
                  {item.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((point) => (
              <tr key={point.month}>
                <th scope="row">{monthLabel(point.month)}</th>
                {series.map((item) => (
                  <td key={item.key}>{number.format(point[item.key])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}