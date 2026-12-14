import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CreateEntityInput,
  EntityOption,
  ListEntitiesQuery,
  UpdateEntityInput,
} from "@visit-flow/shared";
import { apiFetch } from "@/lib/api";

export function useMasterEntitiesQuery(query: ListEntitiesQuery) {
  const params = new URLSearchParams();
  if (query.segment) params.set("segment", query.segment);
  if (query.search) params.set("search", query.search);
  const qs = params.toString();

  return useQuery<EntityOption[]>({
    queryKey: ["master-entities", query],
    queryFn: () =>
      apiFetch<EntityOption[]>(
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
