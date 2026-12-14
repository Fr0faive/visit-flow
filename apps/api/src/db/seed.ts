import "dotenv/config";
import * as argon2 from "argon2";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

function formatDateOffset(base: Date, offsetDays: number): string {
  const dt = new Date(base);
  dt.setUTCDate(dt.getUTCDate() + offsetDays);
  return dt.toISOString().slice(0, 10);
}

async function seed() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL belum diatur di environment");
  }

  const client = postgres(databaseUrl, { max: 1 });
  const db = drizzle(client, { schema });

  const demoPasswordHash = await argon2.hash("demo1234");

  const seedUsers = [
    {
      name: "Admin Operasional",
      email: "admin@demo.test",
      passwordHash: demoPasswordHash,
      role: "ADMIN" as const,
    },
    {
      name: "Raka Pratama",
      email: "sales1@demo.test",
      passwordHash: demoPasswordHash,
      role: "SALES" as const,
    },
    {
      name: "Nadia Kusuma",
      email: "sales2@demo.test",
      passwordHash: demoPasswordHash,
      role: "SALES" as const,
    },
  ];

  await db.insert(schema.users).values(seedUsers).onConflictDoNothing();

  const [adminUser] = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.email, "admin@demo.test"));
  const [sales1] = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.email, "sales1@demo.test"));
  const [sales2] = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.email, "sales2@demo.test"));

  if (!adminUser || !sales1 || !sales2) {
    throw new Error("Gagal menyiapkan user seed");
  }

  const seedEntities: Array<typeof schema.entities.$inferInsert> = [
    {
      id: "ent-001",
      name: "Melati",
      type: "Instansi",
      segment: "B2G",
      region: "Jakarta Pusat",
    },
    {
      id: "ent-002",
      name: "Melati",
      type: "Perusahaan",
      segment: "B2B",
      region: "Jakarta Selatan",
    },
    {
      id: "ent-003",
      name: "Dinas Kesehatan Kota Bandung",
      type: "Instansi",
      segment: "B2G",
      region: "Bandung",
    },
    {
      id: "ent-004",
      name: "RSUD Karya Bakti",
      type: "Instansi",
      segment: "B2G",
      region: "Bekasi",
    },
    {
      id: "ent-005",
      name: "PT Cakrawala Logistik",
      type: "Perusahaan",
      segment: "B2B",
      region: "Jakarta Utara",
    },
    {
      id: "ent-006",
      name: "CV Prima Sejahtera",
      type: "Perusahaan",
      segment: "B2B",
      region: "Tangerang",
    },
    {
      id: "ent-007",
      name: "PT Agro Makmur Sentosa",
      type: "Perusahaan",
      segment: "B2B",
      region: "Medan",
    },
    {
      id: "ent-008",
      name: "Klinik Harapan",
      type: "Klinik",
      segment: "B2B",
      region: "Bogor",
      archivedAt: new Date(),
    },
    {
      id: "ent-009",
      name: "Balai Arsip",
      type: "Instansi",
      segment: "B2G",
      region: "Jakarta Barat",
      archivedAt: new Date(),
    },
  ];

  await db.insert(schema.entities).values(seedEntities).onConflictDoNothing();

  const today = new Date();

  const activityRows: Array<typeof schema.activities.$inferInsert> = [
    // 5 kunjungan untuk sales 1
    {
      entityId: "ent-001",
      visitDate: formatDateOffset(today, -35),
      status: "VISITED",
      salesId: sales1.id,
      visitedAt: new Date(),
    },
    {
      entityId: "ent-002",
      visitDate: formatDateOffset(today, -20),
      status: "VISITED",
      salesId: sales1.id,
      visitedAt: new Date(),
    },
    {
      entityId: "ent-003",
      visitDate: formatDateOffset(today, -7),
      status: "NOT_VISITED",
      salesId: sales1.id,
      visitedAt: null,
    },
    {
      entityId: "ent-005",
      visitDate: formatDateOffset(today, 0),
      status: "NOT_VISITED",
      salesId: sales1.id,
      visitedAt: null,
    },
    {
      entityId: "ent-006",
      visitDate: formatDateOffset(today, 5),
      status: "NOT_VISITED",
      salesId: sales1.id,
      visitedAt: null,
    },
    // 3 kunjungan untuk sales 2
    {
      entityId: "ent-004",
      visitDate: formatDateOffset(today, -15),
      status: "VISITED",
      salesId: sales2.id,
      visitedAt: new Date(),
    },
    {
      entityId: "ent-007",
      visitDate: formatDateOffset(today, -3),
      status: "NOT_VISITED",
      salesId: sales2.id,
      visitedAt: null,
    },
    {
      entityId: "ent-001",
      visitDate: formatDateOffset(today, 3),
      status: "NOT_VISITED",
      salesId: sales2.id,
      visitedAt: null,
    },
    // 2 kunjungan untuk entitas yang diarsipkan (ent-008)
    {
      entityId: "ent-008",
      visitDate: formatDateOffset(today, -25),
      status: "VISITED",
      salesId: sales1.id,
      visitedAt: new Date(),
    },
    {
      entityId: "ent-008",
      visitDate: formatDateOffset(today, -10),
      status: "NOT_VISITED",
      salesId: sales2.id,
      visitedAt: null,
    },
    // 1 kunjungan entitas arsip hanya untuk sales 1
    {
      entityId: "ent-009",
      visitDate: formatDateOffset(today, -18),
      status: "VISITED",
      salesId: sales1.id,
      visitedAt: new Date(),
    },
  ];

  await db
    .insert(schema.activities)
    .values(activityRows)
    .onConflictDoNothing();

  console.log(
    `Seed selesai: ${seedUsers.length} user, ${seedEntities.length} entitas, ${activityRows.length} aktivitas (5 sales1, 3 sales2).`,
  );
  await client.end();
}

seed().catch((err) => {
  console.error("Seed gagal:", err);
  process.exit(1);
});
