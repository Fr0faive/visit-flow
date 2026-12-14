import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import type {
  ActivityDto,
  ActivitySortBy,
  SortOrder,
  VisitStatus,
} from "@visit-flow/shared";
import { Button } from "@/components/ui/button";
import { ActivityFilters } from "@/features/activities/activity-filters";
import { ActivityTable } from "@/features/activities/activity-table";
import { CreateActivityDialog } from "@/features/activities/create-activity-dialog";
import { SummaryCards } from "@/features/activities/summary-cards";
import { useActivityUrlFilters } from "@/features/activities/use-activity-url-filters";
import {
  useActivitiesQuery,
  useToggleActivityStatusMutation,
} from "@/features/activities/use-activities";
import { useCurrentUser } from "@/features/auth/auth-context";
import { ApiRequestError } from "@/lib/api";

export function VisitsPage() {
  const { data: currentUser } = useCurrentUser();
  const { filters, hasActiveFilters, updateFilters, resetFilters } =
    useActivityUrlFilters(currentUser?.role);
  const [createOpen, setCreateOpen] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Aktivitas Kunjungan | Visit Flow";
  }, []);

  const handleSortChange = useCallback(
    (field: ActivitySortBy) => {
      const currentField = filters.sortBy ?? "visitDate";
      const currentOrder = filters.sortOrder ?? "desc";
      const nextOrder: SortOrder =
        currentField === field
          ? currentOrder === "asc"
            ? "desc"
            : "asc"
          : "asc";
      updateFilters({ sortBy: field, sortOrder: nextOrder, page: 1 });
    },
    [filters.sortBy, filters.sortOrder, updateFilters],
  );

  const activitiesQuery = useActivitiesQuery(filters);
  const toggleMutation = useToggleActivityStatusMutation();

  const handleToggleStatus = async (
    activity: ActivityDto,
    nextStatus: VisitStatus,
  ) => {
    setPendingId(activity.id);
    try {
      await toggleMutation.mutateAsync({ id: activity.id, status: nextStatus });
      toast.success(
        nextStatus === "VISITED"
          ? `Kunjungan ke ${activity.entityName} ditandai selesai.`
          : `Status ${activity.entityName} dikembalikan ke belum dikunjungi.`,
      );
    } catch (err) {
      const msg =
        err instanceof ApiRequestError
          ? err.message
          : "Gagal memperbarui status kunjungan.";
      toast.error(msg);
    } finally {
      setPendingId(null);
    }
  };

  if (!currentUser) {
    return null;
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Daftar Kunjungan
          </h1>
          <p className="text-sm text-muted-foreground">
            {currentUser.role === "ADMIN"
              ? "Pantau rencana dan realisasi kunjungan seluruh tim sales."
              : "Kelola rencana kunjungan dan catat hasil kunjungan Anda."}
          </p>
        </div>

        <Button type="button" onClick={() => setCreateOpen(true)}>
          <Plus aria-hidden="true" className="size-4" />
          Tambah Rencana
        </Button>
      </div>

      <SummaryCards
        summary={activitiesQuery.data?.summary}
        isLoading={activitiesQuery.isLoading}
      />

      <ActivityFilters
        filters={filters}
        currentUser={currentUser}
        onChange={updateFilters}
        onReset={resetFilters}
        hasActiveFilters={hasActiveFilters}
      />

      <ActivityTable
        activities={activitiesQuery.data?.data ?? []}
        pagination={activitiesQuery.data?.pagination}
        sortBy={filters.sortBy}
        sortOrder={filters.sortOrder}
        isLoading={activitiesQuery.isLoading}
        isError={activitiesQuery.isError}
        errorMessage={
          activitiesQuery.error instanceof Error
            ? activitiesQuery.error.message
            : undefined
        }
        hasActiveFilters={hasActiveFilters}
        pendingId={pendingId}
        onRetry={() => activitiesQuery.refetch()}
        onResetFilters={resetFilters}
        onOpenCreate={() => setCreateOpen(true)}
        onToggleStatus={handleToggleStatus}
        onPageChange={(page) => updateFilters({ page })}
        onSortChange={handleSortChange}
      />

      <CreateActivityDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        currentUser={currentUser}
      />
    </main>
  );
}
