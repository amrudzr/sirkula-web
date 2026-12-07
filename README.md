# SIRKULA V1 — Unified Web Ecosystem (Next.js App Router + Supabase + Vercel)

Ekosistem web terpadu **SIRKULA V1** (*Smart Reverse Vending Machine* berbasis AIoT) yang menyatukan:
- **Landing Page** (`/`)
- **Web App Pengguna** (`/app/*`, `/login`, `/register`)
- **Admin Dashboard** (`/admin/*`)
- **Backend API & Realtime** (`/api/v1/*` + Supabase PostgreSQL, Auth, RLS, Realtime)

---

## Prasyarat Lokal
- Node.js `>= 20` & npm
- Akun & Project **Supabase** (Free Tier)
- Akun **Vercel** (Hobby Tier)

---

## Setup Lokal

1. **Instal dependensi (bila baru clone):**
   ```bash
   npm install
   ```

2. **Siapkan environment variables:**
   Salin `.env.example` menjadi `.env.local` (sudah tersedia template awal di `.env.local`), lalu isi kredensial dari **Supabase Dashboard → Project Settings → API**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` *(khusus server-side, jangan diberi prefix `NEXT_PUBLIC_`)*

3. **Jalankan migrasi database Supabase:**
   Jalankan secara berurutan di **Supabase SQL Editor** (atau via Supabase CLI `supabase db push`):
   1. `supabase/migrations/001_init_sirkula_schema.sql`
   2. `supabase/migrations/002_rls_and_atomic_rpcs.sql`
   3. `supabase/seed.sql`

4. **Jalankan server pengembangan:**
   ```bash
   npm run dev
   ```
   Cek status koneksi dengan mengakses `http://localhost:3000/api/v1/health`.

---

## Skrip Tersedia
- `npm run dev` — Jalankan Next.js dev server
- `npm run typecheck` — Verifikasi tipe TypeScript (`tsc --noEmit`)
- `npm run lint` — Jalankan ESLint
- `npm run build` — Build produksi Next.js
