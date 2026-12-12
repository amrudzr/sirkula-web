# SOP Workflow: Commit

Jalankan langkah berikut setiap kali akan melakukan `git commit`:

1. **Audit perubahan lokal**
   ```powershell
   git status --short
   git diff --stat
   ```
   Pastikan tidak ada `.env.local`, secret (`SUPABASE_SERVICE_ROLE_KEY`, `MACHINE_API_KEYS`, `QR_HMAC_SECRETS`), `package-lock.json`, atau file sampah ikut ter-stage.

2. **Verifikasi cepat dengan `bun`**
   ```powershell
   bun run typecheck
   bun run lint
   ```

3. **Sinkronkan `CHANGELOG.md`** *(jika mengubah fitur, API, bugfix penting, atau dokumentasi)*
   Tambahkan ringkasan singkat di bagian `## [Unreleased]`.

4. **Stage & Commit (Conventional Commits)**
   ```powershell
   git add <file-spesifik>
   git commit -m "<type>(<scope>): <ringkasan-singkat>"
   ```
   Tipe valid: `feat`, `fix`, `docs`, `chore`, `refactor`, `test`.

