# SOP Workflow: Release & Vercel Deploy

Jalankan langkah berikut saat mempromosikan perubahan ke rilis bertag (`vX.Y.Z`) di `main`:

1. **Pastikan branch `main` bersih & lolos gate penuh**
   ```powershell
   git pull --rebase origin main
   bun run typecheck
   bun run lint
   bun run build
   ```

2. **Update Versi & Dokumentasi Rilis**
   - Naikkan `version` di `package.json` sesuai *Semantic Versioning* (`MAJOR.MINOR.PATCH`).
   - Pindahkan catatan dari `[Unreleased]` di `CHANGELOG.md` ke heading versi baru `[X.Y.Z] - YYYY-MM-DD`.
   - Perbarui `RELEASE_NOTES.md` (highlights, status TKT, catatan migrasi/env Vercel, dan blocker tim jika ada).

3. **Commit Rilis, Tag, & Push**
   ```powershell
   git add package.json CHANGELOG.md RELEASE_NOTES.md
   git commit -m "chore(release): vX.Y.Z"
   git tag -a vX.Y.Z -m "Release vX.Y.Z"
   git push origin main --follow-tags
   ```

4. **Verifikasi Auto-Deploy Vercel**
   - Pantau status deployment Vercel hingga **Ready**.
   - Verifikasi health endpoint produksi:
     ```powershell
     Invoke-RestMethod -Uri "https://<domain-produksi>/api/v1/health"
     ```
     Pastikan mengembalikan status `200 OK` (lalu periksa log eksekusi di `.agents/executions/`).

