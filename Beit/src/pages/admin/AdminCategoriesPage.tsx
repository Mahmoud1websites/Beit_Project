import { GitFork } from "lucide-react";
import { useLanguage } from "../../features/i18n/useLanguage";

export default function AdminCategoriesPage() {
  const { t } = useLanguage();

  return (
    <section className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-[#0a1f44]/8 text-[#0a1f44]">
            <GitFork className="size-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="m-0 text-lg font-semibold text-slate-900">
              {t("admin.categories.title")}
            </h2>
            <p className="m-0 mt-0.5 text-sm text-slate-500">
              {t("admin.categories.subtitle")}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
