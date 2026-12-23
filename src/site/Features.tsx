import { useEffect, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import { SiteChrome, PageIntro } from "./Chrome";
import { Showcase } from "./ShowcaseLazy";
import type { ModelKind } from "./Models";
import { cx } from "../lib/format";

const SECTIONS: { id: string; eyebrow: string; title: string; text: string; points: string[]; model: ModelKind; tone: string }[] = [
  { id: "ruang", model: "bistro", tone: "from-[#fff8f6] to-[#fbe6e9]", eyebrow: "Ruang 3D & denah", title: "Gedung Anda sendiri, bukan gambar contoh.", text: "Jumlah lantai dan meja mengikuti data Anda. Gedung di kota menampilkan sampai 5 lantai; lantai berikutnya tetap bisa dikelola lewat lift.", points: ["Mode lihat, mode jalan (WASD atau joystick di HP), dan denah 2D yang ringan", "Lift dengan daftar lantai, bisa ditambah tanpa batas", "Kamera langsung mengarah ke area kerja setiap peran", "Tamu tidak bisa berjalan ke dapur, gudang, atau kantor", "Keluar gedung, lihat kota dengan mobil dan pejalan kaki"] },
  { id: "pesanan", model: "phone", tone: "from-[#fbf8ff] to-[#efe6f8]", eyebrow: "Pesanan & meja", title: "Satu tagihan per kunjungan, berapa pun pesanannya.", text: "Pesanan dari pelayan dan dari HP tamu masuk ke antrean yang sama. Pesanan tamu bisa diatur agar dicek pelayan dulu.", points: ["QR per meja untuk pesan mandiri, termasuk bawa pulang", "Status per item: antre, dimasak, siap, diantar", "Pembatalan dengan alasan; item yang sudah dimasak tidak bisa dibatalkan tamu", "Meja berganti warna: kosong, terisi, minta tagihan, perlu dibersihkan"] },
  { id: "menu", model: "dish", tone: "from-[#fff9ec] to-[#fbefd6]", eyebrow: "Menu & resep", title: "Harga jual dan modal di satu tempat.", text: "Setiap menu punya resep berisi takaran bahan. Dari resep itu, MaisonGrid menghitung modal per porsi, margin, dan berapa porsi yang masih bisa dibuat.", points: ["Menu otomatis bertanda Habis bila salah satu bahan tidak cukup", "Bahan yang membatasi ditunjukkan, misalnya “sisa 3 porsi karena gurame”", "Foto menu atau ilustrasi bawaan, deskripsi bisa ditulis AI"] },
  { id: "stok", model: "box", tone: "from-[#fffaf0] to-[#f8ead0]", eyebrow: "Persediaan", title: "Stok bergerak saat koki mulai memasak.", text: "Bahan dipotong saat menekan Masak, bukan saat dipesan, sehingga pesanan yang dibatalkan sebelum dimasak tidak mengganggu stok.", points: ["Batas aman per bahan dengan status Aman, Menipis, Di bawah batas aman, Habis", "Notifikasi ke pemilik, wakil, dan koki saat bahan menyentuh batas", "Catat bahan terbuang dan hitung ulang stok dengan alasan", "Riwayat pergerakan setiap bahan"] },
  { id: "belanja", model: "cart", tone: "from-[#f5fcf9] to-[#e2f3eb]", eyebrow: "Belanja bahan", title: "Belanja dicatat sekali, tiga hal ikut beres.", text: "Dari gudang, terbang di atas kota menuju supermarket 3D. Ambil bahan dari rak, bayar di kasir supermarket, lalu terbang pulang.", points: ["Stok bertambah sesuai jumlah kemasan", "Pengeluaran tercatat di Keuangan sebagai Belanja bahan", "Harga modal per satuan diperbarui", "Saran belanja AI agar stok aman 3 atau 7 hari"] },
  { id: "keuangan", model: "ledger", tone: "from-[#f7f9ff] to-[#e9eefb]", eyebrow: "Kasir & keuangan", title: "Laporan yang tidak perlu diketik ulang.", text: "Setiap pembayaran dan belanja masuk otomatis. Catatan manual seperti listrik atau gaji tetap bisa ditambahkan.", points: ["Tunai dengan kembalian, QRIS, kartu debit, transfer bank", "Diskon, pajak restoran, dan biaya layanan sesuai pengaturan", "Grafik arus kas 7 atau 30 hari, ekspor CSV", "Struk siap cetak"] },
  { id: "website", model: "globe", tone: "from-[#fcf9ff] to-[#eee5f8]", eyebrow: "Website restoran", title: "Website rumah makan tanpa menulis kode.", text: "Pilih widget khusus rumah makan, ubah teksnya, atur urutan, lalu terbitkan. Tidak perlu membeli domain.", points: ["Widget: sambutan, menu andalan, daftar menu, jam buka, lokasi, fasilitas, galeri, ulasan, tanya jawab", "Tujuan tombol dipilih dari daftar: halaman, bagian tertentu, pesan online, WhatsApp, telepon, Maps", "Menu dan jam buka selalu sama dengan data aplikasi", "Empat tema warna dan pratinjau laptop, tablet, HP"] },
  { id: "ai", model: "bell", tone: "from-[#fff8f3] to-[#fde9dc]", eyebrow: "Bantuan AI", title: "AI dipakai di tempat yang menghemat waktu, bukan untuk pamer.", text: "Memakai Google Gemini dengan permintaan singkat dan jawaban yang disimpan, sehingga hemat kuota. Bila AI tidak tersedia, Mode Hemat memberi jawaban berbasis aturan.", points: ["Ringkasan harian untuk pemilik", "Saran belanja dari pemakaian 7 hari terakhir", "Deskripsi menu dan teks website", "Asisten tamu: “yang tidak pedas untuk anak” langsung menyarankan menu yang tersedia"] },
];

export default function Features() {
  useEffect(() => { document.title = "Fitur · MaisonGrid"; }, []);
  return (
    <SiteChrome>
      <PageIntro eyebrow="Fitur" model="register" title="Semua bagian rumah makan, saling terhubung.">Satu pesanan menggerakkan dapur, stok, kasir, dan keuangan sekaligus. Berikut apa saja yang bisa dilakukan.</PageIntro>
      <nav aria-label="Daftar isi fitur" className="mx-auto max-w-6xl px-5"><ul className="flex flex-wrap gap-2">{SECTIONS.map((s) => <li key={s.id}><a href={`#${s.id}`} className="inline-flex h-10 items-center rounded-full border border-[#e6d3bb] bg-[#fffaf2] px-4 text-[0.875rem] font-medium text-ink-2 transition-all hover:-translate-y-0.5 hover:border-[#a6354f] hover:text-[#4a0f24]">{s.eyebrow}</a></li>)}</ul></nav>
      <div className="mx-auto mt-12 grid max-w-6xl gap-6 px-5">
        {SECTIONS.map((s, i) => (
          <section key={s.id} id={s.id} className={cx("grid scroll-mt-24 items-center gap-8 overflow-hidden rounded-[28px] border border-[#eadbc8] bg-gradient-to-br p-7 md:grid-cols-2 md:p-12", s.tone)}>
            <div className={cx(i % 2 === 1 && "md:order-2")}>
              <p className="mb-3 inline-flex items-center gap-2 text-[0.72rem] font-semibold tracking-[0.22em] text-brass uppercase"><span className="h-px w-6 bg-brass/60" />{s.eyebrow}</p>
              <h2 className="font-display text-[1.9rem] leading-[1.1] font-medium md:text-[2.4rem]">{s.title}</h2>
              <p className="mt-3 leading-relaxed text-ink-2">{s.text}</p>
              <ul className="mt-6 grid gap-2.5">{s.points.map((p) => <Point key={p}>{p}</Point>)}</ul>
            </div>
            <div className="relative mx-auto aspect-square w-full max-w-[420px]">
              <div aria-hidden className="absolute inset-[10%] rounded-full bg-white/70 shadow-[inset_0_0_60px_rgba(166,53,79,.12)]" />
              <Showcase kind={s.model} className="absolute inset-0" />
            </div>
          </section>
        ))}
      </div>
      <div className="mx-auto flex max-w-6xl justify-center px-5 pt-12"><Link to="/coba" className="btn-shine ring-gold inline-flex h-[52px] items-center rounded-full bg-forest px-7 font-semibold text-[#fff7ec] hover:brightness-110">Coba semua fitur sebagai pemilik</Link></div>
    </SiteChrome>
  );
}
const Point = ({ children }: { children: ReactNode }) => <li className="flex gap-3 text-[0.9875rem] leading-relaxed"><span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-forest text-[#fff7ec]"><Check size={12} strokeWidth={3} /></span>{children}</li>;
