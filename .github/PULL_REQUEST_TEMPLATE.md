## Ringkasan Perubahan
<!-- Jelaskan singkat apa yang diubah dan alasannya -->

## Tipe Perubahan
- [ ] `feat` (fitur baru sesuai scope V1)
- [ ] `fix` (perbaikan bug)
- [ ] `docs` (dokumentasi / `.agents/`)
- [ ] `chore` / `refactor`

## Metadata PR (Wajib Diisi saat `gh pr create` / UI GitHub)
- **Label:** `enhancement` | `bug` | `documentation` | `chore`
- **Assignee:** `@me` (atau username kontributor terkait)
- **Referensi Target:** `BR-xx` / `ACC-xx` / `TKT` *(opsional jika ada)*

## Checklist Pre-Push Lokal (Pengganti CI)
- [ ] Sudah sync/rebase dengan `origin/main`
- [ ] Lolos `bun run typecheck` (0 error)
- [ ] Lolos `bun run lint` (0 error)
- [ ] Lolos `bun run build` (0 error)
- [ ] Tidak ada `.env.local` / secret atau pelanggaran aturan YAGNI V1
- [ ] `CHANGELOG.md` (`[Unreleased]`) sudah diperbarui bila relevan

