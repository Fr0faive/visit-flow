import {
  date,
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const segmentEnum = pgEnum("segment", ["B2G", "B2B"]);
export const visitStatusEnum = pgEnum("visit_status", [
  "NOT_VISITED",
  "VISITED",
]);
export const roleEnum = pgEnum("role", ["ADMIN", "SALES"]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: roleEnum("role").notNull().default("SALES"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const entities = pgTable("entities", {
  id: text("id").primaryKey(), // contoh: ent-001
  name: text("name").notNull(),
  type: text("type").notNull(), // Instansi | Perusahaan | ...
  segment: segmentEnum("segment").notNull(),
  region: text("region").notNull(),
});

export const activities = pgTable(
  "activities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    entityId: text("entity_id").references(() => entities.id, {
      onDelete: "set null",
    }),
    // snapshot agar fallback "entitas dari riwayat" bekerja
    entityName: text("entity_name").notNull(),
    entityType: text("entity_type").notNull(),
    entityRegion: text("entity_region").notNull(),
    segment: segmentEnum("segment").notNull(),
    visitDate: date("visit_date", { mode: "string" }).notNull(), // YYYY-MM-DD
    status: visitStatusEnum("status").notNull().default("NOT_VISITED"),
    salesId: uuid("sales_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    visitedAt: timestamp("visited_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index("activities_filter_idx").on(t.segment, t.status, t.visitDate),
    index("activities_sales_idx").on(t.salesId),
    uniqueIndex("activities_unique_visit_idx").on(
      t.salesId,
      t.entityName,
      t.entityType,
      t.visitDate,
    ),
  ],
);

export type User = typeof users.$inferSelect;
export type Entity = typeof entities.$inferSelect;
export type Activity = typeof activities.$inferSelect;

export const refreshTokens = pgTable(
  "refresh_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at").notNull(),
    revokedAt: timestamp("revoked_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("refresh_tokens_user_idx").on(t.userId)],
);

export type RefreshToken = typeof refreshTokens.$inferSelect;
