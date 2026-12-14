import { Inject, Injectable } from "@nestjs/common";
import { and, asc, desc, eq, ilike, sql, type SQL } from "drizzle-orm";
import type { EntityOption, ListEntitiesQuery } from "@visit-flow/shared";
import { DB, type Database } from "../db/db.module";
import { activities, entities } from "../db/schema";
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

    if (masterRows.length > 0) {
      return deduplicateEntities(
        masterRows.map((row) => ({
          ...row,
          source: "master" as const,
        })),
      );
    }

    // Fallback ke riwayat kunjungan jika master tidak menghasilkan data
    const historyConditions: SQL[] = [];
    if (query.segment) {
      historyConditions.push(eq(activities.segment, query.segment));
    }
    if (query.search) {
      historyConditions.push(
        ilike(activities.entityName, `%${escapeLike(query.search)}%`),
      );
    }

    const nameKey = sql`lower(trim(${activities.entityName}))`;
    const typeKey = sql`lower(trim(${activities.entityType}))`;

    const historyRows = await this.db
      .selectDistinctOn([nameKey, typeKey, activities.segment], {
        id: activities.id,
        name: activities.entityName,
        type: activities.entityType,
        segment: activities.segment,
        region: activities.entityRegion,
      })
      .from(activities)
      .where(historyConditions.length > 0 ? and(...historyConditions) : undefined)
      .orderBy(
        nameKey,
        typeKey,
        activities.segment,
        desc(activities.createdAt),
      );

    return deduplicateEntities(
      historyRows.map((row) => ({
        id: `history:${row.id}`,
        name: row.name,
        type: row.type,
        segment: row.segment,
        region: row.region,
        source: "history" as const,
      })),
    );
  }
}
