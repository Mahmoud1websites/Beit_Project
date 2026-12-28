import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import Pagination from "../ui/Pagination";
import {
  fetchLandlordsHistory,
  type LandlordStatusAction,
} from "../../features/admin/api";
import { HISTORY_ACTION_BADGE_CLASS } from "../../features/admin/landlordUi";
import type { TranslationKey } from "../../features/i18n/dictionaries";
import { useLanguage } from "../../features/i18n/useLanguage";
import { parseApiError } from "../../services/apiError";
import { formatDateTime } from "../../utils/format";

const ACTION_LABELS: Record<LandlordStatusAction, TranslationKey> = {
  verified: "admin.landlords.historyActionVerified",
  unverified: "admin.landlords.historyActionUnverified",
  suspended: "admin.landlords.historyActionSuspended",
  reactivated: "admin.landlords.historyActionReactivated",
};

/** Every verification and suspension across all landlords, newest first. */
export default function LandlordHistoryPanel() {
  const { lang, t } = useLanguage();
  const [page, setPage] = useState(1);
  const historyQuery = useQuery({
    queryKey: ["admin", "landlords", "history", page],
    queryFn: () => fetchLandlordsHistory(page),
    placeholderData: keepPreviousData,
  });

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      {historyQuery.isPending ? (
        <div
          className="space-y-3 p-4"
          role="status"
          aria-label={t("common.loading")}
        >
          {[0, 1, 2, 3].map((row) => (
            <div key={row} className="h-14 animate-pulse rounded-lg bg-slate-100" />
          ))}
        </div>
      ) : historyQuery.isError ? (
        <div className="flex flex-col items-center gap-3 p-8 text-center" role="alert">
          <p className="m-0 text-sm text-slate-700">
            {parseApiError(historyQuery.error).message}
          </p>
          <button
            type="button"
            onClick={() => void historyQuery.refetch()}
            className="cursor-pointer rounded-lg bg-[#0a1f44] px-4 py-2 text-sm font-semibold text-white"
          >
            {t("common.retry")}
          </button>
        </div>
      ) : historyQuery.data.items.length === 0 ? (
        <p className="m-0 p-8 text-center text-sm text-slate-500">
          {t("admin.landlords.noHistory")}
        </p>
      ) : (
        <>
          <ul className="m-0 list-none divide-y divide-slate-100 p-0">
            {historyQuery.data.items.map((entry) => (
              <li
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="m-0 text-sm font-semibold text-slate-900">
                    {entry.landlord_name}{" "}
                    <span className="font-normal text-slate-500">
                      {entry.landlord_email}
                    </span>
                  </p>
                  {entry.changed_by_name && (
                    <p className="m-0 mt-0.5 text-xs text-slate-500">
                      {t("admin.landlords.changedBy", {
                        name: entry.changed_by_name,
                      })}
                    </p>
                  )}
                  {entry.reason && (
                    <p className="m-0 mt-0.5 text-xs text-slate-600">
                      {t("admin.landlords.reasonLabel")} {entry.reason}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <time
                    dateTime={entry.created_at}
                    className="text-xs text-slate-500"
                  >
                    {formatDateTime(entry.created_at, lang)}
                  </time>
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${HISTORY_ACTION_BADGE_CLASS[entry.action]}`}
                  >
                    {t(ACTION_LABELS[entry.action])}
                  </span>
                </div>
              </li>
            ))}
          </ul>
          <Pagination
            page={historyQuery.data.pagination.page}
            totalPages={historyQuery.data.pagination.totalPages}
            onPageChange={setPage}
            disabled={historyQuery.isFetching}
          />
        </>
      )}
    </div>
  );
}
