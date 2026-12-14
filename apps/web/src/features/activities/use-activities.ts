import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  ActivityDto,
  CreateActivityInput,
  EntityOption,
  ListActivitiesQuery,
  ListActivitiesResponse,
  SalesOption,
  VisitStatus,
} from "@visit-flow/shared";
import { apiFetch } from "@/lib/api";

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
  return params.toString();
}

export function useActivitiesQuery(query: ListActivitiesQuery) {
  const qs = buildActivitiesSearchString(query);
  return useQuery<ListActivitiesResponse>({
    queryKey: ["activities", query],
    queryFn: () =>
      apiFetch<ListActivitiesResponse>(
        qs ? `/api/activities?${qs}` : "/api/activities",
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

export function useSalesUsersQuery(enabled: boolean) {
  return useQuery<SalesOption[]>({
    queryKey: ["sales-users"],
    queryFn: () => apiFetch<SalesOption[]>("/api/users/sales"),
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
