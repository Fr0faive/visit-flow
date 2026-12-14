import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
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

export function DashboardPage() {
  const { data: currentUser } = useCurrentUser();
  const recentQuery = useActivitiesQuery({ page: 1, limit: 5 });
  const statsQuery = useActivityStatsQuery();

  useEffect(() => {
    document.title = "Dashboard | Visit Flow";
  }, []);

  if (!currentUser) return null;

  const recentItems = recentQuery.data?.data ?? [];
  const byMonth = statsQuery.data?.byMonth ?? [];
  const bySegment = statsQuery.data?.bySegment ?? [];
  const maxMonthTotal = Math.max(1, ...byMonth.map((m) => m.total));

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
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

      <SummaryCards
        summary={recentQuery.data?.summary}
        isLoading={recentQuery.isLoading}
      />

      <section
        aria-label="Grafik statistik kunjungan"
        className="grid gap-4 lg:grid-cols-2"
      >
        <Card className="shadow-none">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              Realisasi Kunjungan per Bulan
            </CardTitle>
          </CardHeader>
          <CardContent>
            {statsQuery.isLoading ? (
              <Skeleton className="h-48 w-full" />
            ) : byMonth.length === 0 ? (
              <p className="py-12 text-center text-sm text-muted-foreground">
                Belum ada data kunjungan untuk ditampilkan.
              </p>
            ) : (
              <figure>
                <div
                  className="flex h-48 items-end gap-3 pt-4"
                  role="img"
                  aria-label="Grafik batang realisasi kunjungan per bulan"
                >
                  {byMonth.map((item) => {
                    const visitedPct = Math.round(
                      (item.visited / maxMonthTotal) * 100,
                    );
                    const notVisitedPct = Math.round(
                      (item.notVisited / maxMonthTotal) * 100,
                    );
                    return (
                      <div
                        key={item.month}
                        className="flex flex-1 flex-col items-center gap-1.5"
                      >
                        <span className="text-xs font-medium tabular-nums text-muted-foreground">
                          {item.total}
                        </span>
                        <div className="flex h-36 w-full max-w-12 flex-col justify-end overflow-hidden rounded-t bg-muted">
                          {item.notVisited > 0 && (
                            <div
                              style={{ height: `${notVisitedPct}%` }}
                              className="w-full bg-amber-500"
                              title={`Belum Dikunjungi: ${item.notVisited}`}
                            />
                          )}
                          {item.visited > 0 && (
                            <div
                              style={{ height: `${visitedPct}%` }}
                              className="w-full bg-teal-700"
                              title={`Sudah Dikunjungi: ${item.visited}`}
                            />
                          )}
                        </div>
                        <span className="text-[11px] text-muted-foreground">
                          {formatMonthLabel(item.month)}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <figcaption className="mt-4 flex items-center justify-center gap-5 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="size-2.5 rounded-xs bg-teal-700"
                    />
                    Sudah Dikunjungi
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="size-2.5 rounded-xs bg-amber-500"
                    />
                    Belum Dikunjungi
                  </span>
                </figcaption>
              </figure>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-none">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              Realisasi per Segmen (B2G vs B2B)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {statsQuery.isLoading ? (
              <Skeleton className="h-48 w-full" />
            ) : bySegment.length === 0 ? (
              <p className="py-12 text-center text-sm text-muted-foreground">
                Belum ada data segmen untuk ditampilkan.
              </p>
            ) : (
              <div className="space-y-5 py-2">
                {bySegment.map((seg) => {
                  const visitedRatio =
                    seg.total > 0
                      ? Math.round((seg.visited / seg.total) * 100)
                      : 0;
                  return (
                    <div key={seg.segment} className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-foreground">
                          {seg.segment}
                        </span>
                        <span className="tabular-nums text-muted-foreground">
                          {seg.visited} / {seg.total} dikunjungi ({visitedRatio}
                          %)
                        </span>
                      </div>
                      <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          style={{ width: `${visitedRatio}%` }}
                          className="bg-teal-700"
                        />
                        <div
                          style={{ width: `${100 - visitedRatio}%` }}
                          className="bg-amber-500"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </section>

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
