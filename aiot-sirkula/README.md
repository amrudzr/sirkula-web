# AIoT SIRKULA V1 (`ESP32` + `NVIDIA Jetson`)

Dokumentasi arsitektur fisik, mekanik, elektronika, dan integrasi perangkat keras **Smart Reverse Vending Machine (RVM) SIRKULA V1**.

> **Status:** Tahap dokumentasi & blueprint perakitan. Implementasi *firmware* `ESP32` dan *edge service* `NVIDIA Jetson` akan dibangun pada iterasi berikutnya.

---

## Struktur Direktori

```text
aiot-sirkula/
├── README.md                              # Ringkasan desain & indeks dokumentasi AIoT
└── docs/
    ├── BLUEPRINT-PERAKITAN-AIOT.md        # Modul perakitan mekanik, power budget, pinout GPIO, & skema proteksi LJ12A3
    └── BLUEPRINT-PERAKITAN-AIOT.docx      # Versi dokumen Word dari blueprint perakitan AIoT
```

---

## Ringkasan Desain Final (Terkunci)
* **Rangka & Input:** Rangka kayu + papan/plywood, *flap* input pasif gravitasi + *ramp* landai (tanpa servo pintu masuk).
* **Perilaku Saat Idle (`IDLE_QR_READY`):** Jika kemasan diletakkan di platform timbang sebelum scan QR, `ESP32` hanya memicu **peringatan layar `ILI9341` + `Buzzer 5V`** tanpa menyortir dan tanpa kredit poin.
* **Urutan Pemilahan Aktif (`≤ 8 detik`):**
  1. `HX711` menimbang berat hingga stabil (paralel dengan frame `Webcam C270`).
  2. `MG995 Pusher` bergerak pendek (*probe* `≤ 4 mm`) agar sensor induktif `LJ12A3-4-Z/BX` di kepala *pusher* membaca status logam (`METAL_FLAG`).
  3. **`MG995 Rotary Chute`** (`Lazy Susan 30 cm`) memposisikan saluran U ke 1 dari 4 wadah susunan *arc* **terlebih dahulu**.
  4. **`MG995 Pusher`** mendorong penuh kemasan ke corong pusat lalu kembali ke posisi *home*.

---

## Dokumen Utama

- [BLUEPRINT-PERAKITAN-AIOT.md](./docs/BLUEPRINT-PERAKITAN-AIOT.md) — Panduan lengkap 5 modul:
  1. **Modul 1:** Blueprint mekanik & panduan pembuatan rangka
  2. **Modul 2:** Blueprint catu daya, *power budget*, & proteksi
  3. **Modul 3:** Blueprint elektronika, pinout `ESP32 DevKit`, & rangkaian antarmuka (`LJ12A3`, `Buzzer 5V`, `HX711`)
  4. **Modul 4:** Blueprint integrasi `NVIDIA Jetson ↔ ESP32` & anggaran siklus `≤ 8 detik`
  5. **Modul 5:** SOP perakitan bertahap, kalibrasi, & checklist keselamatan
- [BLUEPRINT-PERAKITAN-AIOT.docx](./docs/BLUEPRINT-PERAKITAN-AIOT.docx) — Salinan dokumen format Word.
