# SIRKULA V1 — Smart Reverse Vending Machine (RVM) Web Platform

Platform web terpadu (**Next.js 16.5 + Supabase + Vercel**) untuk ekosistem Smart RVM **SIRKULA** oleh **Tim SirkuLarp (Universitas Sebelas Maret)**. Menghubungkan pengguna, operator admin, dan perangkat *edge AIoT* (`ESP32` + `NVIDIA Jetson`) dalam satu origin dengan arsitektur *Zero-Trust*.

## Tech Stack

| Lapisan | Teknologi |
|---|---|
| Runtime & Package Manager | **Bun** (`bun.lock`) |
| Framework & UI | **Next.js `16.5.0`** (App Router, `src/proxy.ts`), **React `19.3.1`**, **Tailwind CSS `v4`** |
| Validasi & Visualisasi | **Zod `v4`**, **Chart.js**, **Leaflet** (`ssr: false`) |
| Backend & Realtime | **Supabase** (PostgreSQL + RLS + Atomic RPC + Realtime Broadcast) |
| Hosting & Cron | **Vercel** (Auto-deploy `main` + cron harian `/api/v1/health`) |

---

## Arsitektur Sistem

```mermaid
flowchart LR
  subgraph Edge["Edge AIoT Unit"]
    ESP["ESP32 Controller"] <-->|"Serial / Aktuasi <= 8s"| JET["NVIDIA Jetson Orin Nano"]
  end

  subgraph App["Next.js 16.5 Single Origin (Vercel)"]
    UI["Route Groups: (landing), (user), /admin"]
    GUARD["src/proxy.ts Auth Guard"]
    API["/api/v1/* (Zod + HMAC + x-machine-key)"]
  end

  subgraph Cloud["Supabase Cloud"]
    AUTH["Supabase Auth (User & Admin)"]
    DB["PostgreSQL Zero-Trust RLS + 3 Atomic RPCs"]
    RT["Supabase Realtime Broadcast"]
  end

  JET -->|"HTTPS JSON + idempotency_key"| API
  UI --> GUARD --> AUTH
  UI -->|"Reads & Auth"| AUTH
  API -->|"SUPABASE_SERVICE_ROLE_KEY"| DB
  DB -->|"Event <= 2s"| RT -->|"Live Points / Status"| UI
```

---

## Sequence Diagram: Siklus Setor & Kredit Poin (`<= 10s`)

```mermaid
sequenceDiagram
  autonumber
  actor U as User App (/app/scan)
  participant J as NVIDIA Jetson + ESP32
  participant API as Next.js /api/v1/*
  participant DB as Supabase RPC + Realtime

  J->>API: Request QR Dinamis (M01.ts36.hmac8)
  API-->>J: Signed QR Payload
  U->>API: Scan QR / Input OTP -> Buka Sesi
  API->>DB: Validasi HMAC & Bind Session
  DB-->>U: Broadcast Status: ACTIVE
  loop Multi-item (Target siklus <= 8 detik/item)
    U->>J: Masukkan botol (PET / ALUMINUM / CUP)
    J->>API: POST deposit (x-machine-key + idempotency_key)
    API->>DB: RPC record_machine_deposit()
    DB-->>U: Realtime item + poin tercatat (< 2s)
  end
  alt USER_BUTTON / MACHINE_BUTTON / IDLE_TIMEOUT
    API->>DB: Finalisasi sesi & ledger poin
    DB-->>U: Receipt /app/transaction/[id] (Total <= 10s)
  end
```

---

## Alur Git, Pre-Push Gate, & Deployment

```mermaid
flowchart LR
  B["Branch feat/* | fix/* | docs/*"] --> C["Commit (SOP .agents/workflows/commit.md)"]
  C --> G["Pre-Push Gate: bun run typecheck && lint && build"]
  G -->|"0 Error"| PR["gh pr create --label ... --assignee @me"]
  PR -->|"Merge ke main"| V["Vercel Auto-Build & Deploy"]
  V --> H["Verify GET /api/v1/health (200 OK) + Daily Cron"]
```

---

## Quickstart Lokal

1. **Instal dependensi dengan Bun:**
   ```powershell
   bun install
   ```
2. **Salin variabel lingkungan:**
   ```powershell
   Copy-Item .env.example .env.local
   ```
   Isi `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`, `MACHINE_API_KEYS`, `QR_HMAC_SECRETS`, dan `CRON_SECRET`.
3. **Jalankan server development:**
   ```powershell
   bun run dev
   ```

## Skrip Bun

| Perintah | Fungsi |
|---|---|
| `bun run dev` | Menjalankan server development Next.js |
| `bun run typecheck` | Pemeriksaan tipe TypeScript (`tsc --noEmit`) |
| `bun run lint` | Pemeriksaan ESLint |
| `bun run build` | Build produksi Next.js (wajib lolos sebelum push/PR) |
| `bun run start` | Menjalankan hasil build produksi |

---

## Dokumentasi & Referensi

- **Arsitektur & Kebutuhan Sistem:** [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) · [docs/prd.md](./docs/prd.md) · [docs/BRD-SIRKULA.md](./docs/BRD-SIRKULA.md) · [docs/WorkSheet-SirkuLarp.md](./docs/WorkSheet-SirkuLarp.md)
- **SOP & Guardrails Agent:** [`.agents/plans/`](./.agents/plans/README.md) · [`.agents/rules/`](./.agents/rules/01-sirkula-domain-yagni.md) · [`.agents/workflows/`](./.agents/workflows/push-and-pr.md) · [`.agents/executions/`](./.agents/executions/README.md)
- **Rilis & Lisensi:** [CHANGELOG.md](./CHANGELOG.md) · [RELEASE_NOTES.md](./RELEASE_NOTES.md) · [LICENSE](./LICENSE)
