import { useSearchParams } from "react-router-dom";
import { AlertCircle, ClipboardList } from "lucide-react";
import Pagination from "../../components/ui/Pagination";
import JobCard from "../../features/jobs/components/JobCard";
import JobGroupTabs from "../../features/jobs/components/JobGroupTabs";
import JobSummaryCards from "../../features/jobs/components/JobSummaryCards";
import { useAssignedJobs, useJobSummary } from "../../features/jobs/hooks";
import type { JobGroup, JobQuickFilter } from "../../features/jobs/types";
import { useLanguage } from "../../features/i18n/useLanguage";
import { parseApiError } from "../../services/apiError";

const PAGE_LIMIT = 10;
const JOB_GROUPS: readonly JobGroup[] = ["active", "completed", "all"];
const QUICK_FILTERS: readonly JobQuickFilter[] = [
  "assigned",
  "in_progress",
  "reopened",
  "completed_this_month",
];

function isJobGroup(value: string | null): value is JobGroup {
  return value !== null && JOB_GROUPS.some((group) => group === value);
}

function isQuickFilter(value: string | null): value is JobQuickFilter {
  return value !== null && QUICK_FILTERS.some((filter) => filter === value);
}

function parsePage(value: string | null): number {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : 1;
}

export default function AssignedJobs() {
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const groupParam = searchParams.get("group");
  const filterParam = searchParams.get("filter");
  const group = isJobGroup(groupParam) ? groupParam : "active";
  const filter = isQuickFilter(filterParam) ? filterParam : null;
  const page = parsePage(searchParams.get("page"));
  const query = { group, filter, page, limit: PAGE_LIMIT };

  const jobsQuery = useAssignedJobs(query);
  const summaryQuery = useJobSummary();
  const isLoading = jobsQuery.isLoading || summaryQuery.isLoading;
  const isError = jobsQuery.isError || summaryQuery.isError;
  const error = jobsQuery.error ?? summaryQuery.error;

  function updateListParams(
    nextGroup: JobGroup,
    nextFilter: JobQuickFilter | null
  ) {
    const next = new URLSearchParams(searchParams);
    if (nextGroup === "active") next.delete("group");
    else next.set("group", nextGroup);
    if (nextFilter) next.set("filter", nextFilter);
    else next.delete("filter");
    next.delete("page");
    setSearchParams(next, { replace: true });
  }

  function handleQuickFilterChange(nextFilter: JobQuickFilter) {
    if (filter === nextFilter) {
      updateListParams(group === "completed" ? "completed" : "active", null);
      return;
    }
    updateListParams(
      nextFilter === "completed_this_month" ? "completed" : "active",
      nextFilter
    );
  }

  function handlePageChange(nextPage: number) {
    const next = new URLSearchParams(searchParams);
    if (nextPage === 1) next.delete("page");
    else next.set("page", String(nextPage));
    setSearchParams(next, { replace: true });
  }

  return (
    <section className="space-y-5">
      <div>
        <h2 className="m-0 text-xl font-bold text-slate-900">
          {t("technician.jobs.title")}
        </h2>
        <p className="m-0 mt-1 text-sm text-slate-500">
          {t("technician.jobs.subtitle")}
        </p>
      </div>

      {isLoading ? (
        <div
          role="status"
          aria-label={t("common.loading")}
          className="space-y-5"
        >
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-24 animate-pulse rounded-xl bg-slate-200/70"
              />
            ))}
          </div>
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="h-28 animate-pulse rounded-lg bg-slate-200/70"
            />
          ))}
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-slate-200 bg-white p-8 text-center shadow-xs">
          <AlertCircle className="size-8 text-rose-600" aria-hidden="true" />
          <div>
            <p className="m-0 text-sm font-semibold text-slate-900">
              {t("technician.errors.jobsLoad")}
            </p>
            <p className="m-0 mt-1 text-sm text-slate-600">
              {parseApiError(error).message}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              void jobsQuery.refetch();
              void summaryQuery.refetch();
            }}
            className="min-h-11 cursor-pointer rounded-lg bg-[#0a1f44] px-4 text-sm font-semibold text-white transition hover:bg-[#132f63]"
          >
            {t("common.retry")}
          </button>
        </div>
      ) : (
        <JobSummaryCards
          summary={summaryQuery.data!}
          activeFilter={filter}
          onFilterChange={handleQuickFilterChange}
        />
      )}

      {!isLoading && !isError && (
        <>
          <JobGroupTabs
            group={group}
            onChange={(nextGroup) => updateListParams(nextGroup, null)}
          />

          <section
            aria-label={t("technician.jobs.listLabel")}
            aria-busy={jobsQuery.isFetching}
            className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs"
          >
            {jobsQuery.isFetching && !jobsQuery.isLoading ? (
              <div
                role="status"
                aria-label={t("common.loading")}
                className="space-y-3 p-4"
              >
                {[0, 1, 2].map((item) => (
                  <div
                    key={item}
                    className="h-28 animate-pulse rounded-lg bg-slate-100"
                  />
                ))}
              </div>
            ) : jobsQuery.data?.items.length === 0 ? (
              <div className="flex min-h-64 flex-col items-center justify-center p-8 text-center">
                <span className="flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                  <ClipboardList className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mb-0 mt-3 text-sm font-semibold text-slate-900">
                  {t(
                    filter
                      ? "technician.jobs.filteredEmptyTitle"
                      : "technician.jobs.emptyTitle"
                  )}
                </h3>
                <p className="mb-0 mt-1 max-w-sm text-sm text-slate-500">
                  {t(
                    filter
                      ? "technician.jobs.filteredEmptyDesc"
                      : "technician.jobs.emptyDesc"
                  )}
                </p>
              </div>
            ) : (
              <>
                <div className="space-y-3 p-3 sm:p-4">
                  {jobsQuery.data?.items.map((job) => (
                    <JobCard key={job.id} job={job} />
                  ))}
                </div>
                {jobsQuery.data && (
                  <div className="flex flex-col gap-1">
                    <p className="m-0 px-4 text-xs text-slate-500">
                      {t("common.showingRange", {
                        from:
                          jobsQuery.data.pagination.total === 0
                            ? 0
                            : (jobsQuery.data.pagination.page - 1) *
                                jobsQuery.data.pagination.limit +
                              1,
                        to: Math.min(
                          jobsQuery.data.pagination.page *
                            jobsQuery.data.pagination.limit,
                          jobsQuery.data.pagination.total
                        ),
                        total: jobsQuery.data.pagination.total,
                      })}
                    </p>
                    <Pagination
                      page={jobsQuery.data.pagination.page}
                      totalPages={jobsQuery.data.pagination.totalPages}
                      onPageChange={handlePageChange}
                      disabled={jobsQuery.isFetching}
                    />
                  </div>
                )}
              </>
            )}
          </section>
        </>
      )}
    </section>
  );
}
