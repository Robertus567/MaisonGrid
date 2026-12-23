# MaisonGrid — Sistem Operasional Rumah Makan dalam Satu Denah 3D

> AXIS 2026 | Frontend Development Competition | GALAKSI 2026

**Kategori:** A — Business & Enterprise Digitalization

**Tim:** Molly Mau Menang

**Perguruan Tinggi:** Universitas Katolik Widya Mandala Surabaya (Program Studi Informatika)

**Status proyek:** Siap dinilai

## 1. Ringkasan Proyek

Rumah makan kecil dan menengah di Indonesia masih sering bekerja dengan cara berikut:

- Pesanan dicatat di kertas.
- Stok bahan dihitung dengan perkiraan.
- Menu baru ketahuan habis setelah tamu memesan.
- Catatan kasir, belanja bahan, dan keuangan tersebar di buku yang berbeda.

Akibatnya pemilik sulit tahu berapa modal per porsi dan bahan apa yang harus dibeli besok.

**MaisonGrid** menyatukan seluruh pekerjaan itu dalam satu denah rumah makan berbentuk 3D, dengan denah 2D sebagai alternatif yang ringan. Alurnya:

1. Tamu memesan dari HP lewat QR meja.
2. Koki menekan *Masak*, dan bahan terpotong dari stok sesuai resep.
3. Menu yang bahannya kurang otomatis tertulis *Habis* bagi tamu, dan peran terkait mendapat notifikasi.
4. Kasir menutup tagihan, dan pemasukan tercatat otomatis.
5. Bahan dibeli di supermarket 3D, lalu stok dan pengeluaran ikut terisi.

Pemilik juga bisa menyusun website rumah makan tanpa menulis kode.

Ada enam peran: pemilik, wakil pemilik, kasir, koki, pelayan, dan pelanggan. Tiap peran melihat ruang kerja dan fitur sesuai tugasnya. Saat sebuah fitur dibuka, kamera terbang ke ruangannya: dapur, kasir, gudang, atau kantor.

## 2. Kategori Studi Kasus

- **A. Business & Enterprise Digitalization:** digitalisasi proses bisnis, produk, transaksi, dan persediaan.

**Kategori terpilih:** A. MaisonGrid mendigitalkan tiga inti kategori ini dan menghubungkannya:

- **Katalog produk:** menu, harga, resep per porsi, langkah memasak, modal, dan margin.
- **Transaksi penjualan dan pembelian:** pesanan, tagihan, pembayaran, dan belanja bahan.
- **Pergerakan persediaan:** potong stok saat memasak, belanja, bahan terbuang, hitung ulang, dan batas aman.

Satu transaksi otomatis memperbarui ketiganya.

## 3. Fitur Utama

| No. | Fitur | Peran pengguna | Keterangan |
| --- | --- | --- | --- |
| 1 | Ruang 3D dan denah 2D | Semua staf | Interior mewah bergaya bistro Prancis. Membuka sebuah fitur membuat kamera terbang ke ruangannya, dengan kartu *Kembali / Buka*. Tersedia mode siang/malam dan Natal (salju). Halaman 2D tampil sebagai tab dan sidebar bisa disembunyikan penuh. |
| 2 | Mode jalan | Semua | Berjalan sebagai karakter pelayan dengan sudut pandang orang pertama atau orang ketiga. Kontrol memakai WASD atau joystick di HP. Lift tersedia antarlantai. |
| 3 | Pesanan dari meja (QR) | Pelanggan, Pelayan | Tamu memilih lantai dan meja kosong, memesan dari HP, memantau status tiap menu, lalu meminta tagihan. Menu yang habis ditandai otomatis. |
| 4 | Antrean dapur | Koki | Antrean urut waktu dengan penanda terlambat. *Masak* memotong stok sesuai resep dan menolak jika bahan kurang. Resep dan video bisa dibuka langsung dari tiket, sesuai jumlah porsi. |
| 5 | Kasir dan tagihan | Kasir | Pembayaran tunai (dengan kembalian), QRIS, debit, atau transfer. Ada diskon, pajak, dan biaya layanan. Struk bisa dicetak, dan pemasukan otomatis masuk ke Keuangan. |
| 6 | Menu dan resep | Pemilik, Wakil | 18 menu contoh dengan resep asli per porsi dan langkah memasak. Video tutorial bersifat opsional, dari tautan YouTube/Drive/Vimeo atau unggahan. Menampilkan modal dan margin, serta deskripsi yang ditulis AI. |
| 7 | Persediaan bahan | Pemilik, Wakil, Koki | 54 bahan dengan batas aman, riwayat pergerakan, catatan bahan terbuang dan hitung ulang (dengan alasan), serta peringatan stok. |
| 8 | Belanja di supermarket 3D | Pemilik, Wakil | Transisi kilat putih (bisa dilewati) membawa pengguna ke supermarket dua lantai. Kamera menyorot rak saat bahan dipilih dan berpindah ke kasir saat membayar. Stok, harga modal, dan pengeluaran terisi otomatis. Tersedia saran belanja dari AI. |
| 9 | Keuangan | Pemilik, Wakil | Arus kas 7/30 hari, belanja per kategori, metode bayar, catatan manual, dan ekspor CSV. |
| 10 | Lantai, meja, dan perangkat | Pemilik | Lantai bisa ditambah tanpa batas (gedung 3D menampilkan hingga 5 lantai). Tersedia penambahan meja, QR per meja, dan tautan staf. |
| 11 | Website restoran tanpa kode | Pemilik, Wakil | 13 widget khas rumah makan dan 6 tema. Teks bisa diedit langsung di kanvas dan tersinkron ke panel. Urutan bagian ditukar dengan seret-lepas. Menu andalan, menu, dan jam buka bisa diatur otomatis atau manual. Kartu kontak tersedia per platform. Tujuan tombol dipilih dari daftar. Pratinjau laptop/tablet/HP, dan website terbit tanpa domain. |
| 12 | Notifikasi | Semua | Pemberitahuan per peran dan per tamu untuk masakan siap, tagihan diminta, stok menipis, menu habis, dan pesanan dari HP. |
| 13 | Bantuan AI (Gemini) | Pemilik, Wakil, Pelanggan | Lima tugas: ringkasan harian, saran belanja, deskripsi menu, teks website, dan asisten tamu. Jawaban disimpan di cache dan dibatasi per hari agar hemat kuota. *Mode Hemat* berbasis aturan lokal tetap berjalan bila AI tidak tersedia. |
| 14 | Pencarian dan penyaringan | Semua staf | Cari pesanan (nomor, meja, nama, menu). Saring menu (habis, disembunyikan, kategori) dan stok (aman, menipis, di bawah batas aman, habis). Keuangan bisa dilihat per periode. |

## 4. Teknologi yang Digunakan

- **Teknologi frontend:**
  - React 19, TypeScript, dan Vite 8.
  - Tailwind CSS v4 (termasuk container query untuk pratinjau website).
  - React Router 7 dan Zustand 5.
  - Three.js (via @react-three/fiber dan @react-three/drei) untuk ruang 3D, kota, dan supermarket.
  - lucide-react untuk ikon. Ikon platform sosial digambar sendiri dalam SVG.
- **Sumber data:**
  - Data contoh dibuat saat menekan *Coba demo* atau *Coba sebagai pemilik*: rumah makan 2 lantai, 12 meja, 18 menu dengan resep, 54 bahan, dan riwayat transaksi.
  - Perubahan dikirim sebagai aksi ke API serverless (Vercel Functions), diproses oleh reducer murni yang sama dengan di browser, lalu disimpan di Postgres Neon.
  - Perangkat lain mengambil pembaruan tiap 2,5 detik.
  - Video yang diunggah disimpan di IndexedDB perangkat.
- **AI:** Google Gemini API, dipanggil dari server dengan urutan model cadangan. Kunci API tidak pernah dikirim ke browser.
- **Hosting:** Vercel (frontend dan fungsi API) dan Neon (Postgres).

## 5. Alur Pengguna

Alur utama untuk satu pesanan:

1. **Pelanggan** memindai QR meja (atau membuka `/tamu/<id>`), masuk atau daftar akun tamu, memilih meja kosong, memesan *Nasi Goreng Kampung*, lalu menekan *Kirim ke dapur*.
2. **Koki** melihat pesanan di Antrean masak dan menekan *Masak*. Beras, telur, bumbu, dan minyak terpotong dari stok. Setelah itu koki menekan *Siap*.
3. **Pelayan** menerima notifikasi, membuka *Meja & antar*, lalu menekan *Diantar*.
4. **Pelanggan** melihat status *Sudah di meja*, lalu menekan *Minta tagihan*.
5. **Kasir** melihat tagihan di urutan teratas, memilih *Uang pas*, lalu menekan *Terima*. Pemasukan tercatat di Keuangan, dan meja ditandai perlu dibersihkan.
6. **Pelanggan** melihat layar terima kasih beserta rincian pembayaran.

Alur pendukung:

- **Pemilik** membuka *Ringkasan* untuk melihat penjualan, ringkasan AI, dan daftar yang perlu ditangani.
- Dari *Belanja bahan*, pemilik terbang ke supermarket 3D, memilih bahan di rak, lalu membayar di kasir. Stok dan keuangan otomatis bertambah.
- Di *Website restoran*, pemilik mengedit teks langsung di kanvas, menukar urutan bagian, memilih tujuan tombol, lalu menekan *Terbitkan*. Website tampil di `/s/<slug>`.

## 6. Menjalankan Karya

### Cara tercepat di Windows: `run.bat`

1. Unduh repository ini sebagai ZIP (*Code › Download ZIP*), lalu ekstrak.
2. Klik dua kali `run.bat`.
3. Skrip memeriksa Node.js (menawarkan pemasangan lewat `winget` bila belum ada), lalu meminta:
   - `GEMINI_API_KEY`: tempel API key Gemini dari [Google AI Studio](https://aistudio.google.com/apikey). Tekan Enter untuk melewati; fitur AI tetap jalan dengan Mode Hemat.
   - `DATABASE_URL`: opsional. Tekan Enter agar data disimpan di memori selama aplikasi berjalan.
4. Isian disimpan ke `.env.local` (diabaikan Git). Paket dipasang otomatis pada jalankan pertama, lalu browser terbuka di `http://localhost:5173`.

Pada jalankan berikutnya, `run.bat` langsung menyalakan aplikasi. Kunci bisa diganti dengan menekan `Y` saat ditanya.

### Cara manual (semua sistem operasi)

Kebutuhan: Node.js 22 atau lebih baru dan npm 10 atau lebih baru.

```bash
npm install
```

```bash
npm run dev
```

Buka `http://localhost:5173`. Saat dev lokal, API berjalan di dalam Vite dengan penyimpanan memori, sehingga tidak perlu database. Untuk memakai Postgres dan Gemini, salin `.env.example` menjadi `.env.local` lalu isi `DATABASE_URL` dan `GEMINI_API_KEY`. Berkas tersebut diabaikan Git; jangan pernah meng-commit-nya.

```bash
npm run typecheck
```

```bash
npm run build
```

Tabel database dibuat otomatis saat pemanggilan API pertama (`workspaces`, `ai_usage`, `ai_cache`).

## 7. Pengujian Fungsional

Pengujian dijalankan dengan skrip Playwright di Chromium, pada 1440×900 (desktop) dan 390×844 (HP).

| Skenario | Hasil yang diharapkan | Hasil aktual | Status |
| --- | --- | --- | --- |
| Membuka 23 rute aplikasi dan website publik | Halaman tampil tanpa galat | Tidak ada galat console, tidak ada geser horizontal, tidak ada tombol terpotong (desktop dan HP) | Lulus |
| Tamu memesan dari HP (390×844) | Pesanan masuk antrean dapur | Muncul di kolom Antre dengan penanda "dari tamu" | Lulus |
| Koki menekan Masak | Stok berkurang sesuai resep | Bahan resep berkurang sesuai jumlah porsi | Lulus |
| Pelayan menandai Diantar | Status tamu berubah | "Sudah di meja" tampil di HP tamu | Lulus |
| Kasir menerima pembayaran tunai | Tagihan lunas dan pemasukan tercatat | Entri Penjualan otomatis, layar terima kasih di HP tamu | Lulus |
| Bahan tidak cukup untuk satu porsi | Menu tertulis Habis dan peran terkait diberi tahu | Menu Habis di sisi tamu; notifikasi untuk pemilik, wakil, dan koki | Lulus |
| Belanja di supermarket 3D | Stok dan pengeluaran bertambah | Kamera ke rak lalu ke kasir; stok naik per kemasan; entri Belanja bahan otomatis | Lulus |
| Klik fitur di ruang 3D | Kamera terbang ke ruangan fitur | Kartu fokus dengan *Kembali* dan *Buka* tampil; tidak ada kamera menembus dinding | Lulus |
| Mode jalan orang pertama dan ketiga | Karakter bergerak, kamera mengikuti | WASD dan joystick HP berfungsi; kamera tidak menembus dinding | Lulus |
| Menu: tambah langkah resep dan video | Tersimpan dan tampil di dapur | Langkah dan video tampil di modal resep dan di tiket dapur | Lulus |
| Editor website: edit di kanvas, seret tukar bagian, terbitkan | Website publik sesuai | Teks tersinkron ke panel; urutan bertukar; tampil di `/s/<slug>` | Lulus |
| Validasi formulir (nama tamu kosong, uang kurang, URL tombol salah, jam buka) | Pesan kesalahan jelas di dekat isian | Pesan tampil dan terhubung lewat `aria-describedby` | Lulus |
| Navigasi papan ketik | Fokus terlihat dan berurutan | Cincin fokus pada semua kontrol; dialog mengunci fokus; tautan "Lewati ke isi" | Lulus |
| Tampilan mobile | Antarmuka responsif | Diuji 390×844 dan 1440×900; kualitas 3D turun otomatis di HP | Lulus |
| Layar laptop pendek (1280×590 sampai 1920×900) | Tidak ada teks atau tombol yang terpotong | Pendeteksi otomatis memeriksa 23 halaman; panel kiri halaman Masuk menyesuaikan tinggi layar | Lulus |
| Diskon kasir di atas 20% atau melebihi subtotal | Ditolak, hanya pemilik/wakil yang boleh | Ditolak di browser dan di server, dengan pesan batas maksimal | Lulus |
| Angka penjualan hari ini | Ringkasan sama dengan Kasir | Diuji setiap 30 menit dari 11.00 sampai 22.00 WIB, server berzona UTC | Lulus |
| Tamu bayar dari HP lalu pesanan/tagihan dibatalkan | Uang dikembalikan dan tercatat di Keuangan | Entri pengembalian otomatis, tamu menerima notifikasi jumlah yang kembali | Lulus |
| Daftar rumah makan baru lalu masuk ulang | Akun tersimpan, sandi salah ditolak | Validasi tiap isian tampil; masuk ulang membuka rumah makan yang benar | Lulus |
| Cetak struk dan QR meja | Hanya struk/QR yang tercetak | Dicetak lewat bingkai tersembunyi, tetap jalan saat pop-up diblokir | Lulus |

## 8. Tautan Karya

- **Website yang sudah di-deploy:** https://maisongrid.vercel.app
- **Repository source code:** https://github.com/Robertus567/MaisonGrid
- **Video demo (maksimal 3 menit):** [https://drive.google.com/drive/folders/1Us0wSMsh5jWgInOwIjc9530jKd70dlaQ](https://drive.google.com/drive/folders/1Us0wSMsh5jWgInOwIjc9530jKd70dlaQ)
- **Dokumen ringkasan PDF (3 sampai 5 halaman):** [`docs/MaisonGrid-Ringkasan-Karya.pdf`](docs/MaisonGrid-Ringkasan-Karya.pdf)

## 9. Akun Demonstrasi untuk Juri

Restoran contoh **Maison Céleste** sudah berisi menu, meja, pesanan, stok, keuangan, dan tim.

1. Pada halaman beranda, pilih *Coba sebagai pemilik* (langsung masuk sebagai Jap Robertus) atau *Coba sebagai karyawan*.
2. Untuk berganti peran, keluar lalu di halaman masuk klik salah satu akun contoh, atau ketik email dan kata sandinya. Semua akun contoh memakai kata sandi `demo1234`.

| Peran | Nama | Email |
| --- | --- | --- |
| Pemilik | Jap Robertus | robertus@maisonceleste.id |
| Wakil pemilik | Rafael Santoso | rafael@maisonceleste.id |
| Kasir | Kevin Hartono | kevin@maisonceleste.id |
| Koki | Caren Angelica | caren@maisonceleste.id |
| Koki | Benaya Putra | benaya@maisonceleste.id |
| Pelayan | Kenneth Wijaya | kenneth@maisonceleste.id |
| Pelayan | Jessica Natalia | jessica@maisonceleste.id |

Kata sandi ini hanya berlaku untuk data contoh. Rumah makan baru membuat kata sandinya sendiri, dan pemilik bisa mengatur ulang kata sandi staf dari menu *Tim*.

Untuk mencoba sisi pelanggan, buka *Pengaturan › Perangkat & tautan*, lalu salin tautan tamu atau pindai QR meja. Website restoran (termasuk rumah makan virtual 3D) bisa dibuka dari *Website restoran › Buka website*.

## 10. Tim Pengembang

| Peran | Nama | NRP |
| --- | --- | --- |
| Ketua | Jap Robertus Kurniawan Setiabudi | 5803024004 |
| Anggota | Netanya Caren Hillary | 5803024002 |
| Anggota | Benaya Nathanael Yeroham | 5803024008 |
| Anggota | Rafael Julio Suseno | 5803024012 |

Program Studi Informatika, Universitas Katolik Widya Mandala Surabaya.

## 11. Lisensi dan Atribusi

Kode MaisonGrid dirilis dengan **lisensi MIT** (lihat `LICENSE`). Pustaka pihak ketiga:

- **React, React DOM, React Router:** MIT.
- **Vite, @vitejs/plugin-react:** MIT.
- **Tailwind CSS:** MIT.
- **Zustand:** MIT.
- **Three.js, @react-three/fiber, @react-three/drei:** MIT.
- **lucide-react:** ISC.
- **qrcode-generator:** MIT.
- **@neondatabase/serverless:** MIT.
- **@vercel/node:** Apache-2.0.
- **TypeScript:** Apache-2.0.
- **Fon:** Bodoni Moda, Jost, dan IBM Plex Mono (SIL Open Font License 1.1) melalui Fontsource.

Seluruh aset berikut dibuat sendiri, tanpa aset pihak ketiga:

- Model 3D (rumah makan, kota, supermarket, karakter), ilustrasi makanan, dan logo, dibuat dari bentuk dasar dalam kode.
- Ikon platform sosial, sebagai SVG sederhana.
- Video contoh tutorial (`public/video/tutorial-contoh.mp4`), berupa kartu judul buatan sendiri tanpa audio.

Resep contoh ditulis ulang sebagai data simulasi. AI memakai Google Gemini API sesuai ketentuan layanannya.

---

**AXIS 2026**  
*Where Innovation Meets Web Technology.*
