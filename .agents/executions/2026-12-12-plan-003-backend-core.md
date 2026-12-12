# Execution Log: Plan 003 — Backend Core Auth Guard, HMAC, Zod v4, & Contracts

- **Tanggal:** `2026-12-12`
- **Plan / PR:** `003-backend-core-auth-guard-contracts.md` / `feat/003-backend-core-auth-guard`
- **Target Terkait:** `ACC-01`, `ACC-04`, `ACC-06`

## Ringkasan Perubahan
- Memperketat `src/proxy.ts` untuk memverifikasi `role === 'ADMIN'` pada halaman `/admin/*` (kecuali `/admin/login`) dan menjaga agar `/api/*` tidak terkena redirect halaman HTML.
- Mengimplementasikan helper server inti:
  - `src/server/utils/api-response.ts`: `ApiError`, parser JSON + Zod v4 (`400`/`422`), dan pemetaan galat Postgres/RPC (`23505`/`INSUFFICIENT_POINTS`/`REDEMPTION_NOT_PENDING` → `409`, `SESSION_NOT_ACTIVE` → `422`).
  - `src/server/utils/hmac.ts`: verifikasi constant-time QR dinamis `M01.<ts36>.<hmac8>` dan OTP dinamis `M01-<ts36>-<hmac6..8>`, penolakan kode mesin statis (`422`), dan jendela TTL + toleransi NTP.
  - `src/server/utils/auth-guard.ts`: `requireUser()`, `requireAdmin()`, dan `verifyMachineHeaders()` (presedensi DB `machines.api_key_hash` + fallback `MACHINE_API_KEYS`).
  - `src/server/utils/mappers.ts`: DTO mapper DB ↔ `docs/openapi.json`.
- Menyatukan `src/types/index.ts` & `src/lib/sirkula/types.ts` (dukungan penuh `CUP`, `physicalWeightG`, `AnomalyStatus`) dan membangun seluruh skema `zod` v4 di `src/server/validators/`.

## File Terdampak
- `src/proxy.ts`
- `src/types/index.ts`, `src/lib/sirkula/types.ts`
- `src/server/utils/{api-response,auth-guard,hmac,mappers}.ts`
- `src/server/validators/{common,auth,session,reward,machine,admin,index}.ts`
- `tests/plan-003-core.test.ts`

## Hasil Verifikasi Lokal
| Check | Perintah | Status | Catatan |
|---|---|---|---|
| Unit Test | `bun test tests/plan-003-core.test.ts` | Pass | 9 pass, 0 fail (31 expect) |
| Typecheck | `bun run typecheck` | Pass | 0 error |
| Lint | `bun run lint` | Pass | 0 error |
| Build | `bun run build` | Pass | 0 error |

## Catatan Risiko & Tindak Lanjut
- Siap dilanjutkan ke Plan 004 untuk implementasi 13 Route Handler user/session/reward.
