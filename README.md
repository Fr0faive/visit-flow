# Visit Flow

Prototype manajemen kunjungan (data fiktif). Monorepo: NestJS + React (Vite) + Postgres.

## Prasyarat
Node 22+, pnpm, Docker.

## Menjalankan
```bash
pnpm install
cp .env.example apps/api/.env
pnpm db:up
pnpm db:generate && pnpm db:migrate
pnpm db:seed
pnpm dev        # api :3000, web :5173
pnpm test
```

## Struktur
- `apps/api` NestJS + Drizzle
- `apps/web` React + Vite + Tailwind v4 + shadcn
- `packages/shared` enum dan schema zod bersama

## TODO README
Akun demo, alasan stack, daftar endpoint, pengungkapan AI (% dan fungsi), batasan yang diketahui.
