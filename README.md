# MaisonGrid — Sistem Operasional Rumah Makan dalam Satu Denah 3D

> AXIS 2026 | Frontend Development Competition | GALAKSI 2026

**Kategori:** A — Business & Enterprise Digitalization

**Tim:** [Nama Tim]

**Perguruan Tinggi:** [Nama Perguruan Tinggi]

**Status proyek:** Siap dinilai

## 1. Ringkasan Proyek

Rumah makan kecil dan menengah di Indonesia masih mencatat pesanan di kertas, menghitung stok bahan dengan perkiraan, dan baru tahu sebuah menu habis setelah tamu memesan. Catatan kasir, belanja bahan, dan keuangan tersebar di buku yang berbeda, sehingga pemilik sulit tahu berapa modal per porsi dan bahan apa yang harus dibeli besok.

**MaisonGrid** menyatukan semuanya dalam satu denah rumah makan berbentuk 3D (dengan alternatif denah 2D yang ringan). Tamu memesan dari HP lewat QR meja. Koki menekan *Masak* dan bahan terpotong dari stok sesuai resep. Menu yang bahannya kurang otomatis tertulis *Habis* bagi tamu, dan peran terkait mendapat notifikasi. Kasir menutup tagihan dan pemasukan tercatat otomatis. Belanja bahan dilakukan di supermarket 3D, lalu stok dan pengeluaran ikut terisi. Pemilik juga bisa menyusun website rumah makan tanpa menulis kode. Enam peran (pemilik, wakil pemilik, kasir, koki, pelayan, pelanggan) melihat ruang kerja dan fitur yang berbeda sesuai tugasnya.

## 2. Kategori Studi Kasus

- **A. Business & Enterprise Digitalization:** digitalisasi proses bisnis, produk, transaksi, dan persediaan.

**Kategori terpilih:** A. MaisonGrid mendigitalkan tiga inti kategori ini dan menghubungkannya:

- **Katalog produk:** menu, harga, resep, modal per porsi, dan margin.
- **Transaksi penjualan dan pembelian:** pesanan, tagihan, pembayaran, dan belanja bahan.
- **Pergerakan persediaan:** potong stok saat memasak, belanja, bahan terbuang, hitung ulang, dan batas aman.

Satu transaksi otomatis memperbarui ketiganya.

## 3. Fitur Utama

| No. | Fitur | Peran pengguna | Keterangan |
| --- | --- | --- | --- |
| 1 | Navigasi ruang 3D / denah 2D | Semua staf | Kamera langsung mengarah ke area kerja peran. Benda di ruangan membuka fiturnya. Ada mode jalan (WASD / joystick HP), lift antarlantai, dan tampilan kota. Denah 2D bisa dipakai dengan papan ketik. |
| 2 | Pencarian & penyaringan | Semua staf | Cari pesanan (nomor, meja, nama, menu). Saring menu (habis / disembunyikan / kategori) dan stok (aman, menipis, di bawah batas aman, habis). Keuangan bisa dilihat per periode. |
| 3 | Pesanan dari meja (QR) | Pelanggan, Pelayan | Pilih lantai dan meja kosong, pesan dari HP, pantau status tiap menu, lalu minta tagihan. Menu yang habis ditandai otomatis. |
| 4 | Antrean dapur | Koki | Antrean urut waktu dengan penanda terlambat. *Masak* memotong stok sesuai resep dan menolak jika bahan kurang. *Siap* mengabari pelayan. |
| 5 | Kasir & tagihan | Kasir | Bayar tunai (dengan kembalian), QRIS, debit, atau transfer. Ada diskon, pajak, dan biaya layanan. Struk bisa dicetak, dan pemasukan otomatis masuk ke Keuangan. |
| 6 | Menu & resep | Pemilik, Wakil | Resep per porsi, modal, margin, foto atau ilustrasi, serta deskripsi yang ditulis AI. |
| 7 | Persediaan bahan | Pemilik, Wakil, Koki | Batas aman, riwayat pergerakan, catatan bahan terbuang dan hitung ulang (dengan alasan), serta peringatan stok. |
| 8 | Belanja bahan (supermarket 3D) | Pemilik, Wakil | Terbang ke supermarket 3D, ambil bahan dari rak, lalu bayar. Stok, harga modal, dan pengeluaran terisi otomatis. Tersedia saran belanja dari AI. |
| 9 | Keuangan | Pemilik, Wakil | Arus kas 7/30 hari, belanja per kategori, metode bayar, catatan manual, dan ekspor CSV. |
| 10 | Lantai, meja, perangkat | Pemilik | Tambah lantai tanpa batas (gedung 3D menampilkan hingga 5 lantai), tambah meja, QR per meja, dan tautan staf. |
| 11 | Website restoran (tanpa kode) | Pemilik, Wakil | Widget khas rumah makan, urutan bagian, 4 tema, dan pratinjau laptop/tablet/HP. Tujuan tombol dipilih dari daftar (halaman, bagian, pesan online, WhatsApp, telepon, Maps). Terbit tanpa domain. |
| 12 | Notifikasi per peran & per tamu | Semua | Pemberitahuan untuk masakan siap, tagihan diminta, stok menipis, menu habis, dan pesanan dari HP. |
| 13 | Bantuan AI (Gemini) | Pemilik, Wakil, Pelanggan | Ringkasan harian, saran belanja, teks menu dan website, serta asisten tamu. Jawaban disimpan di cache agar hemat kuota. Mode Hemat dipakai bila AI tidak tersedia. |

## 4. Teknologi yang Digunakan

- **Teknologi frontend:**
  - React 19, TypeScript, dan Vite.
  - Tailwind CSS v4.
  - React Router dan Zustand.
  - Three.js melalui @react-three/fiber dan @react-three/drei untuk ruang 3D.
  - lucide-react untuk ikon.
- **Sumber data:**
  - Data contoh (rumah makan 2 lantai, 12 meja, 18 menu dengan resep, stok, dan transaksi) dibuat saat menekan *Coba dengan data contoh*.
  - Data disinkronkan melalui API serverless (Vercel Functions) ke Postgres Neon.
  - Tanpa server, aplikasi otomatis berjalan dengan `localStorage`.
- **AI:** Google Gemini API, dipanggil dari server. Kunci API tidak pernah dikirim ke browser.
- **Hosting:** Vercel (frontend dan fungsi API) dan Neon (Postgres).

## 5. Alur Pengguna

Alur utama untuk satu pesanan:

1. **Pelanggan** memindai QR meja (atau membuka `/tamu/<id>`), memilih meja kosong, menulis nama, memesan *Nasi Goreng Kampung*, lalu menekan *Kirim ke dapur*.
2. **Koki** melihat pesanan di Antrean masak dan menekan *Masak*. Beras, telur, bumbu, dan minyak terpotong dari stok. Lalu koki menekan *Siap*.
3. **Pelayan** menerima notifikasi, membuka *Meja & antar*, lalu menekan *Diantar*.
4. **Pelanggan** melihat status *Sudah di meja*, lalu menekan *Minta tagihan*.
5. **Kasir** melihat tagihan di urutan teratas, memilih *Uang pas*, lalu menekan *Terima*. Pemasukan tercatat di Keuangan, dan meja ditandai perlu dibersihkan.
6. **Pelanggan** melihat layar terima kasih beserta rincian pembayaran.

Alur pendukung:

- **Pemilik** membuka *Ringkasan* untuk melihat penjualan, ringkasan AI, dan daftar yang perlu ditangani.
- Dari gudang, pemilik bisa *Belanja*: terbang ke supermarket, membeli bahan, lalu stok dan keuangan bertambah.
- Di *Website restoran*, pemilik mengubah teks, memilih tujuan tombol, lalu menekan *Terbitkan*.

## 6. Menjalankan Karya

Kebutuhan: Node.js 22 atau lebih baru dan npm 10 atau lebih baru.

```bash
npm install
```

```bash
npm run dev
```

Buka `http://localhost:5173`. Saat dev lokal, API berjalan di dalam Vite dengan penyimpanan memori, sehingga tidak perlu database. Untuk memakai Postgres dan Gemini, salin `.env.example` menjadi `.env.local` lalu isi `DATABASE_URL` dan `GEMINI_API_KEY`. Jangan pernah meng-commit berkas tersebut.

```bash
npm run build
```

Tabel database dibuat otomatis saat pemanggilan API pertama (`workspaces`, `ai_usage`, `ai_cache`).

## 7. Pengujian Fungsional

| Skenario | Hasil yang diharapkan | Hasil aktual | Status |
| --- | --- | --- | --- |
| Buka beranda, ganti pratinjau Pemilik ↔ Pelanggan | Ruang staf disembunyikan untuk pelanggan | Dapur/gudang/kantor tertutup, label "khusus staf" | Lulus |
| Tamu memesan dari HP (390×844) | Pesanan masuk antrean dapur | Muncul di kolom Antre dengan label "dari tamu" | Lulus |
| Koki menekan Masak | Stok berkurang sesuai resep | Beras −180 g, telur −1, bumbu & minyak berkurang | Lulus |
| Pelayan menandai Diantar | Status tamu berubah | "Sudah di meja" tampil di HP tamu | Lulus |
| Kasir menerima pembayaran tunai | Tagihan lunas, pemasukan tercatat | Entri Penjualan otomatis, layar terima kasih di HP tamu | Lulus |
| Validasi formulir (nama tamu kosong, uang kurang, URL tombol salah) | Pesan kesalahan jelas di dekat isian | Pesan tampil dan terhubung lewat `aria-describedby` | Lulus |
| Bahan tidak cukup untuk satu porsi | Menu tertulis Habis, notifikasi peran | Menu Habis di sisi tamu; notifikasi pemilik/wakil/koki | Lulus |
| Belanja di supermarket 3D | Stok & pengeluaran bertambah | Stok naik per kemasan, entri Belanja bahan otomatis | Lulus |
| Editor website: tambah bagian, tema, simpan, buka publik | Website publik sesuai | Tema dan bagian baru tampil di `/s/<slug>` | Lulus |
| Navigasi papan ketik | Fokus terlihat dan berurutan | Cincin fokus pada semua kontrol; dialog mengunci fokus; denah 2D bisa di-Tab | Lulus |
| Tampilan mobile | Antarmuka responsif | Diuji 390×844 dan 1440×900; 3D turun kualitas otomatis di HP | Lulus |

## 8. Tautan Karya

- **Website yang sudah di-deploy:** https://maisongrid.vercel.app
- **Repository source code:** https://github.com/Robertus567/MaisonGrid
- **Video demo (maksimal 3 menit):** [https://...]
- **Dokumen ringkasan PDF (3 sampai 5 halaman):** [Tautan atau nama file]

## 9. Akun Demonstrasi untuk Juri

Aplikasi **tidak memerlukan kata sandi**. Pada halaman beranda, pilih *Coba gratis* lalu *Coba dengan data contoh*, kemudian pilih peran (pemilik, wakil, kasir, koki, atau pelayan) dari daftar staf. Untuk mencoba sisi pelanggan, buka *Pengaturan › Perangkat & tautan* lalu salin tautan tamu atau pindai QR meja. Tidak ada kredensial yang disimpan di repository ini.

## 10. Tim Pengembang

[Nama anggota tim, bila seluruh anggota menyetujui publikasi.]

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
- **Fon:** Newsreader, Instrument Sans, dan IBM Plex Mono (SIL Open Font License 1.1) melalui Fontsource.

Semua model 3D, ilustrasi makanan, dan logo dibuat sendiri dari bentuk dasar kode, tanpa aset pihak ketiga. AI memakai Google Gemini API sesuai ketentuan layanannya.

---

**AXIS 2026**  
*Where Innovation Meets Web Technology.*
