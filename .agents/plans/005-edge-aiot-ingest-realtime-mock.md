# Plan 005: Kontrak Edge–Cloud AIoT, Endpoint Mesin, Realtime, & Mock Jetson

- **Status:** `APPROVED`
- **Referensi:** `docs/ARCHITECTURE.md` (§3.3, §4.1–4.3, §7.3, §7.5, §9.1), `docs/prd.md` (§5 Epic 4, §7.1), `docs/BRD-SIRKULA.md` (`BR-01..03`, §8.2#4), `docs/WorkSheet-SirkuLarp.md` (L2 B–D, L4 A, L5 A), `docs/openapi.json` (Tag: `Edge AIoT`)
- **Acceptance Terkait:** `ACC-01`, `ACC-02`, `ACC-03`, `ACC-04`, `ACC-05`, `ACC-06`, `TKT 3b`

## Kondisi Aktual & Gap Codebase
- Endpoint `/api/v1/machines/{active-session,sessions/[id]/complete,transactions,heartbeat}` dan `scripts/mock-jetson-sender.py` **belum dibuat**.
- `src/proxy.ts` mengecualikan `/api/v1/machines` dari cookie auth; endpoint Edge wajib memverifikasi header mesin sendiri.

## Rencana Teknis (`4` Path Unik, `4` Operasi HTTP + Mock Edge)
1. **Otentikasi Mesin (`X-Machine-Code` + `X-Machine-Key`):**
   - Validasi terhadap **DB `machines.api_key_hash` sebagai sumber utama** dengan fallback env `MACHINE_API_KEYS` untuk bootstrap/dev terverifikasi (`401 Unauthorized` bila tidak cocok).
2. **Endpoint Edge AIoT (`src/app/api/v1/machines/`):**
   - `GET /api/v1/machines/active-session`: jalankan *lazy expiration* jika sesi `ACTIVE` telah melewati `expires_at < NOW()` (`EXPIRED`), lalu kembalikan sesi `ACTIVE` saat ini (atau `{ session: null }`) sebagai fallback saat WSS terputus.
   - `POST /api/v1/machines/sessions/[id]/complete`: terima `{ closedReason: 'MACHINE_BUTTON' | 'IDLE_TIMEOUT' }` (atau `ADMIN_FORCE` pemulihan darurat); set `status = 'COMPLETED'` dan `closed_at = NOW()`.
   - `POST /api/v1/machines/transactions`: validasi `zod` v4 dengan **`sessionId` wajib non-null** (tandai `openapi.json` `"nullable": true` perlu disinkronkan; tolak deposit anonim), `idempotencyKey`, `materialType` (`'PET'|'ALUMINUM'|'CUP'|'UNKNOWN'`), `weightGrams`, `metalDetected`, `visionConfidence`, `modelVersion`, `cycleDurationMs`, `verificationStages`, `rejectReason?`, `machineTimestamp`; panggil RPC `record_machine_deposit` (*lazy expiration* + ID `SRK-...` + `0` duplikasi + flag `> 8000ms`).
   - `POST /api/v1/machines/heartbeat`: terima `{ status, tempC, wifiRssi, cvModel, uptimePct, sensorDiagnostics? }`; perbarui `machines.last_heartbeat` & catat `sensorDiagnostics` sebagai *structured log* server untuk bukti uji `TKT 3b` (tanpa tabel ke-11).
3. **Sinkronisasi Supabase Realtime & Broadcast:**
   - Kontrak channel `session:{session_id}` (5 event: `OBJECT_DETECTED`, `AI_INSPECTING`, `WEIGHT_MEASURING`, `VALIDATING`, `SORTING_ACTUATING`) + WAL `deposit_sessions` (buka `MG996R` `< 500ms`) & `point_ledger` (`< 2s`).
4. **Simulator Edge (`scripts/mock-jetson-sender.py`):**
   - Hasilkan token QR dinamis `M01.<ts36>.<hmac8>` (rotasi `120s`), dengarkan `deposit_sessions` (Realtime/polling), kirim 5-stage Broadcast, simulasikan **`PET`, `ALUMINUM`, `CUP`, `UNKNOWN`**, simpan antrean **SQLite lokal** + UUID `idempotencyKey`, dan uji retry.

## Poin Terbuka (`TBD` — Wajib Klarifikasi Tim Edge/Hardware)
- **`TBD-01`:** Penyelarasan kontrak payload final Jetson fisik: (a) format kode `M01` vs `RVM-UNS-01`, (b) pembulatan/tipe `weightGrams` & `wifiRssi`, (c) protokol serial `ESP32 ↔ Jetson` & sinkronisasi jam NTP (`ts36`). *(Catatan: `sessionId` terkunci wajib non-null).*

## Verifikasi
- Jalankan `mock-jetson-sender.py` melawan endpoint lokal: verifikasi `20` item berturut-turut termasuk `CUP`, `5×` retry `idempotencyKey` identik menghasilkan tepat `1` transaksi/kredit poin, transaksi setelah `COMPLETED` ditolak `422`.
