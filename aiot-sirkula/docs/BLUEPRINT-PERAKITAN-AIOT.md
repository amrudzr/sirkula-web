# Modul & Blueprint Perangkaian Teknis dan Pemasangan AIoT — SIRKULA V1

**Status Dokumen:** Panduan Praktis Perakitan Fisik, Kelistrikan, & Integrasi Edge AIoT  
**Acuan Utama:** [ARCHITECTURE.md](../../docs/ARCHITECTURE.md) & `Checklist_Bahan_SIRKULA_V1 (1).xlsx`  
**Target Siklus Mesin:** `≤ 8 detik` per kemasan (`4` jalur susunan *arc*: `PET`, `ALUMINUM`, `CUP`, `Ditolak`)

---

## Ringkasan Arsitektur Fisik & Aliran Material

Seluruh sistem AIoT SIRKULA V1 dibagi menjadi **5 zona fisik** yang bekerja berurutan dari atas ke bawah dengan bantuan gravitasi, dikendalikan oleh `ESP32 DevKit` (*real-time sensor & aktuator*) dan `NVIDIA Jetson` (*Edge AI Vision, QR HMAC, SQLite queue, & cloud sync*).

```mermaid
flowchart TB
    subgraph Z1["Zona 1: Input Depan (Tanpa Servo)"]
        flap["Flap Input Pasif Berengsel (Gravitasi)"]
        ramp["Ramp Landai Halus (Anti-Bentur Load Cell)"]
        flap --> ramp
    end

    subgraph Z2["Zona 2: Ruang Inspeksi & Timbangan"]
        led["Lampu LED 5V (Pencahayaan Stabil)"]
        cam["Webcam Logitech C270 (Top / Angled View)"]
        plat["Platform Timbang Terpisah (Celah >= 5mm dari Rangka)"]
        lc["Load Cell Single-Point 5 kg + Modul HX711"]
        plat --- lc
    end

    subgraph Z3["Zona 3: Pusher & Sensor Logam"]
        pusher["Servo MG995 Pusher + Lengan + Kepala Busa/Karet"]
        lj["Sensor Induktif LJ12A3-4-Z/BX (Terpasang di Kepala Pusher)"]
        pusher --- lj
    end

    subgraph Z4["Zona 4: Rotary Chute (Lazy Susan 30 cm)"]
        corong["Corong Penerima Pusat"]
        chute["Saluran U (U-Chute) di Atas Plat Putar"]
        rotary["Lazy Susan Bearing 30 cm + Servo MG995 Rotary"]
        corong --> chute --- rotary
    end

    subgraph Z5["Zona 5: 4 Wadah Penampung (Susunan Arc)"]
        b1["Wadah 1: PET"]
        b2["Wadah 2: ALUMINUM"]
        b3["Wadah 3: CUP"]
        b4["Wadah 4: Ditolak (UNKNOWN)"]
    end

    ramp --> plat
    plat -->|"1. Timbang stabil -> 2. Probe LJ12A3 <= 4mm -> 3. Dorong penuh setelah chute siap"| corong
    chute --> b1
    chute --> b2
    chute --> b3
    chute --> b4
```

**Aturan Emas Operasi Mekanik (Wajib Dipatuhi):**
1. **Kondisi Idle (`IDLE_QR_READY`):** Karena pintu masuk memakai *flap* pasif tanpa servo pengunci, apabila kemasan diletakkan di platform timbang sebelum pengguna scan QR, `ESP32` **tidak menjalankan servo dan tidak mencatat poin** — hanya menyalakan peringatan di layar `TFT LCD ILI9341` dan `Buzzer Aktif 5V`.
2. **Saat Sesi Aktif (`SESSION_ACTIVE`):**
   - Langkah 1: Tunggu berat `Load Cell + HX711` **stabil** terlebih dahulu (bersamaan dengan pengambilan frame `Webcam C270`).
   - Langkah 2: Jalankan `MG995 Pusher` bergerak pendek (*probe* `≤ 4 mm`) mendekati kemasan untuk membaca `LJ12A3-4-Z/BX` **tanpa menjatuhkan kemasan dari platform**.
   - Langkah 3: **`MG995 Rotary Chute` memposisikan saluran U ke wadah target terlebih dahulu**.
   - Langkah 4: Baru setelah *rotary chute* terposisi, **`MG995 Pusher` mendorong penuh kemasan** masuk ke corong pusat lalu kembali ke posisi *home*.

---

## Modul 1 — Blueprint Mekanik & Panduan Pembuatan Rangka

> [!IMPORTANT]
> **Aturan Ukur Sebelum Potong (*Measure-First Rule*):** Jangan menentukan ukuran potongan kayu rangka sebelum 4 komponen utama diukur fisiknya terlebih dahulu: **(1)** diameter & tinggi 4 wadah susunan *arc*, **(2)** diameter `Lazy Susan bearing 30 cm` + panjang *U-chute*, **(3)** dimensi `Load Cell 5 kg` + platform timbang, dan **(4)** tinggi botol PET 1,5 L / kaleng terbesar.

### 1.1 Tata Letak Vertikal (Tampak Samping / Potongan)

```text
+---------------------------------------------------------------+
|  PANEL ATAS / RUANG INSPEKSI (Tertutup Plywood + Akses Servis)|
|   [LED 5V]                  [Webcam C270]                     |
|                                  |  (arah pandang ke platform)|
|  [Flap Pasif]                    v                            |
|   /  (Engsel)      +---------------------------+              |
|  /___ Ramp Landai _|   Kemasan di Platform     |  [Kepala     |
|                    |   Timbang (terpisah)      |<- Pusher +   |
|                    +-------------+-------------+   LJ12A3]    |
|                        |  Load Cell 5kg  |        (MG995 #2)  |
|                        |  (Baut ke Rangka|                    |
|                        +-----------------+                    |
|                                 | (Lubang jatuh ke corong)    |
|                         \       |       /                     |
|                          \ Corong Pusat/                      |
|                           \___________/                       |
|                     [Saluran Pengarah U-Chute]                |
|            +----------------------------------------+         |
|            | Plat Putar Atas  ===  Lazy Susan 30cm  |         |
|            | Plat Tetap Bawah ===  [MG995 #1 Horn]  |         |
|            +----------------------------------------+         |
|               /         |              |          \           |
|          [Wadah 1]  [Wadah 2]      [Wadah 3]   [Wadah 4]      |
|            (PET)    (ALUMINUM)       (CUP)     (Ditolak)      |
+---------------------------------------------------------------+
|  KOTAK ELEKTRONIK TERPISAH (Samping/Belakang, Berventilasi)   |
|  [Jetson] [ESP32] [PSU 12V] [2x Buck] [Terminal, Sakelar]     |
+---------------------------------------------------------------+
```

### 1.2 Tata Letak Wadah Susunan *Arc* & *Rotary Chute* (Tampak Atas)

* Susun **4 wadah penampung** membentuk busur (*arc*) di depan/samping-depan pusat `Lazy Susan 30 cm` agar seluruh target tercakup dalam rentang gerak efektif **`Servo MG995` (`0°–180°`)**.
* Contoh pembagian sudut awal *(wajib dikalibrasi ulang saat perakitan sesuai lebar mulut wadah)*:
  * **Wadah 1 (`PET`)**: `~30°`
  * **Wadah 2 (`ALUMINUM`)**: `~70°`
  * **Wadah 3 (`CUP`)**: `~110°`
  * **Wadah 4 (`Ditolak / UNKNOWN`)**: `~150°`
  * **Posisi Netral / Home**: `~90°` (atau sudut terakhir yang paling dekat ke tengah busur).
* **Penumpuan Beban Rotary:** Seluruh berat plat putar, corong, saluran U, dan kemasan yang meluncur **ditopang oleh `Lazy Susan bearing 30 cm`**, bukan oleh poros `MG995`. `MG995` dipasang di bawah/tengah dengan **metal servo horn + adaptor horn** hanya untuk meneruskan torsi putar ke plat atas.

### 1.3 Checklist Pemasangan Mekanik Kritis
1. **Rangka Kayu & Alas (`Checklist` #18–21):** Pastikan rangka kayu utama kaku, kaki penyangga rata agar mesin tidak goyang saat servo bergerak, dan panel belakang/samping dibuat berengsel/lepas-pasang sebagai akses servis.
2. **Flap Pasif & Ramp Landai (`Checklist` #22–23):** Kemiringan *ramp* cukup untuk membuat botol plastik/kaleng kosong meluncur sampai tengah platform timbang, tetapi cukup landai agar tidak menghantam *load cell* secara keras. Lapisi *flap* engsel agar otomatis menutup kembali oleh gravitasi.
3. **Platform Timbang & Load Cell (`Checklist` #14–17):**
   * Pasang sisi **tetap** `Load Cell 5 kg` ke balok dudukan rangka menggunakan *spacer* (`~5–10 mm`) agar badan load cell tidak menempel ke kayu.
   * Pasang sisi **bebas** (ujung dengan panah beban mengarah ke bawah) ke pelat platform timbang.
   * Sisakan **celah udara minimal `5 mm`** di seluruh keliling platform timbang — **platform tidak boleh menyentuh dinding ruang inspeksi, *ramp*, atau tepi corong**.
4. **Pusher & Sensor `LJ12A3-4-Z/BX` (`Checklist` #9–13, #29):**
   * Pasang bracket `MG995 Pusher` di samping platform timbang pada ketinggian tengah badan botol/kaleng (`~3–5 cm` di atas permukaan platform).
   * Gunakan lengan & kepala pendorong berbahan **non-logam** (kayu tipis/akrilik/plastik) + lapisan karet/foam untuk meredam benturan.
   * Buat dudukan `LJ12A3-4-Z/BX` di tengah kepala *pusher* sehingga muka biru sensor sejajar permukaan foam (atau tersembunyi maks `1 mm` di balik ceruk foam).
   * **Bebaskan radius `15–20 mm` di sekitar ujung sensor dari baut/sekrup logam** agar sensor tidak salah baca terhadap komponen mesin sendiri!
   * Berikan kelonggaran kabel (*loop* fleksibel) pada 3 kabel sensor agar tidak tertarik saat *pusher* bergerak dari posisi *home* ke *probe* hingga dorongan penuh.
5. **Ruang Inspeksi (`Checklist` #27–28):** Cat atau lapisi dinding dalam ruang inspeksi dengan warna gelap/matte non-reflektif (`plywood` dicat doff) dan pasang `Lampu LED 5V` di atas sedemikian rupa sehingga tidak memantul langsung ke lensa `Webcam Logitech C270`.

---

## Modul 2 — Blueprint Catu Daya, Anggaran Arus, & Proteksi

### 2.1 Estimasi Kebutuhan Daya (*Power Budget*)

| Jalur Daya | Perangkat Terhubung | Tegangan | Estimasi Arus Normal | Estimasi Arus Puncak / *Stall* | Catatan Teknis |
|---|---|---|---|---|---|
| **Adaptor Khusus Jetson** | `NVIDIA Jetson` (sesuai unit Lab UNS) | Sesuai unit (`5V`/`12V`/`19V`) | ~`1.5A – 2.5A` | ~`3.0A – 4.0A` | **Dipisah total** dari PSU 12V servo agar *voltage drop* servo tidak me-reboot Jetson. |
| **PSU `12V` → Buck #1** | `Servo MG995 #1` (*Rotary Chute*) | Output **`5.5V – 6.0V`** | ~`0.3A – 0.5A` | ~`1.5A` | Dedicated 1 buck converter (`XL4015` + heatsink atau setara `≥ 3A` kontinu). |
| **PSU `12V` → Buck #2** | `Servo MG995 #2` (*Pusher*) | Output **`5.5V – 6.0V`** | ~`0.3A – 0.5A` | ~`1.5A` | Dedicated 1 buck converter terpisah dari Servo #1. |
| **PSU `12V` Langsung** | `LJ12A3-4-Z/BX` (Cokelat `VCC`) | **`12V DC`** | ~`15 mA` | ~`20 mA` | Suplai `12V` memberi stabilitas deteksi optimal; output Hitam **wajib** diproteksi ke `3.3V`. |
| **USB Jetson (atau Buck `5V` #3)** | `ESP32 DevKit` + `TFT ILI9341` + `HX711` + `Buzzer 5V` + `LED 5V` | **`5V DC`** | ~`0.5A – 0.8A` | ~`1.2A` | Jika `LED 5V` berdaya besar (`> 500 mA`), suplai `LED 5V` & `Buzzer 5V` dari regulator `5V` terpisah (bukan dari port USB Jetson). |

**Perhitungan Kapasitas PSU `12V`:**
- Saat 2 servo bergerak/puncak bersamaan (`2 × 6V × 1.5A = 18W` → di sisi `12V` efisiensi 85% ≈ `1.76A`) + `LJ12A3` (`0.02A`) + bila `LED 5V`/`Buzzer`/`ESP32` ikut disuplai lewat step-down `5V` (`~0.6A` di sisi `12V`) = total puncak **`~2.4A – 3.0A`** pada rel `12V` (dan bisa menyentuh `~3.5A–4.0A` bila kedua servo *stall* bersamaan).
- **Keputusan Daya:** Hitung daya aktual lampu `LED 5V` yang dibeli dan ukur arus *stall* `MG995` saat uji beban. Gunakan **PSU `12V` minimal `5A (60W)`** (atau **`12V 8A–10A`** untuk margin dingin yang aman jika `LED 5V` cukup besar atau beban mekanik berat). Jangan mengasumsikan PSU `12V 5A` pasti aman tanpa cek suhu & tegangan saat 2 servo bergerak beruntun.

### 2.2 Blueprint Pengkabelan Daya (*Power Distribution Diagram*)

```mermaid
flowchart LR
    AC["PLN 220V AC"] --> SW["Sakelar Utama + Sekring (Fuse)"]
    SW --> PSU["PSU 12V DC (Minimal 5A+, Ukur Beban Aktual)"]
    SW --> ADJ["Adaptor Khusus NVIDIA Jetson"]

    PSU -->|"+12V via Terminal Block"| BK1["Buck Converter #1 (Set 5.8V) + Cap 1000uF"]
    PSU -->|"+12V via Terminal Block"| BK2["Buck Converter #2 (Set 5.8V) + Cap 1000uF"]
    PSU -->|"+12V"| LJ_VCC["LJ12A3 Kabel Cokelat (VCC)"]
    PSU -->|"+12V (Opsional jika LED besar)"| BK3["Buck/Regulator 5V untuk LED & Buzzer"]

    BK1 -->|"+5.8V (Merah)"| S1["MG995 Rotary Chute"]
    BK2 -->|"+5.8V (Merah)"| S2["MG995 Pusher"]
    BK3 -->|"+5V"| LED["Lampu LED 5V & Buzzer 5V"]

    ADJ --> JET["NVIDIA Jetson"]
    JET <-->|"Kabel USB Data + 5V Logic"| ESP["ESP32 DevKit"]

    GND["STAR COMMON GROUND (Terminal Block Negatif)"]
    PSU --- GND
    BK1 --- GND
    BK2 --- GND
    BK3 --- GND
    S1 --- GND
    S2 --- GND
    LJ_VCC --- GND
    ESP --- GND
```

> [!CAUTION]
> **Larangan Keras Pengkabelan Daya:**
> 1. **JANGAN PERNAH** menyambungkan output `+5.8V` dari Buck Converter servo ke pin `5V`/`VIN` atau `3V3` milik `ESP32`. Rel daya servo dan rel logika `ESP32` **harus terpisah**, hanya **`GND`** yang disatukan pada terminal *star-ground*.
> 2. **Putar trimpot Buck Converter sambil diukur multimeter** ke `5.5V – 6.0V` **sebelum** kabel servo ditancapkan (tegangan bawaan pabrik sering berada di `12V` atau `9V` yang langsung membakar `MG995`!).
> 3. **Pasang kapasitor elektrolit `1000 µF / 16V` (atau `25V`)** di output masing-masing buck converter servo untuk meredam lonjakan arus awal (*inrush current*) agar tegangan tidak jatuh mendadak.

---

## Modul 3 — Blueprint Elektronika, Pinout ESP32, & Rangkaian Antarmuka

### 3.1 Pemetaan Pin GPIO `ESP32 DevKit` (Bebas Konflik & Aman Boot)

Pemetaan ini menghindari pin internal flash (`GPIO 6–11`) dan pin *strapping* sensitif (`GPIO 0, 2, 12, 15`), serta kompatibel dengan **ESP32 DevKit 30-pin maupun 38-pin**.

| Komponen | Pin Modul | Pin `ESP32 DevKit` | Arah / Mode | Tegangan Aman & Catatan |
|---|---|---|---|---|
| **Serial Jetson** | `USB Micro-B / Type-C` | `UART0` (`GPIO 1/3` via USB) | Bidirectional | `115200 bps` NDJSON langsung ke port USB `NVIDIA Jetson`. |
| **TFT LCD ILI9341** | `VCC` | `3V3` *(atau `5V` jika ada LDO)* | Power | Cek label PCB ILI9341; **sinyal SPI wajib `3.3V`**. |
| | `GND` | `GND` | Ground | Ke Common GND. |
| | `MOSI (SDI)` | **`GPIO 23`** | Output (`VSPI`) | Data SPI ke layar. |
| | `SCK` | **`GPIO 18`** | Output (`VSPI`) | Clock SPI. |
| | `MISO (SDO)` | **`GPIO 19`** | Input (`VSPI`) | Opsional (boleh dilepas jika tidak baca layar). |
| | `CS` | **`GPIO 5`** | Output | Chip Select. |
| | `DC (A0/RS)` | **`GPIO 16`** | Output | Data/Command select. |
| | `RESET` | **`GPIO 17`** | Output | Hardware reset LCD. |
| | `LED` (Backlight) | **`GPIO 4`** *(atau `3V3`)* | Output | Pakai `GPIO 4` (via resistor/transistor) atau sambung ke `3.3V` via resistor pembatas sesuai modul. |
| **Load Cell + HX711** | `VCC` | **`3V3`** | Power | **Gunakan `3.3V` pada `VCC` HX711** agar `DOUT` tidak mengeluarkan `5V` ke ESP32. |
| | `GND` | `GND` | Ground | Ke Common GND. |
| | `DT (DOUT)` | **`GPIO 32`** | Input | Data berat 24-bit. |
| | `SCK` | **`GPIO 33`** | Output | Clock HX711. |
| **Induktif `LJ12A3-4-Z/BX`** | `Hitam (Signal)` | **`GPIO 34`** *(via proteksi)* | Input-Only | **WAJIB** lewat Optocoupler `PC817` atau Dioda Blocking + Pull-up `10 kΩ` ke `3.3V`! |
| **Servo `MG995 #1`** | `Sinyal (Oranye/Kuning)` | **`GPIO 25`** | Output PWM `50Hz` | Daya Merah/Cokelat hanya dari Buck Converter #1 (`5.8V`) + Common GND. |
| **Servo `MG995 #2`** | `Sinyal (Oranye/Kuning)` | **`GPIO 26`** | Output PWM `50Hz` | Daya Merah/Cokelat hanya dari Buck Converter #2 (`5.8V`) + Common GND. |
| **Buzzer Aktif 5V** | `Kontrol Transistor` | **`GPIO 27`** | Output Digital | Lewat resistor `1 kΩ` ke basis transistor NPN `BC547`/`2N2222`. |
| **Tombol `BTN-1` (Selesai)** | `Terminal 1` | **`GPIO 13`** | `INPUT_PULLUP` | Terminal 2 ke `GND` (aktif `LOW`). |
| **Tombol `BTN-2` (Refresh QR)** | `Terminal 1` | **`GPIO 14`** | `INPUT_PULLUP` | Terminal 2 ke `GND` (aktif `LOW`). |
| **Tombol `BTN-3` (Kalibrasi)** | `Terminal 1` | **`GPIO 21`** | `INPUT_PULLUP` | Terminal 2 ke `GND` (aktif `LOW`, tahan `3 detik`). |
| **Tombol `BTN-4` (Reset)** | `Terminal 1` | **`GPIO 22`** | `INPUT_PULLUP` | Terminal 2 ke `GND` (aktif `LOW`). |

---

### 3.2 Skema Wajib Proteksi Sensor Induktif `LJ12A3-4-Z/BX` ke `ESP32 (3.3V)`

Sensor `LJ12A3-4-Z/BX` (NPN Normally Open) disuplai `12V`. Banyak varian memiliki *internal pull-up* ke `12V` pada kabel hitamnya. **Pilih salah satu dari dua rangkaian pengaman berikut:**

#### Opsi A — Menggunakan Optocoupler `PC817` (Rekomendasi Terbaik — Isolasi Total)
```text
+12V PSU ----[ R1 = 1 kOhm ]----+
                                |
                          (Pin 1: Anoda LED)
                              PC817
                         (Pin 2: Katoda LED)
                                |
Kabel Hitam LJ12A3 -------------+   (Saat logam terdeteksi, Hitam -> GND -> LED menyala)

3.3V ESP32 --[ R2 = 10 kOhm ]---+--- Pin 4 (Collector PC817) ---> Ke GPIO 34 ESP32
                                |
GND ESP32 ----------------------+--- Pin 3 (Emitter PC817)

Kabel Cokelat LJ12A3 ---> +12V PSU
Kabel Biru LJ12A3    ---> Common GND
```
*Pembacaan di Firmware:* Tidak ada logam = `GPIO 34` terbaca **`HIGH` (`3.3V`)**; Logam terdeteksi = `GPIO 34` terbaca **`LOW` (`~0.1V`)**.

#### Opsi B — Menggunakan Dioda Pengaman `1N4148` / `1N5819` + Pull-up `3.3V` (Sangat Praktis)
```text
                                      3.3V ESP32
                                          |
                                     [ R = 10 kOhm ]
                                          |
GPIO 34 ESP32 ----+----|>|----+-----------+  <-- PERHATIKAN ARAH DIODA!
                Anoda  Dioda  Katoda             (Garis/Katoda menghadap ke sensor!)
              (1N4148 / 1N5819)           |
                                    Kabel Hitam LJ12A3

Kabel Cokelat LJ12A3 ---> +12V PSU
Kabel Biru LJ12A3    ---> Common GND
```
*Cara kerja:* Saat sensor idle (`12V` atau *floating*), dioda memblokir tegangan `12V` agar tidak masuk ke `ESP32`, sementara `R 10 kΩ` menjaga `GPIO 34` tetap `3.3V` (`HIGH`). Saat logam terdeteksi, kabel hitam turun ke `0V` sehingga arus mengalir dari `GPIO 34` melewati dioda ke `GND`, membuat `GPIO 34` terbaca `LOW` (`~0.3V–0.7V`) — **aman 100% untuk ESP32**.

---

### 3.3 Skema Driver `Buzzer Aktif 5V` & Penyambungan `Load Cell HX711`

**1. Driver Buzzer Aktif `5V` (Transistor NPN `BC547` / `2N2222`):**
```text
+5V (Rel 5V) ---> (+) Buzzer Aktif 5V (-) ---> Collector (NPN)
                                                   |
GPIO 27 ESP32 ---[ R = 1 kOhm ]---> Base (NPN)     |
                                                   v
                                              Emitter (NPN) ---> Common GND
```
*(Mengapa perlu transistor? Karena buzzer aktif 5V sering menarik `20–35 mA` dan butuh `5V` penuh agar bunyi nyaring, sedangkan GPIO ESP32 berlogika `3.3V` dengan batas arus pin aman ~`12–20 mA`).*

**2. Penyambungan 4 Kabel `Load Cell 5 kg` ke `HX711`:**
| Warna Kabel Load Cell *(Standar Umum)* | Terminal `HX711` | Fungsi |
|---|---|---|
| **Merah (`Red`)** | `E+` | Eksitasi Positif |
| **Hitam (`Black`)** | `E-` | Eksitasi Negatif |
| **Putih (`White`)** | `A-` | Sinyal Jembatan `-` |
| **Hijau (`Green`)** | `A+` | Sinyal Jembatan `+` |

*(Catatan: Jika setelah diuji di Serial Monitor nilai berat justru menjadi **negatif** saat platform ditekan, balikkan kabel `A+` dan `A-` atau ubah tanda faktor kalibrasi di firmware).*

---

## Modul 4 — Blueprint Integrasi `NVIDIA Jetson ↔ ESP32` & Siklus `≤ 8 Detik`

### 4.1 Pengkabelan Komunikasi Edge

```text
+-----------------------------------+       USB Data Cable       +-------------------------+
|          NVIDIA JETSON            |<==========================>|      ESP32 DEVKIT       |
|  - Adaptor Jetson Sendiri         |  Serial 115200 bps NDJSON  |  - HX711 (32, 33)       |
|  - USB Port 1 -> Webcam C270      |  (/dev/ttyUSB0 or ttyACM0) |  - LJ12A3 (34)          |
|  - USB Port 2 -> ESP32 DevKit     |                            |  - 2x MG995 (25, 26)    |
|  - Wi-Fi / LAN -> Vercel/Supabase |                            |  - ILI9341 (SPI)        |
+-----------------------------------+                            |  - 4x Btn + Buzzer (27) |
                                                                 +-------------------------+
```

### 4.2 Alokasi Anggaran Waktu Siklus (`Target ≤ 8.000 ms`)

| Tahap | Aktor | Deskripsi Aksi | Target Durasi |
|---|---|---|---|
| **1. Stabilisasi Berat** | `ESP32 (HX711)` + `Jetson (C270)` | Kemasan mendarat lewat *ramp* → tunggu `HX711` stabil (rata-rata bergerak 5–8 sampel) paralel dengan inferensi `C270`. | `~1.2 – 2.0 detik` |
| **2. Probe Logam** | `ESP32 (MG995 Pusher + LJ12A3)` | *Pusher* maju ke sudut `PROBE` (`≤ 4 mm` dari badan kemasan), baca `LJ12A3` (`3` kali sampling debounce), kirim `METAL_FLAG`. | `~0.6 – 1.0 detik` |
| **3. Keputusan Multi-Modal** | `Jetson` | Gabung `C270` + `ITEM_WEIGHT` + `METAL_FLAG` + aturan `material_point_rules` → pilih bin (`PET`/`ALUMINUM`/`CUP`/`REJECT`). | `< 0.2 detik` |
| **4. Posisi Rotary Chute** | `ESP32 (MG995 Rotary)` | **Putar `MG995 Rotary Chute` ke sudut wadah target terlebih dahulu** dan tunggu settle (`~400–800 ms`). | `~0.8 – 1.2 detik` |
| **5. Dorong Penuh & Home** | `ESP32 (MG995 Pusher)` | `MG995 Pusher` dorong penuh kemasan masuk corong pusat → bunyi `Buzzer` → kembali ke posisi `HOME`. | `~1.2 – 1.5 detik` |
| **6. Sync Transaksi** | `Jetson → SQLite → API` | Tulis SQLite lokal + kirim `POST /api/v1/machines/transactions` + update layar `RESULT`. | `~0.5 – 1.0 detik` |
| **Total Siklus Per Item** | **End-to-End Mesin** | **Dari kemasan stabil di platform s.d. kembali siap item berikutnya** | **`~4.5 – 6.9 detik` (`< 8 detik` aman!)** |

### 4.3 Kontrak Pesan Serial (`115200 bps`, 1 JSON per baris)

**Perintah `Jetson → ESP32`:**
- `{"cmd":"DISPLAY_STATE","state":"IDLE_QR_READY","qr":"M01.xxx.yyyyyyyy","msg":"Scan QR dulu"}`
- `{"cmd":"DISPLAY_STATE","state":"SESSION_ACTIVE","user":"Budi","items":1,"points":15}`
- `{"cmd":"DISPLAY_STATE","state":"IDLE_OBJECT_ALERT","msg":"Scan QR sebelum setor!"}`
- `{"cmd":"PROBE_METAL","reqId":"..."}`
- `{"cmd":"SORT_BIN","bin":"ALUMINUM","reqId":"..."}` *(ESP32 memutar Rotary Chute dulu, lalu dorong penuh Pusher, lalu kembali Home)*
- `{"cmd":"BUZZER_ALERT","pattern":"WARN|ACCEPT|REJECT"}`
- `{"cmd":"RESET_ACTUATORS"}`

**Event `ESP32 → Jetson`:**
- `{"evt":"IDLE_OBJECT_DETECTED","weightGrams":18.5}` *(memicu peringatan layar/buzzer tanpa sortir)*
- `{"evt":"OBJECT_DETECTED","weightGrams":18.5}` *(saat sesi aktif)*
- `{"evt":"ITEM_WEIGHT","weightGrams":18.4,"stable":true}`
- `{"evt":"METAL_FLAG","reqId":"...","metalDetected":true}`
- `{"evt":"SORT_DONE","reqId":"...","bin":"ALUMINUM","durationMs":1950}`
- `{"evt":"BTN_EVENT","button":"BTN-1|BTN-2|BTN-3|BTN-4","action":"PRESS|HOLD_3S"}`

---

## Modul 5 — SOP Perakitan Bertahap, Kalibrasi, & Checklist Keselamatan

### Tahap 1 — *Bench Test* Elektronik di Meja (Wajib Sebelum Dipasang ke Kayu)
1. **Set Buck Converter Tanpa Beban:** Hubungkan PSU `12V` ke input kedua Buck Converter. Putar potensio hingga multimeter menunjukkan **`5.80V`** (rentang aman `5.5V–6.0V`) di kedua output. Matikan PSU, pasang kapasitor `1000 µF` di output.
2. **Uji Rangkaian Pengaman `LJ12A3-4-Z/BX`:** Hubungkan sensor ke `12V` + rangkaian proteksi (Opsi A/B) **tanpa menyambung ke `GPIO 34` dulu**. Ukur titik output ke GPIO memakai multimeter: pastikan saat kosong terbaca **`~3.3V`** (JANGAN pernah `> 3.5V`!) dan saat kaleng aluminium didekatkan (`1–2 mm`) turun menjadi **`< 0.7V`**. Baru sambung ke `GPIO 34`.
3. **Uji `HX711` + `Load Cell`:** Sambung `HX711` ke `3.3V` (`GPIO 32/33`). Letakkan beban pembanding diketahui (misal botol air `500 g` / anak timbangan `100 g`), catat faktor kalibrasi hingga selisih pembacaan `≤ 1 g`.
4. **Uji `2× MG995` Tanpa Beban:** Pastikan *horn* belum dipasang ke mekanik, tes gerakan `0° → 90° → 180°` lewat `GPIO 25` & `GPIO 26` sambil memantau tidak ada *reset* pada `ESP32`.
5. **Uji `ILI9341`, `Buzzer 5V`, & `4× Button`:** Verifikasi QR tampil tajam di layar `240×320`, buzzer berbunyi jelas lewat driver NPN, dan keempat tombol merespons tanpa *bounce*.

### Tahap 2 — Pemasangan Fisik ke Rangka Kayu & Kalibrasi Sudut
1. **Rakit Zona Bawah (`Lazy Susan` + `4 Wadah Arc` + `Rotary Chute`):** Pasang *rotary servo* di titik tengah plat bawah, hubungkan horn ke plat atas, pasang corong pusat dan saluran U. Catat 4 sudut PWM (`PET`, `ALUMINUM`, `CUP`, `Ditolak`) di mana saluran U tepat mengarah ke tengah bukaan masing-masing wadah.
2. **Pasang `Load Cell` & Platform Timbang:** Pastikan celah keliling `≥ 5 mm` bebas gesekan, lakukan *tare* ulang setelah platform terpasang.
3. **Pasang `MG995 Pusher` + `LJ12A3`:** Tentukan dan simpan 3 konstanta sudut di firmware:
   - `PUSHER_HOME_DEG`: Posisi mundur penuh di luar area jatuh *ramp*.
   - `PUSHER_PROBE_DEG`: Posisi maju tipis sehingga kepala foam/sensor menyentuh/berada `≤ 2 mm` dari badan botol/kaleng di atas platform **tanpa menggeser/menjatuhkan kemasan**. Uji dengan kaleng aluminium kecil & besar!
   - `PUSHER_PUSH_DEG`: Posisi dorong penuh agar kemasan jatuh mulus ke corong pusat tanpa menyenggol platform timbang ke rangka.
4. **Pasang Ruang Inspeksi, `Webcam C270`, `LED 5V`, *Ramp*, & *Flap* Pasif:** Atur posisi `C270` agar seluruh area platform timbang masuk frame tanpa distorsi berlebih atau silau lampu.

### Tahap 3 — Checklist Inspeksi Keselamatan (*Pre-Power-On & Commissioning*)

- [ ] Tidak ada kabel `> 3.3V` yang terhubung langsung ke pin GPIO `ESP32` (terutama kabel Hitam `LJ12A3` dan `DOUT HX711`).
- [ ] Output kedua Buck Converter servo terverifikasi **`5.5V – 6.0V`**, terpisah dari pin `5V/VIN` `ESP32`, dan `Common GND` tersambung di terminal blok.
- [ ] Sekring (*fuse*) terpasang di jalur masuk PSU `12V` + sakelar utama berfungsi.
- [ ] Platform timbang tidak menyentuh rangka/dinding/*ramp* di semua sisi (`HX711` kembali ke `0 ± 1 g` setelah ditekan ringan).
- [ ] Radius `15–20 mm` di sekitar ujung sensor `LJ12A3` bebas baut/plat logam; kabel sensor di *pusher* bergerak bebas tanpa terjepit.
- [ ] Uji 3 skenario wajib sebelum *Acceptance Test* (`ACC-01` s.d. `ACC-05`):
  1. Masukkan botol saat `IDLE_QR_READY` → **hanya bunyi buzzer + peringatan layar `ILI9341`** (servo diam, poin tidak bertambah).
  2. Scan QR → masukkan `PET`, `ALUMINUM` (kaleng kosong), `CUP`, dan `botol berisi air` → pastikan `Rotary Chute` bergerak dulu, baru `Pusher` mendorong penuh, seluruh siklus `≤ 8 detik`, dan kaleng aluminium terdeteksi oleh `LJ12A3` saat langkah *probe*.
  3. Tekan `BTN-4` (*Reset Aktuator*) → kedua `MG995` langsung kembali ke posisi *home*/netral.
