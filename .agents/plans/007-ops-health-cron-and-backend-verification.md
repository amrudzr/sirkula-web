# Plan 007: Operasional Keep-Alive Cron, Keandalan Serverless, & Verifikasi `ACC-01..07`

- **Status:** `APPROVED`
- **Referensi:** `docs/ARCHITECTURE.md` (§7.4, §8.1–8.3, §9.1–9.3), `docs/prd.md` (§6, §7.2), `docs/BRD-SIRKULA.md` (§3, §9), `docs/WorkSheet-SirkuLarp.md` (L2 D, L4 A, L5 A#4), `docs/openapi.json` (Tag: `System`)
- **Acceptance Terkait:** `ACC-01`, `ACC-02`, `ACC-03`, `ACC-04`, `ACC-05`, `ACC-06`, `ACC-07`, `TKT 3b` → `TKT 4`

## Kondisi Aktual & Gap Codebase
- `src/app/api/v1/health/route.ts` dan `vercel.json` (`"0 3 * * *"`) **sudah ada**, sedangkan `.env.example` mencantumkan `CRON_SECRET` yang belum dicek oleh handler.
- Skrip/test suite otomatis untuk membuktikan matriks `ARCHITECTURE.md` §9.2 dan kriteria `ACC-01..07` belum tersedia.

## Rencana Teknis
1. **Operasional Serverless & Keep-Alive (`1` Path, `1` Operasi HTTP):**
   - Pertahankan `GET /api/v1/health` memakai `supabase-js` HTTP Data API (`createAdminSupabaseClient`, query ringan `machines.select('id').limit(1)`) agar bebas *connection exhaustion* dan mencegah *auto-pause* 7 hari Supabase Free Tier bersama `vercel.json` cron harian.
   - Pastikan seluruh Route Handler menjaga durasi `< 500 ms` (aman di bawah timeout `10s` Vercel Hobby) dan kompatibel dengan alur deployment proyek: pre-push gate lokal (`bun run typecheck && bun run lint && bun run build`) + auto-build Vercel `main` tanpa GitHub Actions CI.
2. **Suite Uji Integrasi & Verifikasi Backend (`tests/` / skrip `bun` + `mock-jetson-sender.py`):**
   - **Skenario Keamanan & Atomisitas (`ARCHITECTURE.md` §9.2):**
     1. QR HMAC valid/palsu/kedaluwarsa (`422`), `qr_nonce` ulang (`409`), double-claim mesin (`409`), transaksi pasca-`COMPLETED` (`422`).
     2. Idempotency & Snapshot tarif: `50` transaksi + `5×` retry `idempotencyKey` identik + perubahan `points_per_unit` tidak mengubah transaksi lama.
     3. Concurrency `POST /api/v1/redemptions` (stok `1`) & Zero-Trust RLS negatif.
     4. Batas deviasi `physical_weight_g` (`4.9%` lolos vs `5.1%` memicu `WEIGHT_DEVIATION`).
   - **Matriks `ACC-01` s.d. `ACC-07` (Target `TKT 3b` & `TKT 4`):**
     - `ACC-01` (E2E via `mock-jetson-sender.py` & unit fisik); `ACC-02` (`20` item beruntun); `ACC-03` (`100` kemasan campuran + `CUP` + objek asing); `ACC-04` (`50` transaksi `100%` ID `SRK-...` + CSV export + batch `≤ 5%`); `ACC-05` (`30` siklus `cycle_duration_ms ≤ 8000`); `ACC-06` (`20×10` setoran SLA `point_ledger ≤ 10s`); `ACC-07` (agregasi transaksi pilot 4 minggu).
3. **Pencatatan Bukti TKT:**
   - Arsipkan hasil uji `ACC-*` dan ekspor CSV ke `.agents/executions/YYYY-MM-DD-*.md` sesuai `.agents/executions/README.md`.

## Poin Terbuka (`TBD`)
- **`TBD-05`:** Penetapan apakah `GET /api/v1/health` wajib memvalidasi header `Authorization: Bearer <CRON_SECRET>` (`.env.example`) atau tetap terbuka untuk probe Vercel/eksternal (`ARCHITECTURE.md` §7.4).

## Verifikasi
- `bun run typecheck && bun run lint && bun run build` lolos 0 error.
- `Invoke-RestMethod` ke `/api/v1/health` mengembalikan `200 OK { status: "ok" }` pada environment terkonfigurasi dan skrip verifikasi backend lulus seluruh skenario `ARCHITECTURE.md` §9.2.
