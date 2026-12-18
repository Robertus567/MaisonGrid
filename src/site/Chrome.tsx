import { ThemeToggle } from "../ui/theme";
import { LangToggle } from "../ui/lang";
import { useState, type ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, X, ArrowRight, Volume2, VolumeX } from "lucide-react";
import { useSound } from "../lib/sfx";
import { Showcase, type ModelKind } from "./Models";
import { Logo } from "../ui/Logo";
import { cx } from "../lib/format";

const NAV = [["/", "Beranda"], ["/fitur", "Fitur"], ["/panduan", "Panduan peran"], ["/faq", "Tanya jawab"]] as const;

/** Kerangka situs profil MaisonGrid: navigasi tenang, kaki halaman informatif. */
export function SiteChrome({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-dvh bg-paper text-ink">
      <a href="#isi" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-card focus:px-3 focus:py-2">Lewati ke isi</a>
      <header className="sticky top-0 z-30 border-b border-[#e9d9c4]/70 bg-[#f8f2ea]/80 backdrop-blur-xl">
        <div className="mx-auto grid h-[72px] max-w-6xl grid-cols-[1fr_auto] items-center gap-4 px-5 md:grid-cols-[1fr_auto_1fr]">
          <Link to="/" aria-label="MaisonGrid, beranda" className="justify-self-start"><Logo /></Link>
          <nav aria-label="Navigasi utama" className="hidden items-center gap-1 rounded-full border border-[#e6d3bb] bg-[#fffaf2]/80 p-1 shadow-[0_6px_20px_-14px_rgba(74,15,36,.4)] md:flex">
            {NAV.map(([to, l]) => <NavLink key={to} to={to} end className={({ isActive }) => cx("relative rounded-full px-4 py-2 text-[0.9375rem] font-medium tracking-[0.01em] transition-all duration-300", isActive ? "bg-forest text-[#fff7ec] shadow-[0_6px_16px_-8px_rgba(122,31,58,.7)]" : "text-ink-2 hover:bg-[#f4e6d6] hover:text-[#4a0f24]")}>{l}</NavLink>)}
          </nav>
          <div className="flex items-center justify-self-end gap-1 sm:gap-2">
            <span className="hidden sm:contents"><LangToggle /></span>
            <ThemeToggle />
            <SoundToggle className="hidden sm:grid" />
            <Link to="/app/masuk" className="hidden h-10 items-center rounded-full px-4 text-[0.9375rem] font-semibold text-ink-2 transition-colors hover:bg-[#f4e6d6] hover:text-ink sm:inline-flex">Masuk</Link>
            <Link to="/coba" className="btn-shine ring-gold inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-full bg-forest px-3 text-[0.9375rem] font-semibold text-[#fff7ec] hover:brightness-110 sm:px-4">Coba demo<ArrowRight size={16} className="hidden sm:block" /></Link>
            <button type="button" className="grid size-10 place-items-center rounded-full md:hidden" aria-label={open ? "Tutup menu" : "Buka menu"} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X size={20} /> : <Menu size={20} />}</button>
          </div>
        </div>
        {open && <nav aria-label="Navigasi utama" className="anim-rise grid border-t border-line px-5 py-2 md:hidden">{NAV.map(([to, l]) => <NavLink key={to} to={to} end onClick={() => setOpen(false)} className={({ isActive }) => cx("py-3 text-[1rem] font-medium", isActive && "text-forest")}>{l}</NavLink>)}<Link to="/app/masuk" className="py-3 font-medium">Masuk</Link><div className="flex items-center justify-between py-3"><span className="font-medium">Bahasa</span><LangToggle /></div></nav>}
      </header>
      <main id="isi">{children}</main>
      <footer className="mt-24 bg-night text-[#f3e6d6]">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo invert />
            <p className="mt-4 max-w-sm text-[0.9375rem] leading-relaxed text-[#d9c6b6]">Sistem operasional rumah makan dalam satu denah: pesanan, dapur, stok bahan, belanja, kasir, keuangan, dan website. Dibuat untuk usaha kecil dan menengah di Indonesia.</p>
          </div>
          <FootCol title="Produk" links={[["/fitur", "Semua fitur"], ["/fitur#stok", "Stok & resep"], ["/fitur#website", "Website restoran"], ["/fitur#ai", "Bantuan AI"]]} />
          <FootCol title="Belajar" links={[["/panduan", "Panduan per peran"], ["/faq", "Tanya jawab"], ["/coba", "Coba demo pemilik"]]} />
          <FootCol title="Akses" links={[["/app/masuk", "Masuk staf"], ["/mulai", "Daftarkan rumah makan"], ["/coba/staf", "Coba sebagai karyawan"]]} />
        </div>
        <p className="mx-auto max-w-6xl border-t border-white/10 px-5 pt-6 pb-10 text-[0.8125rem] text-[#bfa99a]">© {new Date().getFullYear()} MaisonGrid · Karya untuk AXIS 2026, Kategori A: Business &amp; Enterprise Digitalization.</p>
      </footer>
    </div>
  );
}
function FootCol({ title, links }: { title: string; links: readonly (readonly [string, string])[] }) {
  return <div><p className="mb-3 text-[0.72rem] font-semibold tracking-[0.2em] text-[#e0bd76] uppercase">{title}</p><ul className="grid gap-2">{links.map(([to, l]) => <li key={to + l}><Link to={to} className="text-[0.9375rem] text-[#e9dccd] transition-colors hover:text-[#e0bd76]">{l}</Link></li>)}</ul></div>;
}

export function PageIntro({ eyebrow, title, children, model }: { eyebrow: string; title: ReactNode; children?: ReactNode; model?: ModelKind }) {
  return (
    <section className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute -top-40 -right-32 size-[520px] rounded-full bg-[radial-gradient(circle,rgba(166,53,79,.16),transparent_65%)]" />
      <div className={cx("relative mx-auto grid max-w-6xl items-center gap-6 px-5 pt-14 pb-10 md:pt-20", model && "md:grid-cols-[1.4fr_1fr]")}>
        <div className="anim-rise">
          <p className="mb-4 inline-flex items-center gap-2 text-[0.72rem] font-semibold tracking-[0.22em] text-brass uppercase"><span className="h-px w-8 bg-brass/60" />{eyebrow}</p>
          <h1 className="max-w-3xl font-display text-[2.5rem] leading-[1.04] font-medium tracking-[-0.02em] md:text-[3.6rem]">{title}</h1>
          {children && <div className="mt-5 max-w-2xl text-[1.0625rem] leading-relaxed text-ink-2">{children}</div>}
        </div>
        {model && <div className="relative mx-auto aspect-square w-full max-w-[360px]"><div aria-hidden className="absolute inset-[12%] rounded-full bg-[radial-gradient(circle,rgba(217,180,108,.35),transparent_70%)]" /><Showcase kind={model} className="absolute inset-0" /></div>}
      </div>
    </section>
  );
}

export function SoundToggle({ className }: { className?: string }) {
  const { on, toggle } = useSound();
  return (
    <button type="button" onClick={toggle} aria-pressed={on} aria-label={on ? "Matikan efek suara" : "Nyalakan efek suara"} title={on ? "Efek suara: nyala" : "Efek suara: mati"}
      className={cx("grid size-10 place-items-center rounded-full text-ink-2 transition-colors hover:bg-[#f4e6d6] hover:text-[#4a0f24]", className)}>
      {on ? <Volume2 size={18} /> : <VolumeX size={18} />}
    </button>
  );
}
