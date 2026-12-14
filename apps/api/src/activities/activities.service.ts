import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from "@nestjs/common";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import type {
  ActivityDto,
  ActivityStatsResponse,
  CreateActivityInput,
  ListActivitiesQuery,
  ListActivitiesResponse,
  UpdateActivityInput,
  UserDto,
} from "@visit-flow/shared";
import { DB, type Database } from "../db/db.module";
import { activities, entities, users } from "../db/schema";
import { buildActivityWhere } from "./activities.filter";

function isPgUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const record = err as { code?: string; cause?: { code?: string } };
  return record.code === "23505" || record.cause?.code === "23505";
}

@Injectable()
export class ActivitiesService {
  constructor(@Inject(DB) private readonly db: Database) {}

  async list(
    query: ListActivitiesQuery,
    currentUser: UserDto,
  ): Promise<ListActivitiesResponse> {
    const whereClause = buildActivityWhere(query, currentUser);
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const offset = (page - 1) * limit;

    const sortColumnMap = {
      visitDate: activities.visitDate,
      entityName: entities.name,
      segment: entities.segment,
      region: entities.region,
      status: activities.status,
      salesName: users.name,
    } as const;

    const sortCol = sortColumnMap[query.sortBy ?? "visitDate"];
    const orderExpr =
      query.sortOrder === "asc" ? asc(sortCol) : desc(sortCol);

    const rows = await this.db
      .select({
        id: activities.id,
        entityId: activities.entityId,
        entityName: entities.name,
        entityType: entities.type,
        region: entities.region,
        segment: entities.segment,
        visitDate: activities.visitDate,
        status: activities.status,
        salesId: activities.salesId,
        salesName: users.name,
        visitedAt: activities.visitedAt,
      })
      .from(activities)
      .innerJoin(users, eq(activities.salesId, users.id))
      .innerJoin(entities, eq(activities.entityId, entities.id))
      .where(whereClause)
      .orderBy(orderExpr, desc(activities.createdAt))
      .limit(limit)
      .offset(offset);

    const [summaryRow] = await this.db
      .select({
        total: sql<number>`count(*)::int`,
        visited: sql<number>`count(*) filter (where ${activities.status} = 'VISITED')::int`,
        notVisited: sql<number>`count(*) filter (where ${activities.status} = 'NOT_VISITED')::int`,
      })
      .from(activities)
      .innerJoin(entities, eq(activities.entityId, entities.id))
      .where(whereClause);

    const data: ActivityDto[] = rows.map((row) => ({
      ...row,
      visitedAt: row.visitedAt ? row.visitedAt.toISOString() : null,
    }));

    const summary = summaryRow ?? { total: 0, visited: 0, notVisited: 0 };

    return {
      data,
      summary,
      pagination: {
        page,
        limit,
        total: summary.total,
        totalPages: Math.max(1, Math.ceil(summary.total / limit)),
      },
    };
  }

  async getStats(
    query: ListActivitiesQuery,
    currentUser: UserDto,
  ): Promise<ActivityStatsResponse> {
    const whereClause = buildActivityWhere(query, currentUser);

    const monthExpr = sql<string>`to_char(${activities.visitDate}, 'YYYY-MM')`;

    const byMonth = await this.db
      .select({
        month: monthExpr,
        visited: sql<number>`count(*) filter (where ${activities.status} = 'VISITED')::int`,
        notVisited: sql<number>`count(*) filter (where ${activities.status} = 'NOT_VISITED')::int`,
        total: sql<number>`count(*)::int`,
      })
      .from(activities)
      .innerJoin(entities, eq(activities.entityId, entities.id))
      .where(whereClause)
      .groupBy(monthExpr)
      .orderBy(monthExpr);

    const bySegment = await this.db
      .select({
        segment: entities.segment,
        visited: sql<number>`count(*) filter (where ${activities.status} = 'VISITED')::int`,
        notVisited: sql<number>`count(*) filter (where ${activities.status} = 'NOT_VISITED')::int`,
        total: sql<number>`count(*)::int`,
      })
      .from(activities)
      .innerJoin(entities, eq(activities.entityId, entities.id))
      .where(whereClause)
      .groupBy(entities.segment)
      .orderBy(entities.segment);

    const totalExpr = sql<number>`count(*)::int`;
    const topEntities = await this.db
      .select({
        entityName: entities.name,
        entityType: entities.type,
        visited: sql<number>`count(*) filter (where ${activities.status} = 'VISITED')::int`,
        notVisited: sql<number>`count(*) filter (where ${activities.status} = 'NOT_VISITED')::int`,
        total: totalExpr,
      })
      .from(activities)
      .innerJoin(entities, eq(activities.entityId, entities.id))
      .where(whereClause)
      .groupBy(entities.name, entities.type)
      .orderBy(desc(totalExpr), entities.name)
      .limit(10);

    return { byMonth, bySegment, topEntities };
  }

  async create(
    input: CreateActivityInput,
    currentUser: UserDto,
  ): Promise<ActivityDto> {
    const [entity] = await this.db
      .select()
      .from(entities)
      .where(eq(entities.id, input.entityId))
      .limit(1);

    if (!entity) {
      throw new UnprocessableEntityException({
        message: "Entitas tidak ditemukan",
        errors: [{ field: "entityId", message: "Entitas tidak ditemukan" }],
      });
    }

    if (input.segment && input.segment !== entity.segment) {
      throw new UnprocessableEntityException({
        message: "Segmen tidak sesuai dengan segmen entitas yang dipilih",
        errors: [
          {
            field: "segment",
            message: `Entitas ini terdaftar pada segmen ${entity.segment}`,
          },
        ],
      });
    }

    if (entity.archivedAt && currentUser.role === "SALES") {
      const [ownVisit] = await this.db
        .select({ id: activities.id })
        .from(activities)
        .where(
          and(
            eq(activities.entityId, entity.id),
            eq(activities.salesId, currentUser.id),
          ),
        )
        .limit(1);

      if (!ownVisit) {
        throw new UnprocessableEntityException({
          message: "Entitas ini sudah diarsipkan dan tidak dapat dipilih",
          errors: [
            {
              field: "entityId",
              message: "Entitas ini sudah diarsipkan dan tidak dapat dipilih",
            },
          ],
        });
      }
    }

    try {
      const [inserted] = await this.db
        .insert(activities)
        .values({
          entityId: entity.id,
          visitDate: input.visitDate,
          status: "NOT_VISITED",
          salesId: currentUser.id,
        })
        .returning();

      return {
        id: inserted.id,
        entityId: inserted.entityId,
        entityName: entity.name,
        entityType: entity.type,
        region: entity.region,
        segment: entity.segment,
        visitDate: inserted.visitDate,
        status: inserted.status,
        salesId: inserted.salesId,
        salesName: currentUser.name,
        visitedAt: inserted.visitedAt ? inserted.visitedAt.toISOString() : null,
      };
    } catch (err) {
      if (isPgUniqueViolation(err)) {
        throw new ConflictException({
          message:
            "Rencana kunjungan untuk entitas dan tanggal tersebut sudah ada",
          errors: [
            {
              field: "visitDate",
              message: "Entitas ini sudah dijadwalkan pada tanggal tersebut",
            },
          ],
        });
      }
      throw err;
    }
  }

  async updateStatus(
    id: string,
    input: UpdateActivityInput,
    currentUser: UserDto,
  ): Promise<ActivityDto> {
    const condition =
      currentUser.role === "ADMIN"
        ? eq(activities.id, id)
        : and(eq(activities.id, id), eq(activities.salesId, currentUser.id));

    const [updated] = await this.db
      .update(activities)
      .set({
        status: input.status,
        visitedAt: input.status === "VISITED" ? new Date() : null,
        updatedAt: new Date(),
      })
      .where(condition)
      .returning();

    if (!updated) {
      throw new NotFoundException("Aktivitas kunjungan tidak ditemukan");
    }

    const [entity] = await this.db
      .select()
      .from(entities)
      .where(eq(entities.id, updated.entityId))
      .limit(1);

    const [salesUser] = await this.db
      .select({ name: users.name })
      .from(users)
      .where(eq(users.id, updated.salesId))
      .limit(1);

    return {
      id: updated.id,
      entityId: updated.entityId,
      entityName: entity?.name ?? "-",
      entityType: entity?.type ?? "-",
      region: entity?.region ?? "-",
      segment: entity?.segment ?? "B2G",
      visitDate: updated.visitDate,
      status: updated.status,
      salesId: updated.salesId,
      salesName: salesUser?.name ?? currentUser.name,
      visitedAt: updated.visitedAt ? updated.visitedAt.toISOString() : null,
    };
  }
}
