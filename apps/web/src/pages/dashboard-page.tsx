import { useCallback, useEffect, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import type { ApexOptions } from "apexcharts";
import { ArrowRight } from "lucide-react";
import Chart from "react-apexcharts";
import {
  isValidIsoDate,
  SEGMENTS,
  VISIT_STATUSES,
  type ListActivitiesQuery,
  type Segment,
  type VisitStatus,
} from "@visit-flow/shared";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ActivityFilters } from "@/features/activities/activity-filters";
import { SummaryCards } from "@/features/activities/summary-cards";
import {
  useActivitiesQuery,
  useActivityStatsQuery,
} from "@/features/activities/use-activities";
import { useCurrentUser } from "@/features/auth/auth-context";
import { formatDisplayDate } from "@/lib/date";

const monthFormatter = new Intl.DateTimeFormat("id-ID", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m) return ym;
  return monthFormatter.format(new Date(Date.UTC(y, m - 1, 1)));
}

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

export function DashboardPage() {
  const { data: currentUser } = useCurrentUser();
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    document.title = "Dashboard | Visit Flow";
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

  const recentQuery = useActivitiesQuery({ ...filters, page: 1, limit: 5 });
  const statsQuery = useActivityStatsQuery(filters);

  if (!currentUser) return null;

  const recentItems = recentQuery.data?.data ?? [];
  const byMonth = statsQuery.data?.byMonth ?? [];
  const bySegment = statsQuery.data?.bySegment ?? [];
  const topEntities = statsQuery.data?.topEntities ?? [];

  const monthlyOptions: ApexOptions = {
    chart: {
      type: "line",
      toolbar: { show: false },
      fontFamily: "inherit",
    },
    colors: ["#0f766e", "#f59e0b", "#334155"],
    stroke: {
      curve: "smooth",
      width: [3, 3, 2],
      dashArray: [0, 0, 4],
    },
    markers: {
      size: 4,
    },
    dataLabels: { enabled: false },
    xaxis: {
      categories: byMonth.map((m) => formatMonthLabel(m.month)),
    },
    yaxis: {
      min: 0,
      labels: { formatter: (val) => String(Math.round(val)) },
    },
    legend: { position: "bottom" },
  };

  const monthlySeries = [
    { name: "Sudah Dikunjungi", data: byMonth.map((m) => m.visited) },
    { name: "Belum Dikunjungi", data: byMonth.map((m) => m.notVisited) },
    { name: "Total Kunjungan", data: byMonth.map((m) => m.total) },
  ];

  const segmentOptions: ApexOptions = {
    chart: {
      type: "bar",
      stacked: true,
      toolbar: { show: false },
      fontFamily: "inherit",
    },
    colors: ["#0f766e", "#f59e0b"],
    plotOptions: {
      bar: { horizontal: true, borderRadius: 4, barHeight: "48%" },
    },
    dataLabels: { enabled: true },
    xaxis: {
      categories: bySegment.map((s) => s.segment),
      labels: { formatter: (val) => String(Math.round(Number(val))) },
    },
    legend: { position: "bottom" },
  };

  const segmentSeries = [
    { name: "Sudah Dikunjungi", data: bySegment.map((s) => s.visited) },
    { name: "Belum Dikunjungi", data: bySegment.map((s) => s.notVisited) },
  ];

  const topEntitiesOptions: ApexOptions = {
    chart: {
      type: "bar",
      stacked: true,
      toolbar: { show: false },
      fontFamily: "inherit",
    },
    colors: ["#0f766e", "#f59e0b"],
    plotOptions: {
      bar: { horizontal: true, borderRadius: 4, barHeight: "62%" },
    },
    dataLabels: { enabled: false },
    xaxis: {
      categories: topEntities.map(
        (e) => `${e.entityName} (${e.entityType})`,
      ),
      labels: { formatter: (val) => String(Math.round(Number(val))) },
    },
    yaxis: {
      labels: {
        maxWidth: 140,
      },
    },
    legend: { position: "bottom" },
  };

  const topEntitiesSeries = [
    { name: "Sudah Dikunjungi", data: topEntities.map((e) => e.visited) },
    { name: "Belum Dikunjungi", data: topEntities.map((e) => e.notVisited) },
  ];

  return (
    <main className="mx-auto w-full min-w-0 max-w-6xl space-y-4 px-3 py-4 sm:space-y-6 sm:px-6 sm:py-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            {currentUser.role === "ADMIN"
              ? "Ringkasan rencana dan realisasi kunjungan seluruh tim sales."
              : `Ringkasan rencana dan realisasi kunjungan untuk ${currentUser.name}.`}
          </p>
        </div>

        <Button asChild variant="outline">
          <Link to="/activities">
            Kelola Aktivitas
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </Button>
      </div>

      <ActivityFilters
        filters={filters}
        currentUser={currentUser}
        onChange={updateFilters}
        onReset={resetFilters}
        hasActiveFilters={hasActiveFilters}
      />

      <SummaryCards
        summary={recentQuery.data?.summary}
        isLoading={recentQuery.isLoading}
      />

      <section
        aria-label="Grafik statistik kunjungan"
        className="grid gap-4 lg:grid-cols-2"
      >
        <Card className="min-w-0 shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              Realisasi Kunjungan per Bulan
            </CardTitle>
          </CardHeader>
          <CardContent className="min-w-0">
            {statsQuery.isLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : byMonth.length === 0 ? (
              <p className="py-16 text-center text-sm text-muted-foreground">
                Belum ada data kunjungan untuk ditampilkan.
              </p>
            ) : (
              <div className="w-full min-w-0 overflow-hidden">
                <Chart
                  options={monthlyOptions}
                  series={monthlySeries}
                  type="line"
                  width="100%"
                  height={240}
                />
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="min-w-0 shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              Realisasi per Segmen (B2G vs B2B)
            </CardTitle>
          </CardHeader>
          <CardContent className="min-w-0">
            {statsQuery.isLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : bySegment.length === 0 ? (
              <p className="py-16 text-center text-sm text-muted-foreground">
                Belum ada data segmen untuk ditampilkan.
              </p>
            ) : (
              <div className="w-full min-w-0 overflow-hidden">
                <Chart
                  options={segmentOptions}
                  series={segmentSeries}
                  type="bar"
                  width="100%"
                  height={240}
                />
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      <Card className="min-w-0 shadow-none">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            10 Entitas dengan Kunjungan Terbanyak
          </CardTitle>
        </CardHeader>
        <CardContent className="min-w-0">
          {statsQuery.isLoading ? (
            <Skeleton className="h-72 w-full" />
          ) : topEntities.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted-foreground">
              Belum ada data entitas untuk ditampilkan.
            </p>
          ) : (
            <div className="w-full min-w-0 overflow-hidden">
              <Chart
                options={topEntitiesOptions}
                series={topEntitiesSeries}
                type="bar"
                width="100%"
                height={Math.max(240, topEntities.length * 36 + 60)}
              />
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="shadow-none">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Aktivitas Terbaru</CardTitle>
          <Button asChild variant="ghost" size="sm">
            <Link to="/activities">Lihat semua</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {recentQuery.isError ? (
            <Alert variant="destructive" role="alert">
              <AlertTitle>Gagal memuat ringkasan aktivitas</AlertTitle>
              <AlertDescription className="mt-2 flex items-center justify-between gap-3">
                <span>
                  {recentQuery.error instanceof Error
                    ? recentQuery.error.message
                    : "Terjadi gangguan saat menghubungi server."}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => recentQuery.refetch()}
                >
                  Coba lagi
                </Button>
              </AlertDescription>
            </Alert>
          ) : recentQuery.isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : recentItems.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Belum ada aktivitas kunjungan tercatat.
            </p>
          ) : (
            <ul className="divide-y">
              {recentItems.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">
                      {item.entityName}{" "}
                      <span className="text-xs font-normal text-muted-foreground">
                        ({item.entityType})
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.region} • {formatDisplayDate(item.visitDate)} •{" "}
                      {item.salesName}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{item.segment}</Badge>
                    <Badge
                      variant={
                        item.status === "VISITED" ? "default" : "secondary"
                      }
                    >
                      {item.status === "VISITED"
                        ? "Sudah Dikunjungi"
                        : "Belum Dikunjungi"}
                    </Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
