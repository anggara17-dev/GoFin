# Aplikasi Pembukuan

Aplikasi pembukuan keuangan untuk usaha kecil — input transaksi, laporan Laba Rugi, Neraca, dan Kas dalam satu tempat.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/pembukuan run dev` — run the frontend (port 26251)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Wouter + Recharts + shadcn/ui
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for all API contracts)
- `lib/db/src/schema/` — Drizzle schema: categories.ts, accounts.ts, transactions.ts
- `artifacts/api-server/src/routes/` — API routes: transactions, categories, accounts, reports
- `artifacts/pembukuan/src/` — React frontend (pages, components)
- `lib/api-client-react/src/generated/` — Generated React Query hooks (do not edit)
- `lib/api-zod/src/generated/` — Generated Zod schemas for server validation (do not edit)

## Architecture decisions

- Contract-first: OpenAPI spec gates all codegen; never hand-write types that Orval generates.
- Account balances are updated in-place on each transaction create/update/delete.
- Reports (Laba Rugi, Neraca, Kas) are computed at query time from raw transactions — no pre-aggregation.
- Neraca uses account balances as Aset; Kewajiban is left empty in the MVP (extensible).
- Date fields from Zod are coerced to ISO date strings before Drizzle insert to avoid type mismatch.

## Product

- Dashboard: ringkasan bulan ini (Laba Bersih, Pemasukan, Pengeluaran, Total Kas) + chart trend bulanan + top kategori
- Transaksi: daftar transaksi dengan filter + form tambah transaksi baru
- Laba Rugi: laporan pendapatan vs beban per bulan
- Neraca: aset vs kewajiban & ekuitas per tahun
- Kas & Bank: saldo & arus kas per akun
- Kategori & Akun: kelola master data

## User preferences

- UI labels in Indonesian (Pemasukan, Pengeluaran, Laba Bersih, Saldo, etc.)
- Currency formatted as IDR: Rp 1.250.000
- No emojis in UI
- Green for pemasukan, red for pengeluaran

## Gotchas

- After changing `lib/api-spec/openapi.yaml`, always run `pnpm --filter @workspace/api-spec run codegen` then `pnpm run typecheck:libs` before touching routes.
- Date fields: Zod parses `format: date` as JS Date objects — cast to string with `.toISOString().split("T")[0]` before passing to Drizzle.
- Account balance is updated immediately on transaction CRUD — no batch recalculation.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
