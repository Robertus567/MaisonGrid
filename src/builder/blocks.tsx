import type { CSSProperties, ReactNode } from "react";
import { Clock, MapPin, Phone, MessageCircle, Check, ChevronDown, Wifi, Car, Wind, Baby, Droplets, Moon, ArrowUpDown, Users } from "lucide-react";
import type { Block, Cta, LinkTarget, SitePage, SiteTheme } from "../domain/types";
import type { PublicView, PublicMenu } from "../domain/public";
import { FoodArt } from "../ui/FoodArt";
import { cx, money } from "../lib/format";

/* ===== Tema: sedikit pilihan yang sudah serasi, supaya pemilik tidak perlu jadi desainer ===== */
export const THEMES: Record<SiteTheme, { name: string; desc: string; vars: Record<string, string>; serif: boolean }> = {
  anggrek: { name: "Anggrek", desc: "Blush lembut, plum anggur, kilau emas", serif: true, vars: { bg: "#fcf4f6", surface: "#fffcfd", ink: "#2a1a2c", muted: "#6a5870", accent: "#7a2f72", accentInk: "#ffffff", soft: "#f8e6ef", line: "#efdbe4", brass: "#c98a2b", grad: "linear-gradient(135deg,#5a2463,#8e3277 50%,#b8456b)" } },
  kenanga: { name: "Kenanga", desc: "Krem hangat, hijau tua, aksen kuningan", serif: true, vars: { bg: "#f7f3ec", surface: "#fffdf9", ink: "#1b1e1a", muted: "#5d625a", accent: "#1f4a3a", accentInk: "#ffffff", soft: "#e2ece5", line: "#e3dacb", brass: "#a8792e" , grad: "linear-gradient(135deg,#163a2d,#1f4a3a 55%,#2f6a52)" } },
  arang: { name: "Arang", desc: "Gelap elegan untuk makan malam", serif: true, vars: { bg: "#171715", surface: "#21211e", ink: "#f2ede3", muted: "#b3ad9f", accent: "#d7a24a", accentInk: "#171715", soft: "#2c2b27", line: "#36352f", brass: "#d7a24a" , grad: "linear-gradient(135deg,#b9832f,#d7a24a 55%,#ecc172)" } },
  pesisir: { name: "Pesisir", desc: "Putih bersih dan biru laut", serif: false, vars: { bg: "#f6f8f8", surface: "#ffffff", ink: "#14232b", muted: "#55656d", accent: "#1d5f86", accentInk: "#ffffff", soft: "#e0ecf3", line: "#dbe4e8", brass: "#c5803a" , grad: "linear-gradient(135deg,#164c6d,#1d5f86 55%,#2f7fae)" } },
  kunyit: { name: "Kunyit", desc: "Kuning kunyit dan cokelat tua, ramai dan ramah", serif: true, vars: { bg: "#fbf3df", surface: "#fffaf0", ink: "#2b1d12", muted: "#6b5747", accent: "#8a3b1c", accentInk: "#fff6e6", soft: "#f4dfaa", line: "#ead8b0", brass: "#c98a1a" , grad: "linear-gradient(135deg,#6e2c12,#8a3b1c 55%,#a8552a)" } },
};
export const themeStyle = (t: SiteTheme): CSSProperties => Object.fromEntries(Object.entries(THEMES[t].vars).map(([k, v]) => [`--s-${k}`, v])) as CSSProperties;

/* ===== Tautan ===== */
export interface LinkCtx { view: PublicView; base: string; onNav?: (pageId: string, blockId?: string) => void }
export function resolve(to: LinkTarget, c: LinkCtx): { href?: string; external?: boolean; label: string } {
  const pageOf = (id: string) => c.view.site.pages.find((p) => p.id === id);
  const wa = (c.view.settings.whatsapp || "").replace(/\D/g, "").replace(/^0/, "62");
  switch (to.kind) {
    case "page": { const p = pageOf(to.pageId); return { href: p ? `${c.base}${p.slug ? "/" + p.slug : ""}` : undefined, label: p ? `Halaman ${p.title}` : "Halaman terhapus" }; }
    case "section": { const p = pageOf(to.pageId); return { href: p ? `${c.base}${p.slug ? "/" + p.slug : ""}#${to.blockId}` : undefined, label: p ? `Bagian di ${p.title}` : "Bagian terhapus" }; }
    case "order": return { href: `/tamu/${c.view.id}`, label: "Halaman pesan online" };
    case "whatsapp": return { href: `https://wa.me/${wa}${to.text ? `?text=${encodeURIComponent(to.text)}` : ""}`, external: true, label: "Chat WhatsApp" };
    case "phone": return { href: `tel:${(c.view.settings.phone || "").replace(/\s/g, "")}`, label: "Telepon" };
    case "maps": return { href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${c.view.settings.name} ${c.view.settings.address} ${c.view.settings.city}`)}`, external: true, label: "Google Maps" };
    case "url": return { href: to.url || undefined, external: true, label: to.url };
    default: return { label: "Tanpa tautan" };
  }
}

export function CtaButton({ cta, c, variant = "solid", className }: { cta?: Cta; c: LinkCtx; variant?: "solid" | "line" | "light"; className?: string }) {
  if (!cta?.label) return null;
  const r = resolve(cta.to, c);
  const cls = cx("inline-flex h-12 items-center justify-center rounded-[6px] px-5 text-[0.95rem] font-semibold transition-[filter,background] hover:brightness-110",
    variant === "solid" ? "bg-[var(--s-accent)] [background-image:var(--s-grad)] text-[var(--s-accentInk)]" : variant === "light" ? "bg-[var(--s-surface)] text-[var(--s-ink)]" : "border border-[var(--s-ink)]/25 text-[var(--s-ink)] hover:bg-[var(--s-ink)]/5", className);
  const internal = c.onNav && (cta.to.kind === "page" || cta.to.kind === "section");
  if (internal) return <button type="button" className={cls} onClick={() => c.onNav!(cta.to.kind === "page" || cta.to.kind === "section" ? (cta.to as any).pageId : "", cta.to.kind === "section" ? cta.to.blockId : undefined)}>{cta.label}</button>;
  if (!r.href) return <span className={cx(cls, "opacity-60")}>{cta.label}</span>;
  return <a href={r.href} className={cls} target={r.external ? "_blank" : undefined} rel={r.external ? "noopener noreferrer" : undefined}>{cta.label}</a>;
}

/* ===== Blok ===== */
const Wrap = ({ id, children, tone, className }: { id: string; children: ReactNode; tone?: "soft" | "surface" | "accent"; className?: string }) => (
  <section id={id} className={cx("scroll-mt-20 px-5 py-14 @3xl:px-8 @3xl:py-20", tone === "soft" && "bg-[var(--s-soft)]", tone === "surface" && "bg-[var(--s-surface)]", tone === "accent" && "bg-[var(--s-accent)] [background-image:var(--s-grad)] text-[var(--s-accentInk)]", className)}>
    <div className="mx-auto max-w-6xl">{children}</div>
  </section>
);
const Eyebrow = ({ children }: { children?: ReactNode }) => (children ? <p className="mb-3 text-[0.75rem] font-semibold tracking-[0.16em] text-[var(--s-brass)] uppercase">{children}</p> : null);
const H2 = ({ children, serif }: { children: ReactNode; serif: boolean }) => <h2 className={cx("text-[1.85rem] leading-[1.15] tracking-[-0.01em] @3xl:text-[2.5rem]", serif ? "font-display" : "font-sans font-semibold")}>{children}</h2>;

export function BlockView({ b, c, theme, page }: { b: Block; c: LinkCtx; theme: SiteTheme; page: SitePage }) {
  const serif = THEMES[theme].serif;
  const p = b.props;
  const s = c.view.settings;
  const menu = c.view.menu;
  switch (b.type) {
    case "announce":
      return <div id={b.id} className="bg-[var(--s-accent)] [background-image:var(--s-grad)] px-5 py-2.5 text-center text-[0.875rem] font-medium text-[var(--s-accentInk)]">{p.text}</div>;
    case "hero":
      return (
        <section id={b.id} className="px-5 pt-10 pb-14 @3xl:px-8 @3xl:pt-16 @3xl:pb-24">
          <div className="mx-auto grid max-w-6xl items-center gap-10 @3xl:grid-cols-[1.15fr_1fr]">
            <div>
              <Eyebrow>{p.eyebrow}</Eyebrow>
              <h1 className={cx("text-[2.4rem] leading-[1.04] tracking-[-0.02em] @3xl:text-[3.6rem]", serif ? "font-display" : "font-sans font-semibold")}>{p.title}</h1>
              <p className="mt-5 max-w-[54ch] text-[1.0625rem] leading-relaxed text-[var(--s-muted)]">{p.text}</p>
              <div className="mt-8 flex flex-wrap gap-3"><CtaButton cta={p.primary} c={c} /><CtaButton cta={p.secondary} c={c} variant="line" /></div>
            </div>
            <div className="relative mx-auto aspect-square w-full max-w-[440px]">
              <div className="absolute inset-0 rounded-full bg-[var(--s-soft)]" />
              <div className="absolute inset-[9%] rounded-full border border-dashed border-[var(--s-brass)]/50" />
              <div className="absolute inset-[16%] grid place-items-center">{p.photo ? <img src={p.photo} alt="" className="size-full rounded-full object-cover" /> : <FoodArt art={p.art || "rice-plate"} size={320} className="size-full" />}</div>
              <span className="absolute right-[4%] bottom-[10%] rounded-full bg-[var(--s-surface)] px-4 py-2 text-[0.8125rem] font-semibold text-[var(--s-ink)] shadow-lg">{todayHours(s)}</span>
            </div>
          </div>
        </section>
      );
    case "signature": {
      const list = (menu.filter((m) => m.featured).length ? menu.filter((m) => m.featured) : menu.slice().sort((a, x) => x.price - a.price)).slice(0, p.count || 3);
      return (
        <Wrap id={b.id} tone="surface">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4"><div><Eyebrow>{p.eyebrow}</Eyebrow><H2 serif={serif}>{p.title}</H2></div><CtaButton cta={p.cta} c={c} variant="line" /></div>
          <div className="grid gap-6 @2xl:grid-cols-2 @5xl:grid-cols-3">
            {list.map((m) => (
              <article key={m.id} className="group">
                <div className="relative grid aspect-[4/3] place-items-center overflow-hidden rounded-[8px] bg-[var(--s-soft)]">
                  <FoodArt art={m.art} photo={m.photo} size={200} className={cx("transition-transform duration-500 group-hover:scale-105", m.portions <= 0 && "grayscale")} />
                  {m.portions <= 0 && <span className="absolute top-3 left-3 rounded-full bg-[var(--s-ink)] px-3 py-1 text-[0.75rem] font-semibold text-[var(--s-bg)]">Habis hari ini</span>}
                </div>
                <div className="mt-4 flex items-baseline justify-between gap-3"><h3 className={cx("text-[1.25rem]", serif ? "font-display" : "font-sans font-semibold")}>{m.name}</h3><span className="font-semibold text-[var(--s-accent)] num">{money(m.price)}</span></div>
                <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-[var(--s-muted)]">{m.desc}</p>
              </article>
            ))}
          </div>
        </Wrap>
      );
    }
    case "menu": {
      const cats = [...new Set(menu.map((m) => m.category))];
      return (
        <Wrap id={b.id}>
          <div className="grid gap-x-16 gap-y-12 @3xl:grid-cols-2">
            {cats.map((cat) => (
              <div key={cat}>
                <h3 className={cx("mb-4 border-b border-[var(--s-line)] pb-2 text-[1.35rem]", serif ? "font-display" : "font-sans font-semibold")}>{cat}</h3>
                <ul className="grid gap-4">
                  {menu.filter((m) => m.category === cat && (p.showSoldOut || m.portions > 0)).map((m) => <MenuRow key={m.id} m={m} />)}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-12 flex flex-wrap items-center gap-4 rounded-[8px] bg-[var(--s-soft)] px-6 py-5"><p className="flex-1 text-[0.9375rem]">Sudah di rumah makan? Pesan langsung dari HP tanpa menunggu pelayan.</p><CtaButton cta={{ label: "Pesan dari meja", to: { kind: "order" } }} c={c} /></div>
        </Wrap>
      );
    }
    case "about":
      return (
        <Wrap id={b.id}>
          <div className="grid gap-10 @3xl:grid-cols-[1fr_1.2fr]">
            <div><Eyebrow>{p.eyebrow}</Eyebrow><H2 serif={serif}>{p.title}</H2></div>
            <div>
              <p className="text-[1.0625rem] leading-[1.75] text-[var(--s-muted)]">{p.text}</p>
              <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-[var(--s-line)] pt-6">
                {[1, 2, 3].map((k) => p[`stat${k}`] && <div key={k}><dt className="order-2 text-[0.8125rem] text-[var(--s-muted)]">{p[`stat${k}Label`]}</dt><dd className={cx("text-[1.75rem] leading-tight text-[var(--s-accent)]", serif ? "font-display" : "font-sans font-semibold")}>{p[`stat${k}`]}</dd></div>)}
              </dl>
            </div>
          </div>
        </Wrap>
      );
    case "hours": {
      const idx = (new Date().getDay() + 6) % 7;
      return (
        <Wrap id={b.id} tone="soft">
          <div className="grid gap-10 @3xl:grid-cols-[1fr_1.2fr]">
            <div><Eyebrow>Datang kapan saja</Eyebrow><H2 serif={serif}>{p.title || "Jam buka"}</H2><p className="mt-4 inline-flex items-center gap-2 rounded-full bg-[var(--s-surface)] px-4 py-2 text-[0.875rem] font-semibold"><Clock size={15} />{todayHours(s)}</p></div>
            <table className="w-full text-[1rem]"><tbody>
              {s.hours.map((h, i) => <tr key={h.day} className={cx("border-b border-[var(--s-ink)]/10", i === idx && "font-semibold")}><td className="py-3">{h.day}{i === idx && <span className="ml-2 text-[0.75rem] text-[var(--s-brass)]">hari ini</span>}</td><td className="py-3 text-right num">{h.closed ? "Tutup" : `${h.open} – ${h.close}`}</td></tr>)}
            </tbody></table>
          </div>
        </Wrap>
      );
    }
    case "location":
      return (
        <Wrap id={b.id}>
          <div className="grid gap-10 @3xl:grid-cols-2">
            <div>
              <H2 serif={serif}>{p.title}</H2>
              <p className="mt-5 flex gap-3 text-[1.0625rem]"><MapPin className="mt-1 shrink-0 text-[var(--s-accent)]" size={20} />{s.address}, {s.city}</p>
              {p.note && <p className="mt-3 pl-8 text-[0.9375rem] text-[var(--s-muted)]">{p.note}</p>}
              <div className="mt-6 flex flex-wrap gap-3 pl-8">
                <CtaButton cta={{ label: "Buka di Google Maps", to: { kind: "maps" } }} c={c} />
                <CtaButton cta={{ label: "Chat WhatsApp", to: { kind: "whatsapp" } }} c={c} variant="line" />
              </div>
              <p className="mt-6 flex items-center gap-3 pl-8 text-[0.9375rem]"><Phone size={16} className="text-[var(--s-accent)]" />{s.phone}</p>
              <p className="mt-2 flex items-center gap-3 pl-8 text-[0.9375rem]"><MessageCircle size={16} className="text-[var(--s-accent)]" />{s.whatsapp}</p>
            </div>
            <MapArt name={s.name} />
          </div>
        </Wrap>
      );
    case "facilities":
      return (
        <Wrap id={b.id} tone="surface">
          <H2 serif={serif}>{p.title}</H2>
          <ul className="mt-8 grid grid-cols-2 gap-x-6 gap-y-5 @3xl:grid-cols-3">{(p.items || []).map((t: string) => { const I = facIcon(t); return <li key={t} className="flex items-center gap-3 border-t border-[var(--s-line)] pt-4 text-[1rem]"><I size={18} className="shrink-0 text-[var(--s-accent)]" />{t}</li>; })}</ul>
        </Wrap>
      );
    case "gallery": {
      const arts = menu.slice(0, 6);
      return (
        <Wrap id={b.id}>
          <H2 serif={serif}>{p.title}</H2>
          <div className="mt-8 grid grid-cols-2 gap-3 @3xl:grid-cols-3">
            {(p.images?.length ? p.images : arts).map((x: any, i: number) => (
              <div key={i} className={cx("grid place-items-center overflow-hidden rounded-[8px] bg-[var(--s-soft)]", i === 0 ? "col-span-2 row-span-2 aspect-square @3xl:aspect-auto" : "aspect-square")}>
                {typeof x === "string" ? <img src={x} alt="" className="size-full object-cover" /> : <FoodArt art={(x as PublicMenu).art} photo={(x as PublicMenu).photo} size={i === 0 ? 280 : 140} />}
              </div>
            ))}
          </div>
        </Wrap>
      );
    }
    case "reviews":
      return (
        <Wrap id={b.id} tone="soft">
          <H2 serif={serif}>{p.title}</H2>
          <div className="mt-8 grid gap-6 @3xl:grid-cols-3">{(p.items || []).map((r: any, i: number) => <figure key={i} className="rounded-[8px] bg-[var(--s-surface)] p-6"><blockquote className={cx("text-[1.0625rem] leading-relaxed", serif && "font-display")}>“{r.text}”</blockquote><figcaption className="mt-4 text-[0.875rem] text-[var(--s-muted)]">— {r.name}</figcaption></figure>)}</div>
        </Wrap>
      );
    case "cta":
      return (
        <Wrap id={b.id} tone="accent">
          <div className="flex flex-col items-start gap-6 @3xl:flex-row @3xl:items-center @3xl:justify-between">
            <div className="max-w-2xl"><h2 className={cx("text-[1.75rem] leading-tight @3xl:text-[2.25rem]", serif ? "font-display" : "font-sans font-semibold")}>{p.title}</h2><p className="mt-3 opacity-85">{p.text}</p></div>
            <CtaButton cta={p.button} c={c} variant="light" />
          </div>
        </Wrap>
      );
    case "faq":
      return (
        <Wrap id={b.id}>
          <div className="grid gap-10 @3xl:grid-cols-[1fr_1.4fr]">
            <H2 serif={serif}>{p.title}</H2>
            <div className="divide-y divide-[var(--s-line)] border-y border-[var(--s-line)]">{(p.items || []).map((f: any, i: number) => (
              <details key={i} className="group py-4"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[1.0625rem] font-semibold">{f.q}<ChevronDown size={18} className="shrink-0 transition-transform group-open:rotate-180" /></summary><p className="mt-3 leading-relaxed text-[var(--s-muted)]">{f.a}</p></details>
            ))}</div>
          </div>
        </Wrap>
      );
    case "text":
      return (
        <Wrap id={b.id}>
          <div className="max-w-3xl"><Eyebrow>{p.eyebrow}</Eyebrow>{p.title && <H2 serif={serif}>{p.title}</H2>}{p.text && <p className="mt-4 text-[1.0625rem] leading-relaxed text-[var(--s-muted)]">{p.text}</p>}{p.button?.label && <div className="mt-6"><CtaButton cta={p.button} c={c} /></div>}</div>
        </Wrap>
      );
  }
  void page;
  return null;
}

function MenuRow({ m }: { m: PublicMenu }) {
  const out = m.portions <= 0;
  return (
    <li className={cx("flex gap-4", out && "opacity-60")}>
      <FoodArt art={m.art} photo={m.photo} size={56} className={cx("shrink-0", out && "grayscale")} />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2"><span className={cx("font-semibold", out && "line-through")}>{m.name}</span><span className="rule-dots mb-1 flex-1 self-end" /><span className="font-semibold num">{out ? "Habis" : money(m.price)}</span></div>
        <p className="mt-0.5 text-[0.875rem] leading-snug text-[var(--s-muted)]">{m.desc}</p>
      </div>
    </li>
  );
}

export function todayHours(s: PublicView["settings"]) {
  const h = s.hours[(new Date().getDay() + 6) % 7];
  if (!h || h.closed) return "Hari ini tutup";
  const now = new Date(); const cur = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  return cur >= h.open && cur < h.close ? `Buka sekarang · sampai ${h.close}` : `Hari ini ${h.open}–${h.close}`;
}

function facIcon(t: string) {
  const s = t.toLowerCase();
  if (s.includes("mushola") || s.includes("salat")) return Moon;
  if (s.includes("toilet") || s.includes("wastafel") || s.includes("cuci")) return Droplets;
  if (s.includes("lift")) return ArrowUpDown;
  if (s.includes("parkir")) return Car;
  if (s.includes("ac")) return Wind;
  if (s.includes("wifi")) return Wifi;
  if (s.includes("anak") || s.includes("bayi")) return Baby;
  if (s.includes("rombongan") || s.includes("keluarga")) return Users;
  return Check;
}

/** Peta ilustrasi (tanpa layanan peta pihak ketiga): jalan, blok, dan penanda. */
function MapArt({ name }: { name: string }) {
  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-[8px] bg-[var(--s-soft)]">
      <svg viewBox="0 0 400 300" className="size-full" aria-hidden>
        <rect width="400" height="300" fill="var(--s-soft)" />
        {[[20, 20, 110, 80], [150, 20, 90, 80], [270, 20, 110, 80], [20, 150, 110, 130], [270, 150, 110, 130], [150, 190, 90, 90]].map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} rx="6" fill="var(--s-surface)" opacity="0.85" />)}
        <path d="M0 125 H400 M140 0 V300 M260 0 V300" stroke="var(--s-bg)" strokeWidth="22" />
        <path d="M0 125 H400" stroke="var(--s-brass)" strokeWidth="1.5" strokeDasharray="8 8" opacity="0.6" />
        <circle cx="195" cy="160" r="40" fill="var(--s-accent)" opacity="0.12" />
      </svg>
      <div className="absolute top-[53%] left-[48.75%] flex -translate-x-1/2 -translate-y-full flex-col items-center">
        <span className="mb-1 rounded-full bg-[var(--s-ink)] px-3 py-1 text-[0.75rem] font-semibold whitespace-nowrap text-[var(--s-bg)]">{name}</span>
        <MapPin size={30} className="fill-[var(--s-accent)] text-[var(--s-surface)]" />
      </div>
    </div>
  );
}

/* ===== Halaman lengkap: navigasi, blok, kaki ===== */
export function SitePageView({ view, page, c, mobileNav, setMobileNav, wrap }: { view: PublicView; page: SitePage; c: LinkCtx; mobileNav: boolean; setMobileNav: (v: boolean) => void; wrap?: (b: Block, node: ReactNode) => ReactNode }) {
  const t = view.site.theme;
  const serif = THEMES[t].serif;
  const nav = view.site.pages.filter((p) => p.inNav);
  const link = (p: SitePage) => {
    const href = `${c.base}${p.slug ? "/" + p.slug : ""}`;
    const cls = cx("text-[0.9375rem] font-medium transition-colors hover:text-[var(--s-accent)]", p.id === page.id && "text-[var(--s-accent)] underline decoration-[var(--s-brass)] decoration-2 underline-offset-[10px]");
    return c.onNav ? <button key={p.id} type="button" className={cls} onClick={() => { c.onNav!(p.id); setMobileNav(false); }}>{p.title}</button> : <a key={p.id} href={href} className={cls}>{p.title}</a>;
  };
  return (
    <div style={themeStyle(t)} className="@container min-h-full bg-[var(--s-bg)] text-[var(--s-ink)] font-sans">
      <header className="sticky top-0 z-20 border-b border-[var(--s-line)] bg-[var(--s-bg)]/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5 @3xl:px-8">
          <span className="flex min-w-0 items-center gap-2.5"><span className="grid size-9 shrink-0 place-items-center rounded-[6px] bg-[var(--s-accent)] [background-image:var(--s-grad)] font-display text-[1.1rem] font-semibold text-[var(--s-accentInk)]">{view.settings.logoText || view.settings.name[0]}</span><span className={cx("truncate text-[1.15rem]", serif ? "font-display font-semibold" : "font-semibold")}>{view.settings.name}</span></span>
          <nav aria-label="Menu website" className="ml-auto hidden items-center gap-7 @3xl:flex">{nav.map(link)}</nav>
          <span className="ml-auto @3xl:ml-0"><CtaButton cta={view.site.navCta} c={c} className="h-10 px-4 text-[0.875rem]" /></span>
          <button type="button" className="grid size-10 place-items-center rounded-md @3xl:hidden" aria-label="Buka menu halaman" aria-expanded={mobileNav} onClick={() => setMobileNav(!mobileNav)}><span className="grid gap-1.5"><span className="h-0.5 w-5 bg-current" /><span className="h-0.5 w-5 bg-current" /></span></button>
        </div>
        {mobileNav && <nav className="grid gap-4 border-t border-[var(--s-line)] px-5 py-4 @3xl:hidden">{nav.map(link)}</nav>}
      </header>
      <main>{page.blocks.filter((b) => !b.hidden).map((b) => { const n = <BlockView key={b.id} b={b} c={c} theme={t} page={page} />; return wrap ? wrap(b, n) : n; })}</main>
      <footer className="border-t border-[var(--s-line)] px-5 py-12 @3xl:px-8">
        <div className="mx-auto grid max-w-6xl gap-8 text-[0.9rem] @3xl:grid-cols-3">
          <div><p className={cx("text-[1.15rem]", serif ? "font-display font-semibold" : "font-semibold")}>{view.settings.name}</p><p className="mt-2 text-[var(--s-muted)]">{view.settings.tagline}</p></div>
          <div className="text-[var(--s-muted)]"><p>{view.settings.address}, {view.settings.city}</p><p className="mt-1">{view.settings.phone}</p><p className="mt-1">{todayHours(view.settings)}</p></div>
          <div className="flex flex-col gap-2 @3xl:items-end">{nav.map(link)}</div>
        </div>
        <p className="mx-auto mt-10 max-w-6xl text-[0.75rem] text-[var(--s-muted)]">© {new Date().getFullYear()} {view.settings.name} · Website dibuat dengan <a href="/" className="underline underline-offset-2">MaisonGrid</a></p>
      </footer>
    </div>
  );
}
