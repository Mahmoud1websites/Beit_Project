import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { BriefcaseBusiness, Home, LogOut, Menu, X } from "lucide-react";
import { useAuth } from "../../features/auth/useAuth";
import { useLanguage } from "../../features/i18n/useLanguage";

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "T";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function TechnicianLayout() {
  const { user, logout } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!sidebarOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSidebarOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [sidebarOpen]);

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  const initials = getInitials(user?.full_name ?? "");
  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    [
      "flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
      isActive
        ? "bg-[#0a1f44] text-white shadow-xs"
        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
    ].join(" ");

  return (
    <div className="flex min-h-dvh bg-[#f8fafc] font-['Inter',system-ui,sans-serif] text-slate-900 [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-[#0d7a6c]">
      <a
        href="#technician-main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-[#0a1f44] focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        {t("technician.header.skipToContent")}
      </a>

      {sidebarOpen && (
        <button
          type="button"
          aria-label={t("common.close")}
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 cursor-default bg-slate-950/35 backdrop-blur-[1px] lg:hidden"
        />
      )}

      <aside
        aria-label={t("technician.headerTitle")}
        className={[
          "fixed inset-y-0 start-0 z-50 flex w-72 max-w-[85vw] shrink-0 flex-col border-e border-slate-200 bg-white transition-transform duration-200 lg:static lg:w-64 lg:translate-x-0",
          sidebarOpen
            ? "translate-x-0"
            : "max-lg:ltr:-translate-x-full max-lg:rtl:translate-x-full",
        ].join(" ")}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-100 px-4">
          <Link
            to="/technician/jobs"
            onClick={() => setSidebarOpen(false)}
            className="flex min-h-11 items-center gap-2 text-slate-900 no-underline"
          >
            <span className="flex size-8 items-center justify-center rounded-lg bg-[#0a1f44] text-white">
              <Home className="size-4" aria-hidden="true" />
            </span>
            <span className="text-base font-bold tracking-tight">
              {t("common.brand")}
            </span>
          </Link>
          <div className="flex items-center gap-1.5">
            <span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-500">
              {t("technician.badge")}
            </span>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label={t("common.close")}
              className="inline-flex size-11 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          <NavLink
            to="/technician/jobs"
            onClick={() => setSidebarOpen(false)}
            className={navLinkClass}
          >
            <BriefcaseBusiness className="size-4 shrink-0" aria-hidden="true" />
            <span>{t("technician.nav.jobs")}</span>
          </NavLink>
        </nav>

        <div className="border-t border-slate-200 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between gap-2 rounded-xl px-1.5 py-1.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#0d7a6c] text-xs font-bold text-white"
                aria-hidden="true"
              >
                {initials}
              </div>
              <div className="min-w-0 text-start">
                <p className="truncate text-xs font-semibold text-slate-900">
                  {user?.full_name}
                </p>
                <p className="truncate text-[11px] text-slate-500">{user?.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title={t("technician.footer.signOut")}
              aria-label={t("technician.footer.signOut")}
              className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
            >
              <LogOut className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white px-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label={t("technician.header.openMenu")}
              aria-expanded={sidebarOpen}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="size-4" aria-hidden="true" />
            </button>
            <h1 className="m-0 truncate text-sm font-semibold text-slate-900 sm:text-lg">
              {t("technician.headerTitle")}
            </h1>
          </div>

          <div
            role="group"
            aria-label={t("technician.languageLabel")}
            className="inline-flex shrink-0 items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5"
          >
            <button
              type="button"
              onClick={() => setLang("en")}
              aria-pressed={lang === "en"}
              className={[
                "min-h-10 cursor-pointer rounded-md px-2.5 text-xs font-semibold transition",
                lang === "en"
                  ? "bg-[#0a1f44] text-white"
                  : "text-slate-600 hover:text-slate-900",
              ].join(" ")}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang("ar")}
              aria-pressed={lang === "ar"}
              className={[
                "min-h-10 cursor-pointer rounded-md px-2.5 text-xs font-semibold transition",
                lang === "ar"
                  ? "bg-[#0a1f44] text-white"
                  : "text-slate-600 hover:text-slate-900",
              ].join(" ")}
            >
              العربية
            </button>
          </div>
        </header>

        <main
          id="technician-main"
          tabIndex={-1}
          className="w-full flex-1 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] outline-none sm:p-6 lg:p-8"
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
