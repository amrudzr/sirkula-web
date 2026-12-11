# Product Requirements Document (PRD) — SIRKULA V1

**Nama Produk:** **SIRKULA** — *Smart Reverse Vending Machine (RVM) Berbasis AIoT & Ekosistem Web Sirkular*  
**Status Dokumen:** Terkunci untuk Eksekusi Pengembangan V1 (Repo Baru Next.js + Supabase + Vercel)  
**Dokumen Acuan:** [BRD-SIRKULA.md](BRD-SIRKULA.md), [WorkSheet-SirkuLarp.md](WorkSheet-SirkuLarp.md), dan [ARCHITECTURE.md](ARCHITECTURE.md)  
**Tim / Ketua / Mentor:** **SirkuLarp** / Nanang Maulana Yoeseph, S.Si., M.Cs. (`NIDN 0014078105`) / Miftachur 'Ben' Robani  
**Prinsip Produk:** Ketat sesuai bukti lapangan (*no improvisation*), **YAGNI** untuk Prototipe V1 (`TKT 4`) + pilot `4` minggu, serta menandai parameter operasional/bisnis yang belum dikunci di sumber sebagai `TBD`.

---

## 1. Visi Produk & Ringkasan Eksekutif

### 1.1 Pernyataan Masalah & Bukti Lapangan
Berdasarkan observasi langsung tim SirkuLarp di Universitas Sebelas Maret (UNS) sebagai miniatur Kota Surakarta (`BRD-SIRKULA.md` Bagian 2 & `WorkSheet-SirkuLarp.md` Lembar 1):
- **Observasi `50` titik tong sampah (`21–27 Nov 2026`):** Rata-rata terdapat `38` botol/kaleng per tong per hari (`≈1.900` kemasan/hari; `≈45.600` kemasan/bulan untuk `24` hari kuliah), dengan jam puncak setiap hari kuliah pukul `11.30–13.00` dan setelah kegiatan kampus. Sebanyak `41` dari `50` tong (`82%`) tercampur sampah lain, `0` dari `50` tong (`0%`) memiliki pemilahan atau pencatatan, dan `75%` kemasan masih berisi sisa cairan.
- **Survei `120` mahasiswa UNS (`24–26 Nov 2026`):** Sebanyak `68%` (`82` orang) pernah membawa kemasan pulang ke kos karena tidak tahu tempat membuang yang jelas, `81%` (`97` orang) tidak tahu ke mana sampah kemasan di kampus disalurkan, dan `75%` (`90` orang) bersedia memilah apabila tersedia pencatatan dan insentif.
- **Konteks Nasional:** Pengelolaan sampah nasional baru mencapai `39%` (Kompas.com, `10 Maret 2025`) dengan `40,34%` sampah tidak terkelola (SIPSN `2024`).

### 1.2 Solusi Produk V1
**SIRKULA V1** menyatukan mesin RVM AIoT 4-jalur (`NVIDIA Jetson` + `ESP32 DevKit V1`), **Web App Pengguna** (`/app/*`), **Landing Page** (`/`), dan **Admin Dashboard** (`/admin/*`) dalam **1 aplikasi Next.js App Router** di Vercel dengan **Supabase** (`PostgreSQL`, `Auth`, `RLS`, `Realtime`).

Pengguna memindai **QR Dinamis** pada layar mesin (`TFT LCD ILI9341`) untuk membuka pintu masuk (`MG996R`), menyetor beberapa kemasan secara beruntun dalam satu sesi (*multi-item*), menerima validasi berlapis (`AI Vision C270` + `Load Cell HX711` + sensor induktif `LJ12A3-4-Z/BX`) dalam `≤ 8 detik`, mendapatkan poin otomatis secara *real-time* (`≤ 10 detik`), lalu menekan tombol **"Selesai"** ketika selesai menyetor. Seluruh transaksi tercatat `100%` dengan ID unik (`SRK-YYYYMMDD-MXX-SEQ`) dan teragregasi ke *batch* material hingga penyaluran di Admin Dashboard.

---

## 2. Persona Pengguna & Jobs-to-Be-Done (JTBD)

| Persona | Peran & Konteks | Jobs-to-Be-Done (JTBD) | Kanal Interaksi V1 |
|---|---|---|---|
| **Pengguna (`USER`)** — Mahasiswa, Civitas UNS, & Warga | Penyetor kemasan minuman harian terutama pada jam istirahat `11.30–13.00`. | *"Saat selesai minum di kampus, saya ingin menyetor beberapa botol/kaleng sekaligus dengan cepat tanpa antre, melihat poin masuk langsung dalam `≤ 10 detik`, dan menukar reward nyata agar saya tidak membawa kemasan pulang ke kos."* | Mesin SIRKULA (`ILI9341` & `BTN-1`) + **Web App PWA (`/app/*`)** |
| **Admin / Operator (`ADMIN`)** — Pengelola Sistem & Kampus | Mengatur aturan ekonomi sirkular, memantau unit RVM, mengaudit transaksi, dan mencatat penyaluran *batch*. | *"Saat mengelola operasional, saya ingin 100% kemasan tercatat ber-ID unik, tarif poin dan katalog reward mudah diubah dari panel admin, serta penyusutan/selisih berat fisik batch `> 5%` langsung tertangkap sebagai anomali."* | **Admin Dashboard (`/admin/*`)** |
| **Petugas Kebersihan (`6` petugas sampel UNS)** | Mengosongkan `4× wadah 20L` saat penuh dan menimbang fisik sebelum disalurkan. | *"Saat wadah mesin penuh, saya ingin mengosongkan kantong terpilah, menimbangnya dengan timbangan fisik, dan melaporkan angka beratnya ke Admin tanpa perlu repot login aplikasi baru."* | Operasional fisik → lapor angka timbangan fisik ke **Admin** (*Admin-Only Input* per `ADR-0003`) |
| **Calon Mitra Pengolah / Produsen** | Pihak hilir penerima *batch* material terpilah (`Botol PET`, `Kaleng Aluminium`, `Plastik Cup`). *(Status pilot: belum terkonfirmasi per Lembar 3 A#6).* | *"Saat menerima pasokan kemasan, saya membutuhkan batch material yang bersih (bebas cairan/sampah basah) dan terdata per jenis beserta beratnya."* | Tercatat sebagai `destination_partner` pada modul **Pengumpulan & Batch** |

---

## 3. Tujuan Produk, North Star Metric, & Funnel Telemetri

### 3.1 North Star Metric (NSM)
- **NSM:** **Jumlah Kemasan Valid Terpilah & Terlacak ID Unik per Minggu** (Baseline `0`; target skala penuh 50 titik UNS = `≈45.600` kemasan/bulan).

### 3.2 Target Kinerja Bisnis & Teknis (`BRD-SIRKULA.md` Bagian 3)

| Jenis | Indikator Keberhasilan | Baseline | Target V1 | Metode Pembuktian |
|---|---|---|---|---|
| **Bisnis** | Kemasan terpilah benar per jenis & tercatat ID unik | `0%` (`82%` tong tercampur) | `≥ 90%` terpilah benar & `100%` tercatat | Uji `100` kemasan campuran vs log Admin Dashboard |
| **Bisnis** | Mahasiswa membawa kemasan ke kos / tempat tak jelas | `68%` (`82/120` responden) | `≤ 30%` setelah pilot `4` minggu | Survei ulang `120` responden + metrik transaksi Web App |
| **Teknis** | Akurasi klasifikasi 3 kategori (`PET`, `ALUMINUM`, `CUP`) | `18%` | `≥ 90%` | Uji `100` kemasan campuran (`≥ 25`/jenis + objek asing), *confusion matrix* |
| **Teknis** | Transaksi tercatat dengan ID unik (`SRK-YYYYMMDD-MXX-SEQ`) | `0%` | `100%` | Audit `50` transaksi uji di Admin Dashboard |
| **Teknis** | Waktu proses per kemasan (setor sampai gate selesai) | `±15` detik | `≤ 8` detik | Timestamp log `ESP32` & `NVIDIA Jetson` pada `30` percobaan |
| **Teknis** | Waktu poin masuk ke Web App setelah setor | — | `≤ 10` detik (`100%` sesuai log mesin) | Uji `20` pengguna × `10` setoran (target push `< 2` detik) |
| **Teknis** | Selisih berat log mesin vs timbangan fisik *batch* | — | `≤ 5%` | Audit `50` transaksi uji saat penutupan *batch* |

### 3.3 Funnel Telemetri Produk
Sistem mencatat peristiwa berikut secara terstruktur di database untuk evaluasi pilot `4` minggu:
1. **QR Claim Rate:** `Session Claimed` dari token QR dinamis (`POST /api/v1/sessions/claim`).
2. **Item Inspection & Purity Rate:** Rasio `ACCEPTED` (`PET` + `ALUMINUM` + `CUP`) vs `REJECTED` (cairan berlebih / benda asing).
3. **Realtime SLA Compliance:** Selisih waktu `point_ledger.created_at - transactions.machine_timestamp ≤ 10 detik` dan `cycle_duration_ms ≤ 8000`.
4. **Session Completion Mode:** Rasio penutupan sesi via `USER_BUTTON` (Web App), `MACHINE_BUTTON` (`BTN-1`), vs `IDLE_TIMEOUT` (`120s`).
5. **Reward Redemption Rate:** Persentase pengguna aktif yang menukarkan poin dengan katalog hadiah (`75%` motivasi insentif).

---

## 4. Ruang Lingkup Produk V1 (MoSCoW & YAGNI)

| Prioritas | Fitur & Cakupan | Dasar Keputusan |
|---|---|---|
| **Must Have (`P0` — Wajib Demo Day)** | 1. **Wajib Scan QR Dinamis & Gate Lock:** Mesin menghasilkan QR dinamis HMAC lokal di `ILI9341`; user scan di Web App untuk membuka pintu `MG996R`.<br>2. **Sesi Multi-Item + Tombol "Selesai" Dua Arah:** User setor beberapa kemasan dalam 1 sesi, lalu tekan **"Selesai"** di Web App atau `BTN-1` fisik.<br>3. **Pemilahan 4 Jalur & Live 5-Stage Progress:** Klasifikasi `PET`, `ALUMINUM`, `CUP`, dan `UNKNOWN` (`Ditolak`) dalam `≤ 8 detik`, tampil real-time di `/app/session/[id]`.<br>4. **Kredit Poin Realtime & ID Unik:** Kredit atomik ke `point_ledger` (`≤ 10 detik`), kode `SRK-YYYYMMDD-MXX-SEQ` (`100%` tercatat via SQLite offline queue + `Idempotency-Key`).<br>5. **Admin Panel Konfigurasi Dinamis:** CRUD aturan poin (`points_per_unit`, `est_market_price_per_kg`, rentang berat) & katalog `rewards`.<br>6. **Admin Audit, Batch (`≤ 5%`), & Anomali:** Tabel audit transaksi + **Ekspor CSV (`TKT 3b/4`)**, siklus batch (`OPEN`→`SEALED`→`IN_TRANSIT`→`DELIVERED`) + input `physical_weight_g`, serta log resolusi anomali (`PENDING`→`INVESTIGATING`→`RESOLVED`). | Memenuhi seluruh syarat kelulusan `BRD-SIRKULA.md` Bagian 9 dan memulihkan *gap* antara prototipe awal (`Sirkula`/`duitin-sampah-hackathon`) dan BRD. |
| **Should Have (`P1` — Pilot 4 Minggu)** | 1. **Penukaran Reward End-to-End:** Klaim voucher kode unik `SRK-RWD-...` di `/app/reward`, riwayat di `/app/reward/riwayat`, dan verifikasi/penyelesaian status oleh Admin.<br>2. **Safety Idle Timeout (`120s`):** Penutupan sesi otomatis bila pengguna meninggalkan mesin tanpa menekan "Selesai". | Menjaga keandalan insentif dan kelancaran antrean jam puncak `11.30–13.00`. |
| **Could Have (`P2` — Pasca Demo)** | 1. **Peringatan Lunak Kapasitas Wadah `≥ 60%`:** Antrean prioritas pengosongan berbasis akumulasi jumlah unit/berat di *batch* aktif. | Sudah tersedia di `/admin/pengumpulan` tanpa membutuhkan sensor level fisik. |
| **Won't Have (`Out-of-Scope V1`)** | 1. Setor kemasan tanpa scan QR (*anonymous deposit* ditolak di gate masuk).<br>2. Akun login terpisah untuk `6` petugas kebersihan.<br>3. Jalur pengembalian fisik untuk kemasan ditolak (kemasan ditolak masuk ke wadah ke-4 `Ditolak`).<br>4. Sensor level ultrasonik fisik pada 4 wadah.<br>5. Klaim metrik karbon/energi (`kg CO2e`, `kWh`, `liter minyak`) yang belum tervalidasi. | Mematuhi prinsip **YAGNI** (`BRD` Bagian 4.2), keputusan user, dan prinsip *sensor-real* `duitin-sampah-hackathon`. |

---

## 5. Kebutuhan Fungsional Detail per Modul

### Epic 1 — Landing Page Publik (`/`)
- **Sumber Migrasi:** `apps/landing/src/pages/LandingPage.tsx`.
- **Kebutuhan Fungsional:**
  1. Menampilkan ringkasan masalah, solusi ekosistem SIRKULA, 5 langkah cara kerja, arsitektur AIoT, **3 kategori material bernilai (`Botol PET`, `Kaleng Aluminium`, `Plastik Cup`)** (*memperbaiki klaim `"2 Material"` pada prototipe awal*), keterlacakan *batch*, dan FAQ.
  2. Menampilkan peta radar lokasi RVM (`LandingMap`) dari data mesin publik (`GET /api/v1/machines`).
  3. Menyediakan tombol navigasi langsung ke **Web App Pengguna (`/app` / `/login`)** dan **Admin Dashboard (`/admin`)** dalam satu origin.

### Epic 2 — Autentikasi, Beranda, Profil, & Dampak Pengguna (`/login`, `/register`, `/app`, `/app/profil`, `/app/impact`, `/app/bantuan`)
- **Sumber Migrasi:** `apps/user/src/pages/{Login,Register,Home,Profile,Impact,Help}Page.tsx`.
- **Kebutuhan Fungsional:**
  1. **Registrasi & Login:** Pengguna mendaftar dengan `nama lengkap`, `email`, `nomor WhatsApp`, dan `password` (`POST /api/v1/auth/register`) atau masuk via Supabase Auth (`HttpOnly` cookie session).
  2. **Beranda (`/app`):** Menampilkan saldo poin aktif, pintasan cepat **Pindai QR Setor**, lokasi mesin terdekat, dan `3–5` transaksi terbaru dari `GET /api/v1/users/me/summary`.
  3. **Dampak Terukur (`/app/impact`):** Menampilkan metrik fisik nyata pengguna (`totalWeightKg`, `totalPetCount`, `totalAluCount`, `totalCupCount`) tanpa estimasi emisi karbon semu yang belum tersertifikasi.
  4. **Profil & Bantuan (`/app/profil`, `/app/bantuan`):** Edit `fullName` / `phone` (`PATCH /api/v1/users/me`), tombol ganti tema *Light/Dark* secara reaktif (tanpa `window.location.reload()`), logout, serta panduan kategori yang diterima (`PET`, `ALUMINUM`, `CUP` kosong/bersih).

### Epic 3 — Penemuan Mesin, Scan QR Dinamis, & Sesi Setor Multi-Item (`/app/lokasi`, `/app/setor`, `/app/scan`, `/app/session/[id]`)
- **Sumber Migrasi:** `apps/user/src/pages/{Location,Setor,Scan,Session}Page.tsx`.
- **Kebutuhan Fungsional:**
  1. **Lokasi & Kapasitas Mesin (`/app/lokasi`):** Peta Leaflet (`UserLocatorMap`) dan daftar unit RVM dari `GET /api/v1/machines` menampilkan status (`online`, `warning`, `offline`, `maintenance`), alamat/zona, jam operasional, kapasitas 3 wadah bernilai (`PET`, `ALUMINUM`, `CUP`), serta tombol hitung rute jalan kaki.
  2. **Panduan & Pemindaian QR Dinamis (`/app/setor`, `/app/scan`):**
     - Kamera pemindai membaca token QR dinamis `M01.<ts36>.<hmac8>` yang tampil di `TFT LCD ILI9341` mesin, disertai input manual *fallback* apabila kamera bermasalah.
     - Memanggil `POST /api/v1/sessions/claim`: Backend memverifikasi signature HMAC, masa berlaku token, status *single-use* `qr_nonce`, dan mengunci mesin (`status = 'ACTIVE'`). Jika mesin sedang dipakai user lain, kembalikan pesan jelas dari error `409 Conflict`.
  3. **Sesi Setor Multi-Item Live (`/app/session/[id]`):**
     - Menggantikan simulasi `setTimeout` satu item dengan integrasi *real-time* ke Supabase Realtime.
     - Menampilkan daftar item yang sudah disetor pada sesi aktif + progres **5-Stage Live Step** per kemasan melalui Broadcast `session:{session_id}` (`WAITING_INSERT` → `OBJECT_DETECTED` → `AI_INSPECTING` → `WEIGHT_MEASURING` → `VALIDATING` → `SORTING_ACTUATING`) beserta prediksi material, skor CV, dan berat sensor `HX711`.
     - Memperbarui saldo poin sesi dalam `≤ 10 detik` setelah tiap kemasan selesai dipilah (Realtime `point_ledger` + *fallback polling* `GET /api/v1/sessions/[id]`).
     - Menyediakan tombol **"Selesai"** (`POST /api/v1/sessions/[id]/complete` dengan `closed_reason = 'USER_BUTTON'`) yang langsung mengirim sinyal ke mesin untuk menutup gate `MG996R`, dan secara otomatis berpindah ke ringkasan sesi jika pengguna menekan `BTN-1` di mesin (`MACHINE_BUTTON`) atau melewati batas diam `120 detik` (`IDLE_TIMEOUT`).

### Epic 4 — Perilaku Mesin AIoT & Antarmuka Fisik (`NVIDIA Jetson` + `ESP32` + `ILI9341` + `4× PBS-33B`)
- **Kebutuhan Fungsional Hardware-to-Backend:**
  1. **Wajib Scan QR Sebelum Setor:** Selama sesi tidak berstatus `ACTIVE`, pintu masuk `MG996R` tetap terkunci. Begitu Supabase Realtime mendorong status `ACTIVE` (`< 500 ms`), `Jetson` memerintahkan `ESP32` membuka pintu `MG996R`.
  2. **Pemeriksaan Berlapis (`≤ 8 detik`):** Untuk tiap kemasan yang masuk:
     - `Webcam C270` + `LED Bar 5V` + stiker kalibrasi `A3+` di `Jetson` mengklasifikasikan `PET`, `ALUMINUM`, `CUP`, atau `UNKNOWN`.
     - `Load Cell 5 kg + HX711` mengukur berat (`weight_grams`) dan membandingkan terhadap rentang `min_weight_g`–`max_weight_g` (menolak kemasan berisi cairan/objek berat tak wajar).
     - `LJ12A3-4-Z/BX` memvalidasi kandungan logam khusus kaleng aluminium.
     - `DS3218` mengarahkan diverter ke 1 dari 4 wadah `20L` (`Botol PET`, `Kaleng Aluminium`, `Plastik Cup`, `Ditolak`) dan `Buzzer 5V` memberi umpan balik audio.
  3. **5 Tampilan Layar `TFT LCD ILI9341` (`240×320`):**
     - `IDLE_QR_READY` (tampil QR dinamis baru tiap `120s`) → `SESSION_ACTIVE` (nama user + item & poin sesi) → `INSPECTING` → `RESULT` (diterima `+X poin` / alasan penolakan) → `SUMMARY` (`3 detik` saat gate ditutup sebelum kembali ke `IDLE_QR_READY`).
  4. **Pemetaan `4× Push Button PBS-33B`:**
     - `BTN-1 (Hijau)`: **Selesai** (tutup sesi `MACHINE_BUTTON` & tutup pintu `MG996R`).
     - `BTN-2 (Biru)`: **Refresh QR** (rotasi QR dinamis baru di mode `IDLE`).
     - `BTN-3 (Kuning, tahan 3s)`: **Kalibrasi Lab** (baca berat `HX711` & status `LJ12A3` di layar untuk uji TKT tanpa kredit poin).
     - `BTN-4 (Merah)`: **Reset Gate** (kembalikan posisi servo `MG996R` & `DS3218` ke netral).
  5. **Ketahanan Offline:** `Jetson` menyimpan payload transaksi ke **SQLite lokal** sebelum melakukan `POST /api/v1/machines/transactions` (header `X-Machine-Code`, `X-Machine-Key`, `Idempotency-Key`), serta mengirim telemetri `POST /api/v1/machines/heartbeat` (`tempC`, `wifiRssi`, `cvModel`, `uptimePct`).

### Epic 5 — Riwayat Transaksi, Audit 5-Tahap, & Reward (`/app/riwayat`, `/app/transaksi/[id]`, `/app/reward`, `/app/reward/riwayat`)
- **Sumber Migrasi:** `apps/user/src/pages/{History,TransactionDetail,Reward,RewardHistory}Page.tsx`.
- **Kebutuhan Fungsional:**
  1. **Riwayat & Bukti Transaksi (`/app/riwayat`, `/app/transaksi/[id]`):** Daftar seluruh setoran pengguna beserta filter status/material. Halaman detail menampilkan ID unik `SRK-...`, berat, skor CV, `modelVersion`, `idempotencyKey`, dan status **5 tahap verifikasi** (`qrAuthorized`, `aiInspected`, `weightValidated`, `actuatorConfirmed`, `ledgerRecorded`).
  2. **Katalog & Penukaran Reward (`/app/reward`, `/app/reward/riwayat`):** Menampilkan daftar hadiah aktif dari `GET /api/v1/rewards`. Klik **Tukarkan** memanggil `POST /api/v1/redemptions` (RPC `redeem_reward` dengan `SELECT ... FOR UPDATE`), mengurangi stok & saldo secara atomik, dan menampilkan kode voucher unik `SRK-RWD-...` yang tersimpan di `/app/reward/riwayat`.

### Epic 6 — Admin Dashboard & Operasional Ekonomi Sirkular (`/admin/*`)
- **Sumber Migrasi:** `apps/admin/src/pages/*` (yang telah mengadopsi antarmuka `amrudzr/duitin-sampah-hackathon`).
- **Kebutuhan Fungsional per Halaman:**
  1. **Login Admin (`/admin`):** Autentikasi Supabase Auth dengan penjagaan `middleware.ts` khusus role `ADMIN` (`403` jika `USER` mencoba masuk).
  2. **Ringkasan Operasional (`/admin/dashboard`):** KPI utama (total unit & kg `PET`, `ALUMINUM`, `CUP`, total poin terbit, mesin aktif, *clean recycling rate*), grafik tren 14 hari (`unit`/`kg`) & komposisi material (`DashboardCharts`), status node RVM, dan transaksi terbaru (`GET /api/v1/admin/dashboard`).
  3. **Monitoring Mesin (`/admin/mesin`):** Tab **Peta Topologi Leaflet** (`AdminNetworkMap`) dan **Kartu Unit** dengan telemetri `NVIDIA Jetson + ESP32 DevKit V1 + C270 + HX711 + LJ12A3` (`tempC`, `wifiRssi`, `uptimePct`, `cvModel`), kapasitas wadah `PET`, `ALUMINUM`, dan `CUP`, kontrol ubah status (`online`/`maintenance`/`offline`), serta reset counter wadah pasca-pengosongan (`PATCH /api/v1/admin/machines/[id]`).
  4. **Audit Transaksi (`/admin/transaksi`):** Pencarian/filter berdasarkan ID unik `SRK-...`, material (`PET`/`ALUMINUM`/`CUP`/`UNKNOWN`), atau status; *slide-over* 5 tahap verifikasi; serta tombol **Ekspor CSV** (`GET /api/v1/admin/transactions/export`) untuk dokumentasi audit `TKT 3b` & `TKT 4`.
  5. **Analitik Material (`/admin/analitik`):** Grafik akumulasi material `PET`, `ALUMINUM`, dan `CUP` (*unit* vs *kg*) serta rincian penolakan multi-modal secara **sensor-real** (tanpa angka klaim karbon yang belum tervalidasi di BRD).
  6. **Manajemen Reward & Valuasi (`/admin/reward`):**
     - Pengaturan dinamis `points_per_unit`, `est_market_price_per_kg`, rentang berat (`min_weight_g`–`max_weight_g`), dan toggle aktif/nonaktif untuk tiap kategori (`PET`, `ALUMINUM`, `CUP`, `UNKNOWN`) melalui `GET/PUT /api/v1/admin/point-rules` & `PATCH /api/v1/admin/point-rules/[id]` *(memperbaiki bug lookup `RULE-PET`/`RULE-ALU` dan pemisah ribuan `id-ID`)*.
     - Kalkulator simulasi margin operasional secara langsung di browser.
     - CRUD katalog `rewards` (`GET/POST /api/v1/admin/rewards`, `PATCH /api/v1/admin/rewards/[id]`) dan pembaruan status klaim voucher pengguna (`PATCH /api/v1/admin/redemptions/[id]`).
  7. **Pengumpulan, Batch, & Verifikasi Berat `≤ 5%` (`/admin/pengumpulan`):**
     - Menampilkan antrean wadah prioritas penuh (`≥ 60%` kapasitas) dan total berat siap angkut per material (`PET`, `ALUMINUM`, `CUP`).
     - Pembuatan tiket penyaluran (`POST /api/v1/admin/batches`) dan modal **Tutup & Verifikasi Batch** (`PATCH /api/v1/admin/batches/[id]`) bagi Admin untuk menginput **`physical_weight_g`** hasil timbangan fisik petugas kebersihan, memilih mitra penerima, dan memindahkan status `OPEN → SEALED → IN_TRANSIT → DELIVERED`.
     - Sistem otomatis menghitung `weight_diff_pct` dan menandai `is_anomaly = true` + membuat insiden `WEIGHT_DEVIATION` apabila selisih `> 5%`.
  8. **Deteksi Anomali & Anti-Fraud (`/admin/anomali`):** Menampilkan seluruh insiden otomatis (siklus `> 8s`, kontaminasi sensor, `WEIGHT_DEVIATION > 5%`) dari `GET /api/v1/admin/anomalies`, dengan aksi perubahan status terstandarisasi **`PENDING` → `INVESTIGATING` → `RESOLVED`** plus catatan resolusi (`PATCH /api/v1/admin/anomalies/[id]`).

---

## 6. Kebutuhan Non-Fungsional (NFR)

1. **Kinerja & Latensi:**
   - Siklus pemilahan di mesin `≤ 8 detik` (`cycle_duration_ms ≤ 8000`).
   - Kredit poin & status sesi tampil di Web App `≤ 10 detik` setelah setor (target arsitektur Realtime `< 2 detik`).
   - Eksekusi seluruh API Route Handler Next.js `< 500 ms` menggunakan `supabase-js` HTTP Data API / PgBouncer (`port 6543`) agar aman dari *timeout* `10 detik` Vercel Hobby dan *connection exhaustion*.
2. **Keandalan & Ketersediaan:**
   - `100%` transaksi tercatat meski Wi-Fi kampus terputus sementara melalui SQLite lokal di `Jetson` + `Idempotency-Key` unik.
   - Proteksi *auto-pause* 7 hari Supabase Cloud Free Tier melalui endpoint `GET /api/v1/health` (Vercel Cron) + heartbeat `Jetson`.
3. **Keamanan & Integritas Data:**
   - **Zero-Trust RLS:** Klien browser (`anon`/`authenticated`) tidak pernah diizinkan menulis langsung ke tabel transaksi, *ledger*, aturan poin, *batch*, atau *reward*. Seluruh mutasi melalui `/api/v1/**` (`SUPABASE_SERVICE_ROLE_KEY`) dan `3` Postgres RPC atomik (`record_machine_deposit`, `close_and_verify_batch`, `redeem_reward`).
   - Mesin hanya diterima apabila header `X-Machine-Code` + `X-Machine-Key` valid; token QR diverifikasi dengan secret HMAC mesin dan indeks parsial `idx_active_session_per_machine` mencegah 2 pengguna mengklaim mesin bersamaan (`409 Conflict`).
4. **Kompatibilitas UI & Aksesibilitas:**
   - Web App Pengguna dioptimalkan untuk layar mobile (*mobile-first PWA shell* `max-w-md`), Admin Dashboard responsif untuk desktop/tablet, mendukung mode Terang & Gelap (`.dark`), dan isolasi CSS per *Route Group* (`.theme-landing`, `.theme-user`, `.theme-admin`).
5. **Batasan Biaya & Kepatuhan Infrastruktur:**
   - V1 berjalan di **Vercel Hobby (`Rp 0`)** + **Supabase Free (`Rp 0`)** sesuai `ADR-0001` (menghemat pos VPS/Domain `Rp 270.000–413.500` dari RAB total `Rp 4.500.000`). Untuk deployment komersial pasca-hackathon, tim wajib meningkatkan ke paket Vercel Pro / VPS.

---

## 7. Rencana Rilis, Kriteria Penerimaan, & Item Terbuka (`TBD`)

### 7.1 Tahapan Eksekusi Menuju Demo Day (`TKT 2 → TKT 3b → TKT 4`)
1. **Fase Fondasi (Repo Baru + Database):** Inisialisasi project tunggal Next.js App Router di akun GitHub baru, migrasi SQL `10` tabel + RLS + `3` RPC atomik + seed `RVM-UNS-01` & rules `PET`/`ALUMINUM`/`CUP`.
2. **Fase Backend API & Simulator:** Implementasi seluruh `33` path `/api/v1/*` (`37` operasi HTTP), `src/middleware.ts`, dan `scripts/mock-jetson-sender.py` untuk uji otomatis sebelum perakitan fisik selesai.
3. **Fase Porting UI Terkonsolidasi:** Migrasi Landing, User PWA, dan Admin Dashboard dari `Roid-obi/Sirkula` ke Route Groups Next.js dengan isolasi CSS, `next/dynamic(..., { ssr: false })`, serta perbaikan bug dan gap `CUP` / `physical_weight_g`.
4. **Fase Integrasi AIoT & Audit TKT (`TKT 3b` & `TKT 4`):** Hubungkan `NVIDIA Jetson` + `ESP32` ke endpoint produksi, jalankan pengujian `100` kemasan campuran, `50` transaksi audit, `30` percobaan latensi, dan ekspor CSV sebagai bukti resmi `TKT 3b`/`TKT 4`.

### 7.2 Kriteria Penerimaan V1 (`ACC-01` s.d. `ACC-07` — `BRD` Bagian 9)
Produk V1 dinyatakan selesai apabila seluruh kriteria berikut lulus verifikasi:
- **`ACC-01` (Alur End-to-End Tanpa Workaround):** Scan QR dinamis → buka `MG996R` → deteksi berlapis → servo 4 jalur → poin tampil di Web App `≤ 10 detik` → tekan "Selesai" → ID unik tercatat di Admin Dashboard (`Web App` & `Admin Dashboard` online + video cadangan `2` menit).
- **`ACC-02` (Keandalan Beruntun):** `20` kemasan campuran berturut-turut terpilah tanpa intervensi manual.
- **`ACC-03` (Akurasi Klasifikasi):** Akurasi `≥ 90%` pada uji `100` kemasan campuran (`≥ 25` per jenis `PET`, `ALUMINUM`, `CUP` + objek asing/cairan), tercetak *confusion matrix*.
- **`ACC-04` (Ketertelusuran ID & Deviasi Batch):** `100%` transaksi memiliki ID unik `SRK-...` pada audit `50` transaksi uji dan deviasi berat log vs timbangan fisik *batch* `≤ 5%`.
- **`ACC-05` (Waktu Siklus Mesin):** Rata-rata & batas waktu proses per kemasan `≤ 8 detik` pada `30` percobaan.
- **`ACC-06` (SLA Kredit Poin):** Uji `20` pengguna × `10` setoran menunjukkan `100%` poin masuk `≤ 10 detik` sesuai log mesin.
- **`ACC-07` (Target Pilot `4` Minggu):** Penurunan mahasiswa membawa kemasan ke kos dari `68%` menjadi `≤ 30%` pada survei ulang `120` responden.

### 7.3 Daftar Item `TBD` (Menunggu Ketetapan Non-Teknis Tim)
1. **Tarif Poin & Katalog Reward Seed Awal:** Angka default awal untuk seed `material_point_rules` (`PET`, `ALUMINUM`, `CUP`) dan daftar hadiah resmi kampus yang akan diisi Admin saat peluncuran *(struktur CRUD dinamis sudah siap di V1)*.
2. **Konfirmasi Mitra Pengolah / Produsen Pilot (`Lembar 3 A#6`):** Penetapan nama mitra resmi penerima *batch* pasca-demonstrasi prototipe.
3. **Spesifikasi Fisik Belum Terkunci (`Checklist` & `BRD 8.1`):** Pemetaan pin GPIO final `ESP32 DevKit V1`, model pasti `NVIDIA Jetson` Lab UNS + adaptor dayanya, serta mitigasi proteksi level tegangan `LJ12A3` (`3.3V`) dan kecukupan PSU `12V 5A`.
