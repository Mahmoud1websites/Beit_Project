import { useEffect, useId } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  Ban,
  Building2,
  Calendar,
  CheckCircle2,
  DoorOpen,
  History,
  Mail,
  Phone,
  RotateCcw,
  X,
} from "lucide-react";
import {
  fetchLandlordDetail,
  getLandlordStatus,
} from "../../features/admin/api";
import type {
  LandlordDerivedStatus,
  LandlordStatusAction,
} from "../../features/admin/api";
import {
  getInitials,
  HISTORY_ACTION_BADGE_CLASS,
  LANDLORD_STATUS_BADGE_CLASS,
} from "../../features/admin/landlordUi";
import { useLanguage } from "../../features/i18n/useLanguage";
import { parseApiError } from "../../services/apiError";
import type { LandlordActionTarget } from "./LandlordActionModal";

type Props = {
  landlordId: string | null;
  modalOpen: boolean;
  onClose: () => void;
  onAction: (target: LandlordActionTarget) => void;
};

export default function LandlordDetailDrawer({
  landlordId,
  modalOpen,
  onClose,
  onAction,
}: Props) {
  const { lang, t } = useLanguage();
  const titleId = useId();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["admin", "landlord", landlordId],
    queryFn: () => fetchLandlordDetail(landlordId!),
    enabled: Boolean(landlordId),
  });

  useEffect(() => {
    if (!landlordId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !modalOpen) {
        onClose();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [landlordId, modalOpen, onClose]);

  if (!landlordId) return null;

  const dateFormatter = new Intl.DateTimeFormat(lang === "ar" ? "ar" : "en-US", {
    dateStyle: "medium",
  });
  const dateTimeFormatter = new Intl.DateTimeFormat(
    lang === "ar" ? "ar" : "en-US",
    { dateStyle: "medium", timeStyle: "short" }
  );

  const statusLabel: Record<LandlordDerivedStatus, string> = {
    pending: t("admin.landlords.statusPending"),
    verified: t("admin.landlords.statusVerified"),
    suspended: t("admin.landlords.statusSuspended"),
  };

  const historyActionLabel: Record<LandlordStatusAction, string> = {
    verified: t("admin.landlords.historyActionVerified"),
    unverified: t("admin.landlords.historyActionUnverified"),
    suspended: t("admin.landlords.historyActionSuspended"),
    reactivated: t("admin.landlords.historyActionReactivated"),
  };

  const user = data?.user;
  const derivedStatus = user ? getLandlordStatus(user) : null;

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-slate-950/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={() => {
        if (!modalOpen) onClose();
      }}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col border-s border-slate-200 bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h3 id={titleId} className="m-0 text-base font-bold text-slate-900">
            {t("admin.landlords.detailTitle")}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.close")}
            className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {isLoading ? (
            <div
              className="space-y-4 animate-pulse"
              role="status"
              aria-label={t("common.loading")}
            >
              <div className="flex items-center gap-3">
                <div className="size-12 rounded-full bg-slate-200" />
                <div className="space-y-2">
                  <div className="h-4 w-40 rounded bg-slate-200" />
                  <div className="h-3 w-28 rounded bg-slate-100" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="h-20 rounded-xl bg-slate-100" />
                <div className="h-20 rounded-xl bg-slate-100" />
              </div>
              <div className="h-32 rounded-xl bg-slate-100" />
            </div>
          ) : isError || !user || !derivedStatus ? (
            <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
              <div className="flex size-11 items-center justify-center rounded-full bg-rose-50 text-rose-600">
                <AlertCircle className="size-5" aria-hidden="true" />
              </div>
              <div>
                <p className="m-0 text-sm font-semibold text-slate-900">
                  {t("admin.landlords.detailLoadError")}
                </p>
                {isError && (
                  <p className="m-0 mt-1 text-xs text-slate-500">
                    {parseApiError(error).message}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => refetch()}
                className="cursor-pointer rounded-lg bg-[#0a1f44] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#132f63]"
              >
                {t("common.retry")}
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Profile Summary */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#0a1f44] text-sm font-bold text-white"
                      aria-hidden="true"
                    >
                      {getInitials(user.full_name)}
                    </span>
                    <div className="min-w-0">
                      <p className="m-0 truncate text-base font-bold text-slate-900">
                        {user.full_name}
                      </p>
                      <span
                        className={[
                          "mt-1 inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset",
                          LANDLORD_STATUS_BADGE_CLASS[derivedStatus],
                        ].join(" ")}
                      >
                        {statusLabel[derivedStatus]}
                      </span>
                    </div>
                  </div>
                </div>

                <dl className="mt-4 space-y-2 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <Mail className="size-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    <dd className="m-0 truncate">{user.email}</dd>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="size-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    <dd className="m-0">{user.phone || t("common.noPhone")}</dd>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="size-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    <dd className="m-0">
                      {t("admin.landlords.colRegistered")}:{" "}
                      <span className="font-medium text-slate-800">
                        {dateFormatter.format(new Date(user.created_at))}
                      </span>
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Asset Counts */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                    <Building2 className="size-4 text-[#0a1f44]" aria-hidden="true" />
                    <span>{t("admin.landlords.buildingsCount")}</span>
                  </div>
                  <p className="m-0 mt-2 text-2xl font-bold text-slate-900">
                    {data.buildings_count}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                    <DoorOpen className="size-4 text-[#0d7a6c]" aria-hidden="true" />
                    <span>{t("admin.landlords.unitsCount")}</span>
                  </div>
                  <p className="m-0 mt-2 text-2xl font-bold text-slate-900">
                    {data.units_count}
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-2.5">
                {derivedStatus === "pending" && (
                  <button
                    type="button"
                    onClick={() => onAction({ landlord: user, action: "verify" })}
                    className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#0d7a6c] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0a6357]"
                  >
                    <CheckCircle2 className="size-4" aria-hidden="true" />
                    <span>{t("admin.landlords.verifyAction")}</span>
                  </button>
                )}

                {derivedStatus === "suspended" ? (
                  <button
                    type="button"
                    onClick={() =>
                      onAction({ landlord: user, action: "reactivate" })
                    }
                    className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#0a1f44] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#132f63]"
                  >
                    <RotateCcw className="size-4" aria-hidden="true" />
                    <span>{t("admin.landlords.reactivateAction")}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onAction({ landlord: user, action: "suspend" })}
                    className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/70 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                  >
                    <Ban className="size-4" aria-hidden="true" />
                    <span>{t("admin.landlords.suspendAction")}</span>
                  </button>
                )}
              </div>

              {/* Status History */}
              <div>
                <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <History className="size-3.5" aria-hidden="true" />
                  <span>{t("admin.landlords.statusHistory")}</span>
                </div>

                {data.status_history.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 p-5 text-center text-xs text-slate-500">
                    {t("admin.landlords.noHistory")}
                  </div>
                ) : (
                  <ul className="m-0 list-none space-y-2.5 p-0">
                    {data.status_history.map((entry) => (
                      <li
                        key={entry.id}
                        className="rounded-xl border border-slate-200 bg-white p-3.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={[
                              "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset",
                              HISTORY_ACTION_BADGE_CLASS[entry.action],
                            ].join(" ")}
                          >
                            {historyActionLabel[entry.action]}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {dateTimeFormatter.format(new Date(entry.created_at))}
                          </span>
                        </div>

                        {entry.changed_by_name && (
                          <p className="m-0 mt-1.5 text-xs text-slate-500">
                            {t("admin.landlords.changedBy", {
                              name: entry.changed_by_name,
                            })}
                          </p>
                        )}

                        {entry.reason && (
                          <p className="m-0 mt-2 rounded-lg bg-slate-50 px-2.5 py-2 text-xs text-slate-700">
                            <span className="font-semibold text-slate-900">
                              {t("admin.landlords.reasonLabel")}{" "}
                            </span>
                            {entry.reason}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
