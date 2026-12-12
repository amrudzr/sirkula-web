# Plan 002: Skema Database Supabase, Zero-Trust RLS, RPC Atomik, & Seed

- **Status:** `APPROVED`
- **Referensi:** `docs/ARCHITECTURE.md` (§5.5, §6.1–6.4), `docs/BRD-SIRKULA.md` (`BR-01..03`, §8.2), `docs/prd.md` (§4, §6.3, §7.3#1), `docs/WorkSheet-SirkuLarp.md` (L2 B/D)
- **Acceptance Terkait:** `ACC-01`, `ACC-03`, `ACC-04`, `ACC-06`

## Kondisi Aktual & Gap Codebase
- `supabase/migrations/001_init_sirkula_schema.sql`, `002_rls_and_atomic_rpcs.sql`, dan `supabase/seed.sql` **sudah terpasang** dengan 10 tabel inti, kategori **`CUP`**, kolom **`physical_weight_g`** / `weight_diff_pct` / `is_anomaly`, 3 RPC atomik, dan seed `RVM-UNS-01`.
- **Gap Wajib Ditutup:**
  1. Kebijakan `machines_select_all` (`USING (TRUE)`) mengizinkan `anon`/`authenticated` membaca kolom `api_key_hash` dan `qr_hmac_secret_enc` lewat PostgREST langsung.
  2. `002_rls_and_atomic_rpcs.sql` belum memiliki *lazy expiration* untuk sesi `ACTIVE` yang melewati `expires_at < NOW()`, sehingga mesin berisiko terkunci permanen (`409`) bila Jetson crash sebelum `/complete`.
  3. Tipe kolom DB (`wifi_rssi` TEXT, `weight_grams` INTEGER) belum selaras dengan `docs/openapi.json`; `update_redemption_status` (`REWARD_REFUND`) belum ada; `close_and_verify_batch` belum menjaga transisi status & duplikasi `WEIGHT_DEVIATION`.

## Rencana Teknis (Strict YAGNI V1 & Tahap Awal `CUP` + `physical_weight_g`)
1. **Migrasi Hardening `003_security_and_contract_alignment.sql`:**
   - Terapkan `REVOKE SELECT ON public.machines FROM anon, authenticated;` lalu `GRANT SELECT (<kolom publik non-secret>) ON public.machines TO anon, authenticated;` (atau akses via view publik / API `/api/v1/machines`), agar `select('*')` PostgREST klien tidak pernah mengakses `api_key_hash` & `qr_hmac_secret_enc`.
   - Tambah RPC `update_redemption_status(p_redemption_id, p_status)` dengan guard **`WHERE status = 'PENDING'`** (tolak state `COMPLETED`/`CANCELLED` → `409` agar bebas double-refund) untuk mengembalikan stok `rewards` & mengkreditkan `REWARD_REFUND` secara atomik.
   - Perbarui `record_machine_deposit` (*lazy expiration* jika `expires_at < NOW()` → set `EXPIRED` + `closed_at = NOW()` sebelum tolak `SESSION_NOT_ACTIVE`) & dukung penutupan darurat `ADMIN_FORCE`.
   - Perbarui `close_and_verify_batch`: guard transisi status (`OPEN→SEALED→IN_TRANSIT→DELIVERED`, cegah `DELIVERED` kembali ke `OPEN` / `23505`) dan cegah duplikasi baris `WEIGHT_DEVIATION` saat input ulang `physical_weight_g`.
   - Selaraskan tipe berat (`DOUBLE PRECISION` / pembulatan konsisten) dan indeks analitik 14 hari tanpa menambah tabel ke-11.
2. **Validasi RPC & Seed (`002_rls_and_atomic_rpcs.sql`, `seed.sql`):**
   - `record_machine_deposit` wajib menerima `p_session_id` non-null (`'PET'|'ALUMINUM'|'CUP'|'UNKNOWN'`, `UNKNOWN = 0` poin); putuskan apakah `REJECTED` dicatat `LOW` per item atau memakai ambang frekuensi agar tidak membanjiri `anomaly_events` (`75%` kemasan berair di `BRD` §2).
   - `seed.sql` memuat `RVM-UNS-01` (`pet_cap`, `alu_cap`, `cup_cap`) & rules `PET`, `ALUMINUM`, `CUP`, `UNKNOWN`.

## Poin Terbuka (`TBD`)
- **`TBD-01`:** Format kode mesin pada `SRK-YYYYMMDD-<MXX>-<SEQ>` (`M01` vs `RVM-UNS-01`) dan presisi `weight_grams` (`INTEGER` vs `DOUBLE PRECISION`).
- **`TBD-02`:** Nilai final seed `points_per_unit`, `est_market_price_per_kg`, rentang berat, dan item awal `rewards` (`prd.md` §7.3#1).
- **`TBD-04`:** Kebijakan pencatatan `REJECTED` → `ANOMALY_EVENTS` (per item vs ambang berulang).

## Verifikasi
- Uji migrasi + `seed.sql`; uji negatif RLS (`INSERT`/`UPDATE`/`DELETE` ditolak, `SELECT api_key_hash, qr_hmac_secret_enc FROM machines` gagal); uji *lazy expiration*, guard `PENDING` refund, dan batas `close_and_verify_batch` (`4.9%` vs `5.1%`).
