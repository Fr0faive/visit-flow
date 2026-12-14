import { and, eq, gte, ilike, lte, type SQL } from "drizzle-orm";
import type { ListActivitiesQuery, UserDto } from "@visit-flow/shared";
import { activities } from "../db/schema";

function escapeLike(value: string): string {
  return value.replace(/[%_\\]/g, "\\$&");
}

export interface ActivityFilterDescriptor {
  salesId?: string;
  segment?: ListActivitiesQuery["segment"];
  status?: ListActivitiesQuery["status"];
  from?: string;
  to?: string;
  search?: string;
}

export function resolveActivityFilter(
  query: ListActivitiesQuery,
  currentUser: Pick<UserDto, "id" | "role">,
): ActivityFilterDescriptor {
  const effectiveSalesId =
    currentUser.role === "ADMIN" ? query.salesId : currentUser.id;

  return {
    salesId: effectiveSalesId,
    segment: query.segment,
    status: query.status,
    from: query.from,
    to: query.to,
    search: query.search?.trim() ? query.search.trim() : undefined,
  };
}

export function buildActivityWhere(
  query: ListActivitiesQuery,
  currentUser: Pick<UserDto, "id" | "role">,
): SQL | undefined {
  const filter = resolveActivityFilter(query, currentUser);
  const conditions: SQL[] = [];

  if (filter.salesId) {
    conditions.push(eq(activities.salesId, filter.salesId));
  }
  if (filter.segment) {
    conditions.push(eq(activities.segment, filter.segment));
  }
  if (filter.status) {
    conditions.push(eq(activities.status, filter.status));
  }
  if (filter.from) {
    conditions.push(gte(activities.visitDate, filter.from));
  }
  if (filter.to) {
    conditions.push(lte(activities.visitDate, filter.to));
  }
  if (filter.search) {
    conditions.push(
      ilike(activities.entityName, `%${escapeLike(filter.search)}%`),
    );
  }

  return conditions.length > 0 ? and(...conditions) : undefined;
}
