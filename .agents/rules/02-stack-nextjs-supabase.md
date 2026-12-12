# Rule 02: Tech Stack Guardrails (Next.js 16.5 + Supabase + Bun)

## 1. Package Manager & Toolchain
- Gunakan **`bun`** secara konsisten (`bun install`, `bun run dev`, `bun run typecheck`, `bun run lint`, `bun run build`) dengan lockfile **`bun.lock`**.
- Jangan gunakan `npm` atau membuat `package-lock.json`.

## 2. Next.js 16.5 App Router & SSR
- Auth/session guard berada di **`src/proxy.ts`** (bukan `middleware.ts`):
  - `/app` & `/app/*` tanpa sesi → redirect ke `/login`.
  - `/admin` & `/admin/*` (kecuali `/admin/login`) tanpa sesi → redirect ke `/admin/login`.
- Rute detail user aktif mengikuti struktur codebase: `/app/transaction/[id]` dan `/app/reward/history`.
- Komponen browser-only (**Leaflet** & **Chart.js**) wajib dimuat via `next/dynamic(..., { ssr: false })`.
- Pertahankan blok aturan Next.js di `AGENTS.md` (jangan dihapus).

## 3. Isolasi CSS
- Pertahankan wrapper tema `.theme-landing`, `.theme-user`, dan `.theme-admin`.
- Reset/aturan global di `src/styles/admin.css` tidak boleh bocor ke `(landing)` atau `(user)` (bungkus reset di `@layer base` atau scope `.theme-admin`).

## 4. Supabase Zero-Trust & Validasi API
- Klien browser (`anon` / `authenticated`) **dilarang** menulis langsung ke tabel transaksi, ledger poin, batch, atau reward.
- Semua mutasi bisnis wajib melalui Route Handler `/api/v1/**` memakai `SUPABASE_SERVICE_ROLE_KEY` (tidak pernah `NEXT_PUBLIC_*`) dan 3 RPC atomik (`record_machine_deposit`, `close_and_verify_batch`, `redeem_reward`).
- Validasi semua request body dengan **`zod` v4**; otorisasi endpoint mesin wajib cek header `x-machine-key` dan QR HMAC (`M01.<ts36>.<hmac8>`).

