import { useEffect, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import { SiteChrome, PageIntro } from "./Chrome";

const SECTIONS: { id: string; eyebrow: string; title: string; text: string; points: string[] }[] = [
  { id: "ruang", eyebrow: "Ruang 3D & denah", title: "Gedung Anda sendiri, bukan gambar contoh.", text: "Jumlah lantai dan meja mengikuti data Anda. Gedung di kota menampilkan sampai 5 lantai; lantai berikutnya tetap bisa dikelola lewat lift.", points: ["Mode lihat, mode jalan (WASD atau joystick di HP), dan denah 2D yang ringan", "Lift dengan daftar lantai, bisa ditambah tanpa batas", "Kamera langsung mengarah ke area kerja setiap peran", "Tamu tidak bisa berjalan ke dapur, gudang, atau kantor", "Keluar gedung, lihat kota dengan mobil dan pejalan kaki"] },
  { id: "pesanan", eyebrow: "Pesanan & meja", title: "Satu tagihan per kunjungan, berapa pun pesanannya.", text: "Pesanan dari pelayan dan dari HP tamu masuk ke antrean yang sama. Pesanan tamu bisa diatur agar dicek pelayan dulu.", points: ["QR per meja untuk pesan mandiri, termasuk bawa pulang", "Status per item: antre, dimasak, siap, diantar", "Pembatalan dengan alasan; item yang sudah dimasak tidak bisa dibatalkan tamu", "Meja berganti warna: kosong, terisi, minta tagihan, perlu dibersihkan"] },
  { id: "menu", eyebrow: "Menu & resep", title: "Harga jual dan modal di satu tempat.", text: "Setiap menu punya resep berisi takaran bahan. Dari resep itu, MaisonGrid menghitung modal per porsi, margin, dan berapa porsi yang masih bisa dibuat.", points: ["Menu otomatis bertanda Habis bila salah satu bahan tidak cukup", "Bahan yang membatasi ditunjukkan, misalnya “sisa 3 porsi karena gurame”", "Foto menu atau ilustrasi bawaan, deskripsi bisa ditulis AI"] },
  { id: "stok", eyebrow: "Persediaan", title: "Stok bergerak saat koki mulai memasak.", text: "Bahan dipotong saat menekan Masak, bukan saat dipesan, sehingga pesanan yang dibatalkan sebelum dimasak tidak mengganggu stok.", points: ["Batas aman per bahan dengan status Aman, Menipis, Di bawah batas aman, Habis", "Notifikasi ke pemilik, wakil, dan koki saat bahan menyentuh batas", "Catat bahan terbuang dan hitung ulang stok dengan alasan", "Riwayat pergerakan setiap bahan"] },
  { id: "belanja", eyebrow: "Belanja bahan", title: "Belanja dicatat sekali, tiga hal ikut beres.", text: "Dari gudang, terbang di atas kota menuju supermarket 3D. Ambil bahan dari rak, bayar di kasir supermarket, lalu terbang pulang.", points: ["Stok bertambah sesuai jumlah kemasan", "Pengeluaran tercatat di Keuangan sebagai Belanja bahan", "Harga modal per satuan diperbarui", "Saran belanja AI agar stok aman 3 atau 7 hari"] },
  { id: "keuangan", eyebrow: "Kasir & keuangan", title: "Laporan yang tidak perlu diketik ulang.", text: "Setiap pembayaran dan belanja masuk otomatis. Catatan manual seperti listrik atau gaji tetap bisa ditambahkan.", points: ["Tunai dengan kembalian, QRIS, kartu debit, transfer bank", "Diskon, pajak restoran, dan biaya layanan sesuai pengaturan", "Grafik arus kas 7 atau 30 hari, ekspor CSV", "Struk siap cetak"] },
  { id: "website", eyebrow: "Website restoran", title: "Website rumah makan tanpa menulis kode.", text: "Pilih widget khusus rumah makan, ubah teksnya, atur urutan, lalu terbitkan. Tidak perlu membeli domain.", points: ["Widget: sambutan, menu andalan, daftar menu, jam buka, lokasi, fasilitas, galeri, ulasan, tanya jawab", "Tujuan tombol dipilih dari daftar: halaman, bagian tertentu, pesan online, WhatsApp, telepon, Maps", "Menu dan jam buka selalu sama dengan data aplikasi", "Empat tema warna dan pratinjau laptop, tablet, HP"] },
  { id: "ai", eyebrow: "Bantuan AI", title: "AI dipakai di tempat yang menghemat waktu, bukan untuk pamer.", text: "Memakai Google Gemini dengan permintaan singkat dan jawaban yang disimpan, sehingga hemat kuota. Bila AI tidak tersedia, Mode Hemat memberi jawaban berbasis aturan.", points: ["Ringkasan harian untuk pemilik", "Saran belanja dari pemakaian 7 hari terakhir", "Deskripsi menu dan teks website", "Asisten tamu: “yang tidak pedas untuk anak” langsung menyarankan menu yang tersedia"] },
];

export default function Features() {
  useEffect(() => { document.title = "Fitur · MaisonGrid"; }, []);
  return (
    <SiteChrome>
      <PageIntro eyebrow="Fitur" title="Semua bagian rumah makan, saling terhubung.">Satu pesanan menggerakkan dapur, stok, kasir, dan keuangan sekaligus. Berikut apa saja yang bisa dilakukan.</PageIntro>
      <nav aria-label="Daftar isi fitur" className="mx-auto max-w-6xl px-5"><ul className="flex flex-wrap gap-2">{SECTIONS.map((s) => <li key={s.id}><a href={`#${s.id}`} className="inline-flex h-9 items-center rounded-full border border-line bg-card px-3.5 text-[0.875rem] font-medium text-ink-2 hover:border-forest hover:text-forest">{s.eyebrow}</a></li>)}</ul></nav>
      <div className="mx-auto mt-12 max-w-6xl divide-y divide-line px-5">
        {SECTIONS.map((s) => (
          <section key={s.id} id={s.id} className="grid scroll-mt-20 gap-6 py-12 md:grid-cols-[1fr_1.2fr] md:gap-12">
            <div>
              <p className="mb-2 text-[0.75rem] font-semibold tracking-[0.16em] text-brass uppercase">{s.eyebrow}</p>
              <h2 className="font-display text-[1.75rem] leading-tight md:text-[2.1rem]">{s.title}</h2>
              <p className="mt-3 leading-relaxed text-ink-2">{s.text}</p>
            </div>
            <ul className="grid content-start gap-3">{s.points.map((p) => <Point key={p}>{p}</Point>)}</ul>
          </section>
        ))}
      </div>
      <div className="mx-auto max-w-6xl px-5 pt-6"><Link to="/mulai" className="inline-flex h-12 items-center rounded-md bg-forest px-5 font-semibold text-white hover:bg-forest-2">Coba semua fitur dengan data contoh</Link></div>
    </SiteChrome>
  );
}
const Point = ({ children }: { children: ReactNode }) => <li className="flex gap-3 border-b border-line/70 pb-3 text-[0.9875rem] leading-relaxed"><Check size={18} className="mt-0.5 shrink-0 text-forest" />{children}</li>;
