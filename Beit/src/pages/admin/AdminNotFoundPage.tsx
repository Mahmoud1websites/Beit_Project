import { Link } from "react-router-dom";
import { ArrowLeft, FileQuestion } from "lucide-react";
import { useLanguage } from "../../features/i18n/useLanguage";

export default function AdminNotFoundPage() {
  const { t, isRtl } = useLanguage();

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
      <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
        <FileQuestion className="size-6" aria-hidden="true" />
      </div>
      <p className="text-3xl font-bold text-[#0a1f44]">
        {t("admin.errors.notFoundCode")}
      </p>
      <h2 className="mt-2 text-lg font-semibold text-slate-900">
        {t("admin.errors.notFoundTitle")}
      </h2>
      <p className="mt-1.5 text-sm text-slate-500">
        {t("admin.errors.notFoundMessage")}
      </p>
      <Link
        to="/admin"
        className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#0a1f44] px-4 py-2 text-sm font-semibold text-white no-underline transition hover:bg-[#132f63]"
      >
        <ArrowLeft
          className={`size-4 ${isRtl ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
        <span>{t("admin.nav.stats")}</span>
      </Link>
    </div>
  );
}
