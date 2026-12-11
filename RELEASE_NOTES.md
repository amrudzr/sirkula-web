# Release Notes — SIRKULA V1 (`v0.1.0`)

**Tanggal:** 11 Desember 2026  
**Tim:** SirkuLarp — Universitas Sebelas Maret (UNS)  
**Target Kesiapterapan:** `TKT 2` → `TKT 3b` → `TKT 4` (Demo Day)

## Highlights `v0.1.0`
- **Frontend UI V1 Tersedia:** Landing page, antarmuka pengguna (`/app`, `/app/scan`, `/app/session/[id]`, `/app/transaction/[id]`, `/app/reward/history`), dan dashboard admin (`/admin/login`, `/admin/dashboard`, mesin, transaksi, pengumpulan, peta, reward, analitik, anomali) telah terpasang.
- **Standarisasi Toolchain & SOP Kolaborasi:** Seluruh alur kerja resmi menggunakan **Bun** (`bun.lock`), dilengkapi `.agents/` (rules YAGNI, workflow commit/PR/release otomatis, execution log TKT) dan `.github/PULL_REQUEST_TEMPLATE.md`.
- **Perbaikan Guard Auth Admin:** `src/proxy.ts` kini melindungi `/admin` dan sub-rutenya dengan redirect konsisten ke `/admin/login`.

## Catatan Deployment (Vercel + Supabase)
- Gunakan `bun install` dan `bun run build` pada build setting Vercel (tanpa GitHub Actions CI terpisah; pre-push gate dijalankan lokal sebelum PR).
- Pastikan variabel environment produksi di Vercel sesuai `.env.example` (`SUPABASE_SERVICE_ROLE_KEY`, `MACHINE_API_KEYS`, `QR_HMAC_SECRETS`, dan `CRON_SECRET` terpasang untuk cron `vercel.json`).

## Item Konfirmasi Tim & Bottleneck Menuju Fase Berikutnya (`TKT 3b/4`)
1. **Kategori `CUP` & Berat Fisik Batch:** Tipe UI saat ini baru memuat `'PET' | 'ALUMINUM' | 'UNKNOWN'`; perlu sinkronisasi `CUP` dan input `physical_weight_g` (*Admin-Only*) saat close batch agar selaras dengan `docs/ARCHITECTURE.md`.
2. **Migrasi Data Mock → Supabase & `/api/v1/*`:** Halaman user/admin masih memakai data mock (`src/lib/sirkula/mockData.ts`, `adminStore.ts`) dan route handler `/api/v1/*` serta file migrasi SQL Supabase belum dibuat.
3. **Finalisasi Parameter `TBD`:** Konfirmasi skema tabel poin per material, mekanisme OTP/QR Jetson fisik, dan katalog reward V1 sebelum Demo Day.

