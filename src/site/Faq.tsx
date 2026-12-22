import { useEffect } from "react";
import { ChevronDown } from "lucide-react";
import { SiteChrome, PageIntro } from "./Chrome";

const QA: [string, [string, string][]][] = [
  ["Memulai", [
    ["Apakah harus memasang aplikasi?", "Tidak. MaisonGrid berjalan di peramban (Chrome, Safari, Edge) di laptop, tablet, maupun HP."],
    ["Bagaimana staf masuk?", "Pemilik membagikan tautan staf dari Pengaturan > Perangkat & tautan. Staf membuka tautan itu, lalu memilih namanya."],
    ["Apakah ada data contoh?", "Ada. Pilih “Coba sebagai pemilik” di beranda untuk rumah makan 2 lantai dengan menu, resep, stok, dan pesanan yang sedang berjalan."],
  ]],
  ["Pesanan & stok", [
    ["Kapan stok bahan berkurang?", "Saat koki menekan Masak. Pesanan yang batal sebelum dimasak tidak memotong stok."],
    ["Bagaimana menu bisa tertulis Habis?", "Setiap menu punya resep. Bila salah satu bahan tidak cukup untuk satu porsi, menu otomatis tertulis Habis untuk tamu, dan pemilik, wakil, serta koki mendapat notifikasi."],
    ["Apa itu batas aman?", "Jumlah minimal yang ingin selalu ada untuk satu bahan. Di bawah batas itu, bahan ditandai dan muncul di saran belanja."],
  ]],
  ["Ruang 3D", [
    ["HP saya lambat, apakah tetap bisa dipakai?", "Bisa. Di HP, kualitas grafis diturunkan otomatis. Tersedia juga tampilan Denah 2D yang sangat ringan dengan fungsi yang sama."],
    ["Berapa lantai yang bisa dibuat?", "Tidak dibatasi. Gedung di tampilan kota menggambar sampai 5 lantai, lantai berikutnya tetap bisa dibuka lewat lift."],
    ["Bisakah tamu masuk ke dapur di mode jalan?", "Tidak. Dapur, gudang, dan kantor tertutup untuk tamu, baik di 3D maupun di denah."],
  ]],
  ["Website & AI", [
    ["Apakah perlu membeli domain?", "Tidak. Website rumah makan langsung mendapat alamat di MaisonGrid dan bisa dibagikan ke pelanggan."],
    ["Bagaimana AI dipakai?", "Untuk ringkasan harian, saran belanja, deskripsi menu, teks website, dan asisten tamu. Jawaban disimpan agar tidak boros kuota. Bila AI sedang tidak tersedia, Mode Hemat memberi jawaban berbasis aturan."],
    ["Apakah data pelanggan dikirim ke AI?", "Tidak. AI hanya menerima nama menu, jumlah stok, dan angka penjualan yang diringkas. Nama tamu dan data staf tidak dikirim."],
  ]],
  ["Harga, keamanan & koneksi", [
    ["Berapa biayanya?", "Saat ini MaisonGrid gratis dipakai: tidak ada biaya pendaftaran, langganan, domain website, atau potongan per transaksi. Yang Anda butuhkan hanya peramban dan koneksi internet."],
    ["Seberapa aman data rumah makan saya?", "Data disimpan di basis data awan dan dikirim lewat HTTPS. Kata sandi staf disimpan sebagai hash scrypt di tabel terpisah, tidak pernah dalam bentuk asli. Setiap aksi diperiksa ulang di server sesuai peran, jadi kasir tidak bisa membuka keuangan dan hanya boleh memberi diskon sampai 20%; diskon lebih besar hanya oleh pemilik atau wakil. Tamu hanya melihat menu dan tagihannya sendiri."],
    ["Apa yang terjadi saat internet mati?", "Aplikasi tetap terbuka dan pesanan, masak, atau pembayaran yang Anda tekan tetap tampil di layar. Perubahan itu menunggu di perangkat dan otomatis terkirim begitu koneksi kembali; tanda Offline muncul selama menunggu. Jangan menutup atau memuat ulang tab sebelum tanda itu hilang, karena perubahan yang belum terkirim hanya tersimpan selama tab terbuka. Perangkat lain baru melihat perubahan setelah terkirim."],
  ]],
];

export default function Faq() {
  useEffect(() => { document.title = "Tanya jawab · MaisonGrid"; }, []);
  return (
    <SiteChrome>
      <PageIntro eyebrow="Tanya jawab" model="bell" title="Pertanyaan yang sering diajukan pemilik rumah makan." />
      <div className="mx-auto grid max-w-6xl gap-12 px-5">
        {QA.map(([group, items]) => (
          <section key={group} className="grid gap-4 md:grid-cols-[220px_1fr] md:gap-12">
            <h2 className="font-display text-[1.6rem] italic text-[#4a0f24]">{group}</h2>
            <div className="grid gap-3">
              {items.map(([q, a]) => (
                <details key={q} className="group rounded-2xl border border-[#eadbc8] bg-[#fffaf3] px-5 py-4 transition-shadow open:shadow-[0_18px_40px_-28px_rgba(74,15,36,.5)] hover:border-[#d9b46c]">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[1.0625rem] font-semibold">{q}<span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#f4e6d6] text-[#4a0f24] transition-transform duration-300 group-open:rotate-180 group-open:bg-forest group-open:text-[#fff7ec]"><ChevronDown size={16} /></span></summary>
                  <p className="mt-3 max-w-2xl leading-relaxed text-ink-2">{a}</p>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>
    </SiteChrome>
  );
}
