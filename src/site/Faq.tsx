import { useEffect } from "react";
import { ChevronDown } from "lucide-react";
import { SiteChrome, PageIntro } from "./Chrome";

const QA: [string, [string, string][]][] = [
  ["Memulai", [
    ["Apakah harus memasang aplikasi?", "Tidak. MaisonGrid berjalan di peramban (Chrome, Safari, Edge) di laptop, tablet, maupun HP."],
    ["Bagaimana staf masuk?", "Pemilik membagikan tautan staf dari Pengaturan > Perangkat & tautan. Staf membuka tautan itu, lalu memilih namanya."],
    ["Apakah ada data contoh?", "Ada. Pilih “Coba dengan data contoh” untuk rumah makan 2 lantai dengan menu, resep, stok, dan pesanan yang sedang berjalan."],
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
];

export default function Faq() {
  useEffect(() => { document.title = "Tanya jawab · MaisonGrid"; }, []);
  return (
    <SiteChrome>
      <PageIntro eyebrow="Tanya jawab" title="Pertanyaan yang sering diajukan pemilik rumah makan." />
      <div className="mx-auto grid max-w-6xl gap-12 px-5">
        {QA.map(([group, items]) => (
          <section key={group} className="grid gap-4 md:grid-cols-[220px_1fr] md:gap-12">
            <h2 className="font-display text-[1.5rem]">{group}</h2>
            <div className="divide-y divide-line border-y border-line">
              {items.map(([q, a]) => (
                <details key={q} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[1.0625rem] font-semibold">{q}<ChevronDown size={18} className="shrink-0 transition-transform group-open:rotate-180" /></summary>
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
