# `.agents/plans/` — Planning Conventions

Dokumen rencana fitur/milestone SIRKULA V1 disimpan di folder ini agar keputusan arsitektur dan *acceptance criteria* tetap ringkas, terlacak, dan selaras dengan `docs/`.

## Konvensi Penamaan
- Format: `NNN-nama-fitur-singkat.md` (contoh: `001-v1-delivery-roadmap.md`, `002-supabase-schema-rpc.md`).

## Siklus Status
- `DRAFT` — Rancangan awal, masih menunggu konfirmasi atau klarifikasi `TBD`.
- `APPROVED` — Disetujui untuk dieksekusi, selaras dengan guardrail YAGNI V1.
- `DONE` — Implementasi selesai, terverifikasi (`bun run typecheck`, `lint`, `build`), dan tercatat di `.agents/executions/`.

## Aturan Penulisan
- Maksimal 1 halaman ringkas; rujuk ID di `docs/prd.md`, `docs/BRD-SIRKULA.md`, atau `docs/ARCHITECTURE.md` alih-alih menyalin ulang dokumen sumber.

