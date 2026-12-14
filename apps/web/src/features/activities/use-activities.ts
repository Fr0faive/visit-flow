import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  ActivityDto,
  ActivityStatsResponse,
  CreateActivityInput,
  EntityOption,
  ListActivitiesQuery,
  ListActivitiesResponse,
  SalesOption,
  VisitStatus,
} from "@visit-flow/shared";
import { apiFetch, apiFetchEnvelope } from "@/lib/api";

export function buildActivitiesSearchString(query: ListActivitiesQuery): string {
  const params = new URLSearchParams();
  if (query.segment) params.set("segment", query.segment);
  if (query.status) params.set("status", query.status);
  if (query.from) params.set("from", query.from);
  if (query.to) params.set("to", query.to);
  if (query.search) params.set("search", query.search);
  if (query.salesId) params.set("salesId", query.salesId);
  if (query.page) params.set("page", String(query.page));
  if (query.limit) params.set("limit", String(query.limit));
  if (query.sortBy) params.set("sortBy", query.sortBy);
  if (query.sortOrder) params.set("sortOrder", query.sortOrder);
  return params.toString();
}

export function useActivitiesQuery(query: ListActivitiesQuery) {
  const qs = buildActivitiesSearchString(query);
  return useQuery<ListActivitiesResponse>({
    queryKey: ["activities", query],
    queryFn: async () => {
      const res = await apiFetchEnvelope<ActivityDto[]>(
        qs ? `/api/activities?${qs}` : "/api/activities",
      );
      return {
        data: res.data,
        summary: res.meta.summary ?? { total: 0, visited: 0, notVisited: 0 },
        pagination: res.meta.pagination ?? {
          page: query.page ?? 1,
          limit: query.limit ?? 10,
          total: res.data.length,
          totalPages: 1,
        },
      };
    },
  });
}

export function useActivityStatsQuery(query: ListActivitiesQuery) {
  const qs = buildActivitiesSearchString(query);
  return useQuery<ActivityStatsResponse>({
    queryKey: ["activities", "stats", query],
    queryFn: () =>
      apiFetch<ActivityStatsResponse>(
        qs ? `/api/activities/stats?${qs}` : "/api/activities/stats",
      ),
  });
}

export function useEntitiesQuery(search: string, enabled: boolean) {
  const params = new URLSearchParams();
  if (search.trim()) {
    params.set("search", search.trim());
  }
  const qs = params.toString();

  return useQuery<EntityOption[]>({
    queryKey: ["entities", search.trim()],
    queryFn: () =>
      apiFetch<EntityOption[]>(qs ? `/api/entities?${qs}` : "/api/entities"),
    enabled,
  });
}

export function useSalesUsersQuery(enabled: boolean, search = "") {
  const trimmed = search.trim();
  const params = new URLSearchParams();
  if (trimmed) {
    params.set("search", trimmed);
  }
  const qs = params.toString();

  return useQuery<SalesOption[]>({
    queryKey: ["sales-users", trimmed],
    queryFn: () =>
      apiFetch<SalesOption[]>(
        qs ? `/api/users/sales?${qs}` : "/api/users/sales",
      ),
    enabled,
  });
}

export function useCreateActivityMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateActivityInput) =>
      apiFetch<ActivityDto>("/api/activities", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["activities"] });
      queryClient.invalidateQueries({ queryKey: ["entities"] });
    },
  });
}

export function useToggleActivityStatusMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: VisitStatus }) =>
      apiFetch<ActivityDto>(`/api/activities/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["activities"] });
    },
  });
}
