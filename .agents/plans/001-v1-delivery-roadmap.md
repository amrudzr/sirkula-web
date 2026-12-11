# Plan 001: SIRKULA V1 Delivery Roadmap

- **Status:** `APPROVED`
- **Referensi:** `docs/prd.md`, `docs/BRD-SIRKULA.md`, `docs/ARCHITECTURE.md`, `docs/WorkSheet-SirkuLarp.md`, `docs/openapi.json`
- **Target Tingkat Kesiapterapan:** `TKT 2` → `TKT 3b` (validasi terpadu) → `TKT 4` (uji lingkungan relevan / Demo Day)

## Daftar Plan Backend Terkait
- [`002-supabase-schema-rls-rpc.md`](./002-supabase-schema-rls-rpc.md) — Skema 10 tabel, Zero-Trust RLS, RPC atomik, & seed (`CUP` + `physical_weight_g`).
- [`003-backend-core-auth-guard-contracts.md`](./003-backend-core-auth-guard-contracts.md) — Guard `src/proxy.ts`, Zod v4, DTO mapper, & penyatuan `src/types/*`.
- [`004-user-sessions-transactions-rewards-api.md`](./004-user-sessions-transactions-rewards-api.md) — API pengguna, QR HMAC, sesi multi-item, & redemption (`13` path).
- [`005-edge-aiot-ingest-realtime-mock.md`](./005-edge-aiot-ingest-realtime-mock.md) — API mesin `/api/v1/machines/*`, Realtime 5-stage, & mock Jetson (`4` path).
- [`006-admin-operations-batch-anomaly-export.md`](./006-admin-operations-batch-anomaly-export.md) — API admin, batch `physical_weight_g` (`≤ 5%`), anomali, & CSV (`15` path).
- [`007-ops-health-cron-and-backend-verification.md`](./007-ops-health-cron-and-backend-verification.md) — Health cron `vercel.json`, `bun` pre-push gate, & uji `ACC-01..07`.

## Ringkasan Fase V1

1. **Fase 1 — Fondasi Repo, Database, & Core Guard** *(Baseline Terpasang; Hardening Pending)*
   - Toolchain **100% `bun`** (`bun.lock`), Next.js `16.5.0` (`src/proxy.ts`), Vercel auto-build `main`, pre-push gate lokal (tanpa GH Actions CI), lisensi *All Rights Reserved* (Tim SirkuLarp — UNS).
   - Migrasi `001`–`002` & `seed.sql` sudah memuat 10 tabel, kategori **`CUP`**, **`physical_weight_g` (`> 5%` anomaly)**, dan 3 RPC atomik; perlu hardening RLS kolom rahasia `machines`, penyelarasan DTO `openapi.json`, serta penyelesaian `src/proxy.ts` role `ADMIN` & `src/types/*` (`002`, `003`).
   - `GET /api/v1/health` + cron harian `vercel.json` sudah terpasang (`007`).

2. **Fase 2 — Backend API `/api/v1/*` & Simulasi Edge** *(Pending — Cakupan Penuh `CUP` & `physical_weight_g`)*
   - Implementasi `32` path `/api/v1/*` tersisa (`004`, `005`, `006`) memakai `zod` v4, `SUPABASE_SERVICE_ROLE_KEY`, serta dukungan penuh **`CUP`** dan **`physical_weight_g`** sejak awal.
   - Verifikasi QR dinamis HMAC (`M01.<ts36>.<hmac8>`) + fallback manual/OTP, `X-Machine-Code`/`X-Machine-Key`, `Idempotency-Key`, dan `scripts/mock-jetson-sender.py` (`005`).

3. **Fase 3 — Konsolidasi UI & Sinkronisasi Kontrak** *(UI Mock Ready via `b6bdcc8`)*
   - Integrasi data mock → `/api/v1/*` + Supabase Realtime dengan rute user aktif **`/app/transaction/[id]`** & **`/app/reward/history`**, dan guard `/admin/*` → `/admin/login`.
   - Sinkronisasi `src/lib/sirkula/types.ts` ke `src/types/*` (`CUP` & `physical_weight_g`).

4. **Fase 4 — Integrasi AIoT & Audit TKT 3b/4** *(Pending)*
   - Pengujian end-to-end `ACC-01` s.d. `ACC-07` (`≤ 8s` siklus mesin, `≤ 10s` kredit poin, deviasi `≤ 5%`, RLS zero-trust) + ekspor CSV audit (`006`, `007`).

## Poin Terbuka (`TBD`) yang Menunggu Konfirmasi Tim
- **`TBD-01`:** Penyelarasan kontrak payload Jetson (`M01` vs `RVM-UNS-01`, `weightGrams` float/int, `wifiRssi`, toleransi NTP, UART/GPIO; `sessionId` dikunci wajib non-null).
- **`TBD-02`:** Nilai final tarif poin awal (`PET`/`ALUMINUM`/`CUP`) & katalog reward resmi di `seed.sql` (`prd.md` §7.3#1).
- **`TBD-03`:** Konfirmasi mitra pengolah/produsen pilot `destination_partner` (`WorkSheet` L3 A#6, `prd.md` §7.3#2).
- **`TBD-04`:** SOP serah-terima timbangan `6` petugas kebersihan ke Admin, kebijakan `REJECTED` → `ANOMALY_EVENTS`, & aturan anomali tambahan (`BRD` §8.2#5–6).
- **`TBD-05`:** Kebijakan akses `GET /api/v1/machines` (publik `LandingMap` vs cookie `openapi.json`) & penegakan `CRON_SECRET` pada `GET /api/v1/health`.
