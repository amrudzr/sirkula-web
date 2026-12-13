# **Lembar 1 · Validasi Problem Statement**

| Nama tim  | SirkuLarp | Mentor  | Miftachur 'Ben' Robani |
| :---- | :---- | :---- | :---- |
| **Ketua tim**  | Nanang Maulana Yoeseph, S.Si., M.Cs. | **Sub-tema**  | Pengelolaan Sampah dan Ekonomi Sirkular untuk Energi dan Produk Bernilai |

## **A. Problem statement (4 isian wajib, tanpa menyebut solusi)**

| 1\. Siapa yang terdampak *unit, jabatan, jumlah* | Masyarakat luas Kota Surakarta: warga, mahasiswa dan civitas kampus, pemilik kos, serta petugas kebersihan yang setiap hari menghasilkan dan menangani sampah kemasan minuman. Sampel pengukuran dari UNS (kawasan kampus sebagai miniatur kota): 50 titik tong sampah di perpustakaan, gedung fakultas, kantin, dan Sekolah Vokasi; 120 mahasiswa responden; 6 petugas kebersihan kampus. |
| :---- | :---- |
| **2\. Masalah dan waktu terjadi**  | Botol PET dan kaleng aluminium yang masih bernilai berakhir bercampur dengan sampah basah di tong kampus, atau dibawa mahasiswa pulang ke kos karena tidak ada tempat yang jelas. Terjadi setiap hari kuliah, memuncak pada jam istirahat 11.30–13.00 dan sesudah kegiatan kampus, di 50 titik tong sampah kawasan kampus UNS. Tidak ada pemilahan, pencatatan, maupun tujuan penyaluran. Teknologi sudah di genggaman, tetapi membuang sampah dengan benar belum menjadi budaya: orang bukan tidak mau, tetapi tidak tahu harus ke mana dan tidak ada yang menghargainya. |
| **3\. Dampak terukur** *angka \+ satuan \+ periode* | Dari observasi 50 tong selama 7 hari: rata-rata 38 botol/kaleng per tong per hari (≈1.900 kemasan/hari; ≈45.600 kemasan/bulan untuk 24 hari kuliah). 41 dari 50 tong (82%) berisi botol/kaleng yang bercampur sampah lain; 0 dari 50 tong punya pemilahan atau pencatatan; 75% kemasan masih berisi sisa cairan. Dari survei 120 mahasiswa: 68% (82 orang) pernah membawa kemasan ke kos karena tidak tahu tempat membuang; 81% (97 orang) tidak tahu ke mana sampah kemasan di kampus disalurkan; 75% (90 orang) mau memilah jika ada pencatatan dan insentif. |
| **4\. Sumber data** *dokumen, pengukuran, wawancara* | Observasi lapangan tim di 50 tong, 21–27 Nov 2026 (hitung kemasan dan AI vision sampel). Survei 120 mahasiswa UNS, 24–26 Nov 2026 (kuesioner daring/tatap muka). Dokumen: Kompas.com, 10 Maret 2025, “Pengelolaan Sampah Baru 39 Persen, KLH Targetkan Tuntas 2029”; SIPSN 2024 (40,34% sampah tidak terkelola). |

## **B. Ukuran keberhasilan (isi 2 metrik)**

| Metrik | Kondisi awal (baseline) | Target | Cara ukur |
| :---- | :---- | :---- | :---- |
| Kemasan botol/kaleng terpilah per jenis dan tercatat (ID transaksi) | 0% terpilah dan tercatat; 82% tong tercampur | ≥90% terpilah benar dan 100% tercatat | Uji 100 kemasan campuran; bandingkan label sebenarnya dengan keluaran sistem dan log Admin Dashboard |
| Mahasiswa yang membawa kemasan ke kos / tempat tak jelas | 68% (82 dari 120 responden) | ≤30% setelah pilot 4 minggu | Survei ulang 120 responden yang sama \+ jumlah pengguna aktif dan transaksi di Web App |

## **C. Bukti kebutuhan (minimal 2; minimal 1 dari pengguna atau mitra langsung)**

| No | Jenis | Sumber dan tanggal | Temuan inti dalam satu kalimat |
| :---: | :---- | :---- | :---- |
| 1 | Survei pengguna | Survei 120 mahasiswa UNS, 24–26 Nov 2026 | 68% mahasiswa pernah membawa botol/kaleng ke kos karena tidak tahu tempat membuang, dan 81% tidak tahu ke mana kemasan disalurkan. |
| 2 | Observasi lapangan | Observasi tim di 50 tong sampah kampus UNS, 21–27 Nov 2026 | 82% tong berisi botol/kaleng bercampur sampah lain, dengan ≈38 kemasan per tong per hari tanpa pemilahan dan pencatatan. |
| 3 | Dokumen / data resmi | Kompas.com, 10 Maret 2025; SIPSN 2024 | Pengelolaan sampah nasional baru 39% dan 40,34% sampah tidak terkelola, sehingga kemasan bernilai ikut terbuang. |

# **Lembar 2 · Arsitektur Solusi**

| Nama tim  | SirkuLarp | Mentor  | Miftachur 'Ben' Robani |
| :---- | :---- | :---- | :---- |
| **Ketua tim**  | Nanang Maulana Yoeseph, S.Si., M.Cs. | **Sub-tema**  | Pengelolaan Sampah dan Ekonomi Sirkular untuk Energi dan Produk Bernilai |

## **A. Solusi**

| Solusi dalam satu kalimat  | SIRKULA adalah ekosistem Smart Reverse Vending Machine berbasis AIoT yang memilah botol PET, kaleng aluminium, dan plastik/cup lewat pemeriksaan berlapis berbasis AI Vision (webcam dengan background kalibrasi acuan ukuran), sensor berat (deteksi sisa cairan/isi), dan sensor magnet (deteksi kaleng), memberi poin lewat aplikasi pengguna, dan mencatat setiap kemasan dengan ID unik di Admin Dashboard sampai material tersalur ke produsen sesuai jenisnya. |
| :---- | :---- |
| **Pembeda dari solusi eksisting** *1 pembeda, dengan angka* | pemeriksaan berlapis berbasis AI Vision (webcam dengan background kalibrasi acuan ukuran), sensor berat (deteksi sisa cairan/isi), dan sensor magnet (deteksi kaleng) pada satu kemasan di satu mesin, dengan 100% transaksi ber-ID unik dan terlacak, dibanding tong pilah konvensional yang punya 0 pemeriksaan otomatis dan 0 pencatatan. |

## **B. Tiga kebutuhan prioritas: fungsi, komponen, uji**

| No | Kebutuhan (dari Lembar 1\) | Fungsi sistem | Komponen | Cara uji |
| :---: | :---- | :---- | :---- | :---- |
| 1 | Kemasan bernilai tercampur sampah lain; pemilahan manual terbatas dan tidak konsisten (82% tong tercampur) | Memilah otomatis botol, kaleng, dan plastik/cup berdasarkan citra AI Vision (webcam dengan background kalibrasi ukuran), sensor magnet/induktif untuk kaleng, dan sensor berat untuk menolak kemasan yang masih berisi cairan atau objek tak dikenali | NVIDIA Jetson, ESP32, Webcam C270 \+ background kalibrasi, Load Cell \+ HX711, sensor magnet/induktif, Servo Pengarah 4 Jalur (DS3218), dan Servo Pintu Masuk (MG996R)  | Uji 100 kemasan campuran (≥25 per jenis \+ objek asing); bandingkan label sebenarnya dengan keluaran sistem; target akurasi ≥90% |
| 2 | Pengguna tidak punya pencatatan dan insentif (75% mau memilah jika ada insentif) | Pengguna scan QR di mesin, setor kemasan, poin masuk otomatis, riwayat dan penukaran reward tersedia | Web App Pengguna, QR mesin, backend dan database, modul reward | 20 pengguna uji × 10 setoran; poin masuk ≤10 detik setelah setor dan 100% sesuai log mesin |
| 3 | Kemasan terkumpul tidak punya tujuan dan tidak terlacak (81% tidak tahu disalurkan ke mana) | ID transaksi unik per kemasan, batch per jenis material, monitoring dan deteksi anomali, penyaluran ke produsen sesuai jenis | Admin Dashboard (Vercel), database transaksi, modul batch dan penyaluran | 50 transaksi uji: 100% ber-ID unik dan masuk batch sesuai jenis; selisih berat log mesin vs timbangan batch ≤5% |

## **C. Diagram blok (masukan → pemrosesan → keluaran)**

| MASUKAN: kemasan (botol PET / kaleng / plastik cup) \+ QR pengguna → PEMROSESAN (NVIDIA Jetson & ESP32): \[1\] AI Vision (Webcam \+ background kalibrasi untuk klasifikasi jenis & ukur dimensi objek) → \[2\] Sensor Berat (Load Cell \+ HX711 untuk cek apakah kemasan kosong atau masih berisi cairan) → \[3\] Sensor Magnet/Induktif (validasi khusus kaleng) → Keputusan 4 jalur (Botol PET / Kaleng / Plastik Cup / Ditolak) → KOMUNIKASI: NVIDIA Jetson & ESP32 → API Backend → Database transaksi (ID unik) → KELUARAN: Servo pengarah 4 jalur membuang kemasan ke 4 wadah (Botol PET / Kaleng / Plastik Cup / Ditolak); poin & riwayat di Web App Pengguna; batch, jenis, dan berat di Admin Dashboard; material terpilah disalurkan ke produsen & pengolah.  |
| :---- |

## **D. Target teknis (angka)**

| Parameter | Satuan | Baseline | Target minimum | Alat dan metode ukur |
| :---- | :---- | :---- | :---- | :---- |
| Akurasi pemilahan 3 kategori | % | 18% (tong terpilah benar saat observasi) | ≥90 | Uji 100 kemasan campuran, tabel hasil per jenis (confusion matrix) |
| Transaksi tercatat dengan ID unik | % transaksi | 0 | 100 | Audit 50 transaksi uji di Admin Dashboard |
| Waktu proses per kemasan (setor sampai gate selesai) | detik | ±15 (pilah manual dan cari tong) | ≤8 | Timestamp log ESP32 & NVIDIA Jetson pada 30 percobaan |

## **E. BOM ringkas**

| No | Komponen / bahan | Qty | Harga satuan (Rp) | Jumlah (Rp) | Lokal / Impor | Ada / Beli / Pinjam |
| :---: | :---- | :---: | :---- | :---- | :---: | :---: |
| 1 | Modul kontrol & komputasi AI: ESP32 DevKit V1 38-Pin, ESP32 Expansion Shield 38P, Display TFT LCD 2.4"/2.8" ILI9341, Sewa NVIDIA Jetson Lab Kampus UNS | 1 set | Rp 1.780.000 | Rp 1.780.000 | Lokal / Impor | Beli & Sewa |
| 2 | Sistem penglihatan, sensor & ruang deteksi: Webcam Logitech C270 HD 720p, Lampu LED Bar USB 5V, PVC Foam Board 5 mm, Stiker Vinyl A3+ kalibrasi, Load Cell 5kg \+ Modul HX711, Sensor Proximity Induktif NPN NO (kaleng) | 1 set | Rp 700.000 | Rp 700.000 | Lokal / Impor | Beli |
| 3 | Aktuator & antarmuka mekanik: Servo Pengarah 4 Jalur DS3218 20kg, Servo Pintu Masuk MG996R, Buzzer Aktif 5V, 4x Push Button PBS-33B  | 1 set | Rp 310.000 | Rp 310.000 | Impor | Beli |
| 4 | Rangka, chute, wadah terpilah & fabrikasi: Besi hollow 2x2 cm (6 m), 2x akrilik 3 mm A3, engsel akrilik, baut/mur M3/M4, jasa laser cutting (30 mnt), sewa Printer 3D Lab Kampus (105 gr PLA), 4x tempat sampah 20L | 1 set | Rp 1.096.500 | Rp 1.096.500 | Lokal / Impor | Beli & Sewa |
| 5 | Catu daya & kelistrikan: Switching PSU 12V 5A 60W, 2x Buck Converter XL4015 5A, paket kabel & konektor wiring \+ PCB FR4 | 1 set | Rp 200.000 | Rp 200.000 | Lokal / Impor | Beli |
| 6 | Infrastruktur cloud & domain (Niagahoster): Sewa Cloud VPS untuk Backend API & Database \+ Sewa Domain untuk Web App & Admin Dashboard | 1 paket | Rp 413.500 | Rp 413.500 | Lokal | Sewa |

# **Lembar 3 · Pitchdeck dan Persiapan Demo Day**

| Nama tim  | SirkuLarp | Mentor  | Miftachur 'Ben' Robani |
| :---- | :---- | :---- | :---- |
| **Ketua tim**  | Nanang Maulana Yoeseph, S.Si., M.Cs. | **Sub-tema**  | Pengelolaan Sampah dan Ekonomi Sirkular untuk Energi dan Produk Bernilai |

*Lembar ini menyiapkan pitchdeck dan demo untuk Demo Day. Setiap bagian mengacu pada Lampiran 5 (Format dan Rubrik Penilaian Demonstrasi Inovasi): tujuh kriteria, skor 1–4, passing grade Nilai Demo ≥ 2,80. Isi langsung di kolom abu-abu.*

## **A. Peta kriteria Demo Day: bukti yang akan kami tunjukkan**

| No | Kriteria (bobot) | Skor 4 menurut rubrik | Bukti yang akan kami tunjukkan | Slide / demo | Target skor |
| :---: | :---- | :---- | :---- | :---: | :---: |
| 1 | Fungsionalitas prototipe atau desain (25%) | Semua fitur berjalan mulus, tanpa workaround | Demo live:scan QR → AI vision \+ cek berat sisa isi & sensor logam → servo pengarah 4 jalur (Botol/Kaleng/Cup/Tolak) → poin di Web App → transaksi di dashboard; hasil uji 100 kemasan | 5–7, demo | 3 |
| 2 | Problem-solution fit (20%) | Solusi terbukti menjawab masalah nyata \+ ada data validasi | Data observasi 50 tong dan survei 120 mahasiswa (Lembar 1); hasil uji terhadap 3 kebutuhan prioritas | 2 | 3 |
| 3 | Inovasi dan kebaruan (15%) | Pendekatan teknis baru, belum ada di pasar lokal/global | Pemilahan jenis \+ ID unik per kemasan \+ batch tersalur ke produsen dalam satu ekosistem; tabel pembanding | 3, 5, 6 | 3 |
| 4 | Potensi dampak dan skalabilitas (15%) | Dampak besar \+ jalur scaling dan mitra konkret | ≈45.600 kemasan/bulan terpilah dan tercatat di 50 titik tong; jalur scaling ke kampus lain dan mitra pengolah | 4 (diperbarui) | 3 |
| 5 | Keunggulan TKDN dan ekosistem lokal (10%) | TKDN tinggi (\>60%) \+ IP lokal terverifikasi | ≈65% nilai belanja prototipe dari pemasok/jasa lokal (estimasi RAB); IP lokal: aplikasi, dashboard, model AI, desain mekanik | Slide baru | 2 |
| 6 | Kesiapan hilirisasi (10%) | TKT 5+, mitra pilot sudah terkonfirmasi | TKT (Lembar 4), calon mitra pilot (pengelola kampus, pengepul/produsen; belum terkonfirmasi), roadmap pasca-Hackathon | Slide baru | 2 |
| 7 | Kualitas presentasi (5%) | Storytelling kuat, semua pertanyaan dijawab tuntas | Alur masalah → solusi → demo → dampak; pembagian jawaban juri per peran | 1–9 | 4 |

*Bobot dan skor 4 dikutip dari Lampiran 5\. “Target skor” adalah sasaran tim untuk persiapan, bukan penilaian.*

## **B. Delapan slide wajib (urutan: masalah → solusi → demo live → dampak)**

| No | Slide | Isi wajib | Kriteria | Selesai |
| :---: | :---- | :---- | :---: | :---: |
| 1 | Judul dan tim | Nama tim, sub-tema, satu kalimat nilai, peran anggota | — | ☐ |
| 2 | Masalah dan bukti | Satu angka dampak bersumber; minimal 2 bukti dari Lembar 1; data validasi pengguna atau mitra | 2 | ☐ |
| 3 | Solusi dan pembeda | Diagram blok Lembar 2; tabel pembanding dengan solusi eksisting; keunggulan teknis | 3 | ☐ |
| 4 | Demo live dan hasil uji | Fitur inti yang didemonstrasikan langsung; hasil uji terhadap target Lembar 2 bagian D | 1 | ☐ |
| 5 | Dampak dan skalabilitas | Estimasi dampak ekonomi atau sosial; jalur scaling; mitra atau pengguna | 4 | ☐ |
| 6 | TKDN dan ekosistem lokal | Persen komponen lokal, IP lokal, strategi substitusi impor, transfer teknologi atau lapangan kerja | 5 | ☐ |
| 7 | Kesiapan hilirisasi | TKT dan KI (Lembar 4); calon mitra pilot; roadmap pasca-Hackathon dengan milestone terukur | 6 | ☐ |
| 8 | Tim & Penutup  | Peran masing-masing anggota tim, serta ajakan kolaborasi/pilot (*Call to Action*)  | 7  | ☐ |

# **Lembar 4 · Self-Assessment TKT dan Formulir Invensi**

| Nama tim  | SirkuLarp | Mentor  | Miftachur 'Ben' Robani  |
| :---- | :---- | :---- | :---- |
| **Ketua tim**  | Nanang Maulana Yoeseph, S.Si., M.Cs. | **Sub-tema**  | Pengelolaan Sampah dan Ekonomi Sirkular untuk Energi dan Produk Bernilai |

## **A. Self-Assessment TKT**

*Program memprioritaskan TKT 3–6. Lembar ini ringkasan penilaian mandiri, bukan sertifikasi. Jawab Ya hanya bila ada bukti; jawaban Ya tanpa bukti dihitung Tidak.*

| TKT | Arti singkat | Indikator | Ya / Tidak | Bukti (berkas, halaman) |
| :---: | :---- | :---- | :---: | :---- |
| 3 | Pembuktian konsep | a. Fungsi utama sudah dicoba dan hasilnya berupa angka | Ya | Simulasi Wokwi sensor berat ([wokwi.com/projects/446873455534316545](http://wokwi.com/projects/446873455534316545)); Dokumen Prototipe Awal |
|  |  | b. Data uji awal tersimpan beserta kondisi ujinya | Tidak | Belum ada log uji beserta kondisi ujinya; simpan log serial/ekspor dulu, lalu ubah ke Ya |
| 4 | Uji skala laboratorium | a. Komponen terintegrasi diuji di lingkungan terkendali | Tidak | Komponen fisik belum terintegrasi |
|  |  | b. Hasil uji dibandingkan dengan target Lembar 2 bagian D | Tidak | Belum ada hasil uji terhadap target Lembar 2 bagian D |
| 5 | Uji lingkungan relevan | a. Diuji dengan data atau lokasi yang mewakili kondisi pengguna | Tidak | Belum diuji di lokasi pengguna |
|  |  | b. Hasil memenuhi target minimum pada kondisi itu | Tidak | Belum ada hasil pada kondisi relevan |
| 6 | Demo sistem lingkungan relevan | a. Sistem terintegrasi didemonstrasikan di lingkungan relevan | Tidak | Belum didemonstrasikan di lingkungan relevan |
|  |  | b. Ada pengguna atau mitra yang menyaksikan dan mencatatnya | Tidak | Belum ada saksi/pencatat pengguna atau mitra |

| TKT saat ini *level tertinggi dengan a dan b \= Ya, dan semua level di bawahnya juga* | TKT 2 (naik ke TKT 3 setelah log uji awal tersimpan) |
| :---- | :---- |

## **B. Formulir Invensi (ringkas)**

| No | Inventor | NIM / NIDN | Kontribusi (%) | Kontak |
| :---: | :---- | :---- | :---: | :---- |
| 1 | Nanang Maulana Yoeseph, S.Si., M.Cs. | NIDN 0014078105 | 10% | nanang.my@staff.uns.ac.id |
| 2 | Amru Dzaky Ramadhan | NIM V3424087 | 18% | amrudzr@gmail.com |
| 3 | Surya Putra Pamungkas | NIM V3424101 | 18% | suryapamungkas@neyshiku.dev |
| 4 | Roid Robih | NIM V3424074 | 18% |  roidrobih@gmail.com |
| 5 | Rustam Aji | NIM V3424077 | 18% | rustaamaji@student. uns.ac. id |
| 6 | Stevanuz Gerrard Wisanggeni | NIM V2624009 | 18% | stevanusgerrard@gmail.com |
|  | Total (harus 100%) |  | 100% |  |

| Judul invensi  | SIRKULA: Sistem Smart Reverse Vending Machine Berbasis AIoT dengan Pemilahan Berlapis dan Pelacakan Transaksi untuk Kemasan Minuman |
| :---- | :---- |
| **Jenis KI yang dipertimbangkan**  | ☐ Paten    ☒ Paten sederhana    ☒ Hak cipta    ☐ Desain industri    ☐ Merek |
| **Tiga ciri teknis pembeda** *satu baris per ciri* | 1\. Pemilahan berlapis berbasis AI Vision dengan background kalibrasi ukuran, sensor berat untuk validasi kekosongan isi/cairan, dan sensor magnet/induktif khusus kaleng ke dalam 4 jalur wadah otomatis.  2\. Penolakan otomatis kemasan tak dikenali, terkontaminasi, atau berisi berlebih sebelum masuk wadah terpilah. 3\. ID transaksi unik per kemasan dan batch bertujuan penyaluran, terhubung ke poin reward dan Admin Dashboard. |
| **Dua pembanding terdekat** *nama/nomor paten/produk dan perbedaannya* | Pembanding 1 (Paten Internasional): US8851265B2 – *Reverse Vending Machine* (Google Patents) Persamaan: Menerima kemasan minuman logam dan non-logam, memiliki sensor berat untuk menolak kemasan yang masih berisi cairan, serta mekanisme *flap* pemilah ke wadah terpisah. Perbedaan: Paten tersebut mengandalkan sistem PLC industri berbiaya tinggi dan pemindai *barcode* untuk mengenali kemasan, tanpa pelacakan ID unik per transaksi maupun pelaporan *batch* penyaluran. SIRKULA menggunakan AI Vision (dengan *background* kalibrasi ukuran), sensor berat, dan sensor logam induktif berbasis *Edge AI* (Jetson \+ ESP32) yang jauh lebih ekonomis, mampu memilah kemasan tanpa *barcode* (termasuk *plastik cup*), serta terhubung langsung ke Web App poin dan Admin Dashboard pelacakan *batch* ke produsen. Pembanding 2 (Produk Komersial Lokal): DAUR Reverse Vending Machine (PT Hardtmann Mekatroniske Indonesia) Persamaan: Menggunakan *machine vision* (AI *on the edge*) untuk mengenali botol yang dimasukkan dan memberikan imbalan/insentif bagi pengguna. Perbedaan: Mesin DAUR difokuskan khusus pada botol PET (kaleng dan jenis kemasan lain belum dipilah otomatis dalam satu mesin). SIRKULA memilah 3 jenis kemasan bernilai sekaligus \+ 1 jalur tolak (Botol PET, Kaleng, Plastik Cup, dan Ditolak) dalam satu mesin, dilengkapi validasi kekosongan isi berbasis kombinasi dimensi visual dan sensor berat, serta pelacakan *end-to-end* hingga penyaluran material. |
| **Pengungkapan sebelumnya**  | Sudah. Admin Dashboard dipublikasikan di Vercel, repositori GitHub, simulasi Wokwi, dan pitch deck bertanggal 15 Nov 2026\. |
| **Pihak lain yang mungkin berhak** *mitra, dosen, perusahaan, dana hibah* | Dosen/ketua tim dan UNS (kebijakan KI institusi); penyelenggara program Hackathon bila ketentuannya mengatur KI |

# **Lembar 5 · Rencana Purwarupa dan RAB**

| Nama tim  | SirkuLarp | Mentor  | Miftachur 'Ben' Robani |
| :---- | :---- | :---- | :---- |
| **Ketua tim**  | Nanang Maulana Yoeseph, S.Si., M.Cs. | **Sub-tema**  | Pengelolaan Sampah dan Ekonomi Sirkular untuk Energi dan Produk Bernilai |

## **A. Rencana purwarupa**

| 1\. Tujuan prototyping *apa yang berfungsi pada 4 Des dan dengan bukti apa* | Pada 4 Des menunjukkan alur utuh: scan QR → AI vision → gate servo memilah ke wadah botol/kaleng/plastik cup/tolak → poin di Web App → transaksi ber-ID di Admin Dashboard. Bukti: demo live, video cadangan, log dashboard, tabel hasil uji 100 kemasan. |
| :---- | :---- |
| **2\. Target TKT dan metrik** *dari Lembar 4 dan Lembar 2* | Target TKT 4 (komponen terintegrasi diuji di lingkungan terkendali). Metrik: akurasi pemilahan ≥90% pada 100 kemasan, 100% transaksi ber-ID unik, ≤8 detik per kemasan. |
| **3\. Dibangun dan ditunda** *yang dibangun nyata, yang disimulasikan* | Dibangun \= ESP32 DevKit V1, NVIDIA Jetson, Webcam C270 \+ background kalibrasi, load cell \+ HX711, sensor magnet/induktif, 1x Servo Pengarah 4 Jalur (DS3218), 1x Servo Pintu Masuk (MG996R), Display TFT LCD ILI9341, integrasi ke Web App & Admin Dashboard |
| **4\. Definisi selesai** *kondisi agar prototipe siap demo* | Siap demo bila: (a) alur scan QR sampai poin masuk berjalan tanpa workaround; (b) 20 kemasan campuran berturut-turut terpilah tanpa intervensi; (c) tabel hasil uji terhadap target Lembar 2 bagian D tercetak; (d) video cadangan 2 menit tersedia; (e) Web App dan dashboard online. |

## **B. Jadwal Kerja**

| Tanggal | Kegiatan | Keluaran dan bukti | PIC |
| :---- | :---- | :---- | :---- |
| 30–5 Nov 2026 | Beli komponen, rakit rangka dan chute, camera | Rangka berdiri; pembacaan ai camera (foto \+ log) | Roid Robih;Rustam Aji |
| 30 Nov 2026 | Integrasi firmware ESP32 (dan komunikasi serial Jetson) dengan API backend dan ID transaksi | Satu transaksi penuh tercatat di dashboard (log) | Amru Dzaky Ramadhan |
| 1 Des 2026 | Uji model klasifikasi kamera; uji 100 kemasan campuran | Tabel hasil uji akurasi pemilahan | Surya Putra Pamungkas; Stevanuz Gerrard Wisanggeni |
| 2–3 Des 2026 | Uji alur penuh, lengkapi slide TKDN dan hilirisasi, latihan demo, rekam video cadangan | Pitchdeck final, video demo, skrip pembagian jawaban juri | Rustam Aji |

## **C. Rencana anggaran biaya (RAB)**

| No | Kat. | Uraian dan spesifikasi | Vol. | Sat. | Harga satuan (Rp) | Jumlah (Rp) | Lokal / Impor | Lead time (hari) |
| :---: | :---: | :---- | :---: | :---: | ----- | ----- | :---: | :---: |
| 1 | Alat | Kamera / Webcam USB (Logitech C270 HD 720p, 30fps) | 1 | unit | Rp 350.000 | Rp 350.000 | Impor | 3 \- 5 |
| 2 | Bahan | Lampu Ruang Kamera (LED Bar USB 5V 30 cm, Putih 6000-6500K, magnet tempel) | 1 | unit | Rp 30.000 | Rp 30.000 | Impor | 3 \- 5 |
| 3 | Bahan | Ruang Deteksi Tertutup (PVC Foam Board 5 mm, 122 x 244 cm, Putih/Hitam) | 1 | lembar | Rp 220.000 | Rp 220.000 | Impor | 3 \- 5 |
| 4 | Bahan | Pintu Masuk Kemasan & Jendela Inspeksi (Akrilik Marga Cipta 3 mm potongan A3 29,7 x 42 cm) | 2 | lembar A3 | Rp 45.000 | Rp 90.000 | **Lokal** | 1 |
| 5 | Jasa | Jasa Laser Cutting Akrilik & Ruang Deteksi (potong laser non-logam presisi tinggi per menit) | 30 | menit | Rp 2.500 | Rp 75.000 | **Lokal** | 1 |
| 6 | Jasa | Background Kalibrasi Kamera (Cetak Stiker Vinyl Matte / Doff A3+ non-reflektif) | 2 | lembar A3+ | Rp 10.000 | Rp 20.000 | **Lokal** | 1 |
| 7 | Bahan | Engsel Pintu Masuk Kemasan (Engsel Akrilik Bening 2,5 \- 4,5 cm) | 2 | pcs | Rp 7.000 | Rp 14.000 | Impor | 3 \- 5 |
| 8 | Alat | Mikrokontroler ESP32 (ESP32 DevKit V1 38-Pin USB Type-C) | 1 | unit | Rp 95.000 | Rp 95.000 | Impor | 3 \- 5 |
| 9 | Alat | ESP32 Expansion Shield 38-Pin (Prototype Board koneksi pin tanpa solder) | 1 | unit | Rp 35.000 | Rp 35.000 | Impor | 3 \- 5 |
| 10 | Alat | Sensor Berat / Deteksi Isi (Load Cell 5 kg \+ Modul Amplifier HX711) | 1 | set | Rp 45.000 | Rp 45.000 | Impor | 3 \- 5 |
| 11 | Alat | Sensor Logam Kaleng (Inductive Proximity Sensor NPN NO 4mm LJ12A3-4-Z/BX) | 1 | unit | Rp 35.000 | Rp 35.000 | Impor | 3 \- 5 |
| 12 | Alat | Servo Pengarah 4 Jalur (Digital Servo DS3218 20kg Waterproof Metal Gear) | 1 | unit | Rp 225.000 | Rp 225.000 | Impor | 3 \- 5 |
| 13 | Alat | Servo Pintu Masuk / Pelepas (Servo MG996R 180 deg Full Metal Gear) | 1 | unit | Rp 60.000 | Rp 60.000 | Impor | 3 \- 5 |
| 14 | Alat | Display TFT LCD (2.4" / 2.8" SPI ILI9341 240x320 untuk ESP32) | 1 | unit | Rp 150.000 | Rp 150.000 | Impor | 3 \- 5 |
| 15 | Alat | Power Supply DC (Switching PSU Jaring / Adaptor 12V 5A 60W) | 1 | unit | Rp 90.000 | Rp 90.000 | Impor | 3 \- 5 |
| 16 | Alat | Buck Converter DC-DC (XL4015 5A 75W Step-Down \+ Heatsink) | 2 | unit | Rp 20.000 | Rp 40.000 | Impor | 3 \- 5 |
| 17 | Bahan | Kabel & Konektor Wiring (Jumper Dupont 40p, JST XH 2.54mm, Terminal Block, Kabel AWG 22\) | 1 | set | Rp 70.000 | Rp 70.000 | **Lokal** | 1 |
| 18 | Alat | Buzzer Aktif 5V (Alarm Notifikasi Audio) | 1 | unit | Rp 5.000 | Rp 5.000 | Impor | 3 \- 5 |
| 19 | Alat | Tombol Kontrol (Push Button Momentary 12mm PBS-33B) | 4 | pcs | Rp 5.000 | Rp 20.000 | Impor | 3 \- 5 |
| 20 | Bahan | Rangka Chute & Struktur Tanpa Las (Besi Siku Lubang 36x36 mm panjang 3 m \+ plat siku L) | 1 | set | Rp 70.000 | Rp 70.000 | **Lokal** | 1 |
| 21 | Bahan | Baut & Mur M3/M4 Stainless Steel 304 (panjang 10 \- 25 mm) | 20 | set | Rp 1.000 | Rp 20.000 | **Lokal** | 1 |
| 22 | Alat | Tempat Sampah Terpisah (4 Kategori, Kapasitas 20L: Lion Star C-31 / Shinpo 20L) | 4 | unit | Rp 115.000 | Rp 460.000 | **Lokal** | 1 \- 2 |
| 23 | Sewa | Sewa NVIDIA Jetson (Lab Kampus UNS) | 1 | paket | Rp 1.500.000 | Rp 1.500.000 | **Lokal** | 1 |
| 24 | Sewa | Sewa Printer 3D Lab Kampus (cetak diverter chute, bracket & hub, inc. filamen PLA) | 105 | gram | Rp 3.500 | Rp 367.500 | **Lokal** | 1 |
| 25 | Sewa | Sewa Cloud VPS Niagahoster (Backend API & Database) | 3 | bulan | Rp 90.000 | Rp 270.000 | **Lokal** | 1 |
| 26 | Sewa | Sewa Domain Niagahoster (Web App & Admin Dashboard) | 1 | tahun | Rp 143.500 | Rp 143.500 | **Lokal** | 1 |

| Total RAB (Rp) *jumlah semua baris* |  | Rp 4.500.000 | Batas dana (Rp)  | 4.500.000 |
| :---- | :---- | :---- | :---- | :---- |
| **Sisa dana (Rp)** *harus ≥ 0* |  | **Rp 0** |  |  |

