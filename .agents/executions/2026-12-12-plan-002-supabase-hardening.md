# Execution Log: Plan 002 — Supabase Schema Hardening, RLS, & Atomic RPC Alignment

- **Tanggal:** `2026-12-12`
- **Plan / PR:** `002-supabase-schema-rls-rpc.md` / `feat/002-supabase-hardening-rpc`
- **Target Terkait:** `ACC-01`, `ACC-03`, `ACC-04`, `ACC-06`

## Ringkasan Perubahan
- Menambahkan migrasi `supabase/migrations/003_security_and_contract_alignment.sql` untuk menutup seluruh gap keamanan dan kontrak skema:
  - Column-level RLS pada `public.machines` (`REVOKE SELECT` lalu `GRANT SELECT` khusus kolom publik non-secret) agar `api_key_hash` dan `qr_hmac_secret_enc` tidak dapat dibaca klien `anon`/`authenticated`.
  - Penyelarasan tipe kolom DB terhadap `docs/openapi.json` (`machines.wifi_rssi` → `INTEGER`, `weight_grams`, `machine_total_weight_g`, `physical_weight_g`, `min_weight_g`, `max_weight_g` → `DOUBLE PRECISION`) serta indeks analitik 14 hari tanpa menambah tabel ke-11.
  - Penambahan RPC `expire_stale_sessions`, pembaruan `record_machine_deposit` (*lazy expiration* + `batch_id` pada `idempotent_replay`), pembaruan `close_and_verify_batch` (guard transisi status `OPEN→SEALED→IN_TRANSIT→DELIVERED` + deduplikasi `WEIGHT_DEVIATION`), dan penambahan RPC atomik `update_redemption_status` (`WHERE status = 'PENDING'` + `REWARD_REFUND`).

## File Terdampak
- `supabase/migrations/003_security_and_contract_alignment.sql` — migrasi hardening RLS, tipe kontrak, indeks, & 4 RPC atomik.
- `.agents/plans/002-supabase-schema-rls-rpc.md` — status diperbarui ke `DONE`.
- `CHANGELOG.md` — ringkasan perubahan ditambahkan di `[Unreleased]`.

## Hasil Verifikasi Lokal
| Check | Perintah | Status | Catatan |
|---|---|---|---|
| Typecheck | `bun run typecheck` | Pass | 0 error |
| Lint | `bun run lint` | Pass | 0 error (8 warning pre-existing `<img>`) |
| Build | `bun run build` | Pass | 0 error |
| Uji SQL/RLS Live | - | Skip | `.env.local` belum terhubung ke instance Supabase live |

## Catatan Risiko & Tindak Lanjut
- Karena `.env.local` lokal belum memiliki URL/key Supabase live dan Docker/Supabase CLI tidak aktif, uji eksekusi SQL langsung terhadap Postgres perlu dijalankan saat proyek Supabase pilot dihubungkan (`supabase db push` / SQL Editor).
