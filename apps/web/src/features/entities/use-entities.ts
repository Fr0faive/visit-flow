import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CreateEntityInput,
  EntityOption,
  ListEntitiesQuery,
  ListEntitiesResponse,
  UpdateEntityInput,
} from "@visit-flow/shared";
import { apiFetch } from "@/lib/api";

export function useMasterEntitiesQuery(query: ListEntitiesQuery) {
  const params = new URLSearchParams();
  if (query.segment) params.set("segment", query.segment);
  if (query.search) params.set("search", query.search);
  if (query.page) params.set("page", String(query.page));
  if (query.limit) params.set("limit", String(query.limit));
  const qs = params.toString();

  return useQuery<ListEntitiesResponse>({
    queryKey: ["master-entities", query],
    queryFn: () =>
      apiFetch<ListEntitiesResponse>(
        qs ? `/api/entities/master?${qs}` : "/api/entities/master",
      ),
  });
}

export function useCreateEntityMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateEntityInput) =>
      apiFetch<EntityOption>("/api/entities", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["master-entities"] });
      queryClient.invalidateQueries({ queryKey: ["entities"] });
    },
  });
}

export function useUpdateEntityMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateEntityInput }) =>
      apiFetch<EntityOption>(`/api/entities/${id}`, {
        method: "PATCH",
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["master-entities"] });
      queryClient.invalidateQueries({ queryKey: ["entities"] });
    },
  });
}

export function useDeleteEntityMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ message: string }>(`/api/entities/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["master-entities"] });
      queryClient.invalidateQueries({ queryKey: ["entities"] });
    },
  });
}
