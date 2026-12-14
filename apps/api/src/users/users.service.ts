import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import * as argon2 from "argon2";
import { and, asc, eq, ilike, ne, or, type SQL } from "drizzle-orm";
import type {
  CreateUserInput,
  ListUsersQuery,
  SalesOption,
  UpdateUserInput,
  UserDto,
  UserListItem,
} from "@visit-flow/shared";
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

  async listAll(query: ListUsersQuery): Promise<UserListItem[]> {
    const conditions: SQL[] = [];
    if (query.role) {
      conditions.push(eq(users.role, query.role));
    }
    if (query.search) {
      const pattern = `%${escapeLike(query.search)}%`;
      conditions.push(or(ilike(users.name, pattern), ilike(users.email, pattern))!);
    }

    const rows = await this.db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(asc(users.name));

    return rows.map((row) => ({
      ...row,
      createdAt: row.createdAt.toISOString(),
    }));
  }

  async create(input: CreateUserInput): Promise<UserListItem> {
    const email = input.email.trim().toLowerCase();
    const name = input.name.trim();

    const [existing] = await this.db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existing) {
      throw new ConflictException({
        message: "Email sudah terdaftar",
        errors: [{ field: "email", message: "Email ini sudah digunakan" }],
      });
    }

    const passwordHash = await argon2.hash(input.password);
    const [inserted] = await this.db
      .insert(users)
      .values({
        name,
        email,
        passwordHash,
        role: input.role,
      })
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        createdAt: users.createdAt,
      });

    return {
      ...inserted,
      createdAt: inserted.createdAt.toISOString(),
    };
  }

  async update(
    id: string,
    input: UpdateUserInput,
    currentUser: UserDto,
  ): Promise<UserListItem> {
    if (id === currentUser.id && input.role !== "ADMIN") {
      throw new BadRequestException({
        message: "Anda tidak dapat menurunkan role akun Anda sendiri",
        errors: [
          {
            field: "role",
            message: "Role akun sendiri tidak bisa diubah menjadi SALES",
          },
        ],
      });
    }

    const email = input.email.trim().toLowerCase();
    const name = input.name.trim();

    const [duplicate] = await this.db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.email, email), ne(users.id, id)))
      .limit(1);

    if (duplicate) {
      throw new ConflictException({
        message: "Email sudah terdaftar",
        errors: [{ field: "email", message: "Email ini sudah digunakan" }],
      });
    }

    const updateValues: Partial<typeof users.$inferInsert> = {
      name,
      email,
      role: input.role,
    };

    if (input.password && input.password.length >= 6) {
      updateValues.passwordHash = await argon2.hash(input.password);
    }

    const [updated] = await this.db
      .update(users)
      .set(updateValues)
      .where(eq(users.id, id))
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        createdAt: users.createdAt,
      });

    if (!updated) {
      throw new NotFoundException("Pengguna tidak ditemukan");
    }

    return {
      ...updated,
      createdAt: updated.createdAt.toISOString(),
    };
  }

  async remove(id: string, currentUser: UserDto): Promise<{ message: string }> {
    if (id === currentUser.id) {
      throw new BadRequestException(
        "Anda tidak dapat menghapus akun Anda sendiri",
      );
    }

    const [deleted] = await this.db
      .delete(users)
      .where(eq(users.id, id))
      .returning({ id: users.id });

    if (!deleted) {
      throw new NotFoundException("Pengguna tidak ditemukan");
    }

    return { message: "Pengguna berhasil dihapus" };
  }
}
