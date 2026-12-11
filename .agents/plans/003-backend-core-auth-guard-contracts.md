# Plan 003: Fondasi Backend API, Auth Guard (`src/proxy.ts`), Zod v4, & Tipe Terpadu

- **Status:** `APPROVED`
- **Referensi:** `docs/ARCHITECTURE.md` (§2 `ADR-0001..0004`, §5.5, §7.5, §8.1), `docs/prd.md` (§6), `docs/openapi.json`, `.agents/rules/01..03`
- **Acceptance Terkait:** `ACC-01`, `ACC-04`, `ACC-06`

## Kondisi Aktual & Gap Codebase
- `src/proxy.ts`, `src/server/supabase/{admin,server}.ts`, `src/types/{material,index}.ts`, dan `.env.example` **sudah ada**.
- **Gap Wajib Ditutup:**
  1. `src/proxy.ts` mengecualikan `/api/v1/machines` di regex `matcher` secara tepat agar API tidak terkena redirect cookie halaman, namun belum memverifikasi `role === 'ADMIN'` pada rute halaman `/admin/*` (selain `/admin/login`).
  2. `src/lib/sirkula/types.ts` masih memakai tipe lama tanpa `'CUP'` dan `physicalWeightG`, berbeda dari `src/types/index.ts`.
  3. Direktori `src/server/validators/`, `src/server/services/`, dan `src/server/utils/` belum dibuat.

## Rencana Teknis
1. **Auth & Role Guard (`src/proxy.ts` + `src/server/utils/auth-guard.ts`):**
   - Pertahankan redirect `src/proxy.ts` (`/app*` → `/login`; `/admin*` kecuali `/admin/login` → `/admin/login`), tambah pengecekan `role === 'ADMIN'` pada halaman `/admin/*`, dan tangani seluruh otentikasi `/api/v1/*` di Route Handler (`requireUser()`, `requireAdmin()` mengembalikan JSON `401`/`403` `ErrorResponse`).
   - Implementasikan `verifyMachineHeaders(req)` (`X-Machine-Code` + `X-Machine-Key`) dengan **presedensi DB `machines.api_key_hash` utama** dan fallback env `MACHINE_API_KEYS` untuk bootstrap/dev terverifikasi.
2. **Validasi `zod` v4 & Respons API (`src/server/validators/`, `src/server/utils/api-response.ts`):**
   - Definisikan skema `zod` v4 selaras `docs/openapi.json` (`MaterialCategory` `'PET'|'ALUMINUM'|'CUP'|'UNKNOWN'`, pagination, UUID params, `physicalWeightG >= 0`). Kunci `sessionId` pada transaksi mesin sebagai **UUID wajib non-null** (tandai `openapi.json` `"nullable": true` untuk disinkronkan).
   - Petakan galat validasi ke `400`/`422`, konflik state/RPC (`SESSION_NOT_ACTIVE`, `INSUFFICIENT_POINTS`, `REWARD_OUT_OF_STOCK`, `23505`) ke `409 Conflict`.
3. **Verifikator QR Dinamis HMAC (`src/server/utils/hmac.ts`):**
   - Verifikasi token `M01.<ts36>.<hmac8>` secara constant-time (`crypto.timingSafeEqual`) terhadap secret mesin (`QR_HMAC_SECRETS` / DB) + jendela TTL.
4. **Penyatuan Tipe & DTO Mapper (`src/types/*`, `src/server/utils/mappers.ts`):**
   - Jadikan `src/types/{material,index}.ts` sumber tunggal tipe (`CUP`, `physicalWeightG`); petakan DB ↔ DTO `openapi.json`: `Machine` (`petCap`/`aluCap`/`cupCap`/`petKg`/`aluKg`/`cupKg`/`lastHeartbeat`/`wifiRssi` → `petCapacity`/`aluCapacity`/`cupCapacity`/`petWeightKg`/`aluWeightKg`/`cupWeightKg`/`lastHeartbeatAt`/`wifiRssi` int), `DepositSession` (`created_at`/`closed_at` → `startedAt`/`endedAt`), `Batch` (`sensorWeightG`/`itemCount`/`sealedAt`/`deliveredAt`), dan `AnomalyEvent` (`title`/`createdAt`).
   - Gunakan `supabase-js` HTTP Data API (`createAdminSupabaseClient`, `SUPABASE_SERVICE_ROLE_KEY` server-only) untuk eksekusi `< 500 ms` (`ADR-0001`).

## Poin Terbuka (`TBD`)
- **`TBD-01`:** Pemetaan prefix QR `M01` ↔ `RVM-UNS-01` & sinkronisasi presisi `weightGrams` / `wifiRssi` pada `openapi.json`.
- **`TBD-05`:** Kebijakan akses `GET /api/v1/machines` & `[id]` (publik untuk `LandingMap` `/` vs wajib cookie `SupabaseUserCookie` per `openapi.json`) serta `CRON_SECRET`.

## Verifikasi
- `bun run typecheck`, `bun run lint`, dan `bun run build` lolos 0 error.
- Uji unit helper HMAC (token valid, signature palsu, kedaluwarsa) dan guard `401`/`403` JSON.
