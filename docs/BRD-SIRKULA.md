# Business Requirements Document (BRD) — SIRKULA V1

**Acuan Utama:** [WorkSheet-SirkuLarp.md](WorkSheet-SirkuLarp.md) (Lembar 1–5)  
**Pembanding Perangkat Keras:** [Checklist_Bahan_SIRKULA_V1.xlsx - Checklist Bahan.csv](Checklist_Bahan_SIRKULA_V1.xlsx%20-%20Checklist%20Bahan.csv)  
**Prinsip Dokumen:** Ketat sesuai data (*no improvisation*), YAGNI, cakupan Prototipe V1 + metrik pilot 4 minggu. Hal yang tidak tercantum di sumber ditandai **`TBD`**.

---

## 1. Identitas & Ringkasan Proyek
| Atribut | Nilai (Sesuai Data) |
|---|---|
| **Nama Sistem** | **SIRKULA** — Smart Reverse Vending Machine berbasis AIoT |
| **Tim / Ketua / Mentor** | **SirkuLarp** / Nanang Maulana Yoeseph, S.Si., M.Cs. / Miftachur 'Ben' Robani |
| **Sub-tema** | Pengelolaan Sampah dan Ekonomi Sirkular untuk Energi dan Produk Bernilai |
| **Deskripsi Solusi (Lembar 2 A)** | Ekosistem RVM AIoT yang memilah botol PET, kaleng aluminium, dan plastik/cup lewat pemeriksaan berlapis (AI Vision + sensor berat + sensor magnet/induktif), memberi poin lewat aplikasi pengguna, dan mencatat setiap kemasan dengan ID unik di Admin Dashboard hingga tersalur ke produsen. |
| **Status TKT (Lembar 4 A & 5 A)** | Saat ini **TKT 2** (*TKT 3a = Ya* via simulasi Wokwi `446873455534316545`; *TKT 3b = Tidak* karena belum ada log uji tersimpan) → Target prototipe **TKT 4**. |

---

## 2. Masalah Bisnis & Bukti Lapangan (Lembar 1 A & C)
- **Pihak Terdampak:** Warga Kota Surakarta, mahasiswa & civitas kampus, pemilik kos, serta petugas kebersihan (sampel UNS: `50` titik tong sampah, `120` mahasiswa responden, `6` petugas kebersihan). Waktu puncak terjadi setiap hari kuliah (`11.30–13.00` dan sesudah kegiatan kampus).
- **Observasi 50 Tong selama 7 Hari (`21–27 Nov 2026`):**
  - Rata-rata `38` botol/kaleng per tong per hari (`≈1.900` kemasan/hari; `≈45.600` kemasan/bulan untuk `24` hari kuliah).
  - `41` dari `50` tong (`82%`) bercampur sampah lain; `0` dari `50` tong punya pemilahan/pencatatan; `75%` kemasan masih berisi sisa cairan.
- **Survei 120 Mahasiswa UNS (`24–26 Nov 2026`):**
  - `68%` (`82` orang) pernah membawa kemasan ke kos karena tidak tahu tempat membuang.
  - `81%` (`97` orang) tidak tahu ke mana sampah kemasan di kampus disalurkan.
  - `75%` (`90` orang) mau memilah jika ada pencatatan dan insentif.
- **Data Nasional:** Pengelolaan sampah baru `39%` (Kompas.com, 10 Maret 2025) dan `40,34%` sampah tidak terkelola (SIPSN 2024).

---

## 3. Tujuan Bisnis & Metrik Keberhasilan (Lembar 1 B & Lembar 2 D)

| Jenis | Metrik | Baseline | Target | Metode Ukur |
|---|---|---|---|---|
| **Bisnis (Lembar 1 B)** | Kemasan botol/kaleng terpilah per jenis & tercatat (ID transaksi) | `0%` terpilah & tercatat (`82%` tong tercampur) | `≥90%` terpilah benar & `100%` tercatat | Uji `100` kemasan campuran vs log Admin Dashboard |
| **Bisnis (Lembar 1 B)** | Mahasiswa yang membawa kemasan ke kos / tempat tak jelas | `68%` (`82` dari `120`) | `≤30%` setelah pilot `4` minggu | Survei ulang `120` responden + pengguna aktif & transaksi Web App |
| **Teknis (Lembar 2 D)** | Akurasi pemilahan 3 kategori (`PET`, `Kaleng`, `Cup`) | `18%` | `≥90%` | Uji `100` kemasan campuran (`≥25`/jenis + objek asing), *confusion matrix* |
| **Teknis (Lembar 2 D)** | Transaksi tercatat dengan ID unik | `0%` | `100%` | Audit `50` transaksi uji di Admin Dashboard |
| **Teknis (Lembar 2 D)** | Waktu proses per kemasan (setor sampai gate selesai) | `±15` detik | `≤8` detik | Timestamp log `ESP32` & `NVIDIA Jetson` pada `30` percobaan |
| **Teknis (Lembar 2 B)** | Waktu poin masuk ke Web App setelah setor | — | `≤10` detik (`100%` sesuai log mesin) | Uji `20` pengguna × `10` setoran |
| **Teknis (Lembar 2 B)** | Selisih berat log mesin vs timbangan fisik *batch* | — | `≤5%` | Audit `50` transaksi uji |

---

## 4. Pemangku Kepentingan & Ruang Lingkup V1 (YAGNI)

### 4.1 Aktor yang Teridentifikasi
1. **Pengguna (Mahasiswa / Civitas / Warga):** Memindai QR di mesin lewat Web App, menyetor kemasan, memantau poin/riwayat, dan menukar *reward*.
2. **Mesin SIRKULA (`NVIDIA Jetson` + `ESP32`):** Menjalankan deteksi berlapis, menggerakkan servo pemilah 4 jalur, serta mengirim data transaksi ke Backend.
3. **Admin / Operator (`Admin Dashboard` di Vercel):** Memantau transaksi ber-ID unik, mengelola *batch* per jenis material, memantau anomali, dan mencatat penyaluran.
4. **Petugas Kebersihan (`6` petugas pada sampel UNS):** Mengosongkan/menimbang wadah dan mendukung operasional lapangan *(interaksi langsung ke sistem masih **`TBD`**)*.
5. **Calon Mitra Pengolah / Produsen:** Penerima *batch* material terpilah (`Botol PET`, `Kaleng`, `Plastik Cup`) *(status: belum terkonfirmasi per Lembar 3 A#6)*.

### 4.2 Batasan Ruang Lingkup (In-Scope vs Out-of-Scope)
- **In-Scope V1:** Hanya `3` kebutuhan prioritas pada **Lembar 2 B** (`BR-01` s.d. `BR-03`) menggunakan komponen `Dibangun` pada **Lembar 5 A#3** (`ESP32 DevKit V1`, `NVIDIA Jetson`, `Webcam C270` + background kalibrasi, `Load Cell + HX711`, sensor magnet/induktif, `1× DS3218`, `1× MG996R`, `Display TFT LCD ILI9341`, integrasi ke `Web App` & `Admin Dashboard`), plus pengukuran pilot `4` minggu pada **Lembar 1 B**.
- **Out-of-Scope V1 (YAGNI):** Semua fitur yang tidak tertulis pada Lembar 1–5 (mis. jalur pengembalian fisik kemasan ditolak, sensor level penuh wadah, skema setor tanpa QR, atau modul tambahan di luar 3 kebutuhan prioritas).

---

## 5. Diagram Konteks (C4 Context) & Alur Kerja Sistem

### 5.1 Diagram Konteks Sistem (Gaya C4 Context)
Menggambarkan batas sistem **SIRKULA V1** beserta seluruh aktor/pihak yang berinteraksi berdasarkan Bagian 4.1 (menggunakan sintaks `flowchart TD` agar didukung perender Mermaid; interaksi yang belum dirinci di dokumen ditandai `TBD`).

```mermaid
flowchart TD
    pengguna("Aktor: Pengguna - Mahasiswa, civitas UNS, dan warga penyetor via Web App")
    admin("Aktor: Admin / Operator - Pengelola transaksi, batch, anomali, dan penyaluran")
    petugas("Aktor: Petugas Kebersihan - 6 petugas sampel UNS pengosong 4 wadah 20L")
    mitra("Eksternal: Calon Mitra Pengolah / Produsen - Status belum terkonfirmasi")

    subgraph boundary["Batas Sistem: Sistem SIRKULA V1"]
        sirkula["Sistem SIRKULA V1 - Ekosistem RVM AIoT: Mesin Pemilah 4 Jalur, Web App Pengguna, Backend API dan DB, Admin Dashboard"]
    end

    pengguna -->|"Scan QR, setor kemasan, poin, riwayat, reward"| sirkula
    admin -->|"Pantau log ID unik, kelola batch dan anomali, catat penyaluran"| sirkula
    petugas -->|"Kosongkan wadah 20L dan input/serahkan berat fisik batch (TBD)"| sirkula
    sirkula -->|"Salurkan batch Botol PET, Kaleng, dan Plastik Cup (TBD)"| mitra
```

### 5.2 Diagram Alur Kerja Sistem (Workflow End-to-End, Lembar 2 B–C & 5 A#1)
```mermaid
flowchart TD
    A["1. Pengguna Scan QR Mesin via Web App"] --> B["2. Setor Kemasan ke Ruang Inspeksi"]
    B --> C["3. Pemeriksaan Berlapis (Jetson & ESP32): AI Vision C270 + Background A3+, Load Cell HX711, Sensor Induktif LJ12A3"]
    C --> D{"4. Keputusan 4 Jalur (<=8 detik)"}

    D -->|"Valid & Kosong: Botol PET / Kaleng / Plastik Cup"| E["5a. Servo DS3218 & MG996R Arahkan ke Wadah 20L Sesuai Jenis"]
    D -->|"Berisi Cairan / Objek Asing"| F["5b. Servo Arahkan ke Wadah 20L Ditolak"]

    E --> G["6. Catat Transaksi Ber-ID Unik ke Backend & DB (100%)"]
    F --> G

    G --> H["7a. Kredit Poin (<=10 detik) & Riwayat / Reward di Web App"]
    G --> I["7b. Masuk Batch per Jenis Material di Admin Dashboard (Vercel)"]

    I --> J["8. Pengosongan Wadah & Timbang Fisik (Selisih Berat <=5%)"]
    J --> K["9. Monitoring & Deteksi Anomali di Admin Dashboard"]
    K --> L["10. Penyaluran Batch ke Mitra Pengolah / Produsen (TBD)"]
```

---

## 6. Kebutuhan Bisnis & Fungsional Inti (Lembar 2 B & C)

| ID | Kebutuhan Bisnis (Lembar 1) | Kebutuhan Fungsional Sistem (Lembar 2 B & C) | Komponen Terkait |
|---|---|---|---|
| **BR-01** | Mengatasi `82%` tong tercampur dan pemilahan manual yang tidak konsisten | 1. Memilah otomatis kemasan ke 3 kategori bernilai (`Botol PET`, `Kaleng`, `Plastik Cup`) menggunakan AI Vision (`Webcam C270` + stiker kalibrasi ukuran) dan sensor magnet/induktif (`LJ12A3-4-Z/BX`) untuk validasi kaleng.<br>2. Mendeteksi berat dengan `Load Cell 5kg + HX711` untuk menolak kemasan yang masih berisi cairan atau objek tak dikenali/terkontaminasi.<br>3. Mengarahkan kemasan via servo ke `4` wadah `20L` terpisah (`Botol PET`, `Kaleng`, `Plastik Cup`, `Ditolak`). | `NVIDIA Jetson`, `ESP32`, `Webcam C270` + `LED 5V` + stiker `A3+`, `Load Cell 5kg + HX711`, `LJ12A3-4-Z/BX`, `DS3218`, `MG996R`, `4× wadah 20L` |
| **BR-02** | Menjawab ketiadaan pencatatan & insentif (`75%` mahasiswa mau memilah jika ada insentif) | 1. Pengguna memindai QR mesin melalui Web App sebelum/saat menyetor kemasan.<br>2. Sistem mengkreditkan poin secara otomatis dalam `≤10` detik setelah setor (`100%` sesuai log mesin).<br>3. Web App menyediakan riwayat setoran dan modul penukaran *reward*. | `Web App Pengguna`, QR mesin, Backend API & Database (VPS Niagahoster), modul *reward* |
| **BR-03** | Menjawab `81%` responden yang tidak tahu tujuan penyaluran kemasan | 1. Mencatat `100%` kemasan dengan **ID transaksi unik** per kemasan.<br>2. Mengelompokkan transaksi ke dalam *batch* per jenis material.<br>3. Menyediakan monitoring transaksi, deteksi anomali, dan pencatatan penyaluran *batch* ke produsen/pengolah dengan selisih berat log mesin vs timbangan *batch* `≤5%`. | `Admin Dashboard` (Vercel), Database transaksi, modul *batch* & penyaluran |

---

## 7. Kebutuhan Non-Fungsional & Batasan Proyek
- **Kinerja:** Waktu siklus mesin `≤8` detik/kemasan; kredit poin ke Web App `≤10` detik; akurasi klasifikasi `≥90%`; keterlacakan ID unik `100%`; deviasi berat *batch* `≤5%`.
- **Anggaran (Lembar 5 C):** Total RAB `Rp 4.500.000` dengan batas dana `Rp 4.500.000` (sisa `Rp 0`). Komponen lokal diklaim `≈65%` pada Lembar 3 A#5 (audit item berlabel `Lokal` di RAB = `Rp 3.086.000` atau `68,58%`, termasuk sewa `NVIDIA Jetson` Lab UNS `Rp 1.500.000` dan VPS/Domain `Rp 413.500`).
- **Jadwal & Kesiapan Demo (Lembar 5 A–B):** Target demo `4 Des` (saat ini `5 Des 2026` dengan status `TKT 2` dan `0` file kode di workspace lokal; aset eksternal pada Lembar 4 B—Admin Dashboard Vercel, GitHub, Wokwi, pitch deck 15 Nov 2026—berada di luar workspace).

---

## 8. Konflik Dokumen & Daftar Open Gaps (`TBD`)

### 8.1 Konflik Faktual (`Checklist Bahan V1` vs `WorkSheet-SirkuLarp.md`)
| Area | Checklist Bahan SIRKULA V1 | WorkSheet-SirkuLarp.md (Lembar 2 & 5) | Status / Catatan Faktual |
|---|---|---|---|
| **Status Pengadaan** | Seluruh `36` item berstatus `Belum dicek / Belum ditentukan / Belum` | RAB terisi penuh `Rp 4.500.000` (`lead time` impor `3–5` hari, lokal `1–2` hari) | Status fisik di workspace belum terverifikasi; TKT masih `TKT 2`. |
| **Pemilah & Pintu/Pelepas** | `Lazy Susan 30 cm`, U-chute, `2× MG996R` (rotary + *pusher* busa), flap pasif, ramp | `1× DS3218 20kg` + 3D-print PLA `105 g` (diverter 4 jalur) + `1× MG996R` (*Pintu Masuk / Pelepas*); *pusher* & ramp hilang | Perlu kejelasan peran `1× MG996R` tanpa *pusher* sebelum fabrikasi. |
| **Rangka** | `Rangka Kayu` + plywood | **Lembar 2 E#4:** `Besi hollow 2x2 cm (6 m)` vs **Lembar 5 C#20:** `Besi Siku Lubang 36x36 mm (3 m) + plat siku L` (`Rp 70.000`) | Penjumlahan biaya Lembar 2 E#4 (`Rp 1.096.500`) tepat cocok dengan item Lembar 5 C (mengacu pada Besi Siku Lubang). |
| **Daya, PCB & Sensor** | Peringatan soal kecukupan `12V 5A`, pendinginan `XL4015`, wajib `Catu daya Jetson`, sakelar & sekring, serta proteksi output `LJ12A3` ke `ESP32` | Mengunci `PSU 12V 5A 60W`, `2× XL4015`; adaptor Jetson & sekring/sakelar tidak masuk RAB; `PCB FR4` ada di Lembar 2 E#5 tapi hilang di Lembar 5 C#17; Lembar 2 menyebut *"sensor magnet"* sedangkan Lembar 5 memilih `LJ12A3-4-Z/BX` (induktif) | Risiko teknis terbuka yang wajib dicek saat perakitan. |
| **Jadwal & Slide** | — | Lembar 3 A#7 menyebut slide `1–9` vs Lembar 3 B `8` slide wajib (`☐`); Lembar 5 B menulis `30–5 Nov 2026` | Inkonsistensi penulisan di dokumen. |

### 8.2 Daftar Open Gaps (`TBD` — Belum Ditetapkan di Dokumen)
1. **Skema Poin & Katalog Reward:** Nilai poin per jenis kemasan (`PET`/`Kaleng`/`Cup`) dan daftar/mekanisme penukaran *reward* (`TBD`).
2. **Mekanisme QR & Sesi:** QR statis pada bodi mesin vs QR dinamis pada layar, serta alur autentikasi mesin ke API (`TBD`).
3. **Antarmuka Lokal Terbeli:** Fungsi `4× Push Button PBS-33B` dan konten tampilan `TFT LCD ILI9341` (`TBD`).
4. **Kontrak Data & Protokol:** Format **ID transaksi unik**, skema database, endpoint API Backend, dan protokol serial `Jetson ↔ ESP32` (`TBD`).
5. **Alur Petugas & Kapasitas Wadah:** Media interaksi `6` petugas kebersihan dengan dashboard/mesin serta metode deteksi wadah penuh tanpa sensor level fisik (`TBD`).
6. **Aturan Anomali & Mitra:** Parameter deteksi anomali selain selisih berat `>5%`, serta konfirmasi mitra pengolah/produsen pilot (`belum terkonfirmasi` per Lembar 3 A#6) (`TBD`).

---

## 9. Kriteria Penerimaan V1 (Lembar 2 B, 2 D, & 5 A#4)
Prototipe V1 dinyatakan selesai dan siap uji/demo apabila seluruh kondisi berikut terpenuhi:
1. Alur *end-to-end* (`scan QR → AI Vision + sensor berat + sensor logam → servo pemilah 4 jalur → poin masuk ≤10 detik di Web App → transaksi ber-ID unik di Admin Dashboard`) berjalan tanpa *workaround*.
2. `20` kemasan campuran berturut-turut terpilah tanpa intervensi manual.
3. Hasil uji terukur memenuhi target Lembar 2 D: akurasi `≥90%` pada `100` kemasan campuran (tercetak), `100%` ID unik pada `50` transaksi uji (selisih berat batch `≤5%`), dan waktu proses `≤8` detik pada `30` percobaan.
4. `Web App` dan `Admin Dashboard` berstatus *online*, serta video cadangan `2` menit tersedia.
