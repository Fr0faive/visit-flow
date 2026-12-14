import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import {
  ACTIVITY_SORT_FIELDS,
  isValidIsoDate,
  SEGMENTS,
  SORT_ORDERS,
  VISIT_STATUSES,
  type ActivityDto,
  type ActivitySortBy,
  type ListActivitiesQuery,
  type Segment,
  type SortOrder,
  type VisitStatus,
} from "@visit-flow/shared";
import { Button } from "@/components/ui/button";
import { ActivityFilters } from "@/features/activities/activity-filters";
import { ActivityTable } from "@/features/activities/activity-table";
import { CreateActivityDialog } from "@/features/activities/create-activity-dialog";
import { SummaryCards } from "@/features/activities/summary-cards";
import {
  useActivitiesQuery,
  useToggleActivityStatusMutation,
} from "@/features/activities/use-activities";
import { useCurrentUser } from "@/features/auth/auth-context";
import { ApiRequestError } from "@/lib/api";

const DEFAULT_PAGE_SIZE = 10;

function parseSegment(value: string | null): Segment | undefined {
  return SEGMENTS.includes(value as Segment) ? (value as Segment) : undefined;
}

function parseStatus(value: string | null): VisitStatus | undefined {
  return VISIT_STATUSES.includes(value as VisitStatus)
    ? (value as VisitStatus)
    : undefined;
}

function parseDateParam(value: string | null): string | undefined {
  return value && isValidIsoDate(value) ? value : undefined;
}

function parsePositiveInt(value: string | null, fallback: number): number {
  if (!value) return fallback;
  const num = Number.parseInt(value, 10);
  return Number.isFinite(num) && num >= 1 ? num : fallback;
}

function parseSortBy(value: string | null): ActivitySortBy | undefined {
  return ACTIVITY_SORT_FIELDS.includes(value as ActivitySortBy)
    ? (value as ActivitySortBy)
    : undefined;
}

function parseSortOrder(value: string | null): SortOrder | undefined {
  return SORT_ORDERS.includes(value as SortOrder)
    ? (value as SortOrder)
    : undefined;
}

export function VisitsPage() {
  const { data: currentUser } = useCurrentUser();
  const [searchParams, setSearchParams] = useSearchParams();
  const [createOpen, setCreateOpen] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Aktivitas Kunjungan | Visit Flow";
  }, []);

  const filters = useMemo<ListActivitiesQuery>(() => {
    const from = parseDateParam(searchParams.get("from"));
    const to = parseDateParam(searchParams.get("to"));
    const validTo = from && to && from > to ? undefined : to;
    const rawSearch = searchParams.get("search")?.trim();
    const rawSalesId = searchParams.get("salesId")?.trim();
    const page = parsePositiveInt(searchParams.get("page"), 1);
    const limit = Math.min(
      50,
      parsePositiveInt(searchParams.get("limit"), DEFAULT_PAGE_SIZE),
    );

    return {
      segment: parseSegment(searchParams.get("segment")),
      status: parseStatus(searchParams.get("status")),
      from,
      to: validTo,
      search: rawSearch || undefined,
      salesId:
        currentUser?.role === "ADMIN" && rawSalesId ? rawSalesId : undefined,
      page,
      limit,
      sortBy: parseSortBy(searchParams.get("sortBy")),
      sortOrder: parseSortOrder(searchParams.get("sortOrder")),
    };
  }, [searchParams, currentUser?.role]);

  const hasActiveFilters = Boolean(
    filters.segment ||
    filters.status ||
    filters.from ||
    filters.to ||
    filters.search ||
    filters.salesId,
  );

  const updateFilters = useCallback(
    (patch: Partial<ListActivitiesQuery>) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          const isPageOnly =
            Object.keys(patch).length === 1 && patch.page !== undefined;
          const merged: ListActivitiesQuery = {
            ...filters,
            ...patch,
            page: isPageOnly ? patch.page : (patch.page ?? 1),
          };

          const setOrDelete = (key: string, val?: string) => {
            if (val && val.trim()) {
              next.set(key, val.trim());
            } else {
              next.delete(key);
            }
          };

          setOrDelete("segment", merged.segment);
          setOrDelete("status", merged.status);
          setOrDelete("from", merged.from);
          setOrDelete("to", merged.to);
          setOrDelete("search", merged.search);
          setOrDelete("salesId", merged.salesId);
          setOrDelete("sortBy", merged.sortBy);
          setOrDelete("sortOrder", merged.sortOrder);

          if (merged.page && merged.page > 1) {
            next.set("page", String(merged.page));
          } else {
            next.delete("page");
          }

          if (merged.limit && merged.limit !== DEFAULT_PAGE_SIZE) {
            next.set("limit", String(merged.limit));
          } else {
            next.delete("limit");
          }

          return next;
        },
        { replace: true },
      );
    },
    [filters, setSearchParams],
  );

  const resetFilters = useCallback(() => {
    setSearchParams({}, { replace: true });
  }, [setSearchParams]);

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
