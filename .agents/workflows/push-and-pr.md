# SOP Workflow: Push & Pull Request

Jalankan langkah berikut sebelum melakukan `git push` atau membuat Pull Request ke `main`:

1. **Pastikan branch & sinkronisasi remote**
   - Bekerja di branch kerja (`feat/*`, `fix/*`, `docs/*`, `chore/*`), bukan langsung di `main`.
   - Sinkronkan terhadap remote terbaru:
     ```powershell
     git fetch origin
     git rebase origin/main
     ```

2. **Pre-Push Gate Wajib (Pengganti CI)**
   Seluruh perintah berikut wajib lolos **0 error**:
   ```powershell
   bun run typecheck
   bun run lint
   bun run build
   ```

3. **Push branch ke origin**
   ```powershell
   git push -u origin <nama-branch>
   ```

4. **Buat PR dengan `--label` dan `--assignee` wajib**
   Gunakan template `.github/PULL_REQUEST_TEMPLATE.md` melalui GitHub CLI:
   ```powershell
   gh pr create `
     --base main `
     --title "<type>(<scope>): <ringkasan>" `
     --body-file .github/PULL_REQUEST_TEMPLATE.md `
     --label "<label>" `
     --assignee "@me"
   ```
   - **Pemetaan label standar:** `feat` → `enhancement`, `fix` → `bug`, `docs` → `documentation`, `chore`/`refactor` → `chore`.
   - **Assignee:** `@me` atau username GitHub anggota tim terkait.
   - Jika label belum tersedia di repositori, cek `gh label list` atau buat sekali dengan `gh label create "<label>"`.

