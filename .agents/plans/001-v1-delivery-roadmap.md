# Plan 001: SIRKULA V1 Delivery Roadmap

- **Status:** `APPROVED`
- **Referensi:** `docs/prd.md`, `docs/BRD-SIRKULA.md`, `docs/ARCHITECTURE.md`, `docs/WorkSheet-SirkuLarp.md`
- **Target Tingkat Kesiapterapan:** `TKT 2` → `TKT 3b` (validasi terpadu) → `TKT 4` (uji lingkungan relevan / Demo Day)

## Ringkasan Fase V1

1. **Fase 1 — Fondasi Repo & Database** *(In-Progress)*
   - Toolchain `bun` + Next.js `16.5.0` (`src/proxy.ts`) + React `19.3.1` + Tailwind `v4`.
   - Migrasi Supabase (`001_sirkula_schema.sql`, `002_sirkula_rpc_rls.sql`, `seed.sql`) untuk 10 tabel inti & 3 RPC atomik (`record_machine_deposit`, `close_and_verify_batch`, `redeem_reward`).
   - Endpoint diagnostik `GET /api/v1/health` + cron harian `vercel.json`.

2. **Fase 2 — Backend API & Simulasi Edge** *(Pending)*
   - Implementasi `/api/v1/*` dengan validasi skema `zod` v4 dan otorisasi `SUPABASE_SERVICE_ROLE_KEY`.
   - Verifikasi QR dinamis HMAC (`M01.<ts36>.<hmac8>`) + fallback OTP dan `x-machine-key` pada endpoint mesin (`/api/v1/machine/*`).
   - Mock sender lokal (`scripts/mock-jetson-sender.py`) untuk uji alur Edge–Cloud sebelum integrasi Jetson fisik.

3. **Fase 3 — Konsolidasi UI & Sinkronisasi Kontrak** *(UI Mock Ready via `b6bdcc8`)*
   - Route Groups `(landing)`, `(user)`, `(admin)` dengan isolasi CSS (`.theme-landing`, `.theme-user`, `.theme-admin`).
   - Integrasi data mock → `/api/v1/*` + Supabase Realtime (rute user aktif: `/app/transaction/[id]`, `/app/reward/history`; login admin: `/admin/login`).
   - **Gap Konfirmasi Tim:** Penambahan kategori `CUP` (gelas plastik), input `physical_weight_g` (*Admin-Only*) saat close batch, dan penyelarasan kontrak payload dengan Jetson (`machine_id`, `qr_token`, `items[]`, `idempotency_key`).

4. **Fase 4 — Integrasi AIoT & Audit TKT 3b/4** *(Pending)*
   - Pengujian end-to-end `ACC-01` s.d. `ACC-07` (siklus mesin `≤ 8s`, kredit poin `≤ 10s`, zero-trust RLS, anomaly flag deviasi berat `> 5%`).
   - Ekspor CSV audit transaksi/batch dari dashboard admin sebagai bukti uji TKT 3b/4.

