import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  fetchAssignedJobs,
  fetchJobDetail,
  fetchJobSummary,
  transitionJob,
} from "./jobsApi";
import type { AssignedJobsQuery, JobTransitionInput } from "./types";

export const jobQueryKeys = {
  all: ["technician", "jobs"] as const,
  lists: () => [...jobQueryKeys.all, "list"] as const,
  list: (query: AssignedJobsQuery) =>
    [...jobQueryKeys.lists(), query] as const,
  summary: () => [...jobQueryKeys.all, "summary"] as const,
  details: () => [...jobQueryKeys.all, "detail"] as const,
  detail: (id: string) => [...jobQueryKeys.details(), id] as const,
};

export function useAssignedJobs(query: AssignedJobsQuery) {
  return useQuery({
    queryKey: jobQueryKeys.list(query),
    queryFn: () => fetchAssignedJobs(query),
    placeholderData: keepPreviousData,
  });
}

export function useJobSummary() {
  return useQuery({
    queryKey: jobQueryKeys.summary(),
    queryFn: fetchJobSummary,
  });
}

export function useJobDetail(id: string) {
  return useQuery({
    queryKey: jobQueryKeys.detail(id),
    queryFn: () => fetchJobDetail(id),
    enabled: Boolean(id),
  });
}

export function useTransitionJob(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: JobTransitionInput) => transitionJob(id, input),
    onSuccess: async (job) => {
      queryClient.setQueryData(jobQueryKeys.detail(id), job);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: jobQueryKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: jobQueryKeys.summary() }),
      ]);
    },
  });
}
