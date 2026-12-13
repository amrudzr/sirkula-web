# Release Notes — SIRKULA V1 (`v0.2.0`)

**Tanggal:** 14 Desember 2026  
**Tim:** SirkuLarp — Universitas Sebelas Maret (UNS)  
**Target Kesiapterapan:** `TKT 2` → `TKT 3b` (terverifikasi backend + Supabase live) → `TKT 4` (Demo Day)

## Highlights `v0.2.0`
- **Backend API Lengkap (`33` Path / `37` Operasi HTTP):** Seluruh Route Handler `/api/v1/*` untuk User, Sesi QR Dinamis (`M01.<ts36>.<hmac8>`), Edge AIoT (`X-Machine-Code`/`X-Machine-Key` + `Idempotency-Key`), Admin Dashboard, ekspor CSV audit `TKT 3b/4`, serta Cron Keep-Alive `/api/v1/health` telah diimplementasikan dan lulus `25` unit test (`217` assertions).
- **Database Supabase Cloud (`ap-southeast-1`) & Zero-Trust RLS:** Skema 10 tabel (`001`–`003` + `seed.sql`) aktif dengan column-level RLS pada `machines`, 4 RPC atomik (`record_machine_deposit`, `close_and_verify_batch` ≤ 5% deviasi, `redeem_reward`, `update_redemption_status`), serta publikasi Supabase Realtime (`deposit_sessions`, `point_ledger`, `anomaly_events`).
- **Supabase Auth Terpasang di UI:** Alur login, registrasi, role guard `ADMIN`, dan logout pada `/login`, `/register`, `/app/profil`, `/admin/login`, dan `AdminLayout` kini terhubung ke Supabase Auth + `src/proxy.ts` (bebas *redirect loop*).
- **Deployment Produksi Vercel (`sin1`) + Supabase Cloud:** Ter-deploy di `https://sirkula-web-pi.vercel.app` dengan region `sin1` sejajar Supabase Singapore (`ap-southeast-1`) dan cron harian `0 3 * * *`.

## Catatan Environment & Keamanan
- Kredensial produksi (`SUPABASE_SERVICE_ROLE_KEY`, `MACHINE_API_KEYS`, `QR_HMAC_SECRETS`, `CRON_SECRET`) tersimpan sebagai *sensitive server-only environment variables* di Vercel dan hash/secret mesin `RVM-UNS-01` telah dirotasi di database.
- Pembuatan akun `ADMIN` pertama dapat dilakukan via `/register` lalu mempromosikan kolom `profiles.role = 'ADMIN'` di Supabase SQL Editor.

## Tindak Lanjut Fase 3 & Uji Lapangan (`TKT 4`)
1. **Wiring Data UI User & Admin:** Mengganti sisa pembacaan `mockData.ts` & `adminStore.ts` pada 12 halaman User/Admin dengan fetch ke `/api/v1/*` + Realtime 5-stage (`SessionPage`).
2. **Uji Hardware Fisik (`ACC-01..07`):** Pengujian integrasi `NVIDIA Jetson` + `ESP32 DevKit V1` (`HX711`, `LJ12A3`, `DS3218`, `MG996R`, `ILI9341`) ke endpoint produksi.
