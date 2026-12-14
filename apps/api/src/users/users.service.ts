import { Inject, Injectable } from "@nestjs/common";
import { asc, eq } from "drizzle-orm";
import type { SalesOption } from "@visit-flow/shared";
import { DB, type Database } from "../db/db.module";
import { users } from "../db/schema";

@Injectable()
export class UsersService {
  constructor(@Inject(DB) private readonly db: Database) {}

  async listSales(): Promise<SalesOption[]> {
    return this.db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
      })
      .from(users)
      .where(eq(users.role, "SALES"))
      .orderBy(asc(users.name));
  }
}
