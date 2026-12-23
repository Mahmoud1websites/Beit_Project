import { api } from "../../services/api";
import type { ApiResponse } from "../../types/auth.types";
import type {
  AssignedJobsQuery,
  AssignedJobsResult,
  JobDetail,
  JobListItem,
  JobSummary,
  JobsPagination,
} from "./types";

type AssignedJobsResponse = ApiResponse<JobListItem[]> & {
  meta: JobsPagination;
};

export async function fetchAssignedJobs(
  query: AssignedJobsQuery
): Promise<AssignedJobsResult> {
  const response = await api.get<AssignedJobsResponse>("/tickets/assigned", {
    params: {
      group: query.group,
      ...(query.filter ? { filter: query.filter } : {}),
      page: query.page,
      limit: query.limit,
    },
  });

  return {
    items: response.data.data,
    pagination: response.data.meta,
  };
}

export async function fetchJobSummary(): Promise<JobSummary> {
  const response = await api.get<ApiResponse<JobSummary>>(
    "/tickets/assigned/summary"
  );
  return response.data.data;
}

export async function fetchJobDetail(id: string): Promise<JobDetail> {
  const response = await api.get<ApiResponse<JobDetail>>(
    `/tickets/assigned/${encodeURIComponent(id)}`
  );
  return response.data.data;
}
