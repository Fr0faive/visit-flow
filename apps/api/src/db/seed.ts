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
    // Nama kembar beda type (sesuai studi kasus)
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
      name: "Nusantara",
      type: "Instansi",
      segment: "B2G",
      region: "Bandung",
    },
    {
      id: "ent-004",
      name: "Nusantara",
      type: "Perusahaan",
      segment: "B2B",
      region: "Surabaya",
    },
    {
      id: "ent-005",
      name: "Surya Mandiri",
      type: "Instansi",
      segment: "B2G",
      region: "Semarang",
    },
    {
      id: "ent-006",
      name: "Surya Mandiri",
      type: "Perusahaan",
      segment: "B2B",
      region: "Jakarta Barat",
    },
    // Master B2G
    {
      id: "ent-007",
      name: "Dinas Kesehatan Kota Bandung",
      type: "Instansi",
      segment: "B2G",
      region: "Bandung",
    },
    {
      id: "ent-008",
      name: "RSUD Karya Bakti",
      type: "Instansi",
      segment: "B2G",
      region: "Bekasi",
    },
    {
      id: "ent-009",
      name: "Badan Pendapatan Daerah Jabar",
      type: "Instansi",
      segment: "B2G",
      region: "Bandung",
    },
    {
      id: "ent-010",
      name: "Dinas Pendidikan Provinsi",
      type: "Instansi",
      segment: "B2G",
      region: "Surabaya",
    },
    {
      id: "ent-011",
      name: "Kantor Pelayanan Pajak Pratama",
      type: "Instansi",
      segment: "B2G",
      region: "Jakarta Timur",
    },
    {
      id: "ent-012",
      name: "Balai Pengadaan Barang Daerah",
      type: "Instansi",
      segment: "B2G",
      region: "Yogyakarta",
    },
    // Master B2B
    {
      id: "ent-013",
      name: "PT Cakrawala Logistik",
      type: "Perusahaan",
      segment: "B2B",
      region: "Jakarta Utara",
    },
    {
      id: "ent-014",
      name: "CV Prima Sejahtera",
      type: "Perusahaan",
      segment: "B2B",
      region: "Tangerang",
    },
    {
      id: "ent-015",
      name: "PT Agro Makmur Sentosa",
      type: "Perusahaan",
      segment: "B2B",
      region: "Medan",
    },
    {
      id: "ent-016",
      name: "PT Mitra Teknika Indonesia",
      type: "Perusahaan",
      segment: "B2B",
      region: "Jakarta Selatan",
    },
    {
      id: "ent-017",
      name: "PT Bintang Medika Utama",
      type: "Perusahaan",
      segment: "B2B",
      region: "Semarang",
    },
    {
      id: "ent-018",
      name: "CV Karya Digital Nusantara",
      type: "Perusahaan",
      segment: "B2B",
      region: "Depok",
    },
  ];

  await db.insert(schema.entities).values(seedEntities).onConflictDoNothing();

  const today = new Date();
  const salesPool = [sales1.id, sales2.id];

  // 36 activity dari master entities tersebar -65 hari sampai +15 hari
  const dayOffsets = [
    -64, -61, -58, -54, -50, -47, -44, -40, -37, -33, -30, -28, -25, -22, -19,
    -17, -15, -13, -11, -9, -7, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 6, 8, 10,
    12, 14,
  ];

  const activityRows: Array<typeof schema.activities.$inferInsert> =
    dayOffsets.map((offset, idx) => {
      const entity = seedEntities[idx % seedEntities.length];
      const salesId = salesPool[idx % salesPool.length];
      const isVisited = offset < 0 && idx % 3 !== 0;

      return {
        entityId: entity.id,
        entityName: entity.name,
        entityType: entity.type,
        entityRegion: entity.region,
        segment: entity.segment,
        visitDate: formatDateOffset(today, offset),
        status: isVisited ? "VISITED" : "NOT_VISITED",
        salesId,
        visitedAt: isVisited ? new Date() : null,
      };
    });

  // 6 activity dari entitas riwayat (entityId: null) untuk mendemokan fallback /entities tanpa duplikat
  const historyOnlyRows: Array<typeof schema.activities.$inferInsert> = [
    {
      entityId: null,
      entityName: "Harapan Jaya",
      entityType: "Instansi",
      entityRegion: "Bogor",
      segment: "B2G",
      visitDate: formatDateOffset(today, -20),
      status: "VISITED",
      salesId: sales1.id,
      visitedAt: new Date(),
    },
    {
      entityId: null,
      entityName: "Harapan Jaya",
      entityType: "Instansi",
      entityRegion: "Bogor",
      segment: "B2G",
      visitDate: formatDateOffset(today, -10),
      status: "NOT_VISITED",
      salesId: sales2.id,
      visitedAt: null,
    },
    {
      entityId: null,
      entityName: "Harapan Jaya",
      entityType: "Perusahaan",
      entityRegion: "Bekasi",
      segment: "B2B",
      visitDate: formatDateOffset(today, -8),
      status: "VISITED",
      salesId: sales2.id,
      visitedAt: new Date(),
    },
    {
      entityId: null,
      entityName: "Klinik Sentosa",
      entityType: "Perusahaan",
      entityRegion: "Jakarta Timur",
      segment: "B2B",
      visitDate: formatDateOffset(today, -14),
      status: "VISITED",
      salesId: sales1.id,
      visitedAt: new Date(),
    },
    {
      entityId: null,
      entityName: "Dinas Arsip Daerah",
      entityType: "Instansi",
      entityRegion: "Bandung",
      segment: "B2G",
      visitDate: formatDateOffset(today, -6),
      status: "NOT_VISITED",
      salesId: sales1.id,
      visitedAt: null,
    },
    {
      entityId: null,
      entityName: "Koperasi Sejahtera",
      entityType: "Koperasi",
      entityRegion: "Malang",
      segment: "B2B",
      visitDate: formatDateOffset(today, -12),
      status: "VISITED",
      salesId: sales2.id,
      visitedAt: new Date(),
    },
  ];

  await db
    .insert(schema.activities)
    .values([...activityRows, ...historyOnlyRows])
    .onConflictDoNothing();

  console.log(
    `Seed selesai: ${seedUsers.length} user, ${seedEntities.length} entitas master, ${activityRows.length + historyOnlyRows.length} aktivitas.`,
  );
  await client.end();
}

seed().catch((err) => {
  console.error("Seed gagal:", err);
  process.exit(1);
});
