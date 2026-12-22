import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart2,
  Bell,
  GitFork,
  Home,
  LogOut,
  Menu,
  Shield,
  X,
} from "lucide-react";
import { useAuth } from "../../features/auth/useAuth";
import { useLanguage } from "../../features/i18n/useLanguage";
import { fetchPendingLandlordsCount } from "../../features/admin/api";

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "SA";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement | null>(null);

  const { data: pendingCount = 0 } = useQuery({
    queryKey: ["admin", "pending-landlords-count"],
    queryFn: fetchPendingLandlordsCount,
    staleTime: 30_000,
    retry: false,
  });

  useEffect(() => {
    if (!sidebarOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSidebarOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [sidebarOpen]);

  useEffect(() => {
    if (!bellOpen) return;

    const onPointerDown = (event: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(event.target as Node)) {
        setBellOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setBellOpen(false);
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [bellOpen]);

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  const initials = getInitials(user?.full_name || "System Admin");

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    [
      "flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
      isActive
        ? "bg-[#0a1f44] text-white shadow-xs"
        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
    ].join(" ");

  return (
    <div className="flex min-h-screen bg-[#f8fafc] font-['Inter',system-ui,sans-serif] text-slate-900 [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-[#0d7a6c]">
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-[#0a1f44] focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        {t("admin.header.skipToContent")}
      </a>
      {/* Mobile drawer backdrop */}
      {sidebarOpen && (
        <div
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/35 backdrop-blur-[1px] lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        aria-label={t("admin.headerTitle")}
        className={[
          "fixed inset-y-0 start-0 z-50 flex w-64 shrink-0 flex-col border-e border-slate-200 bg-white transition-[transform,visibility] duration-200 lg:static lg:translate-x-0",
          sidebarOpen
            ? "translate-x-0"
            : "max-lg:invisible max-lg:ltr:-translate-x-full max-lg:rtl:translate-x-full",
        ].join(" ")}
      >
        {/* Sidebar Top Brand */}
        <div className="flex h-16 items-center justify-between px-4 border-b border-slate-100">
          <Link
            to="/admin"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-2 text-slate-900 no-underline"
          >
            <span className="flex size-7 items-center justify-center rounded-lg bg-[#0a1f44] text-white">
              <Home className="size-4" aria-hidden="true" />
            </span>
            <span className="text-base font-bold tracking-tight">
              {t("common.brand")}
            </span>
          </Link>

          <div className="flex items-center gap-1.5">
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-500">
              {t("admin.badge")}
            </span>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label={t("common.close")}
              className="inline-flex size-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Sidebar Navigation */}
        <nav className="flex-1 space-y-1 px-3 py-4">
          <NavLink
            to="/admin"
            end
            onClick={() => setSidebarOpen(false)}
            className={navLinkClass}
          >
            <span className="flex items-center gap-3">
              <BarChart2 className="size-4 shrink-0" aria-hidden="true" />
              <span>{t("admin.nav.stats")}</span>
            </span>
          </NavLink>

          <NavLink
            to="/admin/landlords"
            onClick={() => setSidebarOpen(false)}
            className={navLinkClass}
          >
            {({ isActive }) => (
              <>
                <span className="flex items-center gap-3">
                  <Shield className="size-4 shrink-0" aria-hidden="true" />
                  <span>{t("admin.nav.landlords")}</span>
                </span>
                {pendingCount > 0 && (
                  <span
                    aria-label={t("admin.header.pendingAlert", { count: pendingCount })}
                    className={[
                      "inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none",
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-[#feeae3] text-[#c6601f]",
                    ].join(" ")}
                  >
                    {pendingCount}
                  </span>
                )}
              </>
            )}
          </NavLink>

          <NavLink
            to="/admin/categories"
            onClick={() => setSidebarOpen(false)}
            className={navLinkClass}
          >
            <span className="flex items-center gap-3">
              <GitFork className="size-4 shrink-0" aria-hidden="true" />
              <span>{t("admin.nav.categories")}</span>
            </span>
          </NavLink>
        </nav>

        {/* Sidebar Footer: User info + Logout */}
        <div className="border-t border-slate-200 p-3">
          <div className="flex items-center justify-between gap-2 rounded-xl px-1.5 py-1.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#0d7a6c] text-xs font-bold text-white"
                aria-hidden="true"
              >
                {initials}
              </div>
              <div className="min-w-0 text-start">
                <p className="truncate text-xs font-semibold text-slate-900">
                  {user?.full_name || "System Admin"}
                </p>
                <p className="truncate text-[11px] text-slate-500">
                  {user?.email || "admin@beit.com"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              title={t("admin.footer.signOut")}
              aria-label={t("admin.footer.signOut")}
              className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-[#0a1f44]"
            >
              <LogOut className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label={t("admin.header.openMenu")}
              className="inline-flex size-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="size-4" aria-hidden="true" />
            </button>
            <h1 className="m-0 truncate text-base font-semibold text-slate-900 sm:text-lg">
              {t("admin.headerTitle")}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Segmented EN / العربية Toggle */}
            <div
              role="group"
              aria-label={t("admin.languageLabel")}
              className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5"
            >
              <button
                type="button"
                onClick={() => setLang("en")}
                aria-pressed={lang === "en"}
                className={[
                  "cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold transition",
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
                  "cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold transition",
                  lang === "ar"
                    ? "bg-[#0a1f44] text-white"
                    : "text-slate-600 hover:text-slate-900",
                ].join(" ")}
              >
                العربية
              </button>
            </div>

            {/* Notification Bell */}
            <div className="relative" ref={bellRef}>
              <button
                type="button"
                onClick={() => setBellOpen((open) => !open)}
                aria-label={t("admin.header.notifications")}
                aria-expanded={bellOpen}
                className="relative inline-flex size-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
              >
                <Bell className="size-4" aria-hidden="true" />
                {pendingCount > 0 && (
                  <span
                    className="absolute top-1.5 end-1.5 size-2 rounded-full bg-[#c6601f]"
                    aria-hidden="true"
                  />
                )}
              </button>

              {bellOpen && (
                <div
                  role="dialog"
                  aria-label={t("admin.header.notifications")}
                  className="absolute end-0 top-[calc(100%+0.5rem)] z-40 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-3.5 shadow-lg"
                >
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    {t("admin.header.notifications")}
                  </p>
                  {pendingCount > 0 ? (
                    <Link
                      to="/admin/landlords?status=pending"
                      onClick={() => setBellOpen(false)}
                      className="mt-2 block rounded-lg bg-[#f8fafc] p-2.5 text-xs font-medium text-slate-800 no-underline transition hover:bg-slate-100"
                    >
                      {t("admin.header.pendingAlert", { count: pendingCount })}
                    </Link>
                  ) : (
                    <p className="mt-2 text-xs text-slate-500">
                      {t("admin.header.noNotifications")}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main id="admin-main" tabIndex={-1} className="flex-1 p-4 outline-none sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}