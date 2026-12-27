import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Mail,
  Phone,
  RotateCcw,
  Search,
  Shield,
  X,
} from "lucide-react";
import LandlordActionModal from "../../components/admin/LandlordActionModal";
import type { LandlordActionTarget } from "../../components/admin/LandlordActionModal";
import LandlordHistoryPanel from "../../components/admin/LandlordHistoryPanel";
import { ViewTabs } from "../../components/ui/ViewTabs";
import LandlordDetailDrawer from "../../components/admin/LandlordDetailDrawer";
import {
  getInitials,
  LANDLORD_STATUS_BADGE_CLASS,
} from "../../features/admin/landlordUi";
import {
  fetchAdminLandlords,
  getLandlordStatus,
} from "../../features/admin/api";
import type {
  LandlordDerivedStatus,
  LandlordStatusFilter,
} from "../../features/admin/api";
import { useLanguage } from "../../features/i18n/useLanguage";
import { parseApiError } from "../../services/apiError";
import { getLocale } from "../../utils/locale";

const PAGE_LIMIT = 10;

const VALID_FILTERS: readonly LandlordStatusFilter[] = [
  "all",
  "pending",
  "verified",
  "suspended",
];

function parseStatusParam(value: string | null): LandlordStatusFilter {
  return VALID_FILTERS.includes(value as LandlordStatusFilter)
    ? (value as LandlordStatusFilter)
    : "all";
}

export default function AdminLandlordsPage() {
  const { lang, isRtl, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const statusFilter = parseStatusParam(searchParams.get("status"));
  const [view, setView] = useState<"accounts" | "history">("accounts");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedLandlordId, setSelectedLandlordId] = useState<string | null>(
    null,
  );
  const [actionTarget, setActionTarget] = useState<LandlordActionTarget | null>(
    null,
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: [
      "admin",
      "landlords",
      {
        status: statusFilter,
        search: debouncedSearch,
        page,
        limit: PAGE_LIMIT,
      },
    ],
    queryFn: () =>
      fetchAdminLandlords({
        status: statusFilter,
        search: debouncedSearch,
        page,
        limit: PAGE_LIMIT,
      }),
    placeholderData: keepPreviousData,
  });

  function handleFilterChange(next: LandlordStatusFilter) {
    setPage(1);
    const params = new URLSearchParams(searchParams);
    if (next === "all") {
      params.delete("status");
    } else {
      params.set("status", next);
    }
    setSearchParams(params, { replace: true });
  }

  function handleResetFilters() {
    setSearchInput("");
    setDebouncedSearch("");
    handleFilterChange("all");
  }

  const items = data?.items ?? [];
  const pagination = data?.pagination ?? {
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 0,
  };
  const totalPages = Math.max(1, pagination.totalPages);
  const currentPage = Math.min(pagination.page, totalPages);
  const from =
    pagination.total === 0 ? 0 : (currentPage - 1) * pagination.limit + 1;
  const to =
    pagination.total === 0
      ? 0
      : Math.min(currentPage * pagination.limit, pagination.total);

  const dateFormatter = new Intl.DateTimeFormat(
    getLocale(lang === "ar"),
    {
      dateStyle: "medium",
    },
  );

  const statusLabel: Record<LandlordDerivedStatus, string> = {
    pending: t("admin.landlords.statusPending"),
    verified: t("admin.landlords.statusVerified"),
    suspended: t("admin.landlords.statusSuspended"),
  };

  const filterTabs: { id: LandlordStatusFilter; label: string }[] = [
    { id: "all", label: t("admin.landlords.filterAll") },
    { id: "pending", label: t("admin.landlords.filterPending") },
    { id: "verified", label: t("admin.landlords.filterVerified") },
    { id: "suspended", label: t("admin.landlords.filterSuspended") },
  ];

  const hasActiveFilters = statusFilter !== "all" || debouncedSearch.length > 0;

  return (
    <section className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="m-0 text-xl font-bold text-slate-900">
            {t("admin.landlords.title")}
          </h2>
          <p className="m-0 mt-1 text-sm text-slate-500">
            {t("admin.landlords.subtitle")}
          </p>
        </div>
        <ViewTabs
          label={t("admin.landlords.viewLabel")}
          value={view}
          onChange={setView}
          tabs={[
            { id: "accounts", label: t("admin.landlords.viewAccounts") },
            { id: "history", label: t("admin.landlords.viewHistory") },
          ]}
        />
      </div>

      {view === "history" ? (
        <LandlordHistoryPanel />
      ) : (
        <>
          {/* Search + Status Filter Toolbar */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-sm">
                <Search
                  className="pointer-events-none absolute top-1/2 start-3 size-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder={t("admin.landlords.searchPlaceholder")}
                  aria-label={t("admin.landlords.searchPlaceholder")}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 ps-9 pe-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0a1f44] focus:bg-white focus:outline-none"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => setSearchInput("")}
                    aria-label={t("common.clearSearch")}
                    className="absolute top-1/2 end-2.5 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div
                role="tablist"
                aria-label={t("common.status")}
                className="flex flex-wrap items-center gap-1.5"
              >
                {filterTabs.map((tab) => {
                  const active = statusFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleFilterChange(tab.id)}
                      className={[
                        "cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                        active
                          ? "bg-[#0a1f44] text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900",
                      ].join(" ")}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Content Card: Loading / Error / Empty / Table */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            {isLoading ? (
              <div
                className="divide-y divide-slate-100 p-4"
                role="status"
                aria-label={t("common.loading")}
              >
                {[0, 1, 2, 3, 4].map((row) => (
                  <div
                    key={row}
                    className="flex items-center justify-between gap-4 py-3.5 animate-pulse"
                  >
                    <div className="flex items-center gap-3">
                      <div className="size-9 rounded-full bg-slate-200" />
                      <div className="space-y-1.5">
                        <div className="h-3.5 w-36 rounded bg-slate-200" />
                        <div className="h-3 w-24 rounded bg-slate-100" />
                      </div>
                    </div>
                    <div className="h-6 w-20 rounded-full bg-slate-100" />
                  </div>
                ))}
              </div>
            ) : isError ? (
              <div className="flex flex-col items-center justify-center gap-3 p-10 text-center">
                <div className="flex size-11 items-center justify-center rounded-full bg-rose-50 text-rose-600">
                  <AlertCircle className="size-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="m-0 text-sm font-semibold text-slate-900">
                    {t("admin.landlords.loadError")}
                  </p>
                  <p className="m-0 mt-1 text-xs text-slate-500">
                    {parseApiError(error).message}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => refetch()}
                  className="cursor-pointer rounded-lg bg-[#0a1f44] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#132f63]"
                >
                  {t("common.retry")}
                </button>
              </div>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2.5 p-10 text-center">
                <div className="flex size-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                  <Shield className="size-5" aria-hidden="true" />
                </div>
                <p className="m-0 text-sm font-semibold text-slate-900">
                  {t("admin.landlords.emptyTitle")}
                </p>
                <p className="m-0 text-xs text-slate-500">
                  {t("admin.landlords.emptyDesc")}
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="mt-2 cursor-pointer rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    {t("common.resetFilters")}
                  </button>
                )}
              </div>
            ) : (
              <>
                <div
                  className={`overflow-x-auto ${isFetching ? "opacity-75 transition-opacity" : ""}`}
                >
                  <table className="w-full border-collapse text-start">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <th scope="col" className="px-5 py-3.5 text-start">
                          {t("admin.landlords.colName")}
                        </th>
                        <th scope="col" className="px-5 py-3.5 text-start">
                          {t("admin.landlords.colContact")}
                        </th>
                        <th scope="col" className="px-5 py-3.5 text-start">
                          {t("admin.landlords.colStatus")}
                        </th>
                        <th scope="col" className="px-5 py-3.5 text-start">
                          {t("admin.landlords.colRegistered")}
                        </th>
                        <th scope="col" className="px-5 py-3.5 text-end">
                          {t("admin.landlords.colActions")}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {items.map((landlord) => {
                        const derivedStatus = getLandlordStatus(landlord);
                        return (
                          <tr
                            key={landlord.id}
                            className="transition-colors hover:bg-slate-50/80"
                          >
                            <td className="px-5 py-3.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setSelectedLandlordId(landlord.id)
                                }
                                className="flex cursor-pointer items-center gap-3 text-start group"
                              >
                                <span
                                  className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#0a1f44]/10 text-xs font-bold text-[#0a1f44]"
                                  aria-hidden="true"
                                >
                                  {getInitials(landlord.full_name)}
                                </span>
                                <div className="min-w-0">
                                  <p className="m-0 truncate font-semibold text-slate-900 group-hover:text-[#0d7a6c] group-hover:underline">
                                    {landlord.full_name}
                                  </p>
                                </div>
                              </button>
                            </td>

                            <td className="px-5 py-3.5">
                              <div className="space-y-0.5 text-xs text-slate-600">
                                <div className="flex items-center gap-1.5">
                                  <Mail
                                    className="size-3.5 shrink-0 text-slate-400"
                                    aria-hidden="true"
                                  />
                                  <span className="truncate">
                                    {landlord.email}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5 text-slate-500">
                                  <Phone
                                    className="size-3.5 shrink-0 text-slate-400"
                                    aria-hidden="true"
                                  />
                                  {landlord.phone ? (
                                    <bdi dir="ltr">{landlord.phone}</bdi>
                                  ) : (
                                    <span>{t("common.noPhone")}</span>
                                  )}
                                </div>
                              </div>
                            </td>

                            <td className="px-5 py-3.5">
                              <span
                                className={[
                                  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset",
                                  LANDLORD_STATUS_BADGE_CLASS[derivedStatus],
                                ].join(" ")}
                              >
                                {statusLabel[derivedStatus]}
                              </span>
                            </td>

                            <td className="px-5 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                              {dateFormatter.format(
                                new Date(landlord.created_at),
                              )}
                            </td>

                            <td className="px-5 py-3.5 text-end whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSelectedLandlordId(landlord.id)
                                  }
                                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                                >
                                  <Eye
                                    className="size-3.5"
                                    aria-hidden="true"
                                  />
                                  <span>
                                    {t("admin.landlords.detailsAction")}
                                  </span>
                                </button>

                                {derivedStatus === "pending" && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setActionTarget({
                                        landlord,
                                        action: "verify",
                                      })
                                    }
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0d7a6c] px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0a6357]"
                                  >
                                    <CheckCircle2
                                      className="size-3.5"
                                      aria-hidden="true"
                                    />
                                    <span>
                                      {t("admin.landlords.verifyAction")}
                                    </span>
                                  </button>
                                )}

                                {derivedStatus === "suspended" ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setActionTarget({
                                        landlord,
                                        action: "reactivate",
                                      })
                                    }
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0a1f44] transition hover:bg-slate-50"
                                  >
                                    <RotateCcw
                                      className="size-3.5"
                                      aria-hidden="true"
                                    />
                                    <span>
                                      {t("admin.landlords.reactivateAction")}
                                    </span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setActionTarget({
                                        landlord,
                                        action: "suspend",
                                      })
                                    }
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                                  >
                                    <Ban
                                      className="size-3.5"
                                      aria-hidden="true"
                                    />
                                    <span>
                                      {t("admin.landlords.suspendAction")}
                                    </span>
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Footer */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/50 px-5 py-3 text-xs text-slate-600">
                  <span>
                    {t("common.showingRange", {
                      from,
                      to,
                      total: pagination.total,
                    })}
                  </span>

                  <div className="flex items-center gap-2">
                    <span className="me-1 text-slate-500">
                      {t("common.pageOf", {
                        page: currentPage,
                        totalPages,
                      })}
                    </span>

                    <button
                      type="button"
                      disabled={currentPage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <ChevronLeft
                        className={`size-3.5 ${isRtl ? "rotate-180" : ""}`}
                        aria-hidden="true"
                      />
                      <span>{t("common.previous")}</span>
                    </button>

                    <button
                      type="button"
                      disabled={currentPage >= totalPages}
                      onClick={() =>
                        setPage((p) => Math.min(totalPages, p + 1))
                      }
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <span>{t("common.next")}</span>
                      <ChevronRight
                        className={`size-3.5 ${isRtl ? "rotate-180" : ""}`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </>
      )}

      <LandlordDetailDrawer
        landlordId={selectedLandlordId}
        modalOpen={Boolean(actionTarget)}
        onClose={() => setSelectedLandlordId(null)}
        onAction={(target) => setActionTarget(target)}
      />

      <LandlordActionModal
        target={actionTarget}
        onClose={() => setActionTarget(null)}
      />
    </section>
  );
}
