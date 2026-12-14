import { Inject, Injectable } from "@nestjs/common";
import { and, asc, eq, ilike, type SQL } from "drizzle-orm";
import type { SalesOption } from "@visit-flow/shared";
import { DB, type Database } from "../db/db.module";
import { users } from "../db/schema";

function escapeLike(value: string): string {
  return value.replace(/[%_\\]/g, "\\$&");
}

@Injectable()
export class UsersService {
  constructor(@Inject(DB) private readonly db: Database) {}

  async listSales(search?: string): Promise<SalesOption[]> {
    const conditions: SQL[] = [eq(users.role, "SALES")];
    const trimmed = search?.trim();
    if (trimmed) {
      conditions.push(ilike(users.name, `%${escapeLike(trimmed)}%`));
    }

    return this.db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
      })
      .from(users)
      .where(and(...conditions))
      .orderBy(asc(users.name));
  }
}
