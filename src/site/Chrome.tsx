import { useState, type ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, X, ArrowRight } from "lucide-react";
import { Logo } from "../ui/Logo";
import { cx } from "../lib/format";

const NAV = [["/", "Beranda"], ["/fitur", "Fitur"], ["/panduan", "Panduan peran"], ["/faq", "Tanya jawab"]] as const;

/** Kerangka situs profil MaisonGrid: navigasi tenang, kaki halaman informatif. */
export function SiteChrome({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-dvh bg-paper text-ink">
      <a href="#isi" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-card focus:px-3 focus:py-2">Lewati ke isi</a>
      <header className="sticky top-0 z-30 border-b border-line/70 bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5">
          <Link to="/" aria-label="MaisonGrid, beranda"><Logo /></Link>
          <nav aria-label="Navigasi utama" className="ml-6 hidden items-center gap-1 md:flex">
            {NAV.map(([to, l]) => <NavLink key={to} to={to} end className={({ isActive }) => cx("rounded-md px-3 py-2 text-[0.9375rem] font-medium", isActive ? "text-forest" : "text-ink-2 hover:text-ink")}>{l}</NavLink>)}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Link to="/app/masuk" className="hidden h-10 items-center rounded-md px-3 text-[0.9375rem] font-semibold text-ink-2 hover:text-ink sm:inline-flex">Masuk</Link>
            <Link to="/mulai" className="inline-flex h-10 items-center gap-1.5 rounded-md bg-forest px-4 text-[0.9375rem] font-semibold text-white hover:bg-forest-2">Coba gratis<ArrowRight size={16} /></Link>
            <button type="button" className="grid size-10 place-items-center rounded-md md:hidden" aria-label={open ? "Tutup menu" : "Buka menu"} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X size={20} /> : <Menu size={20} />}</button>
          </div>
        </div>
        {open && <nav aria-label="Navigasi utama" className="grid border-t border-line px-5 py-2 md:hidden">{NAV.map(([to, l]) => <NavLink key={to} to={to} end onClick={() => setOpen(false)} className={({ isActive }) => cx("py-3 text-[1rem] font-medium", isActive && "text-forest")}>{l}</NavLink>)}<Link to="/app/masuk" className="py-3 font-medium">Masuk</Link></nav>}
      </header>
      <main id="isi">{children}</main>
      <footer className="mt-24 border-t border-line bg-paper-2">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-sm text-[0.9375rem] leading-relaxed text-ink-2">Sistem operasional rumah makan dalam satu denah: pesanan, dapur, stok bahan, belanja, kasir, keuangan, dan website. Dibuat untuk usaha kecil dan menengah di Indonesia.</p>
          </div>
          <FootCol title="Produk" links={[["/fitur", "Semua fitur"], ["/fitur#stok", "Stok & resep"], ["/fitur#website", "Website restoran"], ["/fitur#ai", "Bantuan AI"]]} />
          <FootCol title="Belajar" links={[["/panduan", "Panduan per peran"], ["/faq", "Tanya jawab"], ["/mulai", "Coba data contoh"]]} />
          <FootCol title="Akses" links={[["/app/masuk", "Masuk staf"], ["/mulai", "Daftarkan rumah makan"]]} />
        </div>
        <p className="mx-auto max-w-6xl px-5 pb-10 text-[0.8125rem] text-ink-3">© {new Date().getFullYear()} MaisonGrid · Karya untuk AXIS 2026, Kategori A: Business &amp; Enterprise Digitalization.</p>
      </footer>
    </div>
  );
}
function FootCol({ title, links }: { title: string; links: readonly (readonly [string, string])[] }) {
  return <div><p className="mb-3 text-[0.75rem] font-semibold tracking-[0.14em] text-ink-3 uppercase">{title}</p><ul className="grid gap-2">{links.map(([to, l]) => <li key={to + l}><Link to={to} className="text-[0.9375rem] text-ink-2 hover:text-forest">{l}</Link></li>)}</ul></div>;
}

export function PageIntro({ eyebrow, title, children }: { eyebrow: string; title: ReactNode; children?: ReactNode }) {
  return (
    <section className="mx-auto max-w-6xl px-5 pt-14 pb-10 md:pt-20">
      <p className="mb-4 text-[0.75rem] font-semibold tracking-[0.16em] text-brass uppercase">{eyebrow}</p>
      <h1 className="max-w-3xl font-display text-[2.4rem] leading-[1.06] tracking-[-0.02em] md:text-[3.4rem]">{title}</h1>
      {children && <div className="mt-5 max-w-2xl text-[1.0625rem] leading-relaxed text-ink-2">{children}</div>}
    </section>
  );
}
