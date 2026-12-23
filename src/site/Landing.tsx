import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Smartphone, ChefHat, HandPlatter, Wallet, Crown, UserCog, Package, ShoppingCart, Globe, LineChart, Bell, Layers } from "lucide-react";
import { SiteChrome } from "./Chrome";
import { Showcase } from "./ShowcaseLazy";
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
      <section className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute -top-40 -right-40 size-[560px] rounded-full bg-[radial-gradient(circle,rgba(166,53,79,.18),transparent_65%)]" />
        <div aria-hidden className="pointer-events-none absolute top-40 -left-48 size-[480px] rounded-full bg-[radial-gradient(circle,rgba(217,180,108,.22),transparent_65%)]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pt-12 pb-20 md:pt-20 lg:grid-cols-[1fr_1.15fr]">
          <div className="anim-rise">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#e6d3bb] bg-[#fffaf2]/80 py-1.5 pr-3.5 pl-1.5 text-[0.8125rem] font-medium text-ink-2">
              <span className="rounded-full bg-forest px-2 py-0.5 text-[0.7rem] font-semibold tracking-[0.12em] text-[#fff7ec] uppercase">Baru</span>Rumah makan, warung, dan resto keluarga
            </p>
            <h1 className="font-display text-[2.7rem] leading-[1.02] font-medium tracking-[-0.025em] md:text-[4rem]">Seluruh rumah makan Anda, <em className="text-luxe font-medium">tertata dalam satu denah.</em></h1>
            <p className="mt-6 max-w-xl text-[1.0625rem] leading-[1.7] text-ink-2">Tamu memesan dari HP di meja. Dapur memasak sesuai antrean dan stok bahan terpotong otomatis. Kasir menutup tagihan, keuangan tercatat sendiri. Pemilik melihat semuanya dari denah 3D gedungnya.</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link to="/coba" className="btn-shine ring-gold group inline-flex h-[52px] items-center gap-2 rounded-full bg-forest px-6 text-[1rem] font-semibold text-[#fff7ec] hover:brightness-110"><Crown size={18} className="text-[#e9c987]" />Coba sebagai pemilik<ArrowRight size={17} className="transition-transform group-hover:translate-x-1" /></Link>
              <Link to="/coba/staf" className="lift inline-flex h-[52px] items-center gap-2 rounded-full border border-[#dcc6aa] bg-[#fffaf2] px-6 text-[1rem] font-semibold text-[#4a0f24]"><UserCog size={18} />Coba sebagai karyawan</Link>
            </div>
            <p className="mt-5 text-[0.875rem] text-ink-3">Mode coba memakai data contoh dan tidak mengubah apa pun. Siap memakai sungguhan? <Link to="/masuk?daftar=1" className="font-semibold text-forest underline decoration-[#d9b46c] decoration-2 underline-offset-4">Daftarkan rumah makan</Link>.</p>
          </div>
          <Preview />
        </div>
      </section>

      {/* Pita berjalan */}
      <div className="overflow-hidden border-y border-[#5a1328] bg-night py-4 text-[#f3e6d6]" aria-hidden>
        <div className="marquee flex w-max gap-10 whitespace-nowrap font-display text-[1.35rem] italic">
          {[...TAPE, ...TAPE].map((t, i) => <span key={i} className="flex items-center gap-10">{t}<span className="text-[0.9rem] text-[#d9b46c] not-italic">✦</span></span>)}
        </div>
      </div>

      {/* Peran */}
      <section className="mx-auto max-w-6xl px-5 py-24">
        <SectionHead eyebrow="Enam peran, satu sumber data" title="Setiap orang hanya melihat pekerjaannya." text="Saat masuk, kamera langsung terbang ke ruang kerja peran tersebut. Pelayan tidak melihat keuangan, koki tidak melihat kasir, tamu tidak bisa masuk dapur." />
        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ROLES.map((r) => (
            <li key={r.name} className={cx("lift group relative overflow-hidden rounded-2xl border p-6", r.card)}>
              <span className={cx("grid size-12 place-items-center rounded-xl text-white shadow-[0_10px_20px_-10px_rgba(0,0,0,.45)] transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-6", r.tile)}><r.icon size={22} /></span>
              <h3 className="mt-5 font-display text-[1.45rem] font-medium">{r.name}</h3>
              <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-ink-2">{r.text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Alur interaktif */}
      <Flow />

      {/* Modul: bento */}
      <section className="mx-auto max-w-6xl px-5 py-24">
        <SectionHead eyebrow="Yang ada di dalamnya" title="Katalog menu, transaksi, dan pergerakan stok saling terhubung." />
        <div className="mt-12 grid auto-rows-[minmax(260px,auto)] gap-4 md:grid-cols-3">
          {MODULES.map((m) => (
            <Link key={m.t} to={m.to} className={cx("lift group relative flex overflow-hidden rounded-3xl border p-7", m.card, m.wide && (m.t === "Notifikasi & AI" ? "md:col-span-3" : "md:col-span-2"))}>
              <div className={cx("relative z-10 flex flex-col", m.wide ? "max-w-[52%]" : "max-w-full")}>
                <span className={cx("grid size-11 place-items-center rounded-xl text-white", m.tile)}><m.icon size={20} /></span>
                <h3 className="mt-5 font-display text-[1.6rem] leading-tight font-medium">{m.t}</h3>
                <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-2">{m.d}</p>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-6 text-[0.875rem] font-semibold text-[#4a0f24]">Pelajari<ArrowRight size={15} className="transition-transform group-hover:translate-x-1" /></span>
              </div>
              <Showcase kind={m.model} className={cx("pointer-events-none absolute", m.wide ? "top-0 right-0 bottom-0 w-[52%]" : "-top-3 -right-3 size-36")} />
            </Link>
          ))}
        </div>
      </section>

      {/* Penutup */}
      <section className="mx-auto max-w-6xl px-5">
        <div className="relative grid items-center gap-8 overflow-hidden rounded-[28px] bg-night p-8 text-[#f7ead9] md:grid-cols-[1.3fr_1fr] md:p-14">
          <div aria-hidden className="pointer-events-none absolute inset-0 rounded-[28px] border border-[#d9b46c]/40" />
          <div className="relative">
            <p className="mb-3 text-[0.72rem] font-semibold tracking-[0.22em] text-[#e0bd76] uppercase">Bienvenue</p>
            <h2 className="font-display text-[2.1rem] leading-tight md:text-[2.8rem]">Coba lima menit, rasakan bedanya saat jam makan siang.</h2>
            <p className="mt-4 text-[#dcc8b8]">Mode coba berisi 2 lantai, 12 meja, 18 menu dengan resep lengkap, dan pesanan yang sedang berjalan. Jalankan satu pesanan dari meja sampai lunas.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/coba" className="btn-shine inline-flex h-12 items-center gap-2 rounded-full bg-brass px-6 font-semibold text-[#2a180c] hover:brightness-105">Masuk ke mode coba<ArrowRight size={17} /></Link>
              <Link to="/faq" className="inline-flex h-12 items-center rounded-full border border-white/25 px-6 font-semibold text-[#f7ead9] transition-colors hover:bg-white/10">Ada pertanyaan dulu?</Link>
            </div>
          </div>
          <Showcase kind="bistro" className="relative h-64 md:h-80" zoom={0.9} />
        </div>
      </section>
    </SiteChrome>
  );
}

function SectionHead({ eyebrow, title, text, center }: { eyebrow: string; title: string; text?: string; center?: boolean }) {
  return (
    <div className={cx("max-w-2xl", center && "mx-auto text-center")}>
      <p className="mb-4 inline-flex items-center gap-2 text-[0.72rem] font-semibold tracking-[0.22em] text-brass uppercase"><span className="h-px w-8 bg-brass/60" />{eyebrow}</p>
      <h2 className="font-display text-[2.1rem] leading-[1.08] font-medium tracking-[-0.015em] md:text-[2.9rem]">{title}</h2>
      {text && <p className="mt-4 text-[1.0625rem] leading-relaxed text-ink-2">{text}</p>}
    </div>
  );
}

/** Alur satu pesanan: langkah bisa diklik (atau berjalan sendiri), model 3D di kanan ikut berganti. */
function Flow() {
  const [ix, setIx] = useState(0);
  const [auto, setAuto] = useState(true);
  useEffect(() => { if (!auto) return; const t = setInterval(() => setIx((i) => (i + 1) % FLOW.length), 4200); return () => clearInterval(t); }, [auto]);
  const f = FLOW[ix];
  return (
    <section className="relative overflow-hidden bg-night text-[#f7ead9]">
      <div aria-hidden className="pointer-events-none absolute -top-32 left-1/3 size-[520px] rounded-full bg-[radial-gradient(circle,rgba(217,180,108,.16),transparent_65%)]" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 py-24 lg:grid-cols-[1fr_1fr]">
        <div>
          <p className="mb-4 inline-flex items-center gap-2 text-[0.72rem] font-semibold tracking-[0.22em] text-[#e0bd76] uppercase"><span className="h-px w-8 bg-[#e0bd76]/60" />Alur satu pesanan</p>
          <h2 className="font-display text-[2.1rem] leading-[1.08] md:text-[2.9rem]">Dari meja ke dapur ke kasir, tanpa kertas yang tercecer.</h2>
          <ol className="mt-10 grid gap-2" role="tablist" aria-label="Langkah alur pesanan">
            {FLOW.map((x, i) => (
              <li key={x.t}>
                <button type="button" role="tab" aria-selected={ix === i} onClick={() => { setIx(i); setAuto(false); }}
                  className={cx("group flex w-full items-start gap-4 rounded-2xl border px-4 py-3.5 text-left transition-all duration-300", ix === i ? "border-[#d9b46c]/50 bg-white/[.07]" : "border-transparent hover:bg-white/[.04]")}>
                  <span className={cx("mt-0.5 font-display text-[1.1rem] italic transition-colors", ix === i ? "text-[#e9c987]" : "text-[#9d8577]")}>0{i + 1}</span>
                  <span className="min-w-0">
                    <span className="block text-[1.0625rem] font-semibold">{x.t}</span>
                    <span className={cx("grid text-[0.9375rem] leading-relaxed text-[#d4bfae] transition-all duration-500", ix === i ? "mt-1 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}><span className="overflow-hidden">{x.d}</span></span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
        <div className="relative aspect-square max-h-[520px] w-full justify-self-center">
          <div aria-hidden className="absolute inset-[8%] rounded-full border border-[#d9b46c]/25" />
          <div aria-hidden className="absolute inset-[18%] rounded-full bg-[radial-gradient(circle,rgba(166,53,79,.45),transparent_70%)]" />
          <Showcase key={f.model} kind={f.model} className="anim-fade absolute inset-0" />
          <p className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full border border-white/15 bg-black/30 px-4 py-1.5 text-[0.8125rem] whitespace-nowrap backdrop-blur">{f.cap}</p>
        </div>
      </div>
    </section>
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
        <div role="radiogroup" aria-label="Lihat sebagai" className="inline-flex rounded-full border border-[#e6d3bb] bg-[#fffaf2] p-1">
          {([["owner", "Pemilik"], ["guest", "Pelanggan"]] as const).map(([v, l]) => (
            <button key={v} type="button" role="radio" aria-checked={viewer === v} onClick={() => { setViewer(v); setSpot(null); }} className={cx("h-9 whitespace-nowrap rounded-full px-3.5 text-[0.875rem] font-semibold transition-all sm:px-4", viewer === v ? "bg-forest text-[#fff7ec] shadow-[0_6px_14px_-8px_rgba(122,31,58,.8)]" : "text-ink-2 hover:text-[#4a0f24]")}><span className="hidden sm:inline">Lihat sebagai </span>{l}</button>
          ))}
        </div>
        <div role="radiogroup" aria-label="Lantai" className="inline-flex rounded-full border border-[#e6d3bb] bg-[#fffaf2] p-1">
          {ws.floors.map((f, i) => <button key={f.id} type="button" role="radio" aria-checked={floorIx === i} onClick={() => { setFloorIx(i); setSpot(null); }} className={cx("h-9 rounded-full px-3.5 text-[0.875rem] font-semibold transition-all", floorIx === i ? "bg-forest text-[#fff7ec]" : "text-ink-2 hover:text-[#4a0f24]")}>Lt {f.level}</button>)}
        </div>
      </div>
      <div ref={box} className="relative aspect-[4/3] overflow-hidden rounded-[22px] border-gold-grad bg-[#2a1219] p-0 shadow-[0_40px_80px_-40px_rgba(74,15,36,.7)]">
        {gl ? (visible && (
          <Suspense fallback={<div className="absolute inset-0 grid place-items-center text-[0.875rem] text-[#d9c6b6]">Menyiapkan denah 3D…</div>}>
            <World key={viewer + floor.id} ws={ws} viewer={viewer} floorId={floor.id} scene="inside" quality={isMobile() ? "low" : "high"} autoRotate gentleWheel labels onSpot={setSpot} onTable={() => setSpot(null)} />
          </Suspense>
        )) : <div className="absolute inset-0 p-2"><Plan2D ws={ws} floorId={floor.id} viewer={viewer} onSpot={setSpot} /></div>}
        {spot && <div role="status" className="anim-rise absolute right-3 bottom-3 left-3 rounded-2xl border border-[#e6d3bb] bg-[#fffaf2]/95 px-4 py-3 text-[0.875rem] shadow-[var(--shadow-2)] backdrop-blur"><b>{spot.label}.</b> {spot.desc}</div>}
      </div>
      <figcaption className="mt-3 text-[0.875rem] leading-relaxed text-ink-3">{caption} Seret untuk memutar, Ctrl + scroll (atau klik denah dulu) untuk memperbesar, klik label untuk melihat fungsinya.</figcaption>
    </figure>
  );
}

const TAPE = ["Pesan dari meja", "Stok terpotong otomatis", "Denah 3D bertingkat", "Belanja ke supermarket 3D", "Kasir tunai, QRIS, debit", "Website restoran tanpa kode", "Ringkasan harian AI", "Mode malam & Natal"];
const ROLES = [
  { name: "Pemilik", icon: Crown, tile: "bg-[linear-gradient(135deg,#c9973f,#8c6420)]", card: "border-[#efdcb6] bg-[linear-gradient(160deg,#fff9ec,#fbefd6)]", text: "Melihat penjualan, stok, keuangan, tim, dan website. Mengatur lantai, meja, dan menu." },
  { name: "Wakil pemilik", icon: UserCog, tile: "bg-[linear-gradient(135deg,#5b78c9,#2f4a95)]", card: "border-[#d9e0f3] bg-[linear-gradient(160deg,#f7f9ff,#e9eefb)]", text: "Menjalankan operasional harian: belanja bahan, mengatur menu, memantau pesanan." },
  { name: "Kasir", icon: Wallet, tile: "bg-[linear-gradient(135deg,#a6354f,#5e1429)]", card: "border-[#f1d4da] bg-[linear-gradient(160deg,#fff7f8,#fbe7eb)]", text: "Menerima tunai, QRIS, debit, transfer. Kembalian dihitung, struk siap dicetak." },
  { name: "Koki", icon: ChefHat, tile: "bg-[linear-gradient(135deg,#e0683f,#a33a1c)]", card: "border-[#f5d9c9] bg-[linear-gradient(160deg,#fff8f3,#fde9dc)]", text: "Antrean masak urut waktu. Tekan Masak, bahan terpotong. Tekan Siap, pelayan dikabari." },
  { name: "Pelayan", icon: HandPlatter, tile: "bg-[linear-gradient(135deg,#3f9a7d,#1f6450)]", card: "border-[#cfe7dd] bg-[linear-gradient(160deg,#f5fcf9,#e2f3eb)]", text: "Mencatat pesanan di meja, mengantar masakan yang siap, membersihkan meja." },
  { name: "Pelanggan", icon: Smartphone, tile: "bg-[linear-gradient(135deg,#9a62c4,#5f3388)]", card: "border-[#e5d8f1] bg-[linear-gradient(160deg,#fbf8ff,#efe6f8)]", text: "Pindai QR di meja, pesan dari HP, pantau status masakan, lalu minta tagihan." },
];
const FLOW = [
  { t: "Tamu memesan", model: "phone", cap: "QR di meja → menu di HP tamu", d: "Dari HP lewat QR meja, atau dicatat pelayan. Menu yang bahannya kurang otomatis tertulis Habis." },
  { t: "Dapur memasak", model: "pot", cap: "Tekan Masak → bahan terpotong dari stok", d: "Saat koki menekan Masak, bahan dipotong dari stok sesuai resep. Video cara masak bisa dibuka di layar dapur." },
  { t: "Masakan siap", model: "dish", cap: "Pelayan dikabari, hidangan diantar", d: "Pelayan mendapat notifikasi dan menandai sudah diantar." },
  { t: "Minta tagihan", model: "bell", cap: "Satu tombol, kasir langsung tahu", d: "Tamu menekan satu tombol, kasir langsung melihatnya di urutan teratas." },
  { t: "Lunas & tercatat", model: "register", cap: "Pemasukan masuk Keuangan otomatis", d: "Pemasukan masuk ke Keuangan otomatis, meja ditandai perlu dibersihkan." },
] as const;
import type { ModelKind } from "./Models";
type Mod = { t: string; icon: typeof Layers; to: string; model: ModelKind; wide?: boolean; tile: string; card: string; d: string };
const MODULES: Mod[] = [
  { t: "Menu & resep", icon: Layers, to: "/fitur#menu", model: "dish", wide: true, tile: "bg-[linear-gradient(135deg,#a6354f,#5e1429)]", card: "border-[#f1d4da] bg-[linear-gradient(150deg,#fff8f6,#fbe6e9)]", d: "Harga, modal per porsi, margin, takaran bahan, dan video cara masak untuk setiap menu." },
  { t: "Persediaan bahan", icon: Package, to: "/fitur#stok", model: "box", tile: "bg-[linear-gradient(135deg,#c9973f,#8c6420)]", card: "border-[#efdcb6] bg-[linear-gradient(150deg,#fffaf0,#fbeed4)]", d: "Batas aman per bahan, riwayat keluar-masuk, peringatan menipis dan habis." },
  { t: "Belanja bahan", icon: ShoppingCart, to: "/fitur#belanja", model: "cart", tile: "bg-[linear-gradient(135deg,#3f9a7d,#1f6450)]", card: "border-[#cfe7dd] bg-[linear-gradient(150deg,#f6fcf9,#e1f2ea)]", d: "Terbang ke supermarket 3D, ambil bahan dari rak, bayar di kasir; stok dan keuangan terisi." },
  { t: "Keuangan", icon: LineChart, to: "/fitur#keuangan", model: "ledger", tile: "bg-[linear-gradient(135deg,#5b78c9,#2f4a95)]", card: "border-[#d9e0f3] bg-[linear-gradient(150deg,#f8faff,#e8edfb)]", d: "Arus kas harian, belanja per kategori, metode bayar, ekspor CSV." },
  { t: "Website restoran", icon: Globe, to: "/fitur#website", model: "globe", tile: "bg-[linear-gradient(135deg,#9a62c4,#5f3388)]", card: "border-[#e5d8f1] bg-[linear-gradient(150deg,#fcf9ff,#eee5f8)]", d: "Susun halaman dari widget, seret untuk menukar urutan, terbit tanpa domain." },
  { t: "Notifikasi & AI", icon: Bell, to: "/fitur#ai", model: "bell", wide: true, tile: "bg-[linear-gradient(135deg,#e0683f,#a33a1c)]", card: "border-[#f5d9c9] bg-[linear-gradient(150deg,#fff9f4,#fde8da)]", d: "Kabar per peran dan per tamu, dengan bunyi lonceng halus. AI Gemini menulis ringkasan harian dan saran belanja." },
];
