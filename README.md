# Visit Flow

Prototype manajemen rencana dan realisasi kunjungan lapangan (B2G dan B2B) dalam monorepo TypeScript. Seluruh data entitas, akun, dan aktivitas pada proyek ini bersifat **fiktif** dan tidak menggunakan kode, data, desain, API, kredensial, maupun resource internal MabelHub.

## Prasyarat

- Node.js 22+
- `pnpm` 10+ (dikonfigurasi `pnpm@12.29.0`)
- PostgreSQL 16 (bisa menggunakan instance Postgres lokal yang sudah tersedia atau `docker compose up -d`)

## Cara Menjalankan

```bash
# 1. Install dependensi seluruh workspace
pnpm install

# 2. Salin environment API dan sesuaikan DATABASE_URL serta JWT_SECRET
cp .env.example apps/api/.env

# 3. (Opsional jika belum punya Postgres lokal) jalankan container Postgres
pnpm db:up

# 4. Jalankan migrasi dan seed data fiktif
pnpm db:migrate
pnpm db:seed

# 5. Jalankan API (:3000) dan Web (:5173) secara bersamaan
pnpm dev
```

Script lain yang tersedia:

- `pnpm build` : build `@visit-flow/shared`, `@visit-flow/api`, dan `@visit-flow/web`
- `pnpm typecheck` : pengecekan tipe TypeScript di seluruh workspace
- `pnpm test` : menjalankan seluruh unit test, HTTP e2e test API, dan UI test frontend dengan Vitest
- `pnpm db:generate` : menghasilkan file migrasi Drizzle dari `apps/api/src/db/schema.ts`

## Akun Demo

Seluruh akun demo menggunakan password yang sama: `demo1234` (di-hash dengan `argon2` saat `pnpm db:seed`).

| Role | Nama | Email | Password | Akses |
|---|---|---|---|---|
| `ADMIN` | Admin Operasional | `admin@demo.test` | `demo1234` | Melihat & memperbarui seluruh kunjungan, memfilter per Sales |
| `SALES` | Raka Pratama | `sales1@demo.test` | `demo1234` | Hanya melihat & memperbarui kunjungan miliknya sendiri |
| `SALES` | Nadia Kusuma | `sales2@demo.test` | `demo1234` | Hanya melihat & memperbarui kunjungan miliknya sendiri |

## Struktur Monorepo

```text
visit-flow/
├─ apps/
│  ├─ api/            # NestJS + Drizzle ORM + Postgres
│  │  ├─ drizzle/     # SQL migration files
│  │  ├─ src/
│  │  │  ├─ auth/        # Login/logout/me, JWT httpOnly cookie, AuthGuard & RolesGuard
│  │  │  ├─ users/       # Endpoint daftar sales khusus ADMIN
│  │  │  ├─ entities/    # Master entitas + fallback riwayat tanpa duplikat
│  │  │  ├─ activities/  # Filter SQL, summary konsisten, tambah rencana, toggle status
│  │  │  ├─ common/      # ZodValidationPipe & HttpExceptionFilter
│  │  │  └─ db/          # Schema Drizzle, migrator, seed fiktif
│  │  └─ test/        # Supertest HTTP e2e tests
│  └─ web/            # React + Vite + Tailwind v4 + shadcn/ui
│     └─ src/
│        ├─ components/ui/ # Komponen shadcn/ui
│        ├─ features/      # Auth context, filters, table, summary cards, create dialog
│        ├─ lib/           # API client (credentials: include) & helper tanggal lokal
│        └─ pages/         # LoginPage & VisitsPage
├─ packages/
│  └─ shared/         # Zod schema validasi & DTO TypeScript bersama (API + Web)
└─ docker-compose.yml
```

## Alasan Pemilihan Stack

- **Turborepo + `packages/shared`**: Schema validasi Zod dan tipe DTO ditulis sekali lalu dipakai bersama oleh NestJS (validasi request) dan React Hook Form (validasi form), sehingga aturan validasi dan pesan error selalu sinkron.
- **NestJS**: Struktur modular (`auth`, `users`, `entities`, `activities`), global `APP_GUARD` / `APP_FILTER`, dan dependency injection mempermudah pengamanan endpoint secara konsisten.
- **Drizzle ORM + PostgreSQL**: Ringan, type-safe, dan query filter (`segment`, `status`, `visitDate`, `ILIKE`, agregasi `summary`) dieksekusi langsung di database.
- **shadcn/ui + Tailwind CSS**: Komponen UI berada langsung di repository (`apps/web/src/components/ui`) sehingga mudah diakses, dikustomisasi, dan tetap aksesibel.
- **TanStack Query**: Mengelola server state, cache invalidation setelah mutasi, serta state loading, error, dan refetch secara rapi.
- **Vitest**: Satu test runner cepat untuk frontend (`jsdom` + Testing Library + MSW) dan backend (`unplugin-swc` + Supertest).

## Daftar Endpoint API

Semua endpoint memakai prefix `/api` (diproxy otomatis oleh Vite saat dev agar cookie `httpOnly` bersifat same-origin). Selain `/api/auth/login`, `/api/auth/logout`, dan `/api/health`, seluruh endpoint dilindungi oleh `JwtAuthGuard` global.

Format error konsisten untuk validasi dan bisnis error:

```json
{
  "message": "Segmen tidak sesuai dengan segmen entitas yang dipilih",
  "errors": [
    {
      "field": "segment",
      "message": "Entitas ini terdaftar pada segmen B2G"
    }
  ]
}
```

### Auth

- `POST /api/auth/login`
  - Request: `{ "email": "sales1@demo.test", "password": "demo1234" }`
  - Response `200`: `{ "user": { "id": "...", "name": "Raka Pratama", "email": "sales1@demo.test", "role": "SALES" } }` + cookie `httpOnly` (`visit_flow_token`)
- `POST /api/auth/logout`
  - Response `200`: `{ "message": "Berhasil keluar" }` (menghapus cookie)
- `GET /api/auth/me`
  - Response `200`: `{ "user": { "id": "...", "name": "...", "email": "...", "role": "ADMIN" | "SALES" } }`
  - Response `401` jika belum login / cookie tidak valid.

### Activities

- `GET /api/activities?segment=B2G&status=NOT_VISITED&from=2026-12-01&to=2026-12-31&search=Melati&salesId=<uuid>`
  - Semua query parameter opsional dan bisa digabung di SQL (`from` dan `to` bersifat inklusif).
  - Untuk role `SALES`, `salesId` selalu dipaksa ke ID user dari token sehingga manipulasi parameter URL tidak berdampak.
  - Response `200`:
    ```json
    {
      "data": [
        {
          "id": "uuid",
          "entityId": "ent-001",
          "entityName": "Melati",
          "entityType": "Instansi",
          "region": "Jakarta Pusat",
          "segment": "B2G",
          "visitDate": "2026-12-14",
          "status": "NOT_VISITED",
          "salesId": "uuid",
          "salesName": "Raka Pratama",
          "visitedAt": null
        }
      ],
      "summary": { "total": 1, "visited": 0, "notVisited": 1 }
    }
    ```
- `POST /api/activities`
  - Request: `{ "entityId": "ent-001", "segment": "B2G", "visitDate": "2026-12-14" }` (`salesId` selalu diambil dari JWT).
  - Response `201`: objek `ActivityDto`.
  - Error: `422` jika `segment` berbeda dengan segmen entitas; `409` jika rencana untuk `(salesId, entityName, entityType, visitDate)` sudah ada.
- `PATCH /api/activities/:id`
  - Request: `{ "status": "VISITED" }`
  - Response `200`: objek `ActivityDto` terbaru (`visitedAt` terisi saat `VISITED`, `null` saat `NOT_VISITED`).
  - Error: `404` jika aktivitas tidak ditemukan atau bukan milik user `SALES` yang login (mencegah IDOR).

### Entities & Users

- `GET /api/entities?segment=B2G&search=Melati`
  - Query master `entities` lebih dulu (`ILIKE` pada nama). Jika kosong, fallback ke `SELECT DISTINCT ON` snapshot riwayat di tabel `activities`.
  - Deduplikasi berdasarkan `lower(trim(name)) + lower(trim(type))`, sehingga nama kembar dengan jenis berbeda tetap tampil sebagai opsi terpisah (mis. `Melati (Instansi)` dan `Melati (Perusahaan)`).
  - Response `200`:
    ```json
    [
      {
        "id": "ent-001",
        "name": "Melati",
        "type": "Instansi",
        "segment": "B2G",
        "region": "Jakarta Pusat",
        "source": "master"
      }
    ]
    ```
- `GET /api/users/sales` (khusus `ADMIN`, `403` untuk `SALES`)
  - Response `200`: `[ { "id": "uuid", "name": "Raka Pratama", "email": "sales1@demo.test" } ]`

## Keputusan Teknis

1. **Kolom `visitDate` bertipe `date` (`YYYY-MM-DD`), bukan `timestamp`**:
   Filter rentang tanggal inklusif (`visitDate >= from AND visitDate <= to`) bebas dari pergeseran jam akibat perbedaan zona waktu (WIB UTC+7 vs UTC). Di frontend, tanggal dari komponen kalender juga diformat memakai komponen tanggal lokal (`getFullYear`, `getMonth`, `getDate`), bukan `.toISOString()`.
2. **Snapshot entitas pada `activities`**:
   Setiap aktivitas menyimpan `entityName`, `entityType`, dan `entityRegion` agar riwayat tetap utuh dan endpoint `/api/entities` bisa melakukan fallback ke riwayat kunjungan apabila entitas tidak ada di master `entities`.
3. **Otorisasi berbasis kepemilikan & JWT httpOnly cookie**:
   Guard global (`JwtAuthGuard`) aktif di semua endpoint secara default kecuali rute bertanda `@Public()`. Role `SALES` hanya dapat melihat dan mengubah aktivitas miliknya sendiri (`404` jika mencoba `PATCH` aktivitas milik sales lain).
4. **Tanggal kunjungan di masa lalu (`visitDate`)**:
   Diizinkan agar tim sales dapat mencatat rencana atau realisasi kunjungan yang terlewat / backdated, namun kombinasi `(salesId, entityName, entityType, visitDate)` dicegah duplikasinya dengan constraint unik (`409 Conflict`).

## Batasan yang Diketahui

- Belum menggunakan pagination pada `GET /api/activities` (aman untuk skala prototype, dan perhitungan `summary` terpisah dari limit apabila pagination ditambahkan kemudian).
- Belum menerapkan refresh token rotation maupun rate limiting pada endpoint `/api/auth/login`.
- Suite e2e API (`apps/api/test/api.e2e-spec.ts`) menggunakan store in-memory pada provider uji agar dapat berjalan cepat tanpa ketergantungan instance Postgres eksternal; query Drizzle asli diuji melalui `pnpm db:migrate`, `pnpm db:seed`, serta unit test `ActivitiesService` / `EntitiesService`.

## Pengungkapan Penggunaan AI

Proyek ini dikembangkan dengan bantuan asisten AI (~70% implementasi boilerplate, modul CRUD/filter NestJS, komponen UI berbasis shadcn/ui, serta penyusunan test case Vitest + MSW + Supertest), sementara perancangan arsitektur, struktur monorepo, skema database, review logika otorisasi/tanggal, serta verifikasi akhir dilakukan dan dipahami penuh oleh pengembang.
