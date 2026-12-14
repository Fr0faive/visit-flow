import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { LogOut, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  isValidIsoDate,
  SEGMENTS,
  VISIT_STATUSES,
  type ActivityDto,
  type ListActivitiesQuery,
  type Segment,
  type VisitStatus,
} from "@visit-flow/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ActivityFilters } from "@/features/activities/activity-filters";
import { ActivityTable } from "@/features/activities/activity-table";
import { CreateActivityDialog } from "@/features/activities/create-activity-dialog";
import { SummaryCards } from "@/features/activities/summary-cards";
import {
  useActivitiesQuery,
  useSalesUsersQuery,
  useToggleActivityStatusMutation,
} from "@/features/activities/use-activities";
import {
  useCurrentUser,
  useLogoutMutation,
} from "@/features/auth/auth-context";
import { ApiRequestError } from "@/lib/api";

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

export function VisitsPage() {
  const { data: currentUser } = useCurrentUser();
  const logoutMutation = useLogoutMutation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [createOpen, setCreateOpen] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Daftar Kunjungan | Visit Flow";
  }, []);

  const filters = useMemo<ListActivitiesQuery>(() => {
    const from = parseDateParam(searchParams.get("from"));
    const to = parseDateParam(searchParams.get("to"));
    const validTo = from && to && from > to ? undefined : to;
    const rawSearch = searchParams.get("search")?.trim();
    const rawSalesId = searchParams.get("salesId")?.trim();

    return {
      segment: parseSegment(searchParams.get("segment")),
      status: parseStatus(searchParams.get("status")),
      from,
      to: validTo,
      search: rawSearch || undefined,
      salesId:
        currentUser?.role === "ADMIN" && rawSalesId ? rawSalesId : undefined,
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
          const merged: ListActivitiesQuery = { ...filters, ...patch };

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

  const activitiesQuery = useActivitiesQuery(filters);
  const salesQuery = useSalesUsersQuery(currentUser?.role === "ADMIN");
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
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="text-lg font-semibold tracking-tight text-foreground">
              Visit Flow
            </span>
            <Badge variant="outline">
              {currentUser.role === "ADMIN" ? "Admin" : "Sales"}
            </Badge>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground">
              {currentUser.name}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={logoutMutation.isPending}
              onClick={() => logoutMutation.mutate()}
            >
              <LogOut aria-hidden="true" className="size-4" />
              Keluar
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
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
          salesOptions={salesQuery.data ?? []}
          onChange={updateFilters}
          onReset={resetFilters}
          hasActiveFilters={hasActiveFilters}
        />

        <ActivityTable
          activities={activitiesQuery.data?.data ?? []}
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
        />
      </main>

      <CreateActivityDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        currentUser={currentUser}
      />
    </div>
  );
}
