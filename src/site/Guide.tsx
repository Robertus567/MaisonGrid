import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Crown, UserCog, Wallet, ChefHat, HandPlatter, Smartphone } from "lucide-react";
import { SiteChrome, PageIntro } from "./Chrome";
import { Showcase } from "./ShowcaseLazy";
import type { ModelKind } from "./Models";
import { cx } from "../lib/format";

const GUIDES = [
  { id: "pemilik", model: "ledger" as ModelKind, name: "Pemilik", icon: Crown, intro: "Kamera menampilkan seluruh lantai. Mulai dari Ringkasan setiap pagi.", steps: [
    ["Buka Ringkasan", "Lihat penjualan hari ini, bandingkan dengan kemarin, dan baca ringkasan AI tiga poin."],
    ["Periksa “Perlu ditangani”", "Masakan terlambat, menu habis, bahan di bawah batas aman, dan meja kotor dikumpulkan di satu kartu."],
    ["Atur menu dan resep", "Tambah menu, isi takaran bahan per porsi. Modal dan margin terhitung sendiri."],
    ["Kelola lantai dan meja", "Di Pengaturan, tambah lantai, beri nama, tambah meja, lalu cetak QR untuk setiap meja."],
    ["Terbitkan website", "Buka Website restoran, ubah teks, pilih tema, tekan Terbitkan. Bagikan tautannya ke pelanggan."],
  ] },
  { id: "wakil", model: "box" as ModelKind, name: "Wakil pemilik", icon: UserCog, intro: "Menjalankan operasional harian saat pemilik tidak di tempat.", steps: [
    ["Pantau pesanan berjalan", "Halaman Pesanan menampilkan semua pesanan beserta progres antar."],
    ["Cek stok sebelum ramai", "Di Persediaan, saring “Di bawah batas aman” untuk melihat yang harus dibeli."],
    ["Belanja bahan", "Buka gudang, pilih Belanja, terima saran AI atau pilih sendiri, lalu bayar. Stok dan keuangan terisi otomatis."],
    ["Catat bahan terbuang", "Pilih bahan, tekan Buang, tulis alasannya agar laporan stok tetap jujur."],
  ] },
  { id: "kasir", model: "register" as ModelKind, name: "Kasir", icon: Wallet, intro: "Kamera mengarah ke meja kasir. Tagihan yang diminta tamu muncul paling atas.", steps: [
    ["Pilih tagihan", "Tab “Minta tagihan” berisi meja yang ingin membayar. Periksa rinciannya."],
    ["Pilih cara bayar", "Tunai, QRIS, kartu debit, atau transfer. Untuk tunai, ketik uang diterima atau pilih tombol nominal."],
    ["Terima pembayaran", "Kembalian terhitung, pemasukan tercatat, meja ditandai perlu dibersihkan."],
    ["Pesanan bungkus", "Tombol “Pesanan bungkus” untuk tamu yang datang ke kasir dan membawa pulang."],
  ] },
  { id: "koki", model: "pot" as ModelKind, name: "Koki", icon: ChefHat, intro: "Kamera mengarah ke dapur, gudang bahan, dan papan menu.", steps: [
    ["Lihat antrean", "Pesanan diurutkan dari yang paling lama. Penghitung waktu berubah warna saat mendekati batas."],
    ["Tekan Masak", "Bahan dipotong dari stok sesuai resep. Bila bahan kurang, tombol menolak dan memberi tahu bahan apa."],
    ["Tekan Siap", "Pelayan langsung mendapat notifikasi untuk mengantar."],
    ["Laporkan bahan habis", "Menu yang bahannya tidak cukup otomatis tertulis Habis di HP tamu."],
  ] },
  { id: "pelayan", model: "dish" as ModelKind, name: "Pelayan", icon: HandPlatter, intro: "Kamera mengarah ke ruang makan dan konter saji.", steps: [
    ["Sambut dan catat", "Klik meja kosong, isi jumlah tamu, lalu pilih menu dari daftar. Kirim ke dapur."],
    ["Cek pesanan dari HP tamu", "Bila diatur pemilik, pesanan dari HP tamu menunggu dicek dulu di tab “Perlu dicek”."],
    ["Antar masakan", "Di Meja & antar, masakan siap tampil per meja. Tandai Diantar setelah sampai."],
    ["Bersihkan meja", "Setelah lunas, meja berwarna abu. Tandai bersih agar bisa dipakai tamu berikutnya."],
  ] },
  { id: "pelanggan", model: "phone" as ModelKind, name: "Pelanggan", icon: Smartphone, intro: "Tidak perlu akun. Cukup pindai QR di meja atau buka tautan dari website.", steps: [
    ["Pilih meja", "Pilih makan di tempat atau bawa pulang, pilih lantai dan meja kosong, tulis nama panggilan."],
    ["Pesan", "Menu yang habis sudah ditandai. Bingung? Buka tab Tanya dan minta saran ke asisten."],
    ["Pantau masakan", "Tab Pesananku menunjukkan setiap menu: antre, dimasak, siap, sudah di meja."],
    ["Minta tagihan", "Tekan Minta tagihan, lalu bayar di kasir dengan menyebut nomor tagihan."],
  ] },
];

export default function Guide() {
  const [cur, setCur] = useState(() => (location.hash.slice(1) && GUIDES.some((g) => g.id === location.hash.slice(1)) ? location.hash.slice(1) : "pemilik"));
  useEffect(() => { document.title = "Panduan peran · MaisonGrid"; }, []);
  const g = GUIDES.find((x) => x.id === cur)!;
  return (
    <SiteChrome>
      <PageIntro eyebrow="Panduan" model="bistro" title="Apa yang dilakukan setiap peran, langkah demi langkah.">Pilih peran Anda. Setiap langkah bisa langsung dicoba dengan data contoh.</PageIntro>
      <div className="mx-auto grid max-w-6xl gap-8 px-5 md:grid-cols-[220px_1fr]">
        <div role="tablist" aria-label="Peran" aria-orientation="vertical" className="flex flex-wrap gap-1 md:flex-col md:flex-nowrap">
          {GUIDES.map((x) => (
            <button key={x.id} role="tab" id={`tab-${x.id}`} aria-controls={`panel-${x.id}`} aria-selected={cur === x.id} type="button" onClick={() => { setCur(x.id); history.replaceState(null, "", `#${x.id}`); }}
              className={cx("flex shrink-0 items-center gap-2.5 rounded-full px-4 py-2.5 text-left text-[0.9375rem] font-semibold transition-all", cur === x.id ? "bg-forest text-[#fff7ec] shadow-[0_8px_18px_-10px_rgba(122,31,58,.8)]" : "text-ink-2 hover:bg-[#f4e6d6]")}>
              <x.icon size={18} />{x.name}
            </button>
          ))}
        </div>
        <section role="tabpanel" id={`panel-${g.id}`} aria-labelledby={`tab-${g.id}`} key={g.id} className="anim-rise grid gap-8 rounded-[28px] border border-[#eadbc8] bg-[linear-gradient(160deg,#fffaf3,#f8ece0)] p-6 md:p-10 lg:grid-cols-[1.3fr_1fr]"><div>
          <h2 className="font-display text-[1.9rem] leading-tight">{g.name}</h2>
          <p className="mt-2 text-ink-2">{g.intro}</p>
          <ol className="mt-8 grid gap-0">
            {g.steps.map(([t, d], i) => (
              <li key={t} className="grid grid-cols-[44px_1fr] gap-4 pb-7">
                <span className="relative"><span className="grid size-10 place-items-center rounded-full bg-forest font-display text-[1rem] italic text-[#fff7ec] shadow-[0_6px_14px_-8px_rgba(122,31,58,.8)]">{i + 1}</span>{i < g.steps.length - 1 && <span className="absolute top-11 bottom-[-26px] left-5 w-px bg-line-2" />}</span>
                <div className="pt-1.5"><h3 className="font-sans text-[1.0625rem] font-semibold">{t}</h3><p className="mt-1 leading-relaxed text-ink-2">{d}</p></div>
              </li>
            ))}
          </ol>
          <Link to={g.id === "pemilik" ? "/coba" : "/coba/staf"} className="btn-shine ring-gold inline-flex h-11 items-center rounded-full bg-forest px-5 font-semibold text-[#fff7ec] hover:brightness-110">Coba sebagai {g.name.toLowerCase()}</Link>
          </div>
          <div className="relative mx-auto aspect-square w-full max-w-[340px] self-center"><div aria-hidden className="absolute inset-[12%] rounded-full bg-white/80" /><Showcase key={g.id} kind={g.model} className="absolute inset-0" /></div>
        </section>
      </div>
    </SiteChrome>
  );
}
