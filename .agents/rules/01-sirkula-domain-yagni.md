# Rule 01: SIRKULA Domain & Strict YAGNI Guardrails

## 1. Kategori Material Kanonik (V1)
- Hanya 4 nilai kanonik yang diizinkan: `'PET' | 'ALUMINUM' | 'CUP' | 'UNKNOWN'` (`Ditolak`).
- Setiap `UNKNOWN` wajib dicatat dengan poin `0` (tidak masuk ke keranjang kredit poin).

## 2. Strict YAGNI — Dilarang untuk V1
Jangan tambahkan fitur di luar scope V1 tanpa pembaruan resmi pada `docs/BRD-SIRKULA.md` dan `docs/prd.md`:
- Deposit anonim tanpa sesi/autentikasi user (atau OTP mesin).
- Role login terpisah untuk petugas kebersihan/kolektor (V1 cukup `USER` dan `ADMIN`).
- Sensor level bin fisik atau perintah motor langsung dari cloud ke ESP32.
- Jalur return fisik / penolakan mekanik lanjutan di luar mekanisme `UNKNOWN` saat ini.
- Klaim konversi karbon/energi (`CO2e` atau `kWh`) yang belum tervalidasi metodologinya di BRD.

## 3. Target SLA & Integritas Data V1
- **Siklus per-item mesin:** `≤ 8 detik` (scan AI + deteksi + aktuasi).
- **Kredit poin end-to-end:** `≤ 10 detik` (`< 2 detik` untuk event Supabase Realtime).
- **Unik ID transaksi:** `100%` mengikuti pola `SRK-YYYYMMDD-MXX-SEQ`.
- **Akurasi batch pengumpulan:** deviasi `physical_weight_g` (*Admin-Only*) vs estimasi sistem `≤ 5%`; deviasi `> 5%` wajib memicu anomaly flag.

