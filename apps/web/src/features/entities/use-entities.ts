import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CreateEntityInput,
  EntityOption,
  ListEntitiesQuery,
  ListEntitiesResponse,
  UpdateEntityInput,
} from "@visit-flow/shared";
import { apiFetch, apiFetchEnvelope } from "@/lib/api";

export function useMasterEntitiesQuery(query: ListEntitiesQuery) {
  const params = new URLSearchParams();
  if (query.segment) params.set("segment", query.segment);
  if (query.search) params.set("search", query.search);
  if (query.page) params.set("page", String(query.page));
  if (query.limit) params.set("limit", String(query.limit));
  const qs = params.toString();

  return useQuery<ListEntitiesResponse>({
    queryKey: ["master-entities", query],
    queryFn: async () => {
      const res = await apiFetchEnvelope<EntityOption[]>(
        qs ? `/api/entities/master?${qs}` : "/api/entities/master",
      );
      return {
        data: res.data,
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

export function useUnarchiveEntityMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<EntityOption>(`/api/entities/${id}/unarchive`, {
        method: "PATCH",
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
