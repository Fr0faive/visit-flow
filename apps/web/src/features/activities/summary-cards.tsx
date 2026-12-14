import type { ActivitySummary } from "@visit-flow/shared";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface SummaryCardsProps {
  summary?: ActivitySummary;
  isLoading: boolean;
}

export function SummaryCards({ summary, isLoading }: SummaryCardsProps) {
  const items = [
    {
      label: "Total Rencana",
      value: summary?.total ?? 0,
      helper: "Semua kunjungan sesuai filter",
      accentClass: "text-foreground",
    },
    {
      label: "Sudah Dikunjungi",
      value: summary?.visited ?? 0,
      helper: "Status VISITED",
      accentClass: "text-teal-700",
    },
    {
      label: "Belum Dikunjungi",
      value: summary?.notVisited ?? 0,
      helper: "Status NOT_VISITED",
      accentClass: "text-amber-700",
    },
  ];

  return (
    <section aria-label="Ringkasan kunjungan" className="grid gap-4 sm:grid-cols-3">
      {items.map((item) => (
        <Card key={item.label} className="shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {item.label}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-16" aria-label={`Memuat ${item.label}`} />
            ) : (
              <p
                className={`text-3xl font-semibold tracking-tight tabular-nums ${item.accentClass}`}
              >
                {item.value}
              </p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">{item.helper}</p>
          </CardContent>
        </Card>
      ))}
    </section>
  );
}
