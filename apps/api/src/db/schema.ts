import { date, index, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const segmentEnum = pgEnum("segment", ["B2G", "B2B"]);
export const visitStatusEnum = pgEnum("visit_status", ["NOT_VISITED", "VISITED"]);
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
    entityId: text("entity_id").references(() => entities.id),
    // snapshot, agar fallback "entitas dari riwayat" bisa bekerja
    entityName: text("entity_name").notNull(),
    entityType: text("entity_type").notNull(),
    entityRegion: text("entity_region").notNull(),
    segment: segmentEnum("segment").notNull(),
    visitDate: date("visit_date", { mode: "string" }).notNull(), // 'YYYY-MM-DD', tanpa timezone
    status: visitStatusEnum("status").notNull().default("NOT_VISITED"),
    salesId: uuid("sales_id").notNull().references(() => users.id),
    visitedAt: timestamp("visited_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [
    index("activities_filter_idx").on(t.segment, t.status, t.visitDate),
    index("activities_sales_idx").on(t.salesId),
  ],
);
