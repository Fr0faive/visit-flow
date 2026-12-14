import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PaginationMeta } from "@visit-flow/shared";
import { Button } from "@/components/ui/button";

interface PaginationBarProps {
  pagination: PaginationMeta;
  onPageChange: (page: number) => void;
}

export function PaginationBar({
  pagination,
  onPageChange,
}: PaginationBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-sm">
      <p className="text-muted-foreground tabular-nums">
        Halaman{" "}
        <span className="font-medium text-foreground">{pagination.page}</span>{" "}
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
  );
}
