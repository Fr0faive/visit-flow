import * as crypto from "node:crypto";
import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { and, asc, eq, ilike, ne, sql, type SQL } from "drizzle-orm";
import type {
  CreateEntityInput,
  EntityOption,
  ListEntitiesQuery,
  ListEntitiesResponse,
  UpdateEntityInput,
} from "@visit-flow/shared";
import { DB, type Database } from "../db/db.module";
import { entities } from "../db/schema";
import { deduplicateEntities } from "./entities.dedup";

function escapeLike(value: string): string {
  return value.replace(/[%_\\]/g, "\\$&");
}

@Injectable()
export class EntitiesService {
  constructor(@Inject(DB) private readonly db: Database) {}

  async list(query: ListEntitiesQuery): Promise<EntityOption[]> {
    const masterConditions: SQL[] = [];
    if (query.segment) {
      masterConditions.push(eq(entities.segment, query.segment));
    }
    if (query.search) {
      masterConditions.push(ilike(entities.name, `%${escapeLike(query.search)}%`));
    }

    const masterRows = await this.db
      .select({
        id: entities.id,
        name: entities.name,
        type: entities.type,
        segment: entities.segment,
        region: entities.region,
      })
      .from(entities)
      .where(masterConditions.length > 0 ? and(...masterConditions) : undefined)
      .orderBy(asc(entities.name), asc(entities.type));

    return deduplicateEntities(
      masterRows.map((row) => ({
        ...row,
        source: "master" as const,
      })),
    );
  }

  async listMaster(query: ListEntitiesQuery): Promise<ListEntitiesResponse> {
    const conditions: SQL[] = [];
    if (query.segment) {
      conditions.push(eq(entities.segment, query.segment));
    }
    if (query.search) {
      conditions.push(ilike(entities.name, `%${escapeLike(query.search)}%`));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const offset = (page - 1) * limit;

    const rows = await this.db
      .select({
        id: entities.id,
        name: entities.name,
        type: entities.type,
        segment: entities.segment,
        region: entities.region,
      })
      .from(entities)
      .where(whereClause)
      .orderBy(asc(entities.name), asc(entities.type))
      .limit(limit)
      .offset(offset);

    const [countRow] = await this.db
      .select({ total: sql<number>`count(*)::int` })
      .from(entities)
      .where(whereClause);

    const total = countRow?.total ?? 0;

    return {
      data: rows.map((row) => ({
        ...row,
        source: "master" as const,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async create(input: CreateEntityInput): Promise<EntityOption> {
    const name = input.name.trim();
    const type = input.type.trim();
    const region = input.region.trim();

    const [existing] = await this.db
      .select({ id: entities.id })
      .from(entities)
      .where(
        and(
          sql`lower(trim(${entities.name})) = ${name.toLowerCase()}`,
          sql`lower(trim(${entities.type})) = ${type.toLowerCase()}`,
        ),
      )
      .limit(1);

    if (existing) {
      throw new ConflictException({
        message: "Entitas dengan nama dan jenis tersebut sudah terdaftar",
        errors: [
          {
            field: "name",
            message: "Kombinasi nama dan jenis entitas sudah ada",
          },
        ],
      });
    }

    const id = `ent-${crypto.randomUUID().slice(0, 8)}`;
    const [inserted] = await this.db
      .insert(entities)
      .values({ id, name, type, segment: input.segment, region })
      .returning();

    return {
      id: inserted.id,
      name: inserted.name,
      type: inserted.type,
      segment: inserted.segment,
      region: inserted.region,
      source: "master",
    };
  }

  async update(id: string, input: UpdateEntityInput): Promise<EntityOption> {
    const [current] = await this.db
      .select()
      .from(entities)
      .where(eq(entities.id, id))
      .limit(1);

    if (!current) {
      throw new NotFoundException("Entitas tidak ditemukan");
    }

    const nextName = (input.name ?? current.name).trim();
    const nextType = (input.type ?? current.type).trim();
    const nextSegment = input.segment ?? current.segment;
    const nextRegion = (input.region ?? current.region).trim();

    const [duplicate] = await this.db
      .select({ id: entities.id })
      .from(entities)
      .where(
        and(
          ne(entities.id, id),
          sql`lower(trim(${entities.name})) = ${nextName.toLowerCase()}`,
          sql`lower(trim(${entities.type})) = ${nextType.toLowerCase()}`,
        ),
      )
      .limit(1);

    if (duplicate) {
      throw new ConflictException({
        message: "Entitas dengan nama dan jenis tersebut sudah terdaftar",
        errors: [
          {
            field: "name",
            message: "Kombinasi nama dan jenis entitas sudah ada",
          },
        ],
      });
    }

    const [updated] = await this.db
      .update(entities)
      .set({
        name: nextName,
        type: nextType,
        segment: nextSegment,
        region: nextRegion,
      })
      .where(eq(entities.id, id))
      .returning();

    return {
      id: updated.id,
      name: updated.name,
      type: updated.type,
      segment: updated.segment,
      region: updated.region,
      source: "master",
    };
  }

  async remove(id: string): Promise<{ message: string }> {
    const [deleted] = await this.db
      .delete(entities)
      .where(eq(entities.id, id))
      .returning({ id: entities.id });

    if (!deleted) {
      throw new NotFoundException("Entitas tidak ditemukan");
    }

    return { message: "Entitas berhasil dihapus" };
  }
}
