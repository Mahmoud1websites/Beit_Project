import { Link } from "react-router-dom";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { useLanguage } from "../../features/i18n/useLanguage";

type Props = {
  code?: string;
  title?: string;
  message?: string;
};

export default function ForbiddenPage({ code, title, message }: Props) {
  const { t, isRtl } = useLanguage();

  return (
    <main className="min-h-screen bg-[#f8fafc] font-['Inter',system-ui,sans-serif] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-[#0a1f44]/8 text-[#0a1f44]">
          <ShieldAlert className="size-7" aria-hidden="true" />
        </div>

        <p className="text-4xl font-bold tracking-tight text-[#0a1f44]">
          {code ?? t("admin.errors.forbiddenCode")}
        </p>
        <h1 className="mt-2 text-xl font-semibold text-slate-900">
          {title ?? t("admin.errors.forbiddenTitle")}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          {message ?? t("admin.errors.forbiddenMessage")}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-lg bg-[#0a1f44] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#132f63]"
          >
            <ArrowLeft
              className={`size-4 ${isRtl ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
            <span>{t("common.backHome")}</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
