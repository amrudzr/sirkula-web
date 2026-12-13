# Execution Log: Plan 005 — Edge AIoT Ingestion, Realtime Contract, & Mock Jetson

- **Tanggal:** `2026-12-12`
- **Plan / PR:** `005-edge-aiot-ingest-realtime-mock.md` / `feat/005-edge-aiot-ingest-mock`
- **Target Terkait:** `ACC-01`, `ACC-02`, `ACC-03`, `ACC-04`, `ACC-05`, `ACC-06`, `TKT 3b`

## Ringkasan Perubahan
- Mengimplementasikan 4 endpoint Edge AIoT di `src/app/api/v1/machines/` dengan otentikasi header `X-Machine-Code` + `X-Machine-Key` (`verifyMachineHeaders`):
  - `GET /api/v1/machines/active-session` (*lazy expiration* + fallback polling).
  - `POST /api/v1/machines/sessions/[id]/complete` (`MACHINE_BUTTON` | `IDLE_TIMEOUT` | `ADMIN_FORCE`).
  - `POST /api/v1/machines/transactions` (`sessionId` non-null wajib, header `Idempotency-Key` check, RPC `record_machine_deposit`, `422` pasca-`COMPLETED`).
  - `POST /api/v1/machines/heartbeat` (update telemetri mesin + *structured log* `sensorDiagnostics` tanpa tabel ke-11).
- Menyinkronkan `docs/openapi.json` (`sessionId` non-nullable pada `MachineTransactionRequest`, `ADMIN_FORCE`, dan `x-implementation-status: "implemented"`).
- Membuat simulator `scripts/mock-jetson-sender.py` (stdlib murni Python 3.10+, QR dinamis `M01.<ts36>.<hmac8>` & OTP fallback, antrean SQLite lokal, Broadcast 5-stage Supabase, dan uji retry).

## File Terdampak
- `src/server/services/edge-service.ts`
- `src/app/api/v1/machines/{active-session/route,sessions/[id]/complete/route,transactions/route,heartbeat/route}.ts`
- `scripts/mock-jetson-sender.py`, `docs/openapi.json`, `tests/plan-005-edge-aiot.test.ts`

## Hasil Verifikasi Lokal
| Check | Perintah | Status | Catatan |
|---|---|---|---|
| Python Self-Test | `python scripts/mock-jetson-sender.py --self-test` | Pass | QR/OTP + SQLite 20 item (`PET`,`ALUMINUM`,`CUP`,`UNKNOWN`) |
| Test Suite | `bun test` | Pass | Plan 003, 004, & 005 lulus |
| Typecheck | `bun run typecheck` | Pass | 0 error |
| Lint | `bun run lint` | Pass | 0 error |
| Build | `bun run build` | Pass | 0 error |

## Catatan Risiko & Tindak Lanjut
- Siap dilanjutkan ke Plan 006 untuk 15 endpoint Admin Dashboard & ekspor CSV.
