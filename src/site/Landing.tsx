import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Smartphone, ChefHat, HandPlatter, Wallet, Crown, UserCog, Package, ShoppingCart, Globe, LineChart, Bell, Layers } from "lucide-react";
import { SiteChrome } from "./Chrome";
import { seedDemo } from "../domain/seed";
import { hasWebGL, isMobile } from "../world/env";
import { Plan2D } from "../world/Plan2D";
import type { Spot } from "../world/layout";
import { cx } from "../lib/format";

const World = lazy(() => import("../world/World").then((m) => ({ default: m.World })));

export default function Landing() {
  useEffect(() => { document.title = "MaisonGrid · Rumah makan tertata dalam satu denah"; }, []);
  return (
    <SiteChrome>
      {/* Pembuka */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pt-12 pb-16 md:pt-20 lg:grid-cols-[1fr_1.15fr]">
        <div>
          <p className="mb-4 text-[0.75rem] font-semibold tracking-[0.16em] text-brass uppercase">Untuk rumah makan, warung, dan resto keluarga</p>
          <h1 className="font-display text-[2.6rem] leading-[1.04] tracking-[-0.02em] md:text-[3.6rem]">Seluruh rumah makan Anda, <span className="text-luxe italic">tertata dalam satu denah.</span></h1>
          <p className="mt-5 max-w-xl text-[1.0625rem] leading-relaxed text-ink-2">Tamu memesan dari HP di meja. Dapur memasak sesuai antrean dan stok bahan terpotong otomatis. Kasir menutup tagihan, keuangan tercatat sendiri. Pemilik melihat semuanya dari denah 3D gedungnya.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/mulai" className="inline-flex h-12 items-center gap-2 rounded-md bg-forest px-5 font-semibold text-white hover:bg-forest-2">Coba dengan data contoh<ArrowRight size={17} /></Link>
            <Link to="/panduan" className="inline-flex h-12 items-center rounded-md border border-line-2 bg-card px-5 font-semibold hover:border-ink-3">Lihat cara kerja per peran</Link>
          </div>
          <p className="mt-5 text-[0.875rem] text-ink-3">Tanpa instalasi dan tanpa kartu kredit. Data contoh bisa dihapus kapan saja.</p>
        </div>
        <Preview />
      </section>

      {/* Peran */}
      <section className="border-y border-line bg-card">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <SectionHead eyebrow="Enam peran, satu sumber data" title="Setiap orang hanya melihat pekerjaannya." text="Saat masuk, kamera langsung mengarah ke ruang kerja peran tersebut. Pelayan tidak melihat keuangan, koki tidak melihat kasir, tamu tidak bisa masuk dapur." />
          <ul className="mt-10 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {ROLES.map((r) => (
              <li key={r.name} className="flex gap-4">
                <span className={cx("grid size-11 shrink-0 place-items-center rounded-md", r.tone)}><r.icon size={20} /></span>
                <div><h3 className="font-sans text-[1.0625rem] font-semibold">{r.name}</h3><p className="mt-1 text-[0.9375rem] leading-relaxed text-ink-2">{r.text}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Alur */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <SectionHead eyebrow="Alur satu pesanan" title="Dari meja ke dapur ke kasir, tanpa kertas yang tercecer." />
        <ol className="mt-10 grid gap-6 md:grid-cols-5">
          {FLOW.map((f, i) => (
            <li key={f.t} className="relative border-t-2 border-forest pt-4">
              <span className="font-mono text-[0.8125rem] text-brass">0{i + 1}</span>
              <h3 className="mt-1 font-sans text-[1rem] font-semibold">{f.t}</h3>
              <p className="mt-1.5 text-[0.9rem] leading-relaxed text-ink-2">{f.d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Modul */}
      <section className="bg-forest-ink text-[#fbeef5]">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <p className="mb-3 text-[0.75rem] font-semibold tracking-[0.16em] text-brass-2 uppercase">Yang ada di dalamnya</p>
          <h2 className="max-w-2xl font-display text-[2rem] leading-tight md:text-[2.6rem]">Katalog menu, transaksi, dan pergerakan stok saling terhubung.</h2>
          <div className="mt-12 grid gap-px overflow-hidden rounded-lg bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
            {MODULES.map((m) => (
              <Link key={m.t} to={m.to} className="group bg-forest-ink p-6 transition-colors hover:bg-white/5">
                <m.icon size={22} className="text-brass-2" />
                <h3 className="mt-4 font-sans text-[1.0625rem] font-semibold text-white">{m.t}</h3>
                <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-[#cfd8d2]">{m.d}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-[0.875rem] font-semibold text-brass-2 group-hover:underline">Pelajari<ArrowRight size={15} /></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Penutup */}
      <section className="mx-auto max-w-6xl px-5 pt-20">
        <div className="grid items-center gap-8 rounded-xl border border-line bg-card p-8 md:grid-cols-[1.4fr_1fr] md:p-12">
          <div>
            <h2 className="font-display text-[2rem] leading-tight md:text-[2.4rem]">Coba lima menit, rasakan bedanya saat jam makan siang.</h2>
            <p className="mt-3 text-ink-2">Data contoh berisi 2 lantai, 12 meja, 18 menu dengan resep, dan pesanan yang sedang berjalan. Pilih peran, lalu jalankan satu pesanan dari awal sampai lunas.</p>
          </div>
          <div className="flex flex-col gap-3 md:items-end">
            <Link to="/mulai" className="inline-flex h-12 items-center gap-2 rounded-md bg-forest px-5 font-semibold text-white hover:bg-forest-2">Mulai sekarang<ArrowRight size={17} /></Link>
            <Link to="/faq" className="text-[0.9375rem] font-semibold text-forest underline underline-offset-4">Ada pertanyaan dulu?</Link>
          </div>
        </div>
      </section>
    </SiteChrome>
  );
}

function SectionHead({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  return (
    <div className="max-w-2xl">
      <p className="mb-3 text-[0.75rem] font-semibold tracking-[0.16em] text-brass uppercase">{eyebrow}</p>
      <h2 className="font-display text-[2rem] leading-tight md:text-[2.5rem]">{title}</h2>
      {text && <p className="mt-4 text-[1.0625rem] leading-relaxed text-ink-2">{text}</p>}
    </div>
  );
}

/** Pratinjau 3D: denah yang sama dilihat sebagai pemilik (semua ruang) atau pelanggan (hanya ruang tamu). */
function Preview() {
  const ws = useMemo(() => seedDemo("pratinjau01"), []);
  const [viewer, setViewer] = useState<"owner" | "guest">("owner");
  const [floorIx, setFloorIx] = useState(0);
  const [spot, setSpot] = useState<Spot | null>(null);
  const [visible, setVisible] = useState(false);
  const [gl] = useState(() => hasWebGL());
  const box = useRef<HTMLDivElement>(null);
  const floor = ws.floors[floorIx];
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "120px" });
    if (box.current) io.observe(box.current);
    return () => io.disconnect();
  }, []);
  const caption = viewer === "owner"
    ? floorIx === 0 ? "Pemilik melihat semua ruang: dapur, gudang bahan, kantor, kasir, toilet, dan ruang makan." : "Lantai atas: meja tamu, ruang keluarga, toilet pria & wanita, wastafel, dan lift."
    : "Pelanggan hanya melihat ruang yang boleh dimasuki: meja makan, toilet pria (urinoir) dan wanita (kloset duduk), wastafel, dan lift.";
  return (
    <figure className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
        <div role="radiogroup" aria-label="Lihat sebagai" className="inline-flex rounded-md border border-line bg-paper-2 p-1">
          {([["owner", "Pemilik"], ["guest", "Pelanggan"]] as const).map(([v, l]) => (
            <button key={v} type="button" role="radio" aria-checked={viewer === v} onClick={() => { setViewer(v); setSpot(null); }} className={cx("h-9 rounded-[5px] px-3.5 text-[0.875rem] font-semibold", viewer === v ? "bg-card text-ink shadow-[var(--shadow-1)]" : "text-ink-2")}>Lihat sebagai {l}</button>
          ))}
        </div>
        <div role="radiogroup" aria-label="Lantai" className="inline-flex rounded-md border border-line bg-paper-2 p-1">
          {ws.floors.map((f, i) => <button key={f.id} type="button" role="radio" aria-checked={floorIx === i} onClick={() => { setFloorIx(i); setSpot(null); }} className={cx("h-9 rounded-[5px] px-3 text-[0.875rem] font-semibold", floorIx === i ? "bg-card text-ink shadow-[var(--shadow-1)]" : "text-ink-2")}>Lt {f.level}</button>)}
        </div>
      </div>
      <div ref={box} className="relative aspect-[4/3] overflow-hidden rounded-xl border border-line bg-[#e9e1d2] shadow-[var(--shadow-3)]">
        {gl ? (visible && (
          <Suspense fallback={<div className="absolute inset-0 grid place-items-center text-[0.875rem] text-ink-3">Menyiapkan denah 3D…</div>}>
            <World key={viewer + floor.id} ws={ws} viewer={viewer} floorId={floor.id} scene="inside" walk={false} flight={null} quality={isMobile() ? "low" : "high"} autoRotate labels onSpot={setSpot} onTable={() => setSpot(null)} />
          </Suspense>
        )) : <div className="absolute inset-0 p-2"><Plan2D ws={ws} floorId={floor.id} viewer={viewer} onSpot={setSpot} /></div>}
        {spot && <div role="status" className="absolute right-3 bottom-3 left-3 rounded-md bg-card/95 px-4 py-3 text-[0.875rem] shadow-[var(--shadow-2)]"><b>{spot.label}.</b> {spot.desc}</div>}
      </div>
      <figcaption className="mt-3 text-[0.875rem] leading-relaxed text-ink-3">{caption} Seret untuk memutar, klik label untuk melihat fungsinya.</figcaption>
    </figure>
  );
}

const ROLES = [
  { name: "Pemilik", icon: Crown, tone: "bg-brass-soft text-[#7d5718]", text: "Melihat penjualan, stok, keuangan, tim, dan website. Mengatur lantai, meja, dan menu." },
  { name: "Wakil pemilik", icon: UserCog, tone: "bg-sky-soft text-sky", text: "Menjalankan operasional harian: belanja bahan, mengatur menu, memantau pesanan." },
  { name: "Kasir", icon: Wallet, tone: "bg-forest-soft text-forest", text: "Menerima tunai, QRIS, debit, transfer. Kembalian dihitung, struk siap dicetak." },
  { name: "Koki", icon: ChefHat, tone: "bg-chili-soft text-chili", text: "Antrean masak urut waktu. Tekan Masak, bahan terpotong. Tekan Siap, pelayan dikabari." },
  { name: "Pelayan", icon: HandPlatter, tone: "bg-warn-soft text-warn", text: "Mencatat pesanan di meja, mengantar masakan yang siap, membersihkan meja." },
  { name: "Pelanggan", icon: Smartphone, tone: "bg-paper-3 text-ink-2", text: "Pindai QR di meja, pesan dari HP, pantau status masakan, lalu minta tagihan." },
];
const FLOW = [
  { t: "Tamu memesan", d: "Dari HP lewat QR meja, atau dicatat pelayan. Menu yang bahannya kurang otomatis tertulis Habis." },
  { t: "Dapur memasak", d: "Saat koki menekan Masak, bahan dipotong dari stok sesuai resep." },
  { t: "Masakan siap", d: "Pelayan mendapat notifikasi dan menandai sudah diantar." },
  { t: "Minta tagihan", d: "Tamu menekan satu tombol, kasir langsung melihatnya di urutan teratas." },
  { t: "Lunas & tercatat", d: "Pemasukan masuk ke Keuangan otomatis, meja ditandai perlu dibersihkan." },
];
const MODULES = [
  { t: "Menu & resep", icon: Layers, to: "/fitur#menu", d: "Harga, modal per porsi, margin, dan takaran bahan untuk setiap menu." },
  { t: "Persediaan bahan", icon: Package, to: "/fitur#stok", d: "Batas aman per bahan, riwayat keluar-masuk, peringatan menipis dan habis." },
  { t: "Belanja bahan", icon: ShoppingCart, to: "/fitur#belanja", d: "Terbang ke supermarket 3D, ambil bahan dari rak, bayar, stok dan keuangan terisi." },
  { t: "Keuangan", icon: LineChart, to: "/fitur#keuangan", d: "Arus kas harian, belanja per kategori, metode bayar, ekspor CSV." },
  { t: "Website restoran", icon: Globe, to: "/fitur#website", d: "Susun halaman dari widget, tombol diarahkan lewat pilihan, terbit tanpa domain." },
  { t: "Notifikasi & AI", icon: Bell, to: "/fitur#ai", d: "Kabar per peran dan per tamu. AI Gemini menulis ringkasan harian dan saran belanja." },
];
