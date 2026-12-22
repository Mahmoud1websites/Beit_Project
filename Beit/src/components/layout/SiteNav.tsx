import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Building2,
  ChevronDown,
  Compass,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { NavBar } from "../ui/tubelight-navbar";
import type { NavItem } from "../ui/tubelight-navbar";
import { useAuth } from "../../features/auth/useAuth";
import { getRoleDashboardPath } from "../../features/auth/roleRoutes";
import { fetchPublicBuildings } from "../../features/home/discoverApi";

function ProfileOutlineIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="8.2" r="4.2" />
      <path d="M4.2 19.6a7.8 7.8 0 0 1 15.6 0" />
    </svg>
  );
}

export function SiteNav() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [profileOpen, setProfileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const isTourPage = location.pathname === "/";

  const { data: buildings = [] } = useQuery({
    queryKey: ["public-buildings"],
    queryFn: fetchPublicBuildings,
  });

  const totalVacant = useMemo(
    () => buildings.reduce((sum, b) => sum + b.vacant_units, 0),
    [buildings]
  );

  const navItems: NavItem[] = useMemo(
    () => [
      { name: "Tour", url: "/", icon: Compass },
      {
        name: "Discover",
        url: "/discover",
        icon: Building2,
        badge: totalVacant > 0 ? `${totalVacant}` : undefined,
      },
      { name: "Features", url: "/features", icon: Sparkles },
    ],
    [totalVacant]
  );

  useEffect(() => {
    if (!profileOpen) return;

    const onPointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setProfileOpen(false);
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [profileOpen]);

  async function handleSignOut() {
    setProfileOpen(false);
    await logout();
  }

  const firstName = user?.full_name.trim().split(/\s+/)[0] || "Account";

  return (
    <>
      {/* Top-left Plain BEIT Wordmark (no background, no house icon) */}
      <Link
        to="/"
        aria-label="Beit Home"
        className={`fixed top-4 left-4 sm:top-5 sm:left-8 z-50 font-serif text-xl sm:text-2xl font-semibold tracking-[0.12em] transition-opacity hover:opacity-80 ${
          isTourPage ? "text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]" : "text-[#0f3d3e]"
        }`}
      >
        BEIT
      </Link>

      {/* Center Tubelight NavBar */}
      <NavBar items={navItems} />

      {/* Top-right Auth / Profile */}
      <div className="fixed top-3.5 right-3.5 sm:top-4 sm:right-6 z-50">
        {user ? (
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setProfileOpen((open) => !open)}
              aria-expanded={profileOpen}
              aria-haspopup="menu"
              aria-label={`Profile menu for ${user.full_name}`}
              className="flex h-10 cursor-pointer items-center gap-2 rounded-full border border-[#eadcc8]/25 bg-[#0d192e]/85 px-2.5 text-xs font-semibold text-[#eadcc8] shadow-[0_14px_38px_rgba(6,10,22,0.4)] backdrop-blur-xl transition hover:border-[#eadcc8]/55"
            >
              <span className="flex size-7 items-center justify-center rounded-full bg-white text-zinc-950">
                <ProfileOutlineIcon className="size-4.5" />
              </span>
              <span className="hidden sm:inline max-w-[6.5rem] truncate text-white">
                {firstName}
              </span>
              <ChevronDown
                className={`size-3.5 text-[#eadcc8]/75 transition-transform duration-200 ${
                  profileOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            {profileOpen && (
              <div
                role="menu"
                className="absolute right-0 top-[calc(100%+0.55rem)] z-50 w-72 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-[#eadcc8]/20 bg-[#0d192e]/95 p-3.5 text-[#e8e7ee] shadow-2xl backdrop-blur-xl"
              >
                <div className="flex items-center gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-zinc-950">
                    <ProfileOutlineIcon className="size-6" />
                  </div>
                  <div className="min-w-0 flex-1 text-left">
                    <p className="truncate text-sm font-bold text-white">{user.full_name}</p>
                    <p className="truncate text-xs text-[#7fb3b8]">{user.email}</p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  <span className="rounded-full bg-[#2e6f73]/40 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#eadcc8]">
                    {user.role}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                    <ShieldCheck className="size-3" aria-hidden="true" />
                    {user.is_verified ? "Verified" : "Pending approval"}
                  </span>
                </div>

                <div className="my-2.5 h-px bg-white/12" />

                <Link
                  to={getRoleDashboardPath(user.role)}
                  role="menuitem"
                  onClick={() => setProfileOpen(false)}
                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-white transition hover:bg-white/10"
                >
                  <LayoutDashboard className="size-4 text-[#7fb3b8]" aria-hidden="true" />
                  <span>Open my portal</span>
                </Link>

                <Link
                  to="/discover"
                  role="menuitem"
                  onClick={() => setProfileOpen(false)}
                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-white transition hover:bg-white/10"
                >
                  <Building2 className="size-4 text-[#eadcc8]" aria-hidden="true" />
                  <span>Discover buildings</span>
                </Link>

                <button
                  type="button"
                  role="menuitem"
                  onClick={handleSignOut}
                  className="mt-0.5 flex w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/15"
                >
                  <LogOut className="size-4" aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex h-10 items-center gap-1 rounded-full border border-[#eadcc8]/20 bg-[#0d192e]/82 p-1 shadow-[0_14px_38px_rgba(6,10,22,0.4)] backdrop-blur-xl">
            <Link
              to="/login"
              className="inline-flex h-8 items-center rounded-full px-3 text-xs font-semibold text-[#e8e7ee] transition hover:bg-white/10 hover:text-white"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="inline-flex h-8 items-center rounded-full bg-[#eadcc8] px-3.5 text-xs font-bold text-[#0a0f14] transition hover:bg-[#f5ebdd]"
            >
              Get started
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
