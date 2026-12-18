# Changelog

Format mengikuti [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) dan [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Notifikasi toast terpusat menggunakan `react-hot-toast` (desain & animasi ikon bawaan) via `<Toaster />` di `PwaProvider.tsx` serta integrasi otomatis loading/sukses/error pada helper `apiFetch` (`src/lib/sirkula/api.ts`), halaman Auth (`/login`, `/register`, `/admin/login`), aksi User App, dan `AdminContext.tsx`.
- Dukungan PWA mobile sisi pengguna (`src/app/manifest.ts`, `public/sw.js`, `public/offline.html`, `public/icons/*`, `PwaProvider`) serta modal pilihan 2 akses (`Langsung Gunakan di Web` vs `Install Aplikasi Mobile PWA`) pada CTA **Mulai Setor Kemasan** & **Buka Aplikasi Web Pengguna** (`StartDepositModal.tsx`, `LandingPage.tsx`) dan opsi pasang di `ProfilePage.tsx`.

### Fixed
- Mempertahankan status loading tombol submit saat proses redirect berlangsung pada `LoginPage.tsx` (user & admin), `RegisterPage.tsx`, `ProfilePage.tsx`, dan `AdminLayout.tsx` agar UI tidak kembali ke kondisi normal sebelum halaman tujuan termuat.
- Manajemen katalog reward CRUD (`POST /api/v1/admin/rewards`, `PATCH /api/v1/admin/rewards/[id]`) serta antrean verifikasi/refund klaim voucher (`GET /api/v1/admin/redemptions`, `PATCH /api/v1/admin/redemptions/[id]`) pada `RewardsPage.tsx`.
- Identitas admin dinamis di `AdminLayout.tsx` dan kelengkapan informasi kategori Plastik Cup pada `SetorPage.tsx` & `HelpPage.tsx`.

### Added
- Dokumentasi blueprint perakitan perangkat keras AIoT SIRKULA V1 (`aiot-sirkula/README.md` dan `aiot-sirkula/docs/BLUEPRINT-PERAKITAN-AIOT.{md,docx}`).
- Integrasi penuh Frontend (Landing Map, User App `/app/*`, dan Admin Dashboard `/admin/*`) ke endpoint `/api/v1/*` dan Supabase Realtime melalui `src/lib/sirkula/api.ts`, menggantikan `mockData.ts`.

## [0.2.0] - 2026-12-14

### Added
- Kesiapan deployment Vercel + Supabase & wiring Supabase Auth (Plan 008): menyambungkan `signInWithPassword` / `POST /api/v1/auth/register` / `signOut` pada `/login`, `/register`, `/app/profil`, `/admin/login`, dan `AdminLayout`; redirect `/admin` → `/admin/dashboard`; pin region Vercel `sin1` di `vercel.json`; serta hardening idempotensi & `search_path = public, extensions` pada `supabase/seed.sql`.
- Sinkronisasi pembaruan CTA glassmorphism `LandingPage.tsx` dari `origin/staging-roid` (`2c9d4b2`).
- Verifikasi & operasional cron keep-alive (Plan 007): validasi `CRON_SECRET` pada `GET /api/v1/health` bila header `Authorization` dikirim, suite verifikasi `ARCHITECTURE.md` §9.2 & `ACC-01..07` di `tests/plan-007-verification-acc.test.ts`, serta log bukti TKT di `.agents/executions/2026-12-12-plan-007-verification-acc.md`.
- 15 endpoint Admin Dashboard & audit logistik `physical_weight_g` (Plan 006): `/api/v1/admin/(dashboard|analytics|machines|transactions(/export)?|point-rules|rewards|redemptions|batches|anomalies)`, layanan `src/server/services/admin-{analytics,ops}-service.ts`, sinkronisasi `CUP` / `AnomalyStatus` / lookup `material` pada komponen Admin UI, dan test `tests/plan-006-admin-ops.test.ts`.
- 4 endpoint Edge AIoT & simulator Jetson (Plan 005): `/api/v1/machines/(active-session|sessions/[id]/complete|transactions|heartbeat)`, `src/server/services/edge-service.ts`, `scripts/mock-jetson-sender.py` (QR HMAC `M01.<ts36>.<hmac8>`, antrean SQLite lokal + `idempotencyKey`, Broadcast 5-tahap, simulasi `PET`/`ALUMINUM`/`CUP`/`UNKNOWN`), dan test `tests/plan-005-edge-aiot.test.ts`.
- 13 Route Handler API pengguna, mesin publik, sesi QR dinamis, dan penukaran reward (Plan 004): `/api/v1/auth/register`, `/api/v1/users/me/*`, `/api/v1/machines(/\[id\])?`, `/api/v1/sessions/(claim|\[id\]|\[id\]/complete)`, `/api/v1/rewards`, dan `/api/v1/redemptions` beserta layanan domain di `src/server/services/{user,session,reward}-service.ts` dan test `tests/plan-004-user-apis.test.ts`.
- Fondasi backend API & kontrak terpadu (Plan 003): `src/proxy.ts` verifikasi role `ADMIN`, `src/server/utils/{auth-guard,hmac,api-response,mappers}.ts`, skema validasi `zod` v4 (`src/server/validators/*`), penyatuan tipe `src/types/*` & `src/lib/sirkula/types.ts` (`CUP`, `physicalWeightG`, `AnomalyStatus`), dan unit test `tests/plan-003-core.test.ts`.
- Migrasi hardening Supabase `supabase/migrations/003_security_and_contract_alignment.sql`: column-level RLS `machines`, helper *lazy expiration* `expire_stale_sessions`, RPC `update_redemption_status` (`REWARD_REFUND` anti-double-refund), guard transisi status & deduplikasi `WEIGHT_DEVIATION` pada `close_and_verify_batch`, serta penyelarasan tipe `weight_grams`/`wifi_rssi` terhadap `docs/openapi.json`.
- Struktur `.agents/` (`plans/`, `rules/`, `executions/`, `workflows/`) untuk guardrail YAGNI V1, aturan stack Next.js 16.5 + Supabase + Bun, serta auto-enforcement SOP Git/PR/Deploy.
- Template Pull Request `.github/PULL_REQUEST_TEMPLATE.md` dengan metadata wajib `--label` dan `--assignee` serta checklist pre-push lokal.
- Dokumentasi proyek root: `CHANGELOG.md`, `RELEASE_NOTES.md`, `LICENSE` (All Rights Reserved — Tim SirkuLarp UNS), dan pembaruan `README.md` lengkap dengan diagram Mermaid.

### Fixed
- Perbaikan regresi TypeScript pada `AnomaliesPage.tsx` (`actionStatus` / `'Selesai'` → `anom.status` / `'RESOLVED'`) pasca merge PR #8.

### Changed
- Standarisasi package manager penuh ke **Bun** (`bun.lock` dipertahankan, `package-lock.json` dihapus).
- Perbaikan route auth guard admin di `src/proxy.ts`: permintaan tanpa sesi ke `/admin` dan `/admin/*` (kecuali `/admin/login`) diarahkan ke `/admin/login`.

## [0.1.0] - 2026-12-11

### Added
- Fondasi UI terkonsolidasi dari `b6bdcc8` (`update: clone frontend ui`) mencakup Route Groups `(landing)`, `(user)` (`/app/transaction/[id]`, `/app/reward/history`), dan `/admin` (`/admin/login`) lengkap dengan aset logo SVG & isolasi CSS tema.
- Konfigurasi baseline Next.js `16.5.0`, React `19.3.1`, Tailwind CSS `v4`, Supabase SSR client, `.env.example`, dan cron health check di `vercel.json`.

