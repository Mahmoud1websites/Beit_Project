import { useLanguage } from "../../features/i18n/useLanguage";

/** Neutral page outline shown while the session is checked, before the role's layout loads. */
export default function PageSkeleton() {
  const { tx } = useLanguage();
  return (
    <div
      className="flex min-h-screen bg-slate-50"
      role="status"
      aria-label={tx("Loading page", "جارٍ تحميل الصفحة")}
    >
      <div className="hidden w-64 shrink-0 space-y-3 border-e border-slate-200 bg-white p-5 md:block">
        <div className="mb-8 h-9 w-32 animate-pulse rounded-lg bg-slate-200" />
        {[0, 1, 2, 3, 4].map((item) => (
          <div key={item} className="h-9 animate-pulse rounded-lg bg-slate-100" />
        ))}
      </div>
      <div className="flex-1 space-y-6 p-6">
        <div className="h-8 w-56 animate-pulse rounded-lg bg-slate-200" />
        <div className="grid gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-24 animate-pulse rounded-xl bg-slate-200/70" />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-xl bg-slate-200/70" />
      </div>
    </div>
  );
}
