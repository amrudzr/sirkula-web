# Rule 03: Git, SOP Workflows, & Release Hygiene

## 1. Auto-Enforcement SOP Workflows (Wajib)
Agent **WAJIB** membaca dan menjalankan langkah SOP terkait sebelum mengeksekusi aksi Git/Deploy:
- Sebelum **commit** → ikuti `.agents/workflows/commit.md`.
- Sebelum **push atau membuat PR** → ikuti `.agents/workflows/push-and-pr.md` (wajib pre-push gate + `--label` + `--assignee`).
- Sebelum **rilis / deployment produksi** → ikuti `.agents/workflows/release-deploy.md`.

## 2. Branching & Conventional Commits
- `main`: branch stabil / auto-deploy Vercel (hindari commit fitur besar langsung ke `main`).
- Branch kerja: `feat/<topik>`, `fix/<topik>`, `docs/<topik>`, `chore/<topik>`.
- Format commit: `<type>(<scope>): <ringkasan>` (`feat`, `fix`, `docs`, `chore`, `refactor`, `test`).

## 3. Pre-Push Gate Lokal (Pengganti CI)
- Tanpa GitHub Actions CI, setiap push/PR wajib lolos gate lokal dengan **0 error**:
  1. `bun run typecheck`
  2. `bun run lint`
  3. `bun run build`
- Pastikan `.env.local`, API keys, dan file sementara tidak ikut ter-stage.

## 4. Sinkronisasi Changelog
- Catat setiap perubahan perilaku user, API, atau dokumentasi rilis di `CHANGELOG.md` pada bagian `[Unreleased]`.

