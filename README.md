# Visit Flow

Prototype manajemen rencana dan realisasi kunjungan lapangan (B2G dan B2B) dalam monorepo TypeScript. Seluruh data entitas, akun, dan aktivitas pada proyek ini bersifat **fiktif** dan tidak menggunakan kode, data, desain, API, kredensial, maupun resource internal MabelHub. Monorepo dipilih agar memudahkan dan mengefisienkan dalam mengelola kode, baik frontend maupun backend.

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

## Build & Menjalankan Mode Production

```bash
# 1. Build seluruh package (shared, api -> apps/api/dist, web -> apps/web/dist)
pnpm build

# 2. Pastikan migrasi database sudah dijalankan
pnpm db:migrate

# 3. Jalankan API production (atur NODE_ENV=production, DATABASE_URL, JWT_SECRET, WEB_ORIGIN)
NODE_ENV=production pnpm --filter @visit-flow/api start
```

Untuk frontend (`apps/web/dist/`):

- Dapat diuji lokal dengan `pnpm --filter @visit-flow/web preview`
- Untuk server production (mis. Nginx/Caddy), sajikan file statis dari `apps/web/dist/` dengan fallback SPA ke `index.html` dan proxy path `/api` ke server NestJS (`http://localhost:3000`).

### Deploy Production via Docker

```bash
# Build & jalankan seluruh service (db, api, web nginx)
JWT_SECRET=ganti-dengan-secret-acak-minimal-32-karakter \
  docker compose -f docker-compose.prod.yml up -d --build
```

## Akun Demo & Data Seed

`pnpm db:seed` mengisi **3 akun demo** (password `demo1234`, di-hash `argon2`), **7 entitas master**, dan **8 rencana kunjungan** (5 untuk `sales1`, 3 untuk `sales2`):

| Role    | Nama              | Email              | Password   | Akses                                                                                |
| ------- | ----------------- | ------------------ | ---------- | ------------------------------------------------------------------------------------ |
| `ADMIN` | Admin Operasional | `admin@demo.test`  | `demo1234` | Melihat & memperbarui seluruh kunjungan, filter per Sales, kelola Entitas & Pengguna |
| `SALES` | Raka Pratama      | `sales1@demo.test` | `demo1234` | Hanya melihat & memperbarui kunjungan miliknya sendiri                               |
| `SALES` | Nadia Kusuma      | `sales2@demo.test` | `demo1234` | Hanya melihat & memperbarui kunjungan miliknya sendiri                               |

## Struktur Monorepo

```text
visit-flow/
├─ apps/
│  ├─ api/            # NestJS + Drizzle ORM + Postgres
│  │  ├─ drizzle/     # SQL migration files (users, entities, activities, refresh_tokens)
│  │  ├─ src/
│  │  │  ├─ auth/        # Login/refresh/logout/me, JWT + refresh token httpOnly cookie, AuthGuard & RolesGuard
│  │  │  ├─ users/       # CRUD pengguna & role + daftar sales (?search=) khusus ADMIN
│  │  │  ├─ entities/    # Master entitas CRUD (ADMIN) + list/pagination
│  │  │  ├─ activities/  # Filter SQL, sorting, pagination, summary, stats chart, tambah & toggle status
│  │  │  ├─ common/      # ZodValidationPipe & HttpExceptionFilter
│  │  │  └─ db/          # Schema Drizzle, migrator, seed fiktif
│  │  └─ test/        # Supertest HTTP e2e tests
│  └─ web/            # React + Vite + Tailwind v4 + shadcn/ui + ApexCharts
│     └─ src/
│        ├─ components/    # AppShell (sidebar) & komponen shadcn/ui
│        ├─ features/      # Auth context, filters (async sales search), table (sorting + pagination), create dialog, entities & users CRUD
│        ├─ lib/           # API client (auto-refresh on 401) & helper tanggal lokal
│        └─ pages/         # LoginPage, DashboardPage (ApexCharts + filter), VisitsPage, EntitiesPage, UsersPage
├─ packages/
│  └─ shared/         # Zod schema validasi & DTO TypeScript bersama (API + Web)
└─ docker-compose.yml
```

## Fitur Utama

- **Sidebar Navigation**:
  - **Dashboard** (`/`): Filter terpadu, kartu ringkasan, 3 chart interaktif (`react-apexcharts`: Line chart Realisasi Kunjungan per Bulan, Bar chart Realisasi per Segmen B2G vs B2B, Bar chart 10 Entitas dengan Kunjungan Terbanyak), serta daftar aktivitas terbaru.
  - **Aktivitas** (`/activities`): Daftar kunjungan dengan filter URL-synced (pencarian entitas debounced, segmen, status, rentang tanggal inklusif, async search Sales untuk Admin), sorting kolom tabel, pagination, tambah rencana kunjungan (`entityId` + `visitDate`), dan toggle status `VISITED` / `NOT_VISITED`.
  - **Entitas** (`/entities`): Daftar master entitas dengan pencarian, filter segmen, pagination, serta tambah/edit/hapus khusus `ADMIN`.
  - **Pengguna** (`/users`, khusus `ADMIN`): Kelola akun pengguna & role (`ADMIN` / `SALES`) lengkap dengan pencarian dan filter role.

## Alasan Pemilihan Stack

- **Turborepo + `packages/shared`**: Schema validasi Zod dan tipe DTO ditulis sekali lalu dipakai bersama oleh NestJS (validasi request) dan React Hook Form (validasi form), sehingga aturan validasi dan pesan error selalu sinkron.
- **NestJS**: Struktur modular (`auth`, `users`, `entities`, `activities`), global `APP_GUARD` / `APP_FILTER`, dan dependency injection mempermudah pengamanan endpoint secara konsisten.
- **Drizzle ORM + PostgreSQL**: Ringan, type-safe, dan query relasional (`JOIN entities` & `users`), filter, sorting, pagination, serta agregasi `summary`/`stats` dieksekusi langsung di database.
- **React + Vite**: Lebih ringan dan cocok untuk microservice.
- **shadcn/ui + Tailwind CSS + ApexCharts**: Komponen UI berada langsung di repository (`apps/web/src/components/ui`) dan visualisasi statistik menggunakan `react-apexcharts`.
- **TanStack Query**: Mengelola server state, cache invalidation setelah mutasi, serta state loading, error, dan refetch secara rapi.
- **Vitest**: Satu test runner cepat untuk frontend (`jsdom` + Testing Library + MSW) dan backend (`unplugin-swc` + Supertest).
- **Docker**: Kebutuhan Deployment agar selaras, dan mudah untuk di reproduce kembali di device lain.

Keseluruhan itu dipilih karena sudah terbiasa dengan stack tersebut, jika membangun sebuah website fullstack microservice. adapun untuk monolith, biasanya dengan NextJS.

## Daftar Endpoint API

Semua endpoint memakai prefix `/api` (diproxy otomatis oleh Vite saat dev agar cookie `httpOnly` bersifat same-origin). Selain `/api/auth/login`, `/api/auth/refresh`, `/api/auth/logout`, dan `/api/health`, seluruh endpoint dilindungi oleh `JwtAuthGuard` global.

Format error konsisten untuk validasi dan bisnis error:

```json
{
  "message": "Rencana kunjungan untuk entitas dan tanggal tersebut sudah ada",
  "errors": [
    {
      "field": "visitDate",
      "message": "Entitas ini sudah dijadwalkan pada tanggal tersebut"
    }
  ]
}
```

### Auth

- `POST /api/auth/login`
  - Request: `{ "email": "sales1@demo.test", "password": "demo1234" }`
  - Response `200`: `{ "user": { "id": "...", "name": "Raka Pratama", "email": "sales1@demo.test", "role": "SALES" } }` + cookie `httpOnly` access token (`visit_flow_token`, 15m) & refresh token (`visit_flow_refresh_token`, 7d).
- `POST /api/auth/refresh`
  - Memvalidasi cookie `visit_flow_refresh_token`, me-revoke token lama (token rotation), dan menerbitkan pasangan cookie baru.
- `POST /api/auth/logout`
  - Me-revoke refresh token di database dan menghapus kedua cookie.
- `GET /api/auth/me`
  - Response `200`: `{ "user": { "id": "...", "name": "...", "email": "...", "role": "ADMIN" | "SALES" } }`

### Activities

- `GET /api/activities?segment=B2G&status=NOT_VISITED&from=2026-12-01&to=2026-12-31&search=Melati&salesId=<uuid>&page=1&limit=10&sortBy=visitDate&sortOrder=desc`
  - Semua query parameter opsional dan dieksekusi di SQL (`from` dan `to` inklusif).
  - Untuk role `SALES`, `salesId` selalu dipaksa ke ID user dari token sehingga manipulasi parameter URL tidak berdampak.
  - Response `200`:
    ```json
    {
      "data": [],
      "summary": { "total": 8, "visited": 3, "notVisited": 5 },
      "pagination": { "page": 1, "limit": 10, "total": 8, "totalPages": 1 }
    }
    ```
- `GET /api/activities/stats?segment&status&from&to&search&salesId`
  - Mengembalikan `{ byMonth, bySegment, topEntities }` untuk chart Dashboard sesuai filter aktif.
- `POST /api/activities`
  - Request: `{ "entityId": "ent-001", "visitDate": "2026-12-14" }` (`salesId` selalu diambil dari JWT; `segment`, `name`, `type`, dan `region` diambil melalui relasi `entityId`).
  - Error: `409` jika rencana untuk `(salesId, entityId, visitDate)` sudah ada.
- `PATCH /api/activities/:id`
  - Request: `{ "status": "VISITED" }` (`404` jika bukan milik user `SALES` yang login).

### Entities & Users

- `GET /api/entities?segment=B2G&search=Melati` : daftar entitas terdeduplikasi untuk combobox rencana kunjungan.
- `GET /api/entities/master?segment&search&page=1&limit=10` : daftar master entitas ber-pagination untuk halaman Kelola Entitas.
- `POST /api/entities`, `PATCH /api/entities/:id`, `DELETE /api/entities/:id` : CRUD master entitas (khusus `ADMIN`).
- `GET /api/users/sales?search=` : daftar sales dengan pencarian nama (khusus `ADMIN`, `403` untuk `SALES`).
- `GET /api/users?search=&role=`, `POST /api/users`, `PATCH /api/users/:id`, `DELETE /api/users/:id` : CRUD pengguna & role (khusus `ADMIN`).

## Keputusan Teknis

1. **Kolom `visitDate` bertipe `date` (`YYYY-MM-DD`), bukan `timestamp`**:
   Filter rentang tanggal inklusif (`visitDate >= from AND visitDate <= to`) bebas dari pergeseran jam akibat perbedaan zona waktu (WIB UTC+7 vs UTC). Di frontend, tanggal dari komponen kalender juga diformat memakai komponen tanggal lokal (`getFullYear`, `getMonth`, `getDate`), bukan `.toISOString()`.
2. **Soft Delete Entitas & Penggabungan Riwayat (`entities.archivedAt`)**:
   - `DELETE /api/entities/:id` melakukan soft delete (`archivedAt = now()`), bukan hapus permanen, sehingga riwayat kunjungan (`activities.entityId`) tetap utuh.
   - `GET /api/entities?segment&search` **selalu menggabungkan** master aktif (`archivedAt IS NULL`) dengan entitas arsip (`archivedAt IS NOT NULL`) yang masih memiliki minimal satu kunjungan, lalu melakukan deduplikasi berdasarkan `lower(trim(name)) + type` dengan prioritas `master` menang dan urutan `master` lebih dulu.
   - Aturan visibilitas & validasi per role: `SALES` hanya melihat dan dapat memilih entitas arsip yang pernah ia kunjungi sendiri (mencegah sales memilih entitas arsip milik sales lain; `422` jika dipaksa via API), sedangkan `ADMIN` dapat melihat semua entitas arsip yang memiliki riwayat kunjungan.
3. **Otorisasi & Refresh Token Rotation**:
   Guard global (`JwtAuthGuard`) aktif di semua endpoint secara default kecuali rute bertanda `@Public()`. Role `SALES` hanya dapat melihat dan mengubah aktivitas miliknya sendiri (`404` jika mencoba `PATCH` aktivitas milik sales lain). Refresh token disimpan sebagai hash SHA-256 di tabel `refresh_tokens` dan dirotasi setiap kali `/api/auth/refresh` dipanggil.
4. **Tanggal kunjungan di masa lalu (`visitDate`)**:
   Diizinkan agar tim sales dapat mencatat rencana atau realisasi kunjungan yang terlewat / backdated, namun kombinasi `(salesId, entityId, visitDate)` dicegah duplikasinya dengan constraint unik (`409 Conflict`).

## Batasan yang Diketahui

- Belum menerapkan rate limiting pada endpoint `/api/auth/login`.
- Suite e2e API (`apps/api/test/api.e2e-spec.ts`) menggunakan store in-memory pada provider uji agar dapat berjalan cepat tanpa ketergantungan instance Postgres eksternal; query Drizzle asli diuji melalui `pnpm db:migrate`, `pnpm db:seed`, serta unit test `ActivitiesService` / `EntitiesService`.

## Pengungkapan Penggunaan AI

Proyek ini dikembangkan dengan bantuan asisten AI (~60% implementasi boilerplate, modul CRUD/filter NestJS, komponen UI berbasis shadcn/ui + ApexCharts, serta penyusunan test case Vitest + MSW + Supertest), sementara perancangan arsitektur, struktur monorepo, skema database, review logika otorisasi/tanggal, serta verifikasi akhir dilakukan dan dipahami penuh oleh pengembang.
