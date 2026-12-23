import { api } from "../../services/api";
import type { ApiResponse } from "../../types/auth.types";
import type {
  AssignedJobsQuery,
  AssignedJobsResult,
  JobDetail,
  JobListItem,
  JobSummary,
  JobTransitionInput,
  JobsPagination,
} from "./types";

type AssignedJobsResponse = ApiResponse<JobListItem[]> & {
  meta: JobsPagination;
};

function resolveTicketImageUrl(url: string | null): string | null {
  if (!url || /^https?:\/\//i.test(url)) return url;
  const apiBase =
    (import.meta.env.VITE_API_URL as string | undefined) ??
    "http://localhost:5000/api";
  const serverOrigin = apiBase.replace(/\/api\/?$/, "");
  return `${serverOrigin}${url.startsWith("/") ? "" : "/"}${url}`;
}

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
    items: response.data.data.map((job) => ({
      ...job,
      thumbnail: resolveTicketImageUrl(job.thumbnail),
    })),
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
  return {
    ...response.data.data,
    images: response.data.data.images.map((image) => ({
      ...image,
      url: resolveTicketImageUrl(image.url) ?? image.url,
    })),
  };
}

export async function transitionJob(
  id: string,
  input: JobTransitionInput
): Promise<JobDetail> {
  const formData = new FormData();
  formData.append("status", input.status);
  if (input.repairCost !== undefined) {
    formData.append("repairCost", String(input.repairCost));
  }
  for (const photo of input.afterPhotos ?? []) {
    formData.append("images", photo);
  }
  const response = await api.patch<ApiResponse<JobDetail>>(
    `/tickets/assigned/${encodeURIComponent(id)}/status`,
    formData
  );
  return response.data.data;
}
