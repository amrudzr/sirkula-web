# Plan 006: API Admin Dashboard, Batch `physical_weight_g` (`≤ 5%`), Anomali, & CSV

- **Status:** `APPROVED`
- **Referensi:** `docs/ARCHITECTURE.md` (§5.5, §6.4, §7.4, §9.1), `docs/prd.md` (§5 Epic 6, §7.3), `docs/BRD-SIRKULA.md` (`BR-03`, §8.2#5–6), `docs/WorkSheet-SirkuLarp.md` (L2 B–D, L4 A), `docs/openapi.json` (Tag: `Admin Dashboard`)
- **Acceptance Terkait:** `ACC-01`, `ACC-03`, `ACC-04`, `TKT 3b/4`

## Kondisi Aktual & Gap Codebase
- Seluruh halaman `/admin/(shell)/*` sudah ada sebagai UI mock (`adminStore.ts`), namun 15 endpoint `/api/v1/admin/*` belum diimplementasikan.
- `AdminContext.tsx` & `src/lib/sirkula/types.ts` belum mendukung `CUP` dan `physicalWeightG` (`> 5%`) serta masih memiliki inkonsistensi status anomali (`Dibuka/Diproses/Selesai` vs `PENDING/INVESTIGATING/RESOLVED`).

## Rencana Teknis (`15` Path Unik, `18` Operasi HTTP — Role `ADMIN`)
Seluruh handler wajib memanggil `requireAdmin()` (`401` jika belum login, `403` jika role `USER`):
1. **Dashboard & Analitik (`dashboard/route.ts`, `analytics/route.ts` — `2` Path, `2` Op):**
   - `GET /api/v1/admin/dashboard`: agregat `totalPet{Kg,Units}`, `totalAlu{Kg,Units}`, **`totalCup{Kg,Units}`**, `cleanRecyclingRatePct`, tren 14 hari, `materialSplit`, dan transaksi terbaru.
   - `GET /api/v1/admin/analytics`: metrik **sensor-real** (`materialStats` termasuk `CUP`, `cvAccuracyPct`, `rejectionBreakdown`) tanpa angka klaim karbon `CO2e`/`kWh` yang ditolak YAGNI V1.
2. **Manajemen Mesin & Audit Transaksi (`machines/*`, `transactions/*` — `4` Path, `4` Op):**
   - `GET /api/v1/admin/machines` & `PATCH /api/v1/admin/machines/[id]` (`status`, `resetBins` untuk mereset `pet_*`, `alu_*`, **`cup_*`** pasca-pengosongan wadah `20L`).
   - `GET /api/v1/admin/transactions` (filter `search`, `status`, `material` incl. `CUP`, paginasi) & `GET /api/v1/admin/transactions/export` (`text/csv`, kolom ID `SRK-...`, material, berat, skor CV, `cycle_duration_ms`, timestamp untuk bukti `TKT 3b/4`).
3. **Tarif Poin, Katalog Reward, & Penukaran (`point-rules/*`, `rewards/*`, `redemptions/[id]` — `5` Path, `7` Op):**
   - `GET/PUT /api/v1/admin/point-rules` & `PATCH /api/v1/admin/point-rules/[id]` (kelola `PET`, `ALUMINUM`, `CUP`, `UNKNOWN`).
   - `GET/POST /api/v1/admin/rewards`, `PATCH /api/v1/admin/rewards/[id]`, dan `PATCH /api/v1/admin/redemptions/[id]` via RPC `update_redemption_status` dengan guard **`WHERE status = 'PENDING'`** (`409 Conflict` bila sudah `COMPLETED`/`CANCELLED` untuk mencegah double-refund stok & poin).
4. **Batch `physical_weight_g` (`≤ 5%`) & Anomali (`batches/*`, `anomalies/*` — `4` Path, `5` Op):**
   - `GET /api/v1/admin/batches` (riwayat batch + `priorityMachines` utilisasi wadah `≥ 60%`) & `POST /api/v1/admin/batches`.
   - `PATCH /api/v1/admin/batches/[id]`: validasi `{ status?, physicalWeightG?, destinationPartner?, notes? }` (*Admin-Only* per `ADR-0003`), panggil RPC `close_and_verify_batch` yang menjaga transisi status valid (`OPEN→SEALED→IN_TRANSIT→DELIVERED`, cegah mundur ke `OPEN` / `23505`) dan deduplikasi insiden `WEIGHT_DEVIATION` (`> 5%`) bila `physicalWeightG` diperbarui.
   - `GET /api/v1/admin/anomalies` & `PATCH /api/v1/admin/anomalies/[id]` (`PENDING` → `INVESTIGATING` → `RESOLVED`).

## Poin Terbuka (`TBD`)
- **`TBD-02`:** Nilai awal tarif & reward di `/admin/reward`.
- **`TBD-03`:** Nama resmi mitra pengolah/produsen pilot untuk `destinationPartner` (`WorkSheet` L3 A#6, `prd.md` §7.3#2).
- **`TBD-04`:** Mekanisme serah-terima timbangan fisik dari `6` petugas kebersihan ke Admin & aturan anomali tambahan selain `> 8000ms`/`> 5%` (`BRD` §8.2#5–6).

## Verifikasi
- Uji akses token role `USER` ke `/api/v1/admin/*` menghasilkan `403 Forbidden`.
- Uji `PATCH /api/v1/admin/batches/[id]` dengan `physicalWeightG` deviasi `4.9%` vs `5.1%`; unduh CSV `/api/v1/admin/transactions/export` dan cek kelengkapan kolom `TKT 3b/4`.
