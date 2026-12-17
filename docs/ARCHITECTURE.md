# Arsitektur Sistem — SIRKULA V1

**Status Dokumen:** Terkunci untuk Implementasi V1 (*Single Source of Truth* IT & Integrasi Edge)  
**Acuan Bisnis & Lapangan:** `BRD-SIRKULA.md`, `WorkSheet-SirkuLarp.md`, `Checklist_Bahan_SIRKULA_V1 (1).xlsx` (sheet `Checklist Bahan` & `Panduan Singkat` — BOM Mekanik & Elektronik Final)  
**Acuan Keputusan & Rencana:** `adr-sirkula-v1.md` (`ADR-0001` s.d. `ADR-0004`), `implementation_plan.md`  
**Panduan Perakitan & Wiring AIoT:** [BLUEPRINT-PERAKITAN-AIOT.md](./BLUEPRINT-PERAKITAN-AIOT.md)  
**Prinsip Dokumen:** Ketat berbasis data terverifikasi (*no improvisation*), YAGNI untuk Prototipe V1 + pilot `4` minggu, serta menandai spesifikasi perangkat keras yang belum dikunci di sumber secara eksplisit sebagai `TBD`.

---

## 1. Ringkasan Eksekutif & Batasan Sistem

### 1.1 Identitas Proyek & Bukti Lapangan UNS
**SIRKULA** adalah ekosistem *Smart Reverse Vending Machine* (RVM) berbasis AIoT yang dikembangkan oleh tim **SirkuLarp** (Ketua: Nanang Maulana Yoeseph, S.Si., M.Cs. — `NIDN 0014078105`; Mentor: Miftachur 'Ben' Robani; sub-tema *Pengelolaan Sampah dan Ekonomi Sirkular untuk Energi dan Produk Bernilai*). Sistem ini memecahkan persoalan terbuangnya kemasan bernilai di kawasan kampus Universitas Sebelas Maret (UNS) sebagai miniatur Kota Surakarta melalui pemeriksaan berlapis (*AI Vision* + sensor berat + sensor induktif/logam), pemilahan otomatis 4 jalur, pencatatan transaksi ber-ID unik, pemberian insentif poin *real-time* di *Web App Pengguna*, serta pelacakan *batch* penyaluran di *Admin Dashboard*.

Kebutuhan arsitektural SIRKULA V1 diturunkan langsung dari bukti pengukuran lapangan berikut:
1. **Observasi 50 Titik Tong Sampah Kampus UNS (`21–27 Nov 2026`):** Mencakup perpustakaan, gedung fakultas, kantin, dan Sekolah Vokasi UNS dengan jam puncak setiap hari kuliah pada pukul `11.30–13.00` dan setelah kegiatan kampus. Rata-rata volume mencapai `38` botol/kaleng per tong per hari (`≈1.900` kemasan/hari atau `≈45.600` kemasan/bulan untuk `24` hari kuliah). Sebanyak `41` dari `50` tong (`82%`) tercampur sampah lain, `0` dari `50` tong (`0%`) memiliki pemilahan atau pencatatan, dan `75%` kemasan masih berisi sisa cairan.
2. **Survei 120 Mahasiswa UNS (`24–26 Nov 2026`):** Sebanyak `68%` (`82` orang) pernah membawa kemasan pulang ke kos karena tidak mengetahui tempat membuang yang jelas, `81%` (`97` orang) tidak mengetahui ke mana sampah kemasan di kampus disalurkan, dan `75%` (`90` orang) bersedia memilah apabila tersedia pencatatan serta insentif. Operasional pengosongan harian di sampel UNS melibatkan `6` petugas kebersihan kampus.
3. **Baseline Nasional:** Pengelolaan sampah nasional tercatat baru mencapai `39%` (Kompas.com, `10 Maret 2025`) dengan `40,34%` sampah tidak terkelola (SIPSN `2024`).

### 1.2 Batasan Ruang Lingkup V1 (Strict YAGNI)

| Cakupan | Ketentuan V1 (`BRD-SIRKULA.md` Bagian 4.2 & `WorkSheet-SirkuLarp.md` Lembar 2 B / 5 A) |
|---|---|
| **In-Scope V1 (Perangkat Lunak & Bisnis)** | Hanya `3` kebutuhan prioritas (`BR-01` s.d. `BR-03`) beserta pengukuran pilot `4` minggu: **(1) `BR-01`** pemilahan otomatis `3` kategori bernilai (`Botol PET` / `PET`, `Kaleng Aluminium` / `ALUMINUM`, `Plastik Cup` / `CUP`) dan `1` jalur tolak (`Ditolak` / `UNKNOWN`) ke `4× wadah 20L`; **(2) `BR-02`** wajib scan QR dinamis via *Web App Pengguna*, kredit poin `≤ 10 detik`, riwayat transaksi, dan modul penukaran *reward*; **(3) `BR-03`** pencatatan `100%` ID transaksi unik `SRK-YYYYMMDD-MXX-SEQ`, pengelompokan *batch* per jenis material, monitoring/deteksi anomali, dan pencatatan penyaluran dengan selisih berat `≤ 5%`. |
| **In-Scope V1 (Perangkat Keras Dibangun)** | `ESP32 DevKit`, `NVIDIA Jetson` (pinjam Lab Kampus UNS, tipe & adaptor menyesuaikan), `Webcam Logitech C270` (atau setara) + `Lampu LED 5V` ruang inspeksi, `Load Cell single-point 5 kg + HX711` + platform timbang terpisah, sensor induktif `LJ12A3-4-Z/BX` (terpasang di kepala *pusher* untuk deteksi logam jarak dekat), `2× Servo MG995` (`1×` pengarah *rotary chute* di atas `Lazy Susan bearing 30 cm` + corong pusat & saluran U; `1×` *pusher* berlapis karet/foam), flap input pasif gravitasi + *ramp* landai, rangka kayu + papan/plywood, `4× tempat sampah/wadah` susunan *arc*, `Display TFT LCD ILI9341`, `4× Push Button`, `Buzzer Aktif 5V`, serta integrasi penuh ke `Web App` dan `Admin Dashboard`. |
| **Out-of-Scope V1 (Ditunda / Ditolak)** | 1) Jalur pengembalian fisik kemasan yang ditolak (kemasan berisi cairan atau objek asing tetap diarahkan *rotary chute* & *pusher* ke wadah ke-4 `Ditolak`).<br>2) Sensor level fisik penuh wadah (diganti penghitung/estimasi lunak kapasitas di Admin & antrean prioritas *batch* `≥ 60%`).<br>3) Skema setor tanpa scan QR atau *anonymous deposit* (pintu input memakai *flap* pasif gravitasi tanpa servo pengunci; jika ada kemasan masuk saat `IDLE_QR_READY` sebelum sesi QR `ACTIVE`, mesin hanya memicu peringatan pada layar `ILI9341` & `Buzzer 5V` tanpa pemilahan/kredit poin).<br>4) Modul akun dan login terpisah bagi `6` petugas kebersihan (penimbangan fisik *batch* dan input `physical_weight_g` berstatus *Admin-Only* per `ADR-0003`). |

### 1.3 Target SLA & Metrik Keberhasilan

| Kategori | Metrik Kinerja / Bisnis | Baseline | Target V1 | Metode Verifikasi (`BRD` Bagian 3) |
|---|---|---|---|---|
| **Bisnis (`Lembar 1 B`)** | Kemasan terpilah per jenis & tercatat ID transaksi | `0%` (`82%` tong tercampur) | `≥ 90%` terpilah benar & `100%` tercatat | Uji `100` kemasan campuran vs log *Admin Dashboard* |
| **Bisnis (`Lembar 1 B`)** | Mahasiswa membawa kemasan ke kos / tempat tak jelas | `68%` (`82/120` responden) | `≤ 30%` setelah pilot `4` minggu | Survei ulang `120` responden + log aktif *Web App* |
| **Teknis (`Lembar 2 D`)** | Akurasi pemilahan 3 kategori (`PET`, `ALUMINUM`, `CUP`) | `18%` | `≥ 90%` | Uji `100` kemasan campuran (`≥ 25`/jenis + objek asing), *confusion matrix* |
| **Teknis (`Lembar 2 D`)** | Transaksi tercatat dengan ID unik (`SRK-YYYYMMDD-MXX-SEQ`) | `0%` | `100%` | Audit `50` transaksi uji di *Admin Dashboard* |
| **Teknis (`Lembar 2 D`)** | Waktu siklus proses per kemasan (setor s.d. gate selesai) | `±15` detik | `≤ 8` detik | Timestamp log `ESP32` & `NVIDIA Jetson` pada `30` percobaan |
| **Teknis (`Lembar 2 B`)** | Waktu poin masuk ke *Web App* setelah setor | — | `≤ 10` detik (`100%` sesuai log mesin; target Realtime push `< 2` detik) | Uji `20` pengguna × `10` setoran |
| **Teknis (`Lembar 2 B`)** | Selisih berat log mesin vs timbangan fisik *batch* | — | `≤ 5%` | Audit `50` transaksi uji saat pengosongan wadah `20L` |

### 1.4 Perbandingan Biaya Infrastruktur & Audit RAB / TKDN

| Komponen Biaya | Rencana Awal RAB (`WorkSheet Lembar 2 E & 5 C`) | Arsitektur Disetujui V1 (`ADR-0001`) | Dampak Teknis & Finansial |
|---|---|---|---|
| **Compute & API Hosting** | Sewa Cloud VPS Niagahoster (`3` bulan × `Rp 90.000`) = `Rp 270.000` | **Vercel Hobby Tier (`Rp 0`)** | Menghilangkan setup server Linux/reverse proxy dan mencegah risiko OOM pada VPS RAM 1–2 GB. *(Catatan: Vercel Hobby khusus non-komersial; upgrade ke Pro/VPS dilakukan bila berlanjut ke komersialisasi).* |
| **Database, Auth, & Realtime** | Terpasang mandiri (Laravel + Go) di VPS Niagahoster | **Supabase Cloud Free Tier (`Rp 0`)** | Menyediakan PostgreSQL + Auth + Zero-Trust RLS + Realtime WebSocket siap pakai tanpa biaya tambahan. |
| **Domain** | Sewa Domain Niagahoster `1` tahun = `Rp 143.500` | Subdomain `*.vercel.app` (`Rp 0`) atau opsional domain kustom `Rp 143.500` | Total pos IT di RAB sebesar `Rp 413.500` dapat ditekan menjadi `Rp 0` (penghematan `Rp 270.000` s.d. `Rp 413.500`) dan dialokasikan sebagai cadangan pemenuhan item daya di luar RAB. |
| **Audit RAB Total & TKDN** | Total RAB = `Rp 4.500.000` (batas dana `Rp 4.500.000`, sisa `Rp 0`) | Tetap dalam pagu `Rp 4.500.000` | Audit per baris `Lembar 5 C` menunjukkan pos berlabel **Lokal** sebesar `Rp 3.086.000` (`68,58%`, mencakup sewa `NVIDIA Jetson` Lab UNS `Rp 1.500.000` serta VPS/Domain `Rp 413.500`; bila pos VPS/Domain dikeluarkan, nilai lokal fisik/jasa tetap `Rp 2.672.500` atau `59,39%`), dan pos **Impor** sebesar `Rp 1.414.000` (`31,42%`). *Catatan audit: Lembar 3 A#5 menyebut estimasi `≈65%`.* |

---

## 2. Keputusan Arsitektur (ADR-0001 s.d. ADR-0004)

Seluruh keputusan fundamental SIRKULA V1 telah dikunci pada `2026-12-06` dalam `adr-sirkula-v1.md` menggunakan format MADR:

| ID ADR | Judul & Status | Keputusan Final | Alasan & *Tradeoffs* | Alternatif yang Ditolak |
|---|---|---|---|---|
| **ADR-0001** | Gunakan Fullstack Next.js (Vercel) + Supabase sebagai Platform Utama (**Accepted**, `2026-12-06`) | Mengadopsi *Modular Monolith* Next.js App Router di Vercel Hobby (`Rp 0`) + Supabase Cloud Free (`Rp 0`) untuk Auth, PostgreSQL, RLS, dan Realtime. | Mematuhi YAGNI V1, meniadakan provisioning VPS, menghindari OOM VPS 1–2 GB RAM, serta mencapai push poin `< 2 detik` (di bawah SLA `≤ 10 detik`). **Tradeoff/Mitigasi:** wajib memakai `supabase-js` HTTP Data API atau PgBouncer (`port 6543`) agar serverless tidak kehabisan koneksi Postgres, serta endpoint `GET /api/v1/health` untuk mencegah *auto-pause* 7 hari pada Supabase Free. | **Laravel + Go di Cloud VPS Niagahoster `Rp 90.000/bulan`:** ditolak karena overhead administrasi server memperpanjang *critical path* menuju Demo Day dan memakan biaya berulang. |
| **ADR-0002** | Signed Dynamic QR Token + Supabase Realtime Sinkronisasi Dua Arah (**Accepted**, `2026-12-06`; *disesuaikan ke flap input pasif*) | QR Dinamis dibuat **secara lokal oleh `NVIDIA Jetson`** sebagai token HMAC ringkas (`M01.<ts36>.<hmac8>`, URL `~38` karakter) di layar `TFT LCD ILI9341` (rotasi `120s`, *single-use*). Scan di *Web App* (`POST /api/v1/sessions/claim`) memicu Realtime push (`< 500 ms`) ke `Jetson` untuk mengaktifkan sesi setor di `ILI9341` & `Buzzer 5V` (kemasan yang diletakkan sebelum sesi `ACTIVE` hanya memicu peringatan layar/buzzer). Sesi *multi-item* ditutup dua arah lewat tombol **"Selesai"** (*Web App* atau `BTN-1`) plus *idle timeout* `120s`. | Menghilangkan *chicken-and-egg* ketergantungan Wi-Fi saat me-render QR di layar kecil `2.4"/2.8"` dan menghilangkan kebutuhan `Jetson` melakukan HTTP polling terus-menerus ke Vercel Serverless. **Tradeoff:** jam sistem `Jetson` harus tersinkronisasi (`NTP`) agar validasi token HMAC (`ts36`) akurat dalam jendela toleransi. | 1) **QR Dinamis di-generate Server:** membutuhkan koneksi stabil saat idle dan polling berat.<br>2) **QR Statis / Setor Tanpa QR:** rentan penyalahgunaan foto QR jarak jauh dan melanggar kebijakan V1 (*no anonymous deposit*). |
| **ADR-0003** | Tarif Poin & Reward Dinamis + *Admin-Only Batch Physical Weight* (**Accepted**, `2026-12-06`) | Tarif poin (`points_per_unit`), estimasi harga jual mitra (`est_market_price_per_kg`), status aktif aturan di `material_point_rules`, serta katalog `rewards` dikelola dinamis dari *Admin Dashboard*. Setiap transaksi menyimpan *snapshot* poin pada `transactions.points_awarded` dan `point_ledger.delta_points`. Input `physical_weight_g` saat pengosongan wadah `20L` (cek deviasi `≤ 5%`) hanya dilakukan oleh role `ADMIN`. | Perubahan tarif poin maupun harga mitra di masa depan tidak merusak integritas audit poin historis. Hanya membutuhkan 2 role (`USER` & `ADMIN`), menjaga kesederhanaan V1 tanpa modul login terpisah untuk `6` petugas kebersihan. **Tradeoff:** petugas lapangan harus melaporkan hasil timbang fisik kepada Admin untuk diinput ke sistem. | 1) ***Hardcode* tarif poin di kode/edge:** tidak fleksibel terhadap fluktuasi harga pengepul.<br>2) **Role & aplikasi login khusus Petugas Kebersihan:** melanggar batas ruang lingkup YAGNI V1. |
| **ADR-0004** | Konsolidasi Seluruh Repo (`Roid-obi/Sirkula` & `duitin-sampah-hackathon`) ke 1 Project Next.js App Router (**Accepted**, `2026-12-06`) | Menyatukan Landing (`/`), User PWA (`/login`, `/register`, `/app/*`), Admin Dashboard (`/admin/*`), Backend API (`/api/v1/*`), dan `supabase/` ke **1 project tunggal Next.js App Router** via *Route Groups* `(landing)`, `(user)`, `(admin)`. **`amrudzr/duitin-sampah-hackathon` berstatus *Superseded (Design Reference)*** karena `Roid-obi/Sirkula/apps/admin` telah mem-porting 100% UI dan CSS-nya (`tokens.css`, `base.css`, `map.css`, `components.css`) ke React + Tailwind. | **Pros:** 1 repo, 1 Vercel project, 1 origin (Zero CORS, `@supabase/ssr` *HttpOnly* cookie auth, shared `src/types` + `Zod` tanpa Turborepo build step). **Cons/Tradeoffs:** biaya migrasi awal (`react-router-dom` → `next/navigation`), wajib `next/dynamic(..., { ssr: false })` untuk Leaflet & Chart.js, isolasi CSS antar *Route Group*, serta *shared blast radius* saat build. | **Option 2 (Pertahankan 3 Vite SPA `Roid-obi/Sirkula` + tambah `apps/api`):** 4 deployment Vercel, konfigurasi CORS per endpoint, dan auth lintas subdomain.<br>**Option 3 (Porting langsung HTML statis `duitin-sampah-hackathon`):** mengulang pekerjaan React + Tailwind yang sudah selesai di `apps/admin`. |

---

## 3. Arsitektur Sistem End-to-End

### 3.1 C4 Context Diagram
Diagram konteks berikut memetakan batas sistem **SIRKULA V1** terhadap aktor internal dan eksternal sesuai `BRD-SIRKULA.md` Bagian 4.1 dan 5.1:

```mermaid
flowchart TB
    pengguna["Aktor: Pengguna - Mahasiswa, civitas UNS, dan warga penyetor via Web App"]
    admin["Aktor: Admin / Operator - Pengelola transaksi, tarif, batch, anomali, dan penyaluran"]
    petugas["Aktor: Petugas Kebersihan - 6 petugas sampel UNS pengosong 4 wadah 20L"]
    mitra["Eksternal: Calon Mitra Pengolah / Produsen - Penerima batch terpilah, status belum terkonfirmasi"]

    subgraph boundary["Batas Sistem: Ekosistem SIRKULA V1"]
        sirkula["Sistem SIRKULA V1 - Mesin RVM AIoT 4 Jalur, Web App Pengguna, Backend API dan DB, Admin Dashboard"]
    end

    pengguna -->|"Scan QR Dinamis, setor kemasan multi-item, pantau poin dan riwayat, tukar reward"| sirkula
    admin -->|"Konfigurasi tarif dan reward, pantau ID unik, kelola anomali, input berat fisik batch"| sirkula
    petugas -->|"Kosongkan 4 wadah 20L dan serahkan hasil timbang fisik ke Admin - alur sistem langsung TBD"| sirkula
    sirkula -->|"Salurkan batch Botol PET, Kaleng Aluminium, dan Plastik Cup - status mitra TBD"| mitra
```

### 3.2 C4 Container Diagram
Diagram kontainer berikut memetakan seluruh kontainer fisik dan perangkat lunak dalam arsitektur *Single Origin* Next.js App Router + Supabase + Edge AIoT:

```mermaid
flowchart TB
    actorUser["Pengguna - Browser Mobile / PWA"]
    actorAdmin["Admin / Operator - Browser Desktop"]

    subgraph edge["Lapisan Edge AIoT - Mesin SIRKULA"]
        esp["Kontainer Firmware: ESP32 DevKit - HX711, LJ12A3 di Pusher, 2x Servo MG995 Rotary Chute dan Pusher, TFT ILI9341, 4x Push Button, Buzzer 5V"]
        jetson["Kontainer Edge Compute: NVIDIA Jetson - AI Vision C270, Signed QR HMAC, Antrean SQLite Lokal, Realtime Client"]
        esp <-->|"Serial UART / USB JSON"| jetson
    end

    subgraph vercel["Platform Vercel: 1 Project Next.js App Router Single Origin"]
        landing["Route Group landing: Halaman Publik dan Peta RVM"]
        userapp["Route Group user: Auth, Scanner QR, Sesi Live, Peta, Riwayat, Reward"]
        adminapp["Route Group admin: Dashboard KPI, Mesin, Transaksi, Analitik, Rules, Batch, Anomali"]
        api["Route Handlers /api/v1/* - Auth Guard, HMAC QR Verifier, Machine Key, Zod, Clean Services"]

        userapp -->|"Same-Origin Cookie Auth"| api
        adminapp -->|"Same-Origin Cookie Auth Role ADMIN"| api
    end

    subgraph supabase["Supabase Cloud - Managed BaaS"]
        auth["Supabase Auth - JWT User dan Admin via @supabase/ssr"]
        pg[("PostgreSQL + Atomic RPC + Zero-Trust RLS")]
        rt["Supabase Realtime - WAL Replication dan Broadcast Channel"]
        pg -->|"WAL Replication"| rt
    end

    actorUser -->|"HTTPS"| landing
    actorUser -->|"HTTPS"| userapp
    actorAdmin -->|"HTTPS"| adminapp

    jetson -->|"HTTPS POST + X-Machine-Code + X-Machine-Key + Idempotency-Key"| api
    jetson <-->|"WSS Realtime - Trigger Gate dan Broadcast 5-Stage Step"| rt
    api -->|"Service Role Key via HTTP Data API / PgBouncer 6543"| pg
    rt -->|"WSS Push - Poin, Status Sesi, Live Step"| userapp
    rt -->|"WSS Push - Alert Anomali Baru"| adminapp
    userapp -->|"Sesi Auth"| auth
    adminapp -->|"Sesi Auth"| auth
```

### 3.3 Protokol Komunikasi Edge–Cloud (`ESP32 <-> NVIDIA Jetson <-> Backend`)
1. **Lapisan Aktuator & Sensor (`ESP32 DevKit` ↔ `NVIDIA Jetson` via `Serial UART / USB JSON`):**
   - `ESP32` bertindak sebagai *real-time hardware controller* yang membaca `Load Cell 5 kg + HX711` pada platform timbang terpisah (menunggu berat stabil untuk validasi sisa cairan/kontaminasi dan mendeteksi objek masuk), menggerakkan `Servo MG995 Pusher` (langkah *probe* pendek setelah berat stabil agar sensor induktif `LJ12A3-4-Z/BX` yang terpasang di kepala *pusher* dapat membaca keberadaan logam, serta dorongan penuh setelah *rotary chute* terposisi), menggerakkan `Servo MG995 Rotary Chute` di atas `Lazy Susan bearing 30 cm` menuju 1 dari 4 wadah susunan *arc*, membunyikan `Buzzer Aktif 5V`, memantau `4× Push Button`, serta me-render QR dan status layar ke `TFT LCD ILI9341`.
   - `NVIDIA Jetson` bertindak sebagai otak *Edge AI* dan gerbang jaringan: membaca frame `Webcam Logitech C270` di dalam ruang deteksi tertutup (`rangka kayu + panel plywood` + `Lampu LED 5V`), melakukan inferensi klasifikasi (`PET`, `ALUMINUM`, `CUP`, `UNKNOWN`), menggabungkan hasil visual + sensor berat (`HX711`) + hasil *probe* sensor logam (`LJ12A3-4-Z/BX`) untuk keputusan 4 jalur dalam `≤ 8 detik`, menghasilkan token QR HMAC secara lokal, menyimpan transaksi ke **SQLite lokal** sebelum dikirim ke cloud, dan berkomunikasi ke Supabase/Vercel.
   - Kontrak pesan `Serial UART / USB JSON` menggunakan bingkai JSON baris-per-baris (*newline-delimited JSON*) untuk perintah aktuator/UI (`PROBE_METAL`, `SORT_BIN:{PET|ALUMINUM|CUP|REJECT}`, `DISPLAY_STATE`, `BUZZER_ALERT`, `RESET_ACTUATORS`) dan event sensor (`IDLE_OBJECT_DETECTED`, `ITEM_WEIGHT`, `METAL_FLAG`, `SORT_DONE`, `BTN_EVENT`). Pada perintah `SORT_BIN`, firmware `ESP32` **memposisikan `MG995` *rotary chute* terlebih dahulu**, baru kemudian menggerakkan **`MG995` *pusher*** mendorong penuh kemasan ke corong pusat dan kembali ke posisi *home*.
2. **Lapisan Edge–Cloud (`NVIDIA Jetson` ↔ `Next.js API` & `Supabase Realtime`):**
   - *Upstream transaksi & telemetri:* Menggunakan `HTTPS POST` ke `/api/v1/machines/transactions` dan `/api/v1/machines/heartbeat` dengan otentikasi header `X-Machine-Code` + `X-Machine-Key` dan proteksi `Idempotency-Key`.
   - *Downstream aktivasi & sinkronisasi sesi:* Menggunakan koneksi `WSS` **Supabase Realtime** pada tabel `deposit_sessions` (latensi target `< 500 ms`), ditambah *Broadcast* 5-tahap ke channel `session:{session_id}`. Apabila WebSocket terputus, `Jetson` otomatis beralih sementara ke *fallback polling* `GET /api/v1/machines/active-session`.

### 3.4 Spesifikasi Perangkat Keras Final (`Checklist_Bahan_SIRKULA_V1 (1).xlsx`)

| Sub-Sistem | Komponen Final (`Checklist Bahan` & `Panduan Singkat`) | Peran Sistem & Spesifikasi Kunci | Status / Catatan `TBD` |
|---|---|---|---|
| **Kontroler Lokal** | `1× ESP32 DevKit` | Akuisisi sensor `HX711`/`LJ12A3`, kontrol PWM `2× MG995`, driver SPI `ILI9341`, pembacaan `4× Push Button`, `Buzzer 5V`. Simulasi awal Wokwi: `446873455534316545`. | **Pemetaan pin GPIO spesifik & penggunaan *expansion shield*: `TBD`** (menyesuaikan stok lab & tata letak elektronik). |
| **Edge AI Compute** | `1× NVIDIA Jetson` (pinjam Lab Kampus UNS) | Menjalankan model Computer Vision `C270`, token HMAC QR, antrean SQLite lokal, klien HTTPS & WSS Realtime. | **Model pasti Jetson (Nano/Orin/Xavier) & adaptor daya spesifik: `TBD`** (menyesuaikan unit pinjaman Lab UNS). |
| **Display & Tombol** | `1× TFT LCD ILI9341` + `4× Push Button` *(opsional)* + `1× Buzzer Aktif 5V` | Antarmuka pengguna di bodi mesin (5 state layar QR hingga ringkasan sesi, peringatan objek masuk saat idle, tombol aksi fisik, notifikasi audio). | Terkunci di kontrak state machine Bagian 4.2; pemakaian tombol fisik menyesuaikan antarmuka final. |
| **Visi & Ruang Deteksi** | `1× Webcam Logitech C270` (atau setara) + `1× Lampu LED 5V` | Ruang inspeksi tertutup berpencahayaan stabil `5V` di dalam panel/penutup `plywood` untuk klasifikasi visual kemasan. | Kalibrasi jarak & sudut kamera dilakukan saat uji ruang inspeksi. |
| **Sensor Validasi & Timbangan** | `1× Load Cell single-point 5 kg` + `1× Modul HX711` + platform timbang & dudukan + `1× Sensor induktif LJ12A3-4-Z/BX` *(di kepala pusher)* | Platform timbang terpisah dari rangka untuk cek berat stabil & sisa cairan (`min_weight_g`..`max_weight_g`); `LJ12A3-4-Z/BX` dipasang di kepala *pusher* untuk konfirmasi logam kaleng via langkah *probe* jarak dekat (`~4 mm`). | **Rangkaian pembagi tegangan / optocoupler output NPN `LJ12A3` ke GPIO `3.3V` ESP32 wajib diverifikasi saat rakit.** |
| **Input, Aktuator, & Wadah** | `Flap/pintu input pasif + engsel` & `ramp landai`; **Rotary:** `Lazy Susan bearing 30 cm`, `1× Servo MG995` + metal horn + plat tetap/putar + adaptor horn + corong penerima pusat + saluran U (*chute*); **Pusher:** `1× Servo MG995` + metal horn + lengan & kepala pendorong berlapis karet/foam + bracket; `4× Tempat sampah/penampung` susunan *arc* | Input gravitasi tanpa servo; *rotary chute* (`MG995`) memposisikan saluran U ke 1 dari 4 wadah susunan *arc* **terlebih dahulu**, lalu *pusher* (`MG995`) mendorong penuh kemasan setelah pembacaan berat selesai tanpa mendorong platform timbang. | **Sudut PWM per wadah, panjang lengan *pusher*, dan radius wadah: `TBD`** (diukur & diuji bersama kemasan aktual). |
| **Rangka & Daya** | `Kayu rangka utama` + `papan/plywood` + `sekrup/paku/siku` + `kaki penyangga`; `1× Power supply 12V`, `2× Buck converter` (1 jalur per servo), `1× Catu daya Jetson` sesuai tipe, `1 set Kabel, konektor, terminal, sakelar, dan sekring` | Struktur rangka kayu stabil dengan akses servis; distribusi daya 12V memisahkan jalur daya masing-masing servo `MG995` dari rel logika `ESP32`. | **Kapasitas arus PSU 12V & tipe *buck converter* (`XL4015` atau setara) wajib dihitung dari arus puncak `2× MG995`** (lihat Bagian 8.4). |

---

## 4. Alur Kerja & State Machine

### 4.1 Sequence Diagram End-to-End (Scan QR Dinamis, Multi-Item 5-Stage, & Penutupan Dua Arah)
Diagram urutan berikut menjelaskan alur wajib V1 dari *idle* hingga rotasi QR berikutnya, termasuk *Broadcast* 5-tahap langsung ke *Web App* serta tiga jalur penutupan sesi (`USER_BUTTON`, `MACHINE_BUTTON`, `IDLE_TIMEOUT`):

```mermaid
sequenceDiagram
    actor U as Pengguna Web App
    participant API as Next.js API Vercel
    participant DB as Supabase PostgreSQL
    participant RT as Supabase Realtime
    participant J as NVIDIA Jetson
    participant E as ESP32, Sensor, dan 2x MG995

    Note over J,E: 1. IDLE_QR_READY - Jetson buat token HMAC M01.ts36.hmac8 dan tampil di ILI9341
    opt Jika objek masuk saat IDLE (sebelum scan QR)
        U->>E: Kemasan melewati flap pasif ke platform timbang
        E->>E: Deteksi beban HX711 -> tampil peringatan di ILI9341 + bunyikan Buzzer 5V (tanpa sortir)
    end
    U->>API: 2. Scan QR -> POST /api/v1/sessions/claim
    API->>DB: 3. Verifikasi HMAC, cek nonce, lock mesin ACTIVE
    API-->>U: 4. 201 Created beserta session_id
    U->>RT: Subscribe channel session:session_id, deposit_sessions, dan point_ledger

    DB->>RT: 5. WAL trigger deposit_sessions status ACTIVE
    RT-->>J: 6. Push SESSION_ACTIVE kurang dari 500ms
    J->>E: 7. Aktifkan mode setor SESSION_ACTIVE di ILI9341 + bunyi Buzzer konfirmasi

    loop Multi-item setor selama sesi ACTIVE
        U->>E: 8. Masukkan kemasan lewat flap pasif & ramp ke platform timbang
        E-->>J: Broadcast trigger objek masuk -> OBJECT_DETECTED
        J-->>RT: Broadcast OBJECT_DETECTED ke channel session:session_id
        RT-->>U: Tampil tahap 1 di SessionPage

        J-->>RT: Broadcast AI_INSPECTING dan WEIGHT_MEASURING
        par Inspeksi visual & pembacaan berat stabil
            J->>J: 9a. Inferensi AI Vision Webcam C270
        and
            E->>E: 9b. Tunggu berat HX711 stabil lalu kirim ITEM_WEIGHT
            E-->>J: ITEM_WEIGHT (gram)
        end

        J-->>RT: Broadcast VALIDATING
        J->>E: 10. Perintah PROBE_METAL (setelah berat HX711 selesai)
        E->>E: Gerakkan MG995 Pusher pendek (<= 4mm) untuk baca LJ12A3-4-Z/BX di kepala pusher
        E-->>J: METAL_FLAG (true/false)
        J->>J: 11. Gabung visual + berat + logam + material_point_rules (<= 8 detik)

        J-->>RT: Broadcast SORTING_ACTUATING
        J->>E: 12. SORT_BIN - Putar MG995 Rotary Chute ke wadah target dulu, lalu MG995 Pusher dorong penuh ke corong + Buzzer
        E-->>J: SORT_DONE (kedua servo kembali ke posisi aman/home)
        J->>J: 13. Simpan transaksi ke SQLite lokal dengan Idempotency-Key
        J->>API: 14. POST /api/v1/machines/transactions
        API->>DB: 15. Panggil RPC atomik record_machine_deposit
        DB->>RT: 16. WAL trigger point_ledger
        RT-->>U: 17. Saldo poin bertambah realtime kurang dari 2 detik dan perpanjang last_activity_at
    end

    alt Jalur A - User klik Selesai di Web App
        U->>API: 18a. POST /api/v1/sessions/id/complete
        API->>DB: Update status COMPLETED dengan closed_reason USER_BUTTON
        DB->>RT: WAL trigger COMPLETED
        RT-->>J: Push SESSION_COMPLETED -> tampil SUMMARY 3 detik di ILI9341, rotasi QR baru
    else Jalur B - User tekan BTN-1 di Mesin atau Idle Timeout 120s
        E->>J: 18b. Event BTN-1 atau timer idle 120s habis
        J->>E: Tampil SUMMARY 3 detik di ILI9341 + reset aktuator ke home
        J->>API: POST /api/v1/machines/sessions/id/complete dengan closed_reason MACHINE_BUTTON atau IDLE_TIMEOUT
        API->>DB: Update status COMPLETED
        DB->>RT: WAL trigger COMPLETED
        RT-->>U: Push ke Web App -> tampilkan ringkasan sesi selesai
    end
```

### 4.2 State Machine `TFT LCD ILI9341` & Pemetaan `4× Push Button`
Layar `TFT LCD ILI9341` (`240×320`) dikendalikan oleh *state machine* 5 tampilan utama berikut agar sinkron penuh dengan status sesi di *Web App* dan *Backend*:

```mermaid
stateDiagram-v2
    [*] --> IDLE_QR_READY : Boot sistem / Sesi berakhir

    IDLE_QR_READY --> IDLE_QR_READY : Rotasi QR dinamis 120s / tekan BTN-2 Refresh QR / objek masuk saat idle -> Peringatan Layar + Buzzer
    IDLE_QR_READY --> SESSION_ACTIVE : User scan QR -> Realtime Push ACTIVE -> Buzzer & Layar Siap

    SESSION_ACTIVE --> INSPECTING : Kemasan masuk lewat flap pasif ke platform timbang
    INSPECTING --> RESULT : HX711 stabil -> probe LJ12A3 di Pusher + C270 -> Rotary Chute posisi dulu -> Pusher dorong penuh <= 8s
    RESULT --> SESSION_ACTIVE : Tampil hasil poin/tolak dan lanjut multi-item

    SESSION_ACTIVE --> SUMMARY : Klik Selesai Web App / tekan BTN-1 / Idle 120s
    SUMMARY --> IDLE_QR_READY : Tampil ringkasan 3 detik -> aktuator home & QR baru
```

**Spesifikasi 5 State Tampilan `TFT LCD ILI9341`:**
1. **`IDLE_QR_READY`:** Menampilkan kode QR dinamis berukuran besar (`M01.<ts36>.<hmac8>`, URL `~38` karakter agar cepat dipindai kamera ponsel) beserta instruksi *"Scan QR di Web App SIRKULA sebelum memasukkan kemasan"*. Berotasi otomatis setiap `120 detik` dan bersifat *single-use*. Jika `HX711` mendeteksi kemasan masuk sebelum QR dipindai, layar memunculkan overlay peringatan *"Scan QR terlebih dahulu!"* disertai bunyi `Buzzer Aktif 5V` tanpa menggerakkan servo pemilah.
2. **`SESSION_ACTIVE`:** Menampilkan nama pengguna, jumlah item yang sudah disetor, dan akumulasi poin sesi berjalan, disertai pesan *"Sesi aktif. Masukkan kemasan lewat flap input atau tekan Selesai"*.
3. **`INSPECTING`:** Menampilkan indikator proses *"Memeriksa kemasan..."* selama pembacaan `HX711`, *probe* `LJ12A3-4-Z/BX` di *pusher*, AI Vision `C270`, serta pemilahan oleh `MG995 Rotary Chute` + `MG995 Pusher` berlangsung (`≤ 8 detik`).
4. **`RESULT`:** Menampilkan keputusan per kemasan secara instan, misalnya *"Diterima: Botol PET (+X poin)"* atau *"Ditolak: Masih berisi cairan / objek asing"*, sebelum kembali ke `SESSION_ACTIVE` untuk kemasan berikutnya.
5. **`SUMMARY`:** Menampilkan *"Sesi Selesai! Total +Y poin. Terima kasih"* selama `3 detik`, memastikan kedua servo berada di posisi *home*/netral, lalu mesin otomatis kembali ke `IDLE_QR_READY` dengan token QR baru.

**Pemetaan Fungsi `4× Push Button` *(opsional sesuai antarmuka fisik)*:**

| Tombol | Warna / Label | Mode Berlaku | Aksi Perangkat Keras & Panggilan Sistem |
|---|---|---|---|
| **`BTN-1`** | Hijau / **Selesai** | `SESSION_ACTIVE` | Mengakhiri sesi aktif saat ini, menampilkan `SUMMARY` (`3 detik`), memastikan aktuator di posisi *home*, dan mengirim `POST /api/v1/machines/sessions/[id]/complete` dengan `closed_reason = 'MACHINE_BUTTON'`. |
| **`BTN-2`** | Biru / **Refresh QR** | `IDLE_QR_READY` | Memaksa rotasi token QR dinamis baru secara instan apabila kode QR di layar gagal terbaca atau pengguna meminta kode baru. |
| **`BTN-3`** | Kuning / **Kalibrasi Lab** | `IDLE_QR_READY` (tahan `3 detik`) | Mengaktifkan mode diagnostik/kalibrasi uji TKT: menampilkan pembacaan mentah gram `Load Cell HX711` dan status digital `LJ12A3-4-Z/BX` (saat *probe* *pusher*) pada layar tanpa mencatat transaksi atau mengkredit poin. |
| **`BTN-4`** | Merah / **Reset Aktuator** | Semua mode (darurat) | Melakukan *emergency reset* posisi `MG995 Pusher` kembali ke posisi *home* dan `MG995 Rotary Chute` kembali ke posisi netral apabila terjadi kemacetan mekanik ringan. |

### 4.3 Ketahanan Edge Offline: SQLite Buffering, `Idempotency-Key`, & Fallback Polling
Untuk memastikan target `100%` transaksi tercatat meski koneksi Wi-Fi kampus mengalami *drop* sesaat di jam sibuk `11.30–13.00`:
1. **Write-Ahead SQLite Queue di `NVIDIA Jetson`:** Setiap kemasan yang selesai dipilah wajib ditulis lebih dulu ke database SQLite lokal (`pending_transactions`) dengan UUID v4 unik sebagai **`idempotency_key`**.
2. **Safe Retry & Deduplikasi Server:** Worker pengirim di `Jetson` melakukan `POST /api/v1/machines/transactions` beserta header/field `Idempotency-Key`. Di sisi database, tabel `transactions` memiliki `UNIQUE INDEX` pada `idempotency_key` dan RPC `record_machine_deposit` menjalankan `ON CONFLICT (idempotency_key) DO NOTHING`. Jika retry terjadi akibat putus jaringan setelah server sebenarnya sudah commit, server mengembalikan data transaksi yang sudah ada tanpa menggandakan poin atau berat *batch*.
3. **Fallback Polling Dua Arah saat WebSocket Realtime Terputus:**
   - **Sisi Mesin (`Jetson`):** Jika koneksi WSS Supabase Realtime terputus, `Jetson` melakukan polling berkala ke `GET /api/v1/machines/active-session` untuk mendeteksi klaim sesi baru (`ACTIVE`) maupun penutupan dari *Web App* (`COMPLETED`).
   - **Sisi Pengguna (*Web App*):** Halaman `SessionPage` dan `HomePage` mengaktifkan fallback polling ringan ke `GET /api/v1/sessions/[id]` dan `GET /api/v1/users/me/summary` agar poin tetap terbarui dalam SLA `≤ 10 detik` walaupun jaringan seluler pengguna memblokir WebSocket.

---

## 5. Struktur Codebase Target & Panduan Migrasi

### 5.1 Pohon Direktori Target (`sirkula-web/`)
Sesuai `ADR-0004` dan `implementation_plan.md`, seluruh frontend (`apps/landing`, `apps/user`, `apps/admin`) dari `Roid-obi/Sirkula`, aset referensi `duitin-sampah-hackathon`, backend `/api/v1/*`, dan migrasi Supabase dikonsolidasikan ke satu aplikasi Next.js App Router:

```text
sirkula-web/
├── supabase/
│   ├── migrations/
│   │   ├── 001_init_sirkula_schema.sql      # 10 tabel inti, partial unique index, format SRK-YYYYMMDD-MXX-SEQ
│   │   └── 002_rls_and_atomic_rpcs.sql      # Zero-Trust RLS, Realtime publication, 3 ACID RPCs
│   └── seed.sql                             # RVM-UNS-01..04, rules (PET/ALUMINUM/CUP), katalog rewards awal
├── scripts/
│   └── mock-jetson-sender.py                # Simulator Jetson (Signed QR, Realtime 2-arah, Broadcast 5-step, SQLite)
├── src/
│   ├── middleware.ts                        # Cookie session guard: /app/* (USER), /admin/(protected)/* (ADMIN)
│   ├── styles/
│   │   ├── globals.css                      # @tailwind base/components/utilities + leaflet/dist/leaflet.css
│   │   ├── user.css                         # Scoped .theme-user (mobile-card, gmap-pin-*, user-select: none)
│   │   └── admin.css                        # Scoped .theme-admin (tokens.css, @layer base reset, components.css, map.css)
│   ├── app/
│   │   ├── layout.tsx                       # Root HTML, next/font/google (Geist & Geist_Mono), hidrasi tema
│   │   ├── (landing)/
│   │   │   ├── layout.tsx                   # Wrapper light-only .theme-landing
│   │   │   └── page.tsx                     # / (LandingPage)
│   │   ├── (user)/
│   │   │   ├── layout.tsx                   # Memuat user.css + wrapper .theme-user
│   │   │   ├── login/page.tsx               # /login
│   │   │   ├── register/page.tsx            # /register
│   │   │   └── app/
│   │   │       ├── layout.tsx               # AppLayout (mobile max-w-md shell + 5-tab bar; bypass pada /app/scan)
│   │   │       ├── page.tsx                 # /app (HomePage)
│   │   │       ├── setor/page.tsx           # /app/setor (opsional: pertahankan SetorPage atau arahkan ke /app/scan)
│   │   │       ├── scan/page.tsx            # /app/scan (ScanPage full-screen tanpa bottom bar)
│   │   │       ├── session/[id]/page.tsx    # /app/session/[id] (Realtime 5-stage + tombol "Selesai")
│   │   │       ├── transaksi/[id]/page.tsx  # /app/transaksi/[id] (rename dari /app/transaction/:id)
│   │   │       ├── lokasi/page.tsx          # /app/lokasi (memuat UserLocatorMap via next/dynamic)
│   │   │       ├── reward/
│   │   │       │   ├── page.tsx             # /app/reward
│   │   │       │   └── riwayat/page.tsx     # /app/reward/riwayat (rename dari /app/reward/history)
│   │   │       ├── riwayat/page.tsx         # /app/riwayat
│   │   │       ├── impact/page.tsx          # /app/impact
│   │   │       ├── profil/page.tsx          # /app/profil
│   │   │       └── bantuan/page.tsx         # /app/bantuan
│   │   ├── (admin)/
│   │   │   ├── layout.tsx                   # Memuat admin.css + wrapper .theme-admin + ToastProvider
│   │   │   └── admin/
│   │   │       ├── page.tsx                 # /admin (Admin LoginPage)
│   │   │       └── (protected)/
│   │   │           ├── layout.tsx           # AdminLayout (sidebar, topbar, toast)
│   │   │           ├── dashboard/page.tsx   # /admin/dashboard (memuat DashboardCharts via next/dynamic)
│   │   │           ├── mesin/page.tsx       # /admin/mesin (memuat AdminNetworkMap via next/dynamic + CUP bin)
│   │   │           ├── transaksi/page.tsx   # /admin/transaksi (SRK- ID + ekspor CSV)
│   │   │           ├── analitik/page.tsx    # /admin/analitik (sensor-real + CUP)
│   │   │           ├── reward/page.tsx      # /admin/reward (CRUD point-rules & rewards)
│   │   │           ├── pengumpulan/page.tsx # /admin/pengumpulan (siklus batch + physical_weight_g + <= 5%)
│   │   │           └── anomali/page.tsx     # /admin/anomali (PENDING/INVESTIGATING/RESOLVED)
│   │   └── api/v1/                          # 33 Path Unik / 37 Operasi HTTP Route Handlers
│   ├── components/
│   │   ├── landing/                         # LandingMap.tsx (client-only Leaflet) & komponen landing
│   │   ├── user/                            # UserLocatorMap.tsx (client-only Leaflet) & komponen PWA
│   │   └── admin/                           # AdminNetworkMap.tsx, DashboardCharts.tsx, AdminLayout, Toast
│   ├── server/
│   │   ├── supabase/{server.ts,admin.ts}    # @supabase/ssr user client vs Service Role Key admin client
│   │   ├── validators/*.ts                  # Skema validasi Zod untuk seluruh payload & query
│   │   ├── services/*.ts                    # Clean Architecture domain services (deposit, session, batch, anomaly)
│   │   └── utils/{hmac.ts,auth-guard.ts}    # Verifikasi HMAC QR, X-Machine-Key, dan Role Guard USER/ADMIN
│   ├── lib/
│   │   ├── supabase-browser.ts              # Browser client untuk Auth & Realtime subscription
│   │   └── formatting.ts                    # Porting @sirkula/shared-utils (formatNumber, formatRupiah, dll.)
│   └── types/                               # Porting @sirkula/shared-types (+ 'CUP', physicalWeightG, weightDiffPct)
└── package.json                             # next, react, @supabase/ssr, @supabase/supabase-js, zod, leaflet, chart.js, lucide-react
```

### 5.2 Peta Migrasi File-ke-File & Perbaikan Cacat Prototipe
Hasil verifikasi langsung terhadap repositori `Roid-obi/Sirkula` dan `amrudzr/duitin-sampah-hackathon` memetakan target migrasi dan perbaikan cacat kode berikut:

| File Sumber (`Sirkula` / `duitin-sampah-hackathon`) | Target Next.js (`sirkula-web/src/...`) | Penyesuaian Teknis, Perbaikan Bug, & Penyelarasan BRD |
|---|---|---|
| `Sirkula/packages/shared-types/src/*.ts` | `types/{material,machine,transaction,batch,anomaly,reward,session,user}.ts` | Tambah `'CUP'` ke `MaterialCategory`; tambah `cupCount`/`cupCap`/`cupKg` (`RvmMachine`), `totalCupCount` (`UserProfile`), `physicalWeightG` & `weightDiffPct` (`MaterialBatch`); selaraskan `AnomalyEvent.status` ke `'PENDING' \| 'INVESTIGATING' \| 'RESOLVED'`; dukung kode `SRK-YYYYMMDD-MXX-SEQ`. |
| `Sirkula/packages/shared-utils/src/formatting.ts` | `lib/formatting.ts` | Porting langsung fungsi `id-ID` (`formatNumber`, `formatRupiah`, `formatWeightKg`, `formatPoints`, `formatDateId`). |
| `Sirkula/packages/api-client/src/mockData.ts` & `apps/admin/src/data/adminStore.ts` | **Dipensiunkan** | Hapus seluruh data `MOCK_*` dan persistensi bisnis `localStorage`; gantikan dengan `fetch('/api/v1/...')` dan `lib/supabase-browser.ts`. Pertahankan hanya preferensi tema UI (`sirkula_theme`). |
| `Sirkula/apps/landing/src/pages/LandingPage.tsx` | `app/(landing)/page.tsx` + `components/landing/LandingMap.tsx` | Tambah `'use client'`; pisahkan `L.map` ke `LandingMap.tsx` dengan `next/dynamic(..., { ssr: false })`; ganti `import.meta.env.VITE_USER_APP_URL` / `VITE_ADMIN_APP_URL` dengan `<Link href="/app">` dan `<Link href="/admin">`; perbarui klaim `"2 Material"` menjadi 3 kategori (`Botol PET`, `Kaleng Aluminium`, `Plastik Cup`). |
| `Sirkula/apps/user/src/layouts/AppLayout.tsx` | `app/(user)/app/layout.tsx` | Ganti `NavLink`, `Outlet`, `useLocation` (`react-router-dom`) menjadi `next/link`, `{children}`, `usePathname()`. Kecualikan `/app/scan` agar tetap tampil *full-screen* tanpa *bottom bar*. |
| `Sirkula/apps/user/src/pages/{Login,Register}Page.tsx` | `app/(user)/login/page.tsx`, `app/(user)/register/page.tsx` | Ganti `useNavigate` dengan `useRouter`; hubungkan ke Supabase Auth & `POST /api/v1/auth/register`. |
| `Sirkula/apps/user/src/pages/HomePage.tsx` | `app/(user)/app/page.tsx` | Hubungkan ke `GET /api/v1/users/me/summary` & transaksi terbaru; tampilkan statistik `Plastik Cup`; arahkan tautan detail ke `/app/transaksi/[id]`. |
| `Sirkula/apps/user/src/pages/SetorPage.tsx` | `app/(user)/app/setor/page.tsx` *(opsional/dipertahankan)* | **Catatan migrasi:** rute `/app/setor` ada di `apps/user/src/App.tsx` namun terlewat pada tabel ringkas `implementation_plan.md`. Pertahankan di `/app/setor` dengan aturan `Plastik Cup`, atau lipat langsung ke panduan pra-scan di `/app/scan`. |
| `Sirkula/apps/user/src/pages/ScanPage.tsx` | `app/(user)/app/scan/page.tsx` | Hubungkan pemindai QR & input manual (`M01.<ts36>.<hmac8>`) ke `POST /api/v1/sessions/claim`, lalu arahkan ke `/app/session/[id]`. |
| `Sirkula/apps/user/src/pages/SessionPage.tsx` | `app/(user)/app/session/[id]/page.tsx` | Hapus simulasi `setTimeout` satu item; langganan ke Supabase Realtime (`Broadcast` 5-stage di `session:{session_id}` + `postgres_changes` di `deposit_sessions` & `point_ledger`); tambah alur multi-item, tampilan `CUP`, dan tombol **"Selesai"** (`POST /api/v1/sessions/[id]/complete`). |
| `Sirkula/apps/user/src/pages/LocationPage.tsx` | `app/(user)/app/lokasi/page.tsx` + `components/user/UserLocatorMap.tsx` | Pisahkan inisialisasi `L.map` ke `UserLocatorMap.tsx` via `next/dynamic(..., { ssr: false })`; ambil data dari `GET /api/v1/machines`; tampilkan bar kapasitas `CUP`. |
| `Sirkula/apps/user/src/pages/{History,TransactionDetail}Page.tsx` | `app/(user)/app/riwayat/page.tsx`, `app/(user)/app/transaksi/[id]/page.tsx` | **Rename rute:** `/app/transaction/:id` → **`/app/transaksi/[id]`**. Hubungkan ke `GET /api/v1/users/me/transactions` dan `[id]`. |
| `Sirkula/apps/user/src/pages/{Reward,RewardHistory}Page.tsx` | `app/(user)/app/reward/page.tsx`, `app/(user)/app/reward/riwayat/page.tsx` | **Rename rute:** `/app/reward/history` → **`/app/reward/riwayat`**. Hapus `useState` saldo lokal & kode acak klien; sambungkan ke `GET /api/v1/rewards`, `POST /api/v1/redemptions`, dan `GET /api/v1/users/me/redemptions`. |
| `Sirkula/apps/user/src/pages/{Impact,Profile,Help}Page.tsx` | `app/(user)/app/{impact,profil,bantuan}/page.tsx` | Tambah `totalCupCount` di `ImpactPage`; hilangkan `window.location.reload()` pada toggle tema di `ProfilePage`; cantumkan aturan `Plastik Cup` di `HelpPage`. |
| `Sirkula/apps/admin/src/pages/MapPage.tsx` | **Dihapus (*Dead Code*)** | File `MapPage.tsx` tidak pernah di-import/routed di `apps/admin/src/App.tsx` (`/peta` mengalihkan ke `/mesin?view=map`); jangan dimigrasikan. |
| `Sirkula/apps/admin/src/layouts/AdminLayout.tsx` + `AdminContext.tsx` | `app/(admin)/admin/(protected)/layout.tsx` + `components/admin/ToastProvider.tsx` | Ganti `NavLink`/`useLocation` dengan `next/link` & `usePathname()`; pindah `/login` ke `/admin` dan awali semua rute Admin dengan `/admin/*`; ganti state `localStorage` dengan data API nyata. |
| `Sirkula/apps/admin/src/pages/LoginPage.tsx` | `app/(admin)/admin/page.tsx` | Ganti form statis dengan login Supabase Auth + pengecekan role `ADMIN`. |
| `Sirkula/apps/admin/src/pages/DashboardPage.tsx` | `app/(admin)/admin/(protected)/dashboard/page.tsx` + `components/admin/DashboardCharts.tsx` | Pisahkan `Chart` (`chart.js/auto`) ke `DashboardCharts.tsx` via `next/dynamic(..., { ssr: false })`; sambung `GET /api/v1/admin/dashboard`; tambah seri `CUP`; seragamkan konversi Poin vs Rupiah (hilangkan pencampuran `rewardPoints * 10` vs nilai statis `Rp100`/`Rp300`). |
| `Sirkula/apps/admin/src/pages/MachinesPage.tsx` | `app/(admin)/admin/(protected)/mesin/page.tsx` + `components/admin/AdminNetworkMap.tsx` | Pisahkan `L.map` ke `AdminNetworkMap.tsx` via `next/dynamic(..., { ssr: false })`; perbaiki spesifikasi hardware mock dari `ESP32-S3 + OV2640 + IR` menjadi **`NVIDIA Jetson + ESP32 DevKit V1 + C270 + HX711 + LJ12A3`**; tambah kapasitas wadah `CUP`; sambung `/api/v1/admin/machines`. |
| `Sirkula/apps/admin/src/pages/TransactionsPage.tsx` | `app/(admin)/admin/(protected)/transaksi/page.tsx` | Tambah filter/badge `CUP`; gunakan format kode `SRK-YYYYMMDD-MXX-SEQ`; hubungkan tabel ke `GET /api/v1/admin/transactions` dan tombol ekspor ke `GET /api/v1/admin/transactions/export`. |
| `Sirkula/apps/admin/src/pages/AnalyticsPage.tsx` | `app/(admin)/admin/(protected)/analitik/page.tsx` | Hubungkan ke `GET /api/v1/admin/analytics`; tambah kategori `CUP`; **pulihkan prinsip sensor-real `duitin-sampah-hackathon/analitik.html`** dengan menghapus atau menandai secara eksplisit kartu klaim karbon EPA WARM (`CO2/kWh/oil`) yang ditambahkan di `Sirkula` tanpa dasar validasi di BRD. |
| `Sirkula/apps/admin/src/pages/RewardsPage.tsx` | `app/(admin)/admin/(protected)/reward/page.tsx` | **Perbaikan Bug:** lookup `editableRules['RULE-PET']` / `'RULE-ALU'` gagal mencocokkan ID `'RULE-PET-01'` / `'RULE-ALU-01'` sehingga simulator jatuh ke nilai hardcode (`3800`/`14500`, `10`/`20`). Perbaiki lookup berbasis `material_type` (`PET`, `ALUMINUM`, `CUP`), perbaiki tampilan rentang berat (`rule.material === 'PET'` salah melabeli `UNKNOWN` dan melewatkan `CUP`), kembalikan pemisah ribuan `id-ID` dari `reward.html`, dan sambungkan ke `/api/v1/admin/point-rules` + `/api/v1/admin/rewards`. |
| `Sirkula/apps/admin/src/pages/CollectionPage.tsx` | `app/(admin)/admin/(protected)/pengumpulan/page.tsx` | Tambah dukungan wadah `CUP`; tambahkan modal tutup *batch* dengan input wajib **`physical_weight_g`**, tampilkan **`weight_diff_pct`**, dan tampilkan status lolos (`≤ 5%`) atau anomali (`> 5%`) melalui `/api/v1/admin/batches`. |
| `Sirkula/apps/admin/src/pages/AnomaliesPage.tsx` | `app/(admin)/admin/(protected)/anomali/page.tsx` | **Perbaikan Status:** hilangkan ketidakcocokan `actionStatus` (`'Dibuka'\|'Diproses'\|'Selesai'`) pada `AdminContext.tsx` vs `AnomalyEvent.status` (`'PENDING'\|'INVESTIGATING'\|'RESOLVED'`) dan hapus *cast* `as any`. Tambahkan jenis anomali `WEIGHT_DEVIATION` (`> 5%`), lalu hubungkan ke `/api/v1/admin/anomalies`. |
| `duitin-sampah-hackathon/*.html`, `assets/js/*`, `assets/css/*` | ***Superseded (`ADR-0004`)*** | Tidak di-porting ulang karena `tokens.css`, `base.css`, `map.css` identik SHA-256 di `Sirkula/apps/admin`; dipertahankan sebagai referensi desain (`analitik.html`, `reward.html`, `PP_CUP` pada `data.js`). |

### 5.3 Strategi Isolasi CSS & Tema
Inspeksi terhadap `apps/landing/src/index.css`, `apps/user/src/index.css`, dan `apps/admin/src/styles/{tokens,base,components,map}.css` membuktikan adanya 5 sumber benturan CSS apabila dimuat global di `src/app/layout.tsx`:

1. **Pemisahan File & Pembungkus *Route Group*:**
   - `src/app/layout.tsx` hanya memuat `src/styles/globals.css` (`@tailwind base/components/utilities`, `leaflet/dist/leaflet.css`) serta font `Geist` dan `Geist_Mono` via `next/font/google` (menggantikan `<link>` Google Fonts pada 3 file `index.html`).
   - `src/app/(landing)/layout.tsx` membungkus anak dengan `<div className="theme-landing">` (*light-only*).
   - `src/app/(user)/layout.tsx` mengimpor `src/styles/user.css` dan membungkus anak dengan `<div className="theme-user">`.
   - `src/app/(admin)/layout.tsx` mengimpor `src/styles/admin.css` dan membungkus anak dengan `<div className="theme-admin">`.
2. **Pembungkusan Universal Reset `base.css` dalam `@layer base`:**
   - File `apps/admin/src/styles/base.css` memiliki aturan `* , *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }` di luar `@layer`. Dalam bundler Next.js, reset tanpa layer mengalahkan `@tailwind utilities` sehingga merusak kelas `p-*`, `m-*`, dan `space-y-*`. Pada `src/styles/admin.css`, seluruh reset dasar dibungkus dalam `@layer base { .theme-admin *, ... }` agar utilitas Tailwind tetap menang.
3. **Isolasi Variabel `:root` & Seleksi Teks (`user-select: none`):**
   - Token `:root` milik `apps/user` (`--radius: 0.75rem`, `--background: 210 20% 98%`) bertabrakan dengan token `:root` milik `apps/admin` (`--radius: 0.5rem`, `--background: 0 0% 100%`, `--sidebar-*`, `--chart-*`). Seluruh variabel dideklarasikan pada selektor `.theme-user { ... }` dan `.theme-admin { ... }`.
   - Aturan `user-select: none; -webkit-tap-highlight-color: transparent;` dan `.mobile-card` dari `apps/user/src/index.css` dibatasi ketat pada `.theme-user` agar operator Admin tetap dapat menyalin ID transaksi `SRK-...` dan `idempotency_key` pada tabel audit.
4. **Isolasi Override `.leaflet-*`:**
   - `apps/landing` (`.leaflet-container { z-index: 10; }`), `apps/user` (`.leaflet-container { z-index: 1; }`, `.leaflet-control-zoom a { width: 34px !important; }`), dan `apps/admin/src/styles/map.css` (`.leaflet-bar { ... !important }`, `.leaflet-popup-content-wrapper { ... !important }`, `.leaflet-popup-tip-container { display: none !important; }`) seluruhnya diberi prefiks scope `.theme-landing`, `.theme-user`, atau `.theme-admin` (termasuk `.theme-admin.dark .leaflet-tile-pane`).
5. **Manajemen Kelas `.dark`:**
   - Preferensi tema pada `localStorage('sirkula_theme')` diterapkan pada kontainer wrapper *Route Group* (`.theme-user.dark` atau `.theme-admin.dark`) secara reaktif lewat React state tanpa `window.location.reload()`, sementara `(landing)` tetap terang (*light-only*).

### 5.4 Panduan `next/dynamic(..., { ssr: false })` untuk Leaflet & Chart.js
Dalam Next.js App Router, komponen dengan `'use client'` tetap menjalani *pre-render* HTML di sisi server saat *build* maupun *request* awal. Karena `Sirkula` maupun `duitin-sampah-hackathon` mengimpor **`leaflet` (`1.9.4`) secara imperatif** (`import L from 'leaflet'`, tanpa `react-leaflet`) dan **`chart.js/auto` (`4.6.1`)** secara langsung di modul komponen, impor top-level tersebut akan memicu galat `ReferenceError: window is not defined`.

Setiap komponen peta dan grafik wajib dipisahkan ke modul khusus dan dipanggil menggunakan `next/dynamic`:

```ts
// Pola wajib untuk 3 komponen Leaflet & komponen Chart.js
import dynamic from 'next/dynamic';

const UserLocatorMap = dynamic(
  () => import('@/components/user/UserLocatorMap'),
  { ssr: false }
);
```

Daftar komponen yang wajib memakai `next/dynamic(..., { ssr: false })`:
1. `src/components/landing/LandingMap.tsx` (dipanggil di `/`) — peta radar lokasi RVM di halaman utama.
2. `src/components/user/UserLocatorMap.tsx` (dipanggil di `/app/lokasi`) — peta Leaflet lokasi RVM, penanda posisi pengguna, dan garis rute jalan kaki `L.polyline`.
3. `src/components/admin/AdminNetworkMap.tsx` (dipanggil di `/admin/mesin`) — peta topologi jaringan `HUB-UNS-HQ` + node RVM + switching tile terang/gelap.
4. `src/components/admin/DashboardCharts.tsx` (dipanggil di `/admin/dashboard`) — 2 kanvas `Chart.js` (grafik tren 14 hari `unit`/`kg` dan grafik donat komposisi material). *(Catatan: apabila `/admin/analitik` menggunakan grafik `Chart.js` alih-alih bar CSS Tailwind, modul grafiknya juga wajib dibungkus pola yang sama).*

### 5.5 Sinkronisasi Gap Kategori `'CUP'` (`Plastik Cup`) & Verifikasi Berat *Batch* (`≤ 5%`)
Gap paling krusial antara kode awal `Sirkula` dan `BRD-SIRKULA.md` adalah ketiadaan kategori ketiga **`CUP` (`Plastik Cup`)** dan ketiadaan alur **`physical_weight_g` (`≤ 5%`)**. Refactoring wajib dilakukan berurutan mulai dari `src/types/` agar compiler TypeScript (`tsc`) mengidentifikasi seluruh titik UI yang terdampak:
1. **`src/types/material.ts`:** Tetapkan enum kanonik backend/UI menjadi `'PET' | 'ALUMINUM' | 'CUP' | 'UNKNOWN'` dengan label tampilan `Botol PET`, `Kaleng Aluminium`, `Plastik Cup`, dan `Ditolak`.
2. **`src/types/machine.ts` & `user.ts`:** Tambahkan `cupCount`, `cupCap`, `cupKg` pada tipe mesin dan `totalCupCount` pada ringkasan profil pengguna.
3. **`src/types/batch.ts`:** Tambahkan `machineTotalWeightG`, `physicalWeightG`, `weightDiffPct`, dan `isAnomaly` sesuai tabel `batches`.
4. **Database Seed & UI:** Sertakan aturan awal `RULE-CUP-01` pada `supabase/seed.sql`, tampilkan bar kapasitas wadah `CUP` pada kartu mesin (`/app/lokasi` & `/admin/mesin`), tampilkan seri `CUP` pada dashboard/analitik/riwayat, serta tambahkan formulir tutup & verifikasi *batch* (`physical_weight_g`) di `/admin/pengumpulan`.

---

## 6. Desain Database & Keamanan

### 6.1 Entity Relationship Diagram (ERD — 10 Tabel Inti)
Skema database menggunakan 10 tabel tersinkron (`profiles`, `machines`, `material_point_rules`, `deposit_sessions`, `transactions`, `point_ledger`, `batches`, `anomaly_events`, `rewards`, `reward_redemptions`), di mana penyaluran *batch* disatukan pada kolom `destination_partner`, `notes`, dan `handed_over_at` di `BATCHES`, serta tabel `ANOMALY_EVENTS` ditambahkan untuk pencatatan insiden sensor, siklus `> 8s`, dan deviasi berat *batch* `> 5%`:

```mermaid
erDiagram
    PROFILES ||--o{ DEPOSIT_SESSIONS : "membuka"
    PROFILES ||--o{ POINT_LEDGER : "memiliki"
    PROFILES ||--o{ REWARD_REDEMPTIONS : "menukar"
    PROFILES ||--o{ MATERIAL_POINT_RULES : "mengatur"
    MACHINES ||--o{ DEPOSIT_SESSIONS : "melayani"
    MACHINES ||--o{ TRANSACTIONS : "mencatat"
    MACHINES ||--o{ BATCHES : "sumber"
    MACHINES ||--o{ ANOMALY_EVENTS : "memicu"
    DEPOSIT_SESSIONS ||--o{ TRANSACTIONS : "menghasilkan"
    TRANSACTIONS ||--o| POINT_LEDGER : "mengkreditkan"
    TRANSACTIONS ||--o{ ANOMALY_EVENTS : "terkait"
    BATCHES ||--o{ TRANSACTIONS : "mengelompokkan"
    BATCHES ||--o{ ANOMALY_EVENTS : "memicu"
    REWARDS ||--o{ REWARD_REDEMPTIONS : "direferensikan"

    PROFILES {
        uuid id PK
        string full_name
        string phone
        string avatar_url
        string role
        int points_balance
        timestamp created_at
    }

    MACHINES {
        uuid id PK
        string machine_code UK
        string name
        string zone
        float lat
        float lng
        string status
        string cv_model
        string wifi_rssi
        float temp_c
        float uptime_pct
        int pet_cap
        int alu_cap
        int cup_cap
        string api_key_hash
        string qr_hmac_secret_enc
        timestamp last_heartbeat
    }

    MATERIAL_POINT_RULES {
        uuid id PK
        string material_type UK
        string name
        int points_per_unit
        int est_market_price_per_kg
        int min_weight_g
        int max_weight_g
        boolean is_active
        uuid updated_by FK
        timestamp updated_at
    }

    DEPOSIT_SESSIONS {
        uuid id PK
        uuid user_id FK
        uuid machine_id FK
        string qr_nonce UK
        string status
        string closed_reason
        timestamp last_activity_at
        timestamp expires_at
        timestamp closed_at
    }

    TRANSACTIONS {
        uuid id PK
        string transaction_code UK
        string idempotency_key UK
        uuid machine_id FK
        uuid session_id FK
        uuid batch_id FK
        string material_type
        string status
        int weight_grams
        boolean metal_detected
        float vision_confidence
        string model_version
        jsonb verification_stages
        int cycle_duration_ms
        int points_awarded
        string reject_reason
        timestamp machine_timestamp
    }

    POINT_LEDGER {
        uuid id PK
        uuid user_id FK
        uuid transaction_id FK
        int delta_points
        string entry_type
        timestamp created_at
    }

    BATCHES {
        uuid id PK
        string batch_code UK
        uuid machine_id FK
        string material_type
        string status
        string destination_partner
        int container_count
        int machine_total_weight_g
        int physical_weight_g
        float weight_diff_pct
        boolean is_anomaly
        string notes
        timestamp handed_over_at
        timestamp created_at
    }

    ANOMALY_EVENTS {
        uuid id PK
        string code UK
        string type
        string severity
        uuid machine_id FK
        uuid transaction_id FK
        uuid batch_id FK
        string description
        string status
        string notes
        timestamp occurred_at
        timestamp resolved_at
    }

    REWARDS {
        uuid id PK
        string title
        string description
        string category
        int points_cost
        int stock
        boolean is_active
    }

    REWARD_REDEMPTIONS {
        uuid id PK
        uuid user_id FK
        uuid reward_id FK
        int points_spent
        string voucher_code UK
        string status
        timestamp created_at
    }
```

### 6.2 Konvensi ID Unik & Integritas Indeks
1. **Format ID Transaksi Unik (`BR-03`):** Setiap kemasan yang masuk (baik diterima maupun ditolak) mendapatkan kode unik berformat **`SRK-YYYYMMDD-<MACHINE_CODE>-<SEQ>`** (contoh: `SRK-20261206-M01-000142`), dijamin oleh `UNIQUE INDEX` pada `transactions(transaction_code)` dan dihasilkan secara deterministik di dalam Postgres RPC.
2. **Deduplikasi Edge (`Idempotency-Key`):** Kolom `transactions.idempotency_key` dilindungi `UNIQUE INDEX` untuk menjamin *retry* dari antrean SQLite `Jetson` tidak pernah menciptakan transaksi maupun kredit poin ganda.
3. **Partial Unique Index Anti-Double-Claim Mesin:**
   ```sql
   CREATE UNIQUE INDEX idx_active_session_per_machine
   ON deposit_sessions (machine_id)
   WHERE status = 'ACTIVE';
   ```
   Indeks parsial ini menjamin pada tingkat mesin database bahwa satu unit RVM hanya dapat memiliki tepat satu sesi `ACTIVE` pada satu waktu. Apabila pengguna kedua memindai QR ketika sesi pengguna pertama masih berjalan, klaim ditolak dengan `409 Conflict`.

### 6.3 Kebijakan Keamanan Zero-Trust RLS & Realtime Publication
- **Prinsip Zero-Trust Client:** Peran `anon` dan `authenticated` pada PostgREST **dilarang keras** melakukan `INSERT`, `UPDATE`, atau `DELETE` langsung terhadap `deposit_sessions`, `transactions`, `point_ledger`, `batches`, `anomaly_events`, `material_point_rules`, `rewards`, maupun `reward_redemptions`.
- **Kebijakan `SELECT` RLS:**
  - **Role `USER` (`authenticated`):** Hanya dapat membaca (`SELECT`) baris miliknya (`user_id = auth.uid()`) pada `profiles`, `deposit_sessions`, `transactions` (melalui relasi sesi), `point_ledger`, dan `reward_redemptions`, serta membaca data publik `machines`, `rewards` (`is_active = true`), dan `material_point_rules` (`is_active = true`).
  - **Role `ADMIN`:** Dapat melakukan `SELECT` seluruh data operasional untuk audit dan pemantauan.
- **Batas Eksekusi Mutasi:** Seluruh mutasi wajib melewati Next.js Route Handlers (`/api/v1/**`), divalidasi dengan skema `Zod`, diperiksa otorisasinya (`USER`, `ADMIN`, atau `X-Machine-Code` + `X-Machine-Key`), dan dieksekusi menggunakan **`SUPABASE_SERVICE_ROLE_KEY`** (server-only) lewat fungsi RPC atomik.
- **Realtime Publication (`002_rls_and_atomic_rpcs.sql`):** Tabel yang dipublikasikan ke WAL Supabase Realtime adalah **`deposit_sessions`**, **`point_ledger`**, dan **`anomaly_events`**.

### 6.4 Spesifikasi 3 Atomic Postgres RPCs
1. **`record_machine_deposit(...)`:**
   Berjalan dalam satu transaksi ACID tunggal ketika `POST /api/v1/machines/transactions` dipanggil:
   - Memeriksa `idempotency_key`; jika sudah ada (`ON CONFLICT (idempotency_key) DO NOTHING`), langsung mengembalikan catatan transaksi eksisting tanpa efek samping.
   - Memvalidasi bahwa `session_id` berstatus `ACTIVE` dan terhubung dengan `machine_id` pengirim.
   - Membaca aturan aktif pada `material_point_rules` untuk `material_type` (`PET`, `ALUMINUM`, `CUP`, `UNKNOWN`), memvalidasi rentang berat (`min_weight_g`..`max_weight_g`), dan membekukan nilai poin sebagai *snapshot* pada `transactions.points_awarded`.
   - Mengenerate `transaction_code` berformat `SRK-YYYYMMDD-MXX-SEQ` dan menyisipkan baris ke `transactions` (termasuk `verification_stages` JSONB dan `cycle_duration_ms`).
   - Jika valid/diterima (`ACCEPTED`), menyisipkan entri kredit ke `point_ledger` dan menambah `profiles.points_balance` secara atomik, serta menambah `machine_total_weight_g` dan `container_count` pada `batches` berstatus `OPEN` untuk kombinasi `(machine_id, material_type)` terkait (atau membuat batch `OPEN` baru jika belum ada).
   - Memperpanjang `deposit_sessions.last_activity_at = NOW()`.
   - Apabila terdeteksi anomali (mis. `cycle_duration_ms > 8000`, selisih sensor berat/logam tak wajar, atau status gagal), otomatis menyisipkan baris baru ke `anomaly_events`.
2. **`close_and_verify_batch(...)`:**
   Dipanggil saat Admin menutup/mengaudit *batch* wadah `20L` melalui `PATCH /api/v1/admin/batches/[id]`:
   - Menerima `physical_weight_g` dari penimbangan fisik dan memperbarui siklus status (`SEALED` → `IN_TRANSIT` → `DELIVERED`) beserta `destination_partner`, `notes`, dan `handed_over_at`.
   - Menghitung deviasi absolut persentase: `weight_diff_pct = ABS(physical_weight_g - machine_total_weight_g) / NULLIF(machine_total_weight_g, 0) * 100`.
   - Jika `weight_diff_pct > 5.0`, otomatis mengatur `batches.is_anomaly = true` dan membuat baris insiden `WEIGHT_DEVIATION` pada `anomaly_events` dalam transaksi yang sama.
3. **`redeem_reward(...)`:**
   Dipanggil saat pengguna menukar poin pada `POST /api/v1/redemptions`:
   - Mengunci baris `profiles` dan `rewards` menggunakan **`SELECT ... FOR UPDATE`** untuk mencegah *race condition* pada permintaan paralel.
   - Memverifikasi `rewards.is_active = true`, `rewards.stock > 0`, dan `profiles.points_balance >= rewards.points_cost`.
   - Mengurangi `profiles.points_balance` dan `rewards.stock` secara atomik, menulis entri debit ke `point_ledger`, mengenerate `voucher_code` unik (`SRK-RWD-...`), dan menyisipkan baris `PENDING` ke `reward_redemptions`.

---

## 7. Spesifikasi Kontrak API

> **Catatan Transparansi Dokumentasi:** Dokumen perencanaan awal (`adr-sirkula-v1.md` & `implementation_plan.md`) menyebut angka ringkas *"28 endpoint"*. Setelah disinkronkan penuh dengan seluruh halaman `Roid-obi/Sirkula` (`apps/user` & `apps/admin`) serta kebutuhan `BRD-SIRKULA.md`, matriks kontrak API final terdiri atas **33 path unik `/api/v1/*`** dengan **37 operasi HTTP** yang terdokumentasi utuh di bawah ini.

### 7.1 Kelompok A — Auth & Profil Pengguna (`(user)` — 6 Path, 7 Operasi)
Otentikasi: Supabase Auth *HttpOnly* session cookie (`@supabase/ssr`, Role `USER`), kecuali `/auth/register` (publik).

| Method & Path | Fungsi & Kaitan UI | Payload / Parameter Kunci & Respons |
|---|---|---|
| `POST /api/v1/auth/register` | Daftar akun baru (`RegisterPage`) → buat akun Supabase Auth + baris `profiles`. | Body: `{ name, email, phone, password }` → `201 Created { user, profile }`. |
| `GET /api/v1/users/me` | Profil lengkap + agregat dampak (`ProfilePage`, `ImpactPage`). | Mengembalikan `{ id, fullName, phone, avatarUrl, role, pointsBalance, totalTransactions, totalPetCount, totalAluCount, totalCupCount, totalWeightKg }`. |
| `PATCH /api/v1/users/me` | Perbarui nama, nomor WhatsApp, atau avatar (`ProfilePage`). | Body: `{ fullName?, phone?, avatarUrl? }` → `200 OK`. |
| `GET /api/v1/users/me/summary` | Ringkasan beranda (`HomePage`) & *fallback polling* poin `≤ 10 detik`. | Mengembalikan saldo terkini, jumlah item per kategori (`PET`, `ALUMINUM`, `CUP`), dan transaksi terbaru. |
| `GET /api/v1/users/me/transactions` | Riwayat transaksi setoran pengguna (`HistoryPage`). | Query: `?status=&material=&page=&limit=`. Mengembalikan daftar transaksi ber-ID `SRK-...`. |
| `GET /api/v1/users/me/transactions/[id]` | Detail transaksi beserta audit 5 tahap (`TransactionDetailPage`). | Mengembalikan `verificationStages` (5 tahap), `modelVersion`, `weightGrams`, `visionConfidence`, `pointsAwarded`. |
| `GET /api/v1/users/me/redemptions` | Riwayat penukaran reward & kode voucher (`RewardHistoryPage`). | Mengembalikan daftar `reward_redemptions` beserta `voucherCode` (`SRK-RWD-...`) dan `status`. |

### 7.2 Kelompok B — Lokasi Mesin, Sesi QR Dinamis, & Reward (`(user)` — 7 Path, 7 Operasi)
Otentikasi: Supabase Auth cookie (Role `USER`); `GET /api/v1/machines` dan `GET /api/v1/rewards` juga dapat dibaca pengguna terautentikasi atau publik sesuai kebutuhan landing/katalog.

| Method & Path | Fungsi & Kaitan UI | Payload / Parameter Kunci & Respons |
|---|---|---|
| `GET /api/v1/machines` | Daftar unit RVM untuk peta Leaflet (`LocationPage` & `LandingPage`). | Mengembalikan `machineCode`, `name`, `zone`, `lat`, `lng`, `status`, kapasitas `pet/alu/cup`, dan jam operasional. |
| `GET /api/v1/machines/[id]` | Detail 1 unit mesin sebelum/saat scan QR (`ScanPage`, `SessionPage`). | Mengembalikan detail status, aturan material aktif, dan kapasitas 4 wadah `20L`. |
| `POST /api/v1/sessions/claim` | Scan QR Dinamis (`M01.<ts36>.<hmac8>`) atau input kode manual (`ScanPage`). | Memverifikasi HMAC secret mesin, batas kadaluarsa token, dan `qr_nonce` *single-use*; mengunci mesin (`ACTIVE`). Mengembalikan `201 Created { session }`. |
| `GET /api/v1/sessions/[id]` | Detail sesi berjalan & daftar item masuk (`SessionPage` & *fallback polling*). | Mengembalikan status sesi (`ACTIVE` / `COMPLETED`), daftar transaksi sesi, dan total poin sesi. |
| `POST /api/v1/sessions/[id]/complete` | Tombol **"Selesai"** dari *Web App* (`SessionPage`). | Menutup sesi dengan `closed_reason = 'USER_BUTTON'`; WAL `deposit_sessions` memicu Realtime ke `Jetson` untuk menampilkan `SUMMARY` (`3 detik`) di `ILI9341` dan merotasi QR baru. |
| `GET /api/v1/rewards` | Daftar katalog hadiah aktif (`RewardPage`). | Mengembalikan `id`, `title`, `description`, `category`, `pointsCost`, `stock`, `isActive`. |
| `POST /api/v1/redemptions` | Penukaran poin atomik (`RewardPage`). | Body: `{ rewardId }`. Memanggil RPC `redeem_reward`; mengembalikan `201 Created { voucherCode, pointsSpent, remainingBalance }`. |

### 7.3 Kelompok C — Mesin AIoT (`NVIDIA Jetson` — 4 Path, 4 Operasi)
Otentikasi: Header wajib **`X-Machine-Code`** + **`X-Machine-Key`** (diverifikasi terhadap hash `machines.api_key_hash` di server).

| Method & Path | Fungsi & Kebutuhan Edge | Payload / Parameter Kunci & Respons |
|---|---|---|
| `GET /api/v1/machines/active-session` | *Fallback* pengecekan sesi `ACTIVE` / `COMPLETED` jika WSS Realtime terputus. | Mengembalikan sesi aktif saat ini (atau `null` bila idle) beserta `userId` dan `lastActivityAt`. |
| `POST /api/v1/machines/sessions/[id]/complete` | Penutupan sesi dari tombol fisik **`BTN-1`** atau *idle timeout* `120s`. | Body: `{ closedReason: 'MACHINE_BUTTON' \| 'IDLE_TIMEOUT' }`. Mengubah status ke `COMPLETED` agar *Web App* menampilkan ringkasan. |
| `POST /api/v1/machines/transactions` | Catat hasil pemilahan kemasan per item dan kredit poin atomik. | Body: `{ sessionId, idempotencyKey, materialType ('PET' \| 'ALUMINUM' \| 'CUP' \| 'UNKNOWN'), status, weightGrams, metalDetected, visionConfidence, modelVersion, cycleDurationMs, verificationStages, rejectReason?, machineTimestamp }`. Memanggil RPC `record_machine_deposit`. |
| `POST /api/v1/machines/heartbeat` | Telemetri kesehatan unit & bukti log uji awal `TKT 3b`. | Body: `{ status, tempC, wifiRssi, cvModel, uptimePct, sensorDiagnostics? }`. Memperbarui `machines.last_heartbeat` dan log uji. |

### 7.4 Kelompok D — Admin Dashboard (`ADMIN`) & Health (16 Path, 19 Operasi)
Otentikasi: Supabase Auth *HttpOnly* cookie dengan verifikasi **Role `ADMIN`** (`profiles.role = 'ADMIN'`), kecuali `GET /api/v1/health` yang terbuka untuk Vercel Cron / keep-alive.

| Method & Path | Fungsi & Kaitan UI (`(admin)`) | Payload / Parameter Kunci & Respons |
|---|---|---|
| `GET /api/v1/admin/dashboard` | KPI operasional (`DashboardPage`). | Mengembalikan `totalPetKg/Units`, `totalAluKg/Units`, `totalCupKg/Units`, `cleanRecyclingRatePct`, seri tren 14 hari, komposisi material, dan transaksi terbaru. |
| `GET /api/v1/admin/analytics` | Analitik harian & breakdown penolakan multi-modal (`AnalyticsPage`). | Mengembalikan statistik material (`units`/`kg`), akurasi CV, intersepsi cairan/benda asing, dan metrik sensor-real. |
| `GET /api/v1/admin/machines` | Monitoring seluruh node RVM (`MachinesPage`). | Mengembalikan daftar mesin, koordinat peta, telemetri, dan kapasitas wadah `PET/ALUMINUM/CUP`. |
| `PATCH /api/v1/admin/machines/[id]` | Ubah status unit atau reset counter wadah pasca-pengosongan (`MachinesPage`). | Body: `{ status?: 'online'\|'maintenance'\|'offline', resetBins?: boolean }`. |
| `GET /api/v1/admin/transactions` | Log audit transaksi ID unik (`TransactionsPage`). | Query: `?search=&status=&material=&page=&limit=`. |
| `GET /api/v1/admin/transactions/export` | Ekspor CSV transaksi untuk audit & bukti `TKT 3b/4` (`TransactionsPage`). | Mengembalikan `text/csv` dengan seluruh transaksi beserta `transaction_code` `SRK-...` dan *timestamp*. |
| `GET /api/v1/admin/point-rules` | Baca konfigurasi tarif poin & valuasi mitra (`RewardsPage`). | Mengembalikan daftar aturan (`PET`, `ALUMINUM`, `CUP`, `UNKNOWN`) beserta `pointsPerUnit` dan `estMarketPricePerKg`. |
| `PUT /api/v1/admin/point-rules` | Simpan pembaruan tarif poin & harga jual mitra (`RewardsPage`). | Body: array pembaruan `{ id, pointsPerUnit, estMarketPricePerKg, minWeightG?, maxWeightG? }`. |
| `PATCH /api/v1/admin/point-rules/[id]` | Toggle aktif/nonaktif aturan material (`RewardsPage`). | Body: `{ isActive: boolean }`. |
| `GET /api/v1/admin/rewards` | Daftar seluruh item katalog reward (`RewardsPage`). | Mengembalikan item aktif maupun nonaktif beserta stok terkini. |
| `POST /api/v1/admin/rewards` | Tambah item katalog reward baru (`RewardsPage`). | Body: `{ title, description, category, pointsCost, stock, isActive }`. |
| `PATCH /api/v1/admin/rewards/[id]` | Ubah stok, biaya poin, atau status item reward (`RewardsPage`). | Body: `{ title?, pointsCost?, stock?, isActive? }`. |
| `PATCH /api/v1/admin/redemptions/[id]` | Verifikasi/selesaikan klaim voucher pengguna. | Body: `{ status: 'COMPLETED' \| 'CANCELLED' }`. |
| `GET /api/v1/admin/batches` | Daftar riwayat *batch* + antrean mesin prioritas penuh `≥ 60%` (`CollectionPage`). | Mengembalikan daftar *batch* serta daftar wadah `20L` dengan utilisasi tinggi. |
| `POST /api/v1/admin/batches` | Buat tiket pengangkutan / segel *batch* baru (`CollectionPage`). | Body: `{ machineId, materialType, destinationPartner?, notes? }`. |
| `PATCH /api/v1/admin/batches/[id]` | Update siklus *batch* (`SEALED` → `IN_TRANSIT` → `DELIVERED`), input **`physical_weight_g`**, & cek deviasi `≤ 5%` (`CollectionPage`). | Body: `{ status?, physicalWeightG?, destinationPartner?, notes? }`. Memanggil RPC `close_and_verify_batch`. |
| `GET /api/v1/admin/anomalies` | Daftar log insiden anti-fraud, sensor, & deviasi berat (`AnomaliesPage`). | Query: `?status=PENDING\|INVESTIGATING\|RESOLVED&severity=`. |
| `PATCH /api/v1/admin/anomalies/[id]` | Ubah status penanganan insiden & catatan resolusi (`AnomaliesPage`). | Body: `{ status: 'PENDING'\|'INVESTIGATING'\|'RESOLVED', notes? }`. |
| `GET /api/v1/health` | *Health check* sistem & *keep-alive* Supabase Free Tier. | Menjalankan query ringan `SELECT 1` / cek koneksi DB; mengembalikan `200 OK { status: 'ok', timestamp }`. |

### 7.5 Kode Status Error Utama & Kontrak Supabase Realtime Broadcast

**Standar Respons Error HTTP:**
- **`400 Bad Request`:** Payload JSON tidak valid atau gagal melewati skema validasi `Zod` (mis. tipe material tidak dikenal atau `weightGrams < 0`).
- **`401 Unauthorized`:** Cookie sesi Supabase tidak ada/kadaluarsa, atau header `X-Machine-Code` / `X-Machine-Key` tidak cocok.
- **`403 Forbidden`:** Pengguna ber-role `USER` mencoba mengakses endpoint `/api/v1/admin/*`.
- **`409 Conflict`:** Mesin sedang diklaim sesi `ACTIVE` lain (*partial unique index*), `qr_nonce` sudah pernah dipakai, atau stok/saldo tidak mencukupi saat `redeem_reward`.
- **`422 Unprocessable Entity`:** Signature HMAC QR tidak valid, token QR melewati batas kadaluarsa, atau transaksi masuk untuk `session_id` yang sudah berstatus `COMPLETED`.

**Kontrak Supabase Realtime Broadcast (`session:{session_id}`):**
- Untuk menjaga siklus mesin `≤ 8 detik` tanpa membebani Vercel Serverless dengan 5 kali HTTP request per kemasan, `NVIDIA Jetson` mengirim event *Broadcast* ringan langsung ke channel **`session:{session_id}`** sementara status idle sebelum kemasan masuk diwakili oleh `WAITING_INSERT`:
  1. `OBJECT_DETECTED` — Objek terdeteksi masuk melewati *flap* pasif & *ramp* landai ke platform timbang ruang inspeksi.
  2. `AI_INSPECTING` — `Webcam C270` + model CV di `Jetson` mengklasifikasikan objek (`PET` / `ALUMINUM` / `CUP` / `UNKNOWN`).
  3. `WEIGHT_MEASURING` — `Load Cell 5 kg + HX711` pada platform timbang terpisah mengukur berat stabil untuk mendeteksi sisa cairan atau objek berlebih.
  4. `VALIDATING` — Setelah berat stabil, `MG995` *pusher* melakukan gerak pendek (*probe*) agar `LJ12A3-4-Z/BX` di kepala *pusher* membaca status logam, lalu `Jetson` menggabungkan hasil visual + berat + logam + `material_point_rules`.
  5. `SORTING_ACTUATING` — `MG995` *rotary chute* (`Lazy Susan 30 cm`) memposisikan saluran U ke 1 dari 4 wadah terlebih dahulu, lalu `MG995` *pusher* mendorong penuh kemasan ke corong pusat, dilanjutkan `POST /api/v1/machines/transactions` untuk hasil final yang permanen.

---

## 8. Keandalan, Observabilitas, Risiko & Mitigasi

### 8.1 *Cold Start* Serverless & *Connection Pooling* Vercel–Supabase
Pada jam puncak istirahat kuliah UNS (`11.30–13.00`), puluhan permintaan bersamaan dari Web App dan mesin dapat menyebabkan *connection exhaustion* jika Route Handler Next.js membuka koneksi TCP Postgres langsung (`port 5432`).
- **Mitigasi:** Seluruh Route Handler menggunakan **`supabase-js` melalui HTTP Data API (PostgREST/RPC)** atau koneksi pooler **PgBouncer Transaction Mode (`port 6543`)** apabila memakai driver SQL langsung, menghindari inisialisasi ORM berat (seperti Prisma/TypeORM), dan menargetkan eksekusi handler `< 500 ms` agar aman di bawah batas *execution timeout* `10 detik` pada Vercel Hobby.

### 8.2 Mitigasi *Auto-Pause* 7 Hari Supabase Free Tier
Proyek Supabase Cloud Free Tier otomatis dihentikan (*paused*) apabila tidak menerima aktivitas jaringan selama `7` hari berturut-turut, yang dapat melumpuhkan demo apabila terjadi jeda persiapan.
- **Mitigasi:** Endpoint ringan **`GET /api/v1/health`** dipanggil terjadwal oleh **Vercel Cron** (mis. harian) dan diperkuat oleh pengiriman berkala `POST /api/v1/machines/heartbeat` dari `NVIDIA Jetson` saat unit menyala.

### 8.3 Ketahanan Gangguan Wi-Fi Kampus & Observabilitas
- **Edge Buffering & Zero Data Loss:** `NVIDIA Jetson` menyimpan setiap transaksi ke **SQLite lokal** sebelum melakukan HTTP `POST`, sehingga gangguan Wi-Fi kampus tidak membuang catatan kemasan. Pengiriman ulang dengan `Idempotency-Key` memastikan `100%` transaksi tercatat tanpa duplikasi poin.
- **Fallback Konektivitas Dua Arah:** Ketersediaan `GET /api/v1/machines/active-session` dan `GET /api/v1/users/me/summary` menjamin alur sesi tetap selesai dan poin tetap terlihat `≤ 10 detik` bila WebSocket Realtime sempat terblokir firewall/Wi-Fi.
- **Observabilitas Operasional:** Telemetri `heartbeat` mencatat `temp_c`, `wifi_rssi`, `cv_model`, dan `uptime_pct` yang dapat dipantau di `/admin/mesin`, sedangkan seluruh kegagalan sensor, siklus melebihi `8 detik`, dan deviasi *batch* `> 5%` otomatis terekam di tabel `anomaly_events` (`/admin/anomali`).

### 8.4 Risiko Perangkat Keras, Daya, & Antarmuka (`BRD` Bagian 8.1 & `Checklist_Bahan_SIRKULA_V1 (1).xlsx`)
Berdasarkan audit terhadap `BRD-SIRKULA.md` Bagian 8.1 dan daftar bahan final pada `Checklist_Bahan_SIRKULA_V1 (1).xlsx` (sheet `Checklist Bahan` & `Panduan Singkat`), terdapat risiko fisik yang wajib dimitigasi sebelum perakitan dan uji TKT 4:

| Risiko Teridentifikasi | Sumber Fakta | Dampak ke Sistem & Telemetri | Mitigasi Wajib Sebelum Uji TKT 4 |
|---|---|---|---|
| **Kecukupan Kapasitas PSU `12V`** | `Checklist` baris 33 (*"jangan anggap 12V 5A pasti cukup"*) | Lonjakan arus saat `2× Servo MG995` bergerak/tertahan (*stall*) bersamaan dengan beban `ESP32`, `ILI9341`, `LED 5V`, `LJ12A3`, dan `Buzzer 5V` dapat menyebabkan *brownout* pada `ESP32`, memutus serial UART, dan mengganggu pembacaan `HX711`. | Hitung total arus puncak sebelum pembelian/perakitan (beri margin aman); pisahkan rel daya servo dari rel logika `ESP32`, pasang kapasitor penyangga serta sekring pengaman. |
| **Rating Arus & Pendinginan `2× Buck Converter`** | `Checklist` baris 34 & `Panduan Singkat` | Penurunan tegangan berlebih atau *thermal throttling* pada regulator step-down saat beban `2× MG995` beruntun dalam siklus `≤ 8 detik`. | Dedikasikan `1` buck converter per servo (`MG995 Rotary Chute` dan `MG995 Pusher` terpisah); pilih modul sesuai arus aktual servo (`XL4015` hanya dipakai jika rating arus + *heatsink* & aliran udara memadai) dan set tegangan output sesuai spesifikasi `MG995` (`~5–6V`). |
| **Item Daya/Proteksi & Catu Jetson** | `BRD` 8.1 baris 132; `Checklist` baris 35–36 | Adaptor daya `NVIDIA Jetson` (mengikuti unit pinjaman Lab UNS), kabel/konektor, terminal, sakelar utama, dan sekring tidak selalu tercakup dalam paket RAB awal. | Gunakan adaptor sesuai model Jetson pinjaman Lab UNS dan lengkapi sakelar + sekring utama sebelum uji beban penuh (alokasikan dari penghematan pos VPS/Domain `ADR-0001` bila diperlukan). |
| **Proteksi Tegangan & Penempatan `LJ12A3-4-Z/BX` di *Pusher*** | `Checklist` baris 29 | 1) `LJ12A3-4-Z/BX` (NPN NO) lazim disuplai `6–36V` sehingga koneksi langsung ke GPIO `3.3V` `ESP32` berisiko merusak pin.<br>2) Jarak deteksi sensor hanya `~4 mm` (lebih pendek untuk aluminium) dan kabel ikut bergerak bersama lengan *pusher*; gerakan *probe* berisiko menyenggol platform timbang atau menjatuhkan kemasan sebelum *rotary chute* terposisi. | 1) Wajib pasang rangkaian antarmuka pengaman (pembagi tegangan / dioda / *optocoupler* + *pull-up* ke `3.3V`).<br>2) Jalankan *probe* **hanya setelah `HX711` stabil** dengan jarak berhenti aman, pastikan jalur kabel fleksibel tidak tersangkut, dan pastikan *rotary chute* selesai memposisikan wadah sebelum *pusher* mendorong penuh. |
| **Kesesuaian Mekanik Final (`Rangka Kayu` + `Rotary Chute` + `Pusher`)** | `Checklist` baris 1–24 & `Panduan Singkat`; menggantikan rancangan awal `WorkSheet` Lembar 5 | Desain final mengunci `Rangka Kayu/Plywood` + `flap` pasif + `ramp` landai + platform timbang terpisah (`HX711`) + `Lazy Susan 30 cm` + `2× MG995` (*rotary chute* & *pusher*). Risiko utama: kemasan menghantam *load cell*, platform menyentuh rangka, torsi *pusher*/*rotary* kurang saat sudut *arc* jauh, atau siklus melebihi `8 detik`. | Buat *ramp* landai agar kemasan mendarat halus di platform; jaga celah bebas di seluruh sisi platform timbang; pastikan beban gravitasi ditopang `Lazy Susan` (servo hanya memutar); uji sudut 4 wadah susunan *arc* dan kekuatan dorong `MG995` terhadap kemasan aktual sebelum penguncian ukuran rangka. |

---

## 9. Strategi Pengujian & Kriteria Penerimaan V1

### 9.1 Peta Kesiapan Teknologi (`TKT 2` → `TKT 3b` → `TKT 4`)
Mengacu pada `BRD-SIRKULA.md` Bagian 1 & 7 serta `WorkSheet-SirkuLarp.md` Lembar 4 A dan 5 A:
- **Status Dasar (`TKT 2`):** Indikator **`TKT 3a = Ya`** telah terpenuhi melalui simulasi Wokwi sensor berat (`wokwi.com/projects/446873455534316545`) dan Dokumen Prototipe Awal. Namun **`TKT 3b = Tidak`** karena belum ada log uji awal beserta kondisi ujinya yang tersimpan secara persisten.
- **Mekanisme Pemenuhan `TKT 3b`:** Kombinasi endpoint `POST /api/v1/machines/heartbeat` + `POST /api/v1/machines/transactions` + **`GET /api/v1/admin/transactions/export` (CSV)** menghasilkan rekaman log uji terstempel waktu beserta parameter kondisi ujinya (`weight_grams`, `metal_detected`, `vision_confidence`, `cycle_duration_ms`).
- **Target Demo Day (`TKT 4`):** Seluruh komponen perangkat keras dan perangkat lunak terintegrasi diuji di lingkungan terkendali dan dibuktikan terhadap tabel metrik target `WorkSheet Lembar 2 D`.

### 9.2 Matriks Pengujian Otomatis (`sirkula-web`)

| Kelompok Uji | Skenario Uji Kunci | Kriteria Lulus |
|---|---|---|
| **1. Build & Type Safety** | `npm run typecheck` dan `npm run build` pada project tunggal `sirkula-web`. | `0` error TypeScript; enum `'PET' \| 'ALUMINUM' \| 'CUP' \| 'UNKNOWN'` sinkron di DB/API/UI; `0` error SSR `window is not defined` pada `LandingMap`, `UserLocatorMap`, `AdminNetworkMap`, dan `DashboardCharts`. |
| **2. Keamanan QR Dinamis, Lock, & Sesi Dua Arah** | Uji token HMAC `M01.<ts36>.<hmac8>` valid vs signature palsu vs kadaluarsa (`> 180s` diuji) vs `qr_nonce` duplikat; uji 2 pengguna scan bersamaan; uji tutup `USER_BUTTON`, `MACHINE_BUTTON` (`BTN-1`), dan `IDLE_TIMEOUT` (`120s`); kirim transaksi setelah sesi `COMPLETED`. | Token palsu/kadaluarsa ditolak (`422`), double-claim menghasilkan `409 Conflict`, ketiga metode penutupan menghasilkan `COMPLETED` di kedua sisi, transaksi pasca-`COMPLETED` ditolak (`422`). |
| **3. Idempotency & Snapshot Tarif Poin** | Kirim `50` transaksi uji + `5` pengulangan (*retry*) `idempotency_key` yang sama; ubah `points_per_unit` melalui `PUT /api/v1/admin/point-rules` lalu kirim transaksi baru. | Tepat `50` transaksi unik `SRK-...` tersimpan tanpa duplikasi saldo; nilai poin transaksi lama tetap utuh sesuai *snapshot* saat transaksi dibuat. |
| **4. Atomisitas Reward & Zero-Trust RLS** | Kirim request paralel ke `POST /api/v1/redemptions` saat stok `1` atau saldo pas-pasan; coba `INSERT`/`UPDATE` langsung ke `point_ledger` dan `transactions` menggunakan JWT role `USER` atau `anon`. | Saldo dan stok tidak pernah negatif (`409 Conflict` untuk request kalah); mutasi langsung dari klien ditolak 100% oleh kebijakan RLS. |
| **5. Deteksi Deviasi Berat *Batch* (`≤ 5%`)** | Tutup *batch* melalui `PATCH /api/v1/admin/batches/[id]` dengan deviasi berat fisik `4,9%` vs `5,1%` terhadap `machine_total_weight_g`. | Deviasi `4,9%` menghasilkan `is_anomaly = false`; deviasi `5,1%` otomatis mengeset `is_anomaly = true` dan menyisipkan baris `WEIGHT_DEVIATION` di `anomaly_events`. |

### 9.3 Matriks Uji End-to-End, Lapangan, & Kriteria Penerimaan V1 (`BRD` Bagian 3 & Bagian 9)
Sesuai `BRD-SIRKULA.md` Bagian 9 dan `WorkSheet-SirkuLarp.md` Lembar 5 A#4 (*Definisi Selesai*), Prototipe V1 dinyatakan lulus dan siap Demo Day apabila seluruh kriteria berikut terverifikasi:

| ID Uji | Skenario & Prosedur Uji | Target / Kriteria Penerimaan Wajib | Bukti Keluaran |
|---|---|---|---|
| **ACC-01** | **Uji E2E Alur Utuh (`Single-Origin` + Simulator / Mesin):** Jalankan *web app* (`/`, `/app/scan`, `/app/session/[id]`, `/admin/*`) bersama `scripts/mock-jetson-sender.py` atau mesin fisik (`scan QR → AI Vision C270 + HX711 stabil + probe LJ12A3 di pusher → MG995 Rotary Chute + MG995 Pusher → poin Web App → log Admin`, serta uji penolakan peringatan layar/buzzer saat objek masuk kondisi idle). | Alur berjalan mulus dari awal hingga akhir tanpa *workaround*; `Web App` dan `Admin Dashboard` berstatus *online*. | Tangkapan layar / log sesi aktif + video cadangan `2` menit. |
| **ACC-02** | **Uji Keandalan Beruntun (`20` Kemasan):** Masukkan `20` kemasan campuran secara berturut-turut dalam kondisi operasi normal. | `20` kemasan terpilah ke 4 wadah `20L` tanpa intervensi manual maupun kemacetan. | Log transaksi berurutan & rekaman uji. |
| **ACC-03** | **Uji Akurasi Pemilahan (`100` Kemasan — `Lembar 2 D`):** Uji `100` kemasan campuran (`≥ 25` per kategori `PET`, `ALUMINUM`, `CUP` + objek asing/cairan). | Akurasi pemilahan 3 kategori **`≥ 90%`** (naik dari baseline `18%`). | Tabel *confusion matrix* tercetak & ekspor CSV. |
| **ACC-04** | **Uji Ketertelusuran ID & Deviasi *Batch* (`50` Transaksi — `Lembar 2 B & 2 D`):** Audit `50` transaksi uji di *Admin Dashboard*, kemudian timbang fisik wadah `20L` dan input `physical_weight_g`. | **`100%`** transaksi memiliki ID unik `SRK-YYYYMMDD-MXX-SEQ`, masuk *batch* sesuai jenis, dan selisih berat log mesin vs timbangan fisik **`≤ 5%`**. | Ekspor CSV dari `/api/v1/admin/transactions/export` + catatan *batch* di `/admin/pengumpulan`. |
| **ACC-05** | **Uji Latensi Siklus Mesin (`30` Percobaan — `Lembar 2 D`):** Ukur durasi dari objek masuk hingga servo selesai mengarahkan kemasan berdasarkan timestamp `ESP32` & `Jetson`. | Waktu proses per kemasan **`≤ 8 detik`** (membaik dari baseline `±15 detik`). | Kolom `cycle_duration_ms` (`≤ 8000`) pada log `30` percobaan. |
| **ACC-06** | **Uji Latensi Kredit Poin (`20` Pengguna × `10` Setoran — `Lembar 2 B`):** Uji `20` pengguna melakukan `10` setoran via scan QR dinamis. | Poin masuk ke *Web App* dalam **`≤ 10 detik`** setelah setor (target arsitektur Realtime push `< 2 detik`) dan `100%` cocok dengan log mesin. | Log `point_ledger` vs timestamp transaksi mesin. |
| **ACC-07** | **Uji Pilot Lapangan `4` Minggu (`Lembar 1 B`):** Survei ulang `120` responden UNS dan evaluasi pengguna aktif/transaksi *Web App* pasca-pilot. | Penurunan mahasiswa yang membawa kemasan ke kos/tempat tak jelas dari **`68%` (`82/120`) menjadi `≤ 30%`**. | Laporan hasil survei ulang + agregat transaksi *Web App*. |
