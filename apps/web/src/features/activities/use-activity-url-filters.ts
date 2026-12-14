import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ACTIVITY_SORT_FIELDS,
  isValidIsoDate,
  SEGMENTS,
  SORT_ORDERS,
  VISIT_STATUSES,
  type ActivitySortBy,
  type ListActivitiesQuery,
  type Role,
  type Segment,
  type SortOrder,
  type VisitStatus,
} from "@visit-flow/shared";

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

export function useActivityUrlFilters(role?: Role) {
  const [searchParams, setSearchParams] = useSearchParams();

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
      salesId: role === "ADMIN" && rawSalesId ? rawSalesId : undefined,
      page,
      limit,
      sortBy: parseSortBy(searchParams.get("sortBy")),
      sortOrder: parseSortOrder(searchParams.get("sortOrder")),
    };
  }, [searchParams, role]);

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

  return { filters, hasActiveFilters, updateFilters, resetFilters };
}
