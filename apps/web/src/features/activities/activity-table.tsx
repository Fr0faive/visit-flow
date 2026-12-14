import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  RefreshCw,
} from "lucide-react";
import type {
  ActivityDto,
  ActivitySortBy,
  PaginationMeta,
  SortOrder,
  VisitStatus,
} from "@visit-flow/shared";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDisplayDate } from "@/lib/date";

interface ActivityTableProps {
  activities: ActivityDto[];
  pagination?: PaginationMeta;
  sortBy?: ActivitySortBy;
  sortOrder?: SortOrder;
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  hasActiveFilters: boolean;
  pendingId: string | null;
  onRetry: () => void;
  onResetFilters: () => void;
  onOpenCreate: () => void;
  onToggleStatus: (activity: ActivityDto, nextStatus: VisitStatus) => void;
  onPageChange: (page: number) => void;
  onSortChange: (field: ActivitySortBy) => void;
}

export function ActivityTable({
  activities,
  pagination,
  sortBy = "visitDate",
  sortOrder = "desc",
  isLoading,
  isError,
  errorMessage,
  hasActiveFilters,
  pendingId,
  onRetry,
  onResetFilters,
  onOpenCreate,
  onToggleStatus,
  onPageChange,
  onSortChange,
}: ActivityTableProps) {
  const renderSortHeader = (label: string, field: ActivitySortBy) => {
    const isActive = sortBy === field;
    const ariaSort = isActive
      ? sortOrder === "asc"
        ? "ascending"
        : "descending"
      : "none";

    return (
      <TableHead scope="col" aria-sort={ariaSort}>
        <button
          type="button"
          onClick={() => onSortChange(field)}
          className="inline-flex items-center gap-1.5 font-medium text-foreground hover:text-primary focus-visible:outline-2 focus-visible:outline-ring"
        >
          <span>{label}</span>
          {isActive ? (
            sortOrder === "asc" ? (
              <ArrowUp aria-hidden="true" className="size-3.5" />
            ) : (
              <ArrowDown aria-hidden="true" className="size-3.5" />
            )
          ) : (
            <ArrowUpDown
              aria-hidden="true"
              className="size-3.5 text-muted-foreground opacity-60"
            />
          )}
        </button>
      </TableHead>
    );
  };
  if (isError) {
    return (
      <Alert variant="destructive" role="alert">
        <AlertCircle aria-hidden="true" className="size-4" />
        <AlertTitle>Gagal memuat daftar kunjungan</AlertTitle>
        <AlertDescription className="mt-2 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <span>
            {errorMessage ?? "Terjadi gangguan saat menghubungi server."}
          </span>
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            <RefreshCw aria-hidden="true" className="size-4" />
            Coba lagi
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  if (isLoading) {
    return (
      <div
        className="rounded-lg border bg-card"
        aria-busy="true"
        aria-label="Memuat daftar kunjungan"
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">No.</TableHead>
              <TableHead scope="col">Entitas</TableHead>
              <TableHead scope="col">Segmen</TableHead>
              <TableHead scope="col">Wilayah</TableHead>
              <TableHead scope="col">Tanggal</TableHead>
              <TableHead scope="col">Sales</TableHead>
              <TableHead scope="col">Status</TableHead>
              <TableHead scope="col" className="text-right">
                Aksi
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 5 }).map((_, idx) => (
              <TableRow key={idx}>
                <TableCell>
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="mt-1.5 h-3 w-20" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-5 w-12" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-4 w-24" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-4 w-24" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-4 w-28" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-5 w-28" />
                </TableCell>
                <TableCell className="text-right">
                  <Skeleton className="ml-auto h-8 w-28" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border bg-card px-6 py-12 text-center">
        <h2 className="text-base font-semibold text-foreground">
          {hasActiveFilters
            ? "Tidak ada kunjungan untuk filter ini"
            : "Belum ada rencana kunjungan"}
        </h2>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          {hasActiveFilters
            ? "Coba ubah kata kunci pencarian, segmen, status, atau rentang tanggal yang dipilih."
            : "Mulai dengan membuat rencana kunjungan baru untuk mencatat aktivitas lapangan."}
        </p>
        <div className="mt-4">
          {hasActiveFilters ? (
            <Button type="button" variant="outline" onClick={onResetFilters}>
              Reset filter
            </Button>
          ) : (
            <Button type="button" onClick={onOpenCreate}>
              <Plus aria-hidden="true" className="size-4" />
              Tambah Rencana
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      tabIndex={0}
      role="region"
      aria-labelledby="activities-table-caption"
      className="w-full overflow-x-auto rounded-lg border bg-card focus-visible:outline-2 focus-visible:outline-ring"
    >
      <Table>
        <caption id="activities-table-caption" className="sr-only">
          Daftar rencana dan hasil kunjungan sales
        </caption>
        <TableHeader>
          <TableRow>
            <TableHead scope="col">No.</TableHead>
            {renderSortHeader("Entitas", "entityName")}
            {renderSortHeader("Segmen", "segment")}
            {renderSortHeader("Wilayah", "region")}
            {renderSortHeader("Tanggal Kunjungan", "visitDate")}
            {renderSortHeader("Sales", "salesName")}
            {renderSortHeader("Status", "status")}
            <TableHead scope="col" className="text-right">
              Aksi
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {activities.map((activity, index) => {
            const isVisited = activity.status === "VISITED";
            const nextStatus: VisitStatus = isVisited
              ? "NOT_VISITED"
              : "VISITED";
            const isRowPending = pendingId === activity.id;

            return (
              <TableRow key={activity.id}>
                <TableCell>
                  {((pagination?.page ?? 1) - 1) * (pagination?.limit ?? 0) +
                    index +
                    1}
                </TableCell>
                <TableCell className="whitespace-normal">
                  <div className="font-medium text-foreground">
                    {activity.entityName}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {activity.entityType}
                  </div>
                </TableCell>
                <TableCell>
                  <Badge
                    variant="outline"
                    className={
                      activity.segment === "B2G"
                        ? "border-sky-200 bg-sky-50 text-sky-800"
                        : "border-slate-200 bg-slate-100 text-slate-800"
                    }
                  >
                    {activity.segment}
                  </Badge>
                </TableCell>
                <TableCell className="text-foreground">
                  {activity.region}
                </TableCell>
                <TableCell className="tabular-nums text-foreground">
                  {formatDisplayDate(activity.visitDate)}
                </TableCell>
                <TableCell className="text-foreground">
                  {activity.salesName}
                </TableCell>
                <TableCell>
                  {isVisited ? (
                    <Badge className="gap-1 border border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-50">
                      <CheckCircle2 aria-hidden="true" className="size-3.5" />
                      Sudah Dikunjungi
                    </Badge>
                  ) : (
                    <Badge
                      variant="secondary"
                      className="gap-1 border border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-50"
                    >
                      <Clock aria-hidden="true" className="size-3.5" />
                      Belum Dikunjungi
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    type="button"
                    size="sm"
                    variant={isVisited ? "outline" : "default"}
                    disabled={isRowPending}
                    className="min-h-11 sm:min-h-0"
                    onClick={() => onToggleStatus(activity, nextStatus)}
                    aria-label={
                      isVisited
                        ? `Ubah ${activity.entityName} menjadi belum dikunjungi`
                        : `Tandai ${activity.entityName} sudah dikunjungi`
                    }
                  >
                    {isRowPending
                      ? "Menyimpan..."
                      : isVisited
                        ? "Batal Visited"
                        : "Tandai Visited"}
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      {pagination && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-sm">
          <p className="text-muted-foreground tabular-nums">
            Halaman{" "}
            <span className="font-medium text-foreground">
              {pagination.page}
            </span>{" "}
            dari{" "}
            <span className="font-medium text-foreground">
              {pagination.totalPages}
            </span>{" "}
            ({pagination.total} data)
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-11 sm:min-h-0"
              disabled={pagination.page <= 1}
              onClick={() => onPageChange(pagination.page - 1)}
            >
              <ChevronLeft aria-hidden="true" className="size-4" />
              Sebelumnya
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-11 sm:min-h-0"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => onPageChange(pagination.page + 1)}
            >
              Berikutnya
              <ChevronRight aria-hidden="true" className="size-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
