import type { LandlordDerivedStatus, LandlordStatusAction } from "./api";

export function getInitials(fullName: string, fallback = "L"): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return fallback;
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const LANDLORD_STATUS_BADGE_CLASS: Record<LandlordDerivedStatus, string> = {
  verified: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  suspended: "bg-rose-50 text-rose-700 ring-rose-200",
};

export const HISTORY_ACTION_BADGE_CLASS: Record<LandlordStatusAction, string> = {
  verified: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  unverified: "bg-amber-50 text-amber-700 ring-amber-200",
  suspended: "bg-rose-50 text-rose-700 ring-rose-200",
  reactivated: "bg-[#0a1f44]/8 text-[#0a1f44] ring-[#0a1f44]/20",
};
