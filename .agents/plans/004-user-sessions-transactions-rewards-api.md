# Plan 004: API Pengguna, Sesi QR Dinamis, Riwayat Transaksi, & Reward

- **Status:** `APPROVED`
- **Referensi:** `docs/ARCHITECTURE.md` (§4.1, §7.1–7.2, §7.5), `docs/prd.md` (§5 Epic 2, 3, 5), `docs/BRD-SIRKULA.md` (`BR-02`), `docs/openapi.json` (Tags: `Auth & Profile`, `Machines & Sessions`, `Rewards & Redemptions`)
- **Acceptance Terkait:** `ACC-01`, `ACC-04`, `ACC-06`

## Kondisi Aktual & Gap Codebase
- Rute UI user sudah tersedia termasuk **`/app/transaction/[id]`** dan **`/app/reward/history`**, namun seluruh halaman masih membaca `mockData.ts` dan belum memiliki Route Handler `/api/v1/*`.

## Rencana Teknis (`13` Path Unik, `14` Operasi HTTP)
1. **Auth & Profil (`src/app/api/v1/auth/register/route.ts`, `users/me/*` — `6` Path, `7` Op):**
   - `POST /api/v1/auth/register`: validasi `{ name, email, phone, password }`, petakan `name` → `raw_user_meta_data.full_name` (trigger `handle_new_user`), petakan duplicate email → `409 Conflict`, dan kembalikan `201 Created { user, profile }` dengan agregasi awal bernilai `0`.
   - `GET` & `PATCH /api/v1/users/me`: profil + agregat dampak nyata (`totalPetCount`, `totalAluCount`, **`totalCupCount`**, `totalWeightKg`) tanpa klaim `CO2e`/`kWh` (YAGNI V1).
   - `GET /api/v1/users/me/summary`: saldo poin, `categoryCounts { PET, ALUMINUM, CUP }`, transaksi terbaru (*fallback polling* `≤ 10 detik`).
   - `GET /api/v1/users/me/transactions` & `[id]`: paginasi/filter riwayat ber-ID `SRK-...` dan detail `verificationStages` 5-tahap untuk rute **`/app/transaction/[id]`** (ownership check `403`).
   - `GET /api/v1/users/me/redemptions`: daftar klaim voucher `SRK-RWD-...` untuk rute **`/app/reward/history`**.
2. **Mesin & Sesi QR Dinamis (`src/app/api/v1/machines/route.ts`, `[id]/route.ts`, `sessions/*` — `5` Path, `5` Op):**
   - `GET /api/v1/machines` & `GET /api/v1/machines/[id]`: daftar/detail RVM termasuk `cupCapacity`/`cupCount`/`cupWeightKg` (tanpa kolom secret).
   - `POST /api/v1/sessions/claim`: verifikasi QR HMAC `M01.<ts36>.<hmac8>` atau **fallback input manual berbasis token/OTP dinamis ber-TTL** (bukan `machine_code` statis sesuai `ADR-0002`); jalankan *lazy expiration* untuk sesi `ACTIVE` yang `expires_at < NOW()` sebelum mengklaim agar mesin tidak terkunci permanen; cegah reuse `qr_nonce` (`409`), kunci tepat 1 sesi `ACTIVE` per mesin (`409 Conflict`), return `201 { session }`.
   - `GET /api/v1/sessions/[id]`: status sesi (`ACTIVE`/`COMPLETED`), daftar transaksi sesi (termasuk `CUP`), dan `totalSessionPoints`.
   - `POST /api/v1/sessions/[id]/complete`: tutup sesi dari Web App dengan `closed_reason = 'USER_BUTTON'`, memicu WAL Realtime ke Jetson untuk menutup pintu `MG996R`.
3. **Katalog & Penukaran Reward (`rewards/route.ts`, `redemptions/route.ts` — `2` Path, `2` Op):**
   - `GET /api/v1/rewards`: daftar hadiah `is_active = true`.
   - `POST /api/v1/redemptions`: panggil RPC atomik `redeem_reward` (`SELECT ... FOR UPDATE`); kembalikan `201 { redemption_id, voucher_code, points_spent, remaining_balance, status }` atau `409 Conflict` bila saldo/stok kurang.

## Poin Terbuka (`TBD`)
- **`TBD-01`:** Penyelarasan kode mesin `M01` vs `RVM-UNS-01`, masa berlaku/TTL & format token/OTP manual fallback pada `POST /api/v1/sessions/claim` (`ARCHITECTURE.md` §7.2 vs `prd.md` §5 Epic 3).
- **`TBD-02`:** Penetapan katalog reward awal & poin penukaran final sebelum pilot (`prd.md` §7.3#1).
- **`TBD-05`:** Kebijakan akses `GET /api/v1/machines` & `[id]` (publik untuk `LandingMap` `/` vs wajib `SupabaseUserCookie` per `openapi.json` baris 220/242).

## Verifikasi
- `bun run typecheck && bun run lint && bun run build`.
- Uji klaim QR valid (`201`), signature rusak/kedaluwarsa (`422`), double-claim paralel (`409`), akses transaksi user lain (`403`), dan redemption paralel stok `1` (`1× 201`, sisanya `409`).
