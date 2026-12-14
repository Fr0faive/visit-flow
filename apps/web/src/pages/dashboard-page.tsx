import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { SummaryCards } from "@/features/activities/summary-cards";
import { useActivitiesQuery } from "@/features/activities/use-activities";
import { useCurrentUser } from "@/features/auth/auth-context";
import { formatDisplayDate } from "@/lib/date";

export function DashboardPage() {
  const { data: currentUser } = useCurrentUser();
  const recentQuery = useActivitiesQuery({ page: 1, limit: 5 });

  useEffect(() => {
    document.title = "Dashboard | Visit Flow";
  }, []);

  if (!currentUser) return null;

  const recentItems = recentQuery.data?.data ?? [];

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
