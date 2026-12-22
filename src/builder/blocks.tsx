import { Suspense, lazy, useLayoutEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from "react";
import { Clock, MapPin, Phone, MessageCircle, Check, ChevronDown, Wifi, Car, Wind, Baby, Droplets, Moon, ArrowUpDown, Users, Star, ArrowRight, Flame,
  Coffee, Music, Cigarette, CreditCard, PawPrint, Accessibility, Tv, DoorOpen, Bike, Plug, Utensils, Cake, Gift, Sofa, TreePine, Fish, ShieldCheck, Navigation } from "lucide-react";
import type { Block, ContactItem, ContactPlatform, Cta, LinkTarget, SiteFont, SitePage, SiteTheme } from "../domain/types";
import type { PublicView, PublicMenu } from "../domain/public";
import { FoodArt } from "../ui/FoodArt";
import { cx, money } from "../lib/format";
import { SiteAccount } from "../guest/SiteAccount";

/* ===== Tema: sedikit pilihan yang sudah serasi, supaya pemilik tidak perlu jadi desainer ===== */
export const THEMES: Record<SiteTheme, { name: string; desc: string; vars: Record<string, string>; serif: boolean }> = {
  maison: { name: "Maison", desc: "Bordeaux, krem gading, dan emas sampanye", serif: true, vars: { bg: "#fbf6ef", surface: "#fffdf9", ink: "#2a1220", muted: "#6c5560", accent: "#7a1f3a", accentInk: "#fff7ec", soft: "#f4e7da", line: "#ead9c4", brass: "#b88a3e", grad: "linear-gradient(135deg,#4a0f24,#7a1f3a 55%,#9c3350)" } },
  anggrek: { name: "Anggrek", desc: "Blush lembut, plum anggur, kilau emas", serif: true, vars: { bg: "#fcf4f6", surface: "#fffcfd", ink: "#2a1a2c", muted: "#6a5870", accent: "#7a2f72", accentInk: "#ffffff", soft: "#f8e6ef", line: "#efdbe4", brass: "#c98a2b", grad: "linear-gradient(135deg,#5a2463,#8e3277 50%,#b8456b)" } },
  kenanga: { name: "Kenanga", desc: "Krem hangat, hijau tua, aksen kuningan", serif: true, vars: { bg: "#f7f3ec", surface: "#fffdf9", ink: "#1b1e1a", muted: "#5d625a", accent: "#1f4a3a", accentInk: "#ffffff", soft: "#e2ece5", line: "#e3dacb", brass: "#a8792e", grad: "linear-gradient(135deg,#163a2d,#1f4a3a 55%,#2f6a52)" } },
  arang: { name: "Arang", desc: "Gelap elegan untuk makan malam", serif: true, vars: { bg: "#171715", surface: "#21211e", ink: "#f2ede3", muted: "#b3ad9f", accent: "#d7a24a", accentInk: "#171715", soft: "#2c2b27", line: "#36352f", brass: "#d7a24a", grad: "linear-gradient(135deg,#b9832f,#d7a24a 55%,#ecc172)" } },
  pesisir: { name: "Pesisir", desc: "Putih bersih dan biru laut", serif: false, vars: { bg: "#f6f8f8", surface: "#ffffff", ink: "#14232b", muted: "#55656d", accent: "#1d5f86", accentInk: "#ffffff", soft: "#e0ecf3", line: "#dbe4e8", brass: "#c5803a", grad: "linear-gradient(135deg,#164c6d,#1d5f86 55%,#2f7fae)" } },
  kunyit: { name: "Kunyit", desc: "Kuning kunyit dan cokelat tua, ramai dan ramah", serif: true, vars: { bg: "#fbf3df", surface: "#fffaf0", ink: "#2b1d12", muted: "#6b5747", accent: "#8a3b1c", accentInk: "#fff6e6", soft: "#f4dfaa", line: "#ead8b0", brass: "#c98a1a", grad: "linear-gradient(135deg,#6e2c12,#8a3b1c 55%,#a8552a)" } },
};
/* ===== Huruf: pasangan judul & isi yang sudah serasi ===== */
export const FONTS: Record<SiteFont, { name: string; desc: string; display: string; body: string }> = {
  klasik: { name: "Klasik Paris", desc: "Bodoni anggun + Jost geometris", display: '"Bodoni Moda Variable", Didot, Georgia, serif', body: '"Jost Variable", ui-sans-serif, system-ui, sans-serif' },
  modern: { name: "Bistro modern", desc: "Fraunces hangat + Manrope rapi", display: '"Fraunces Variable", Georgia, serif', body: '"Manrope Variable", ui-sans-serif, system-ui, sans-serif' },
  anggun: { name: "Anggun", desc: "Cormorant tipis + DM Sans", display: '"Cormorant Variable", Garamond, Georgia, serif', body: '"DM Sans Variable", ui-sans-serif, system-ui, sans-serif' },
  hangat: { name: "Hangat", desc: "Playfair Display + Outfit", display: '"Playfair Display Variable", Georgia, serif', body: '"Outfit Variable", ui-sans-serif, system-ui, sans-serif' },
  bersih: { name: "Bersih", desc: "Manrope untuk judul dan isi", display: '"Manrope Variable", ui-sans-serif, system-ui, sans-serif', body: '"Manrope Variable", ui-sans-serif, system-ui, sans-serif' },
};
const HEAD_SCALE = { s: 0.86, m: 1, l: 1.14 } as const;
const HEAD_WEIGHT = { light: 400, regular: 500, bold: 700 } as const;
export const fontStyle = (site: { font?: SiteFont; headScale?: "s" | "m" | "l"; headWeight?: "light" | "regular" | "bold" }): CSSProperties => {
  const f = FONTS[site.font || "klasik"] || FONTS.klasik;
  return { ["--font-display" as any]: f.display, ["--font-sans" as any]: f.body, ["--s-hs" as any]: HEAD_SCALE[site.headScale || "m"], ["--s-hw" as any]: HEAD_WEIGHT[site.headWeight || "regular"] };
};
export const themeStyle = (t: SiteTheme): CSSProperties => ({
  ...Object.fromEntries(Object.entries((THEMES[t] || THEMES.maison).vars).map(([k, v]) => [`--s-${k}`, v])),
  // emas untuk teks kecil: dicampur sedikit dengan warna tinta supaya tetap terbaca (kontras ≥ 4.5:1) di semua tema
  ["--s-brassInk" as any]: "color-mix(in oklab, var(--s-brass) 68%, var(--s-ink))",
}) as CSSProperties;

/* ===== Tautan ===== */
export interface EditCtx { on: (blockId: string, path: string, value: string) => void; live?: (blockId: string, path: string, value: string) => void; begin?: () => void; focus?: (blockId: string, path: string) => void }
export interface LinkCtx { view: PublicView; base: string; onNav?: (pageId: string, blockId?: string) => void; edit?: EditCtx }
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

/** Tautan umum (bukan tombol): halaman internal memakai onNav di editor. */
function Go({ to, c, className, children, label }: { to: LinkTarget; c: LinkCtx; className?: string; children: ReactNode; label?: string }) {
  if (to.kind === "none") return <div className={className}>{children}</div>;
  const r = resolve(to, c);
  if (c.onNav && (to.kind === "page" || to.kind === "section")) return <button type="button" aria-label={label} className={cx("text-left", className)} onClick={() => c.onNav!(to.pageId, to.kind === "section" ? to.blockId : undefined)}>{children}</button>;
  if (!r.href) return <div className={className}>{children}</div>;
  return <a href={r.href} aria-label={label} className={className} target={r.external ? "_blank" : undefined} rel={r.external ? "noopener noreferrer" : undefined}>{children}</a>;
}

export function CtaButton({ cta, c, variant = "solid", className }: { cta?: Cta; c: LinkCtx; variant?: "solid" | "line" | "light" | "ghost"; className?: string }) {
  if (!cta?.label || cta.to.kind === "none") return null;
  const cls = cx("group/cta inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-[0.95rem] font-semibold transition-all duration-300 hover:-translate-y-0.5",
    variant === "solid" ? "bg-[var(--s-accent)] [background-image:var(--s-grad)] text-[var(--s-accentInk)] shadow-[0_12px_30px_-14px_var(--s-accent)] hover:shadow-[0_18px_40px_-14px_var(--s-accent)]"
      : variant === "light" ? "bg-[var(--s-surface)] text-[var(--s-ink)] shadow-[0_12px_30px_-16px_rgba(0,0,0,.45)]"
        : variant === "ghost" ? "h-auto px-0 text-[var(--s-accent)] underline decoration-[var(--s-brass)] decoration-2 underline-offset-[6px] hover:translate-y-0"
          : "border border-[var(--s-ink)]/20 text-[var(--s-ink)] hover:border-[var(--s-brass)] hover:bg-[var(--s-ink)]/[.03]", className);
  return <Go to={cta.to} c={c} className={cls}>{cta.label}{variant !== "ghost" && <ArrowRight size={16} className="transition-transform group-hover/cta:translate-x-1" />}</Go>;
}

/* ===== Teks yang bisa diubah langsung di kanvas (tersambung ke panel samping) ===== */
const getAt = (o: any, path: string) => path.split(".").reduce((a, k) => (a == null ? a : a[k]), o);
export function Ed({ c, b, k, as: Tag = "span", className, multiline, ph }: { c: LinkCtx; b: Block; k: string; as?: ElementType; className?: string; multiline?: boolean; ph?: string }) {
  const v: string = getAt(b.props, k) ?? "";
  const ref = useRef<HTMLElement>(null);
  const orig = useRef(v);
  // isi teks dikelola langsung (bukan oleh React) agar kursor tidak meloncat saat mengetik
  useLayoutEffect(() => { const el = ref.current; if (el && document.activeElement !== el && el.innerText !== v) el.innerText = v; }, [v]);
  if (!c.edit) return v ? <Tag className={className}>{v}</Tag> : null;
  const ed = c.edit;
  const read = (el: HTMLElement) => el.innerText.replace(/\u00a0/g, " ").replace(/\n$/, "");
  return (
    <Tag ref={ref} className={cx(className, "cursor-text rounded-[4px] outline-none transition-[background,box-shadow] hover:bg-[var(--s-brass)]/10 focus:bg-[var(--s-brass)]/10 focus:shadow-[0_0_0_2px_var(--s-brass)] empty:before:opacity-45 empty:before:content-[attr(data-ph)]")}
      contentEditable suppressContentEditableWarning spellCheck={false} data-ph={ph || "Ketik di sini…"} data-field={k} role="textbox" aria-label={ph || k} aria-multiline={!!multiline}
      onClick={(e: React.MouseEvent) => { e.stopPropagation(); e.preventDefault(); }}
      onFocus={() => { orig.current = v; ed.begin?.(); ed.focus?.(b.id, k); }}
      onInput={(e: React.FormEvent<HTMLElement>) => (ed.live || ed.on)(b.id, k, read(e.currentTarget))}
      onKeyDown={(e: React.KeyboardEvent<HTMLElement>) => {
        if (e.key === "Enter" && (!multiline || e.ctrlKey || e.metaKey)) { e.preventDefault(); e.currentTarget.blur(); }
        if (e.key === "Escape") { e.currentTarget.innerText = orig.current; (ed.live || ed.on)(b.id, k, orig.current); e.currentTarget.blur(); }
      }}
      onPaste={(e: React.ClipboardEvent) => { e.preventDefault(); document.execCommand("insertText", false, e.clipboardData.getData("text/plain")); }}
      onBlur={(e: React.FocusEvent<HTMLElement>) => { const t = read(e.currentTarget).trim(); if (t !== v) (ed.live || ed.on)(b.id, k, t); }} />
  );
}

/* ===== Kerangka & ornamen ===== */
const Wrap = ({ id, children, tone, className }: { id: string; children: ReactNode; tone?: "soft" | "surface" | "accent" | "deep"; className?: string }) => (
  <section id={id} className={cx("relative scroll-mt-20 overflow-hidden px-5 py-16 @3xl:px-8 @3xl:py-24", tone === "soft" && "bg-[var(--s-soft)]", tone === "surface" && "bg-[var(--s-surface)]", tone === "accent" && "bg-[var(--s-accent)] [background-image:var(--s-grad)] text-[var(--s-accentInk)]", className)}>
    <div className="relative mx-auto max-w-6xl">{children}</div>
  </section>
);
const Ornament = ({ className }: { className?: string }) => (
  <span aria-hidden className={cx("flex items-center gap-2 text-[var(--s-brass)]", className)}><span className="h-px w-8 bg-current opacity-60" /><span className="size-1.5 rotate-45 bg-current" /><span className="h-px w-8 bg-current opacity-60" /></span>
);
const eyebrowCls = "text-[0.75rem] font-semibold tracking-[0.2em] text-[var(--s-brassInk)] uppercase";
const h2Cls = (serif: boolean) => cx("text-[length:calc(1.9rem*var(--s-hs,1))] leading-[1.12] tracking-[-0.01em] @3xl:text-[length:calc(2.65rem*var(--s-hs,1))]", serif ? "font-display" : "font-sans font-semibold");
function Head({ b, c, serif, center, eyebrowKey = "eyebrow", titleKey = "title", textKey, ph }: { b: Block; c: LinkCtx; serif: boolean; center?: boolean; eyebrowKey?: string; titleKey?: string; textKey?: string; ph?: string }) {
  const p = b.props;
  return (
    <div className={cx("max-w-2xl", center && "mx-auto text-center")}>
      {(p[eyebrowKey] || c.edit) && <div className={cx("mb-4 flex items-center gap-3", center && "justify-center")}><Ornament /><Ed c={c} b={b} k={eyebrowKey} className={eyebrowCls} ph="Teks kecil" /></div>}
      <Ed c={c} b={b} k={titleKey} as="h2" className={cx(h2Cls(serif), "block")} ph={ph || "Judul bagian"} />
      {textKey && <Ed c={c} b={b} k={textKey} as="p" multiline className="mt-4 block text-[1.0625rem] leading-relaxed text-[var(--s-muted)]" ph="Keterangan singkat" />}
    </div>
  );
}

/* ===== Kartu kontak per platform ===== */
export const PLATFORMS: Record<ContactPlatform, { label: string; auto?: LinkTarget; ph: string }> = {
  lokasi: { label: "Lokasi", auto: { kind: "maps" }, ph: "Alamat atau patokan" },
  whatsapp: { label: "WhatsApp", auto: { kind: "whatsapp" }, ph: "0812 …" },
  telepon: { label: "Telepon", auto: { kind: "phone" }, ph: "024 …" },
  instagram: { label: "Instagram", ph: "@namaresto" },
  facebook: { label: "Facebook", ph: "Nama halaman" },
  tiktok: { label: "TikTok", ph: "@namaresto" },
  youtube: { label: "YouTube", ph: "Nama kanal" },
  x: { label: "X", ph: "@namaresto" },
};
export function PlatformIcon({ p, size = 20 }: { p: ContactPlatform; size?: number }) {
  const s = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  switch (p) {
    case "lokasi": return <MapPin size={size} />;
    case "whatsapp": return <MessageCircle size={size} />;
    case "telepon": return <Phone size={size} />;
    case "instagram": return <svg {...s}><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="0.9" fill="currentColor" stroke="none" /></svg>;
    case "facebook": return <svg {...s}><path d="M14.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.6V4.4A21 21 0 0 0 15.4 4c-2.3 0-3.9 1.4-3.9 4v2.5H9v3h2.5V21" /></svg>;
    case "tiktok": return <svg {...s}><path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5" /><path d="M14 3c.4 2.6 2.2 4.4 5 4.6" /></svg>;
    case "youtube": return <svg {...s}><rect x="2.5" y="5.5" width="19" height="13" rx="4" /><path d="M10.5 9.3v5.4l4.6-2.7z" fill="currentColor" stroke="none" /></svg>;
    case "x": return <svg {...s}><path d="M4 4l16 16M20 4L4 20" /></svg>;
  }
}
export function contactTarget(it: ContactItem): LinkTarget { return it.to?.kind && it.to.kind !== "none" ? it.to : PLATFORMS[it.platform]?.auto || { kind: "none" }; }
export function defaultContacts(): ContactItem[] {
  return [
    { platform: "lokasi", text: "", to: { kind: "maps" } },
    { platform: "whatsapp", text: "", to: { kind: "whatsapp" } },
    { platform: "instagram", text: "@rumahmakan", to: { kind: "url", url: "https://instagram.com/" } },
  ];
}

/* ===== Blok ===== */
export function BlockView({ b, c, theme, page }: { b: Block; c: LinkCtx; theme: SiteTheme; page: SitePage }) {
  const serif = (THEMES[theme] || THEMES.maison).serif;
  const p = b.props;
  const s = c.view.settings;
  const menu = c.view.menu;
  const disp = serif ? "font-display" : "font-sans font-semibold";
  const pick = (ids?: string[]) => (ids || []).map((id) => menu.find((m) => m.id === id)).filter(Boolean) as PublicMenu[];
  switch (b.type) {
    case "announce": {
      if (!String(p.text || "").trim() && !c.edit) return null;
      return (
        <div id={b.id} className="relative overflow-hidden bg-[var(--s-accent)] [background-image:var(--s-grad)] px-5 py-2.5 text-[var(--s-accentInk)]">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-4 gap-y-1 text-center text-[0.875rem]">
            <span className="size-1.5 rotate-45 bg-[var(--s-brass)]" aria-hidden />
            <Ed c={c} b={b} k="text" className="font-medium" ph="Kabar singkat (kosongkan untuk menyembunyikan)" />
            {p.cta?.label && p.cta.to?.kind !== "none" && <Go to={p.cta.to} c={c} className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-0.5 text-[0.8125rem] font-semibold ring-1 ring-white/25 transition-colors hover:bg-white/25">{p.cta.label}<ArrowRight size={13} /></Go>}
          </div>
        </div>
      );
    }
    case "hero":
      return (
        <section id={b.id} className="relative overflow-hidden px-5 pt-12 pb-16 @3xl:px-8 @3xl:pt-20 @3xl:pb-28">
          <div aria-hidden className="pointer-events-none absolute -top-40 -right-40 size-[520px] rounded-full bg-[var(--s-soft)] opacity-80 blur-2xl" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 @3xl:grid-cols-[1.1fr_1fr]">
            <div>
              {(p.eyebrow || c.edit) && <div className="mb-5 flex items-center gap-3"><Ornament /><Ed c={c} b={b} k="eyebrow" className={eyebrowCls} ph="Teks kecil" /></div>}
              <Ed c={c} b={b} k="title" as="h1" multiline className={cx("block text-[length:calc(2.5rem*var(--s-hs,1))] leading-[1.03] tracking-[-0.02em] @3xl:text-[length:calc(4rem*var(--s-hs,1))]", disp)} ph="Judul utama" />
              <Ed c={c} b={b} k="text" as="p" multiline className="mt-6 block max-w-[52ch] text-[1.0625rem] leading-relaxed text-[var(--s-muted)] @3xl:text-[1.125rem]" ph="Kalimat pembuka" />
              <div className="mt-9 flex flex-wrap items-center gap-3"><CtaButton cta={p.primary} c={c} /><CtaButton cta={p.secondary} c={c} variant="line" /></div>
              <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3 border-t border-[var(--s-line)] pt-6 text-[0.875rem] text-[var(--s-muted)]">
                <span className="inline-flex items-center gap-2"><Clock size={15} className="text-[var(--s-brass)]" />{todayHours(s)}</span>
                <span className="inline-flex items-center gap-2"><MapPin size={15} className="text-[var(--s-brass)]" />{s.city}</span>
              </div>
            </div>
            <div className="relative mx-auto w-full max-w-[460px]">
              <div className="relative aspect-[4/5] overflow-hidden rounded-t-[999px] rounded-b-[28px] border border-[var(--s-line)] bg-[var(--s-soft)] shadow-[0_40px_80px_-40px_rgba(0,0,0,.45)]">
                <div aria-hidden className="absolute inset-3 rounded-t-[999px] rounded-b-[20px] border border-[var(--s-brass)]/50" />
                <div className="absolute inset-[12%] grid place-items-center">{p.photo ? <img src={p.photo} alt="" className="size-full rounded-full object-cover" /> : <FoodArt art={p.art || "rice-plate"} size={320} className="size-full drop-shadow-[0_24px_30px_rgba(0,0,0,.25)]" />}</div>
              </div>
              {menu[0] && <div className="absolute -bottom-5 -left-3 flex items-center gap-3 rounded-2xl border border-[var(--s-line)] bg-[var(--s-surface)] px-4 py-3 shadow-[0_18px_40px_-20px_rgba(0,0,0,.5)] @3xl:-left-8">
                <span className="grid size-10 place-items-center rounded-full bg-[var(--s-accent)] [background-image:var(--s-grad)] text-[var(--s-accentInk)]"><Star size={17} className="fill-current" /></span>
                <span><span className="block text-[0.75rem] text-[var(--s-muted)]">Favorit tamu</span><span className={cx("block text-[1rem] leading-tight", disp)}>{(menu.find((m) => m.featured) || menu[0]).name}</span></span>
              </div>}
            </div>
          </div>
        </section>
      );
    case "signature": {
      const auto = (menu.filter((m) => m.featured).length ? menu.filter((m) => m.featured) : menu.slice().sort((a, x) => x.price - a.price)).slice(0, p.count || 3);
      const list = p.mode === "manual" ? pick(p.ids) : auto;
      return (
        <Wrap id={b.id} tone="surface">
          <div className="mb-12 flex flex-wrap items-end justify-between gap-6"><Head b={b} c={c} serif={serif} /><CtaButton cta={p.cta} c={c} variant="line" /></div>
          {list.length ? (
            <div className="grid gap-6 @2xl:grid-cols-2 @5xl:grid-cols-3">
              {list.map((m, i) => (
                <article key={m.id} className="group relative overflow-hidden rounded-[22px] border border-[var(--s-line)] bg-[var(--s-bg)] transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_rgba(0,0,0,.4)]">
                  <div className="relative grid aspect-[4/3] place-items-center overflow-hidden bg-[var(--s-soft)]">
                    <span aria-hidden className={cx("absolute top-4 left-5 text-[3.5rem] leading-none text-[var(--s-brass)]/60", disp)}>{String(i + 1).padStart(2, "0")}</span>
                    <FoodArt art={m.art} photo={m.photo} size={200} className={cx("transition-transform duration-700 group-hover:scale-110 group-hover:rotate-2", m.portions <= 0 && "grayscale")} />
                    {m.portions <= 0 && <span className="absolute top-4 right-4 rounded-full bg-[var(--s-ink)] px-3 py-1 text-[0.75rem] font-semibold text-[var(--s-bg)]">Habis hari ini</span>}
                    {m.spicy > 0 && <span className="absolute right-4 bottom-4 inline-flex items-center gap-0.5 rounded-full bg-[var(--s-surface)] px-2 py-1 text-[#c0392b]" aria-label={`Pedas ${m.spicy}`}>{Array.from({ length: m.spicy }).map((_, k) => <Flame key={k} size={12} />)}</span>}
                  </div>
                  <div className="p-6">
                    <div className="flex items-baseline justify-between gap-3"><h3 className={cx("text-[1.3rem] leading-snug", disp)}>{m.name}</h3><span className="shrink-0 font-semibold text-[var(--s-accent)] num">{money(m.price)}</span></div>
                    <p className="mt-2 text-[0.9375rem] leading-relaxed text-[var(--s-muted)]">{m.desc}</p>
                  </div>
                </article>
              ))}
            </div>
          ) : <EmptyNote c={c}>Pilih hidangan di panel samping.</EmptyNote>}
        </Wrap>
      );
    }
    case "menu": {
      const base = p.mode === "manual" ? pick(p.ids) : menu;
      const shown = base.filter((m) => p.showSoldOut || m.portions > 0);
      const cats = [...new Set(shown.map((m) => m.category))];
      return (
        <Wrap id={b.id}>
          {(p.title || p.eyebrow || c.edit) && <div className="mb-14"><Head b={b} c={c} serif={serif} center ph="Judul (opsional)" /></div>}
          <div className="grid gap-x-16 gap-y-14 @3xl:grid-cols-2">
            {cats.map((cat) => (
              <div key={cat}>
                <h3 className={cx("mb-6 flex items-center gap-3 text-[1.4rem]", disp)}><span>{cat}</span><span className="h-px flex-1 bg-[var(--s-line)]" /><span className="size-1.5 rotate-45 bg-[var(--s-brass)]" aria-hidden /></h3>
                <ul className="grid gap-5">{shown.filter((m) => m.category === cat).map((m) => <MenuRow key={m.id} m={m} />)}</ul>
              </div>
            ))}
          </div>
          {!shown.length && <EmptyNote c={c}>Belum ada menu yang ditampilkan.</EmptyNote>}
          {p.showOrderBar !== false && <div className="mt-14 flex flex-wrap items-center gap-4 rounded-[22px] border border-[var(--s-line)] bg-[var(--s-soft)] px-6 py-5"><span className="grid size-11 place-items-center rounded-full bg-[var(--s-surface)] text-[var(--s-accent)]"><Users size={18} /></span><p className="flex-1 text-[0.9375rem]">Sudah di rumah makan? Pesan langsung dari HP tanpa menunggu pelayan.</p><CtaButton cta={{ label: "Pesan dari meja", to: { kind: "order" } }} c={c} /></div>}
        </Wrap>
      );
    }
    case "about":
      return (
        <Wrap id={b.id}>
          <div className="grid gap-12 @3xl:grid-cols-[1fr_1.2fr] @3xl:gap-20">
            <div>
              <Head b={b} c={c} serif={serif} />
              <div aria-hidden className="mt-8 hidden items-center gap-4 @3xl:flex">
                <span className="grid size-[88px] place-items-center rounded-full border border-[var(--s-brass)] bg-[var(--s-soft)] text-[var(--s-accent)] shadow-[0_18px_40px_-24px_rgba(0,0,0,.45)]">
                  <svg viewBox="0 0 32 32" className="size-9" fill="currentColor"><path d="M13.5 8C8.6 9.7 5.5 13.6 5.5 18.6c0 3.3 2 5.4 4.7 5.4 2.4 0 4.2-1.8 4.2-4.1 0-2.2-1.6-3.9-3.8-3.9-.4 0-.8 0-1 .1.4-2.7 2.5-5 5.2-6.3L13.5 8Zm13 0c-4.9 1.7-8 5.6-8 10.6 0 3.3 2 5.4 4.7 5.4 2.4 0 4.2-1.8 4.2-4.1 0-2.2-1.6-3.9-3.8-3.9-.4 0-.8 0-1 .1.4-2.7 2.5-5 5.2-6.3L26.5 8Z" /></svg>
                </span>
                <span className="h-px flex-1 bg-gradient-to-r from-[var(--s-brass)] to-transparent" />
              </div>
            </div>
            <div>
              <Ed c={c} b={b} k="text" as="p" multiline className="block text-[1.125rem] leading-[1.8] text-[var(--s-muted)] first-letter:float-left first-letter:mr-2 first-letter:text-[3.4rem] first-letter:leading-[0.9] first-letter:text-[var(--s-accent)]" ph="Cerita usaha" />
              <dl className="mt-10 grid grid-cols-3 gap-4">
                {[1, 2, 3].map((k) => (p[`stat${k}`] || c.edit) && (
                  <div key={k} className="rounded-2xl border border-[var(--s-line)] bg-[var(--s-surface)] p-4">
                    <dd><Ed c={c} b={b} k={`stat${k}`} className={cx("block text-[1.75rem] leading-tight text-[var(--s-accent)] @3xl:text-[2rem]", disp)} ph="Angka" /></dd>
                    <dt className="mt-1"><Ed c={c} b={b} k={`stat${k}Label`} className="block text-[0.8125rem] text-[var(--s-muted)]" ph="Keterangan" /></dt>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </Wrap>
      );
    case "hours": {
      const idx = (new Date().getDay() + 6) % 7;
      const rows: { day: string; open: string; close: string; closed?: boolean }[] = p.mode === "manual" && p.rows?.length ? p.rows : s.hours;
      return (
        <Wrap id={b.id} tone="soft">
          <div className="grid items-start gap-12 @3xl:grid-cols-[1fr_1.25fr]">
            <div>
              <Head b={b} c={c} serif={serif} ph="Jam buka" />
              <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-[var(--s-surface)] px-4 py-2 text-[0.875rem] font-semibold shadow-sm"><span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-[#3a9a63] opacity-60" /><span className="relative inline-flex size-2 rounded-full bg-[#3a9a63]" /></span>{todayHours(s)}</p>
              {(p.note || c.edit) && <Ed c={c} b={b} k="note" as="p" multiline className="mt-4 block max-w-sm text-[0.9375rem] text-[var(--s-muted)]" ph="Catatan (mis. tutup saat Idulfitri)" />}
            </div>
            <ul className="grid gap-2 @xl:grid-cols-2">
              {rows.map((h, i) => (
                <li key={h.day + i} className={cx("flex items-center justify-between gap-3 rounded-2xl border px-5 py-4", i === idx && p.mode !== "manual" ? "border-[var(--s-brass)] bg-[var(--s-surface)] shadow-[0_16px_40px_-24px_rgba(0,0,0,.4)]" : "border-[var(--s-line)] bg-[var(--s-surface)]/70")}>
                  <span className="font-semibold">{h.day}{i === idx && p.mode !== "manual" && <span className="ml-2 text-[0.6875rem] font-semibold tracking-[0.12em] text-[var(--s-brassInk)] uppercase">hari ini</span>}</span>
                  <span className={cx("num text-[0.9375rem]", h.closed && "text-[var(--s-muted)]")}>{h.closed ? "Tutup" : `${h.open} – ${h.close}`}</span>
                </li>
              ))}
            </ul>
          </div>
        </Wrap>
      );
    }
    case "location": {
      const items: ContactItem[] = (p.items?.length ? p.items : defaultContacts()).filter((it: ContactItem) => it.platform !== "lokasi");
      const textOf = (it: ContactItem) => it.text || (it.platform === "whatsapp" ? s.whatsapp : it.platform === "telepon" ? s.phone : PLATFORMS[it.platform].label);
      const addr = (p.items || []).find((it: ContactItem) => it.platform === "lokasi")?.text || `${s.address}, ${s.city}`;
      return (
        <Wrap id={b.id}>
          <div className="mb-10 flex flex-wrap items-end justify-between gap-6"><Head b={b} c={c} serif={serif} ph="Lokasi & kontak" /></div>
          <div className="grid gap-5 @3xl:grid-cols-[1.1fr_1fr]">
            <div className="relative overflow-hidden rounded-[28px] bg-[var(--s-accent)] [background-image:var(--s-grad)] p-7 text-[var(--s-accentInk)] shadow-[0_40px_80px_-46px_rgba(0,0,0,.7)] @3xl:p-9">
              <div aria-hidden className="pointer-events-none absolute -top-20 -right-16 size-64 rounded-full border border-white/15" />
              <div aria-hidden className="pointer-events-none absolute -right-6 -bottom-24 size-56 rounded-full border border-white/10" />
              <span className="grid size-12 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/25"><MapPin size={22} /></span>
              <p className="mt-6 text-[0.7rem] font-semibold tracking-[0.22em] uppercase opacity-80">Alamat</p>
              <p className={cx("mt-2 max-w-md text-[1.5rem] leading-snug @3xl:text-[1.8rem]", disp)}>{addr}</p>
              {(p.note || c.edit) && <Ed c={c} b={b} k="note" as="p" multiline className="mt-4 block max-w-md text-[0.9375rem] leading-relaxed opacity-85" ph="Petunjuk arah, patokan, info parkir" />}
              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/20 pt-5 text-[0.875rem] opacity-90">
                <span className="inline-flex items-center gap-2"><Clock size={15} />{todayHours(s)}</span>
                {s.phone && <span className="inline-flex items-center gap-2"><Phone size={15} />{s.phone}</span>}
              </div>
              <Go to={{ kind: "maps" }} c={c} className="mt-7 inline-flex h-12 items-center gap-2 rounded-full bg-[var(--s-surface)] px-6 text-[0.9rem] font-semibold text-[var(--s-ink)] shadow-lg transition-transform hover:-translate-y-0.5"><Navigation size={16} />Petunjuk arah</Go>
            </div>
            <ul className="grid content-start gap-3 @xl:grid-cols-2 @3xl:grid-cols-1">
              {items.map((it, i) => (
                <li key={i}>
                  <Go to={contactTarget(it)} c={c} label={`${PLATFORMS[it.platform]?.label}: ${textOf(it)}`} className="group flex h-full w-full items-center gap-4 rounded-[22px] border border-[var(--s-line)] bg-[var(--s-surface)] p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-[var(--s-brass)] hover:shadow-[0_18px_40px_-26px_rgba(0,0,0,.45)]">
                    <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[var(--s-soft)] text-[var(--s-accent)] transition-transform group-hover:scale-105"><PlatformIcon p={it.platform} size={20} /></span>
                    <span className="min-w-0 flex-1"><span className="block text-[0.68rem] font-semibold tracking-[0.16em] text-[var(--s-brassInk)] uppercase">{PLATFORMS[it.platform]?.label}</span><span className="block truncate text-[1rem] font-medium">{textOf(it)}</span></span>
                    <ArrowRight size={16} className="shrink-0 text-[var(--s-muted)] transition-transform group-hover:translate-x-1" />
                  </Go>
                </li>
              ))}
            </ul>
          </div>
        </Wrap>
      );
    }
    case "facilities":
      return (
        <Wrap id={b.id} tone="surface">
          <Head b={b} c={c} serif={serif} center ph="Fasilitas" />
          <ul className="mx-auto mt-12 grid max-w-5xl grid-cols-1 gap-3 @md:grid-cols-2 @3xl:grid-cols-3">{(p.items || []).map(facItem).filter((x: FacItem) => x.t).map((x: FacItem, i: number) => { const I = FAC_ICONS[x.icon || ""]?.icon || facIcon(x.t); return (
            <li key={x.t + i} className="flex items-center gap-3.5 rounded-2xl border border-[var(--s-line)] bg-[var(--s-bg)] px-4 py-4 text-[0.9375rem] font-medium"><span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[var(--s-soft)] text-[var(--s-accent)]"><I size={19} /></span>{x.t}</li>); })}</ul>
        </Wrap>
      );
    case "gallery": {
      const arts = menu.slice(0, 5);
      return (
        <Wrap id={b.id}>
          <Head b={b} c={c} serif={serif} ph="Galeri" />
          <div className="mt-10 grid grid-cols-2 gap-3 @3xl:grid-cols-4 @3xl:grid-rows-2">
            {(p.images?.length ? p.images : arts).map((x: any, i: number) => (
              <figure key={i} className={cx("group relative grid place-items-center overflow-hidden rounded-[22px] bg-[var(--s-soft)]", i === 0 ? "col-span-2 row-span-2 aspect-square" : "aspect-square")}>
                {typeof x === "string" ? <img src={x} alt="" className="size-full object-cover transition-transform duration-700 group-hover:scale-105" /> : <FoodArt art={(x as PublicMenu).art} photo={(x as PublicMenu).photo} size={i === 0 ? 300 : 140} className="transition-transform duration-700 group-hover:scale-110" />}
                {typeof x !== "string" && <figcaption className="absolute inset-x-3 bottom-3 truncate rounded-full bg-[var(--s-surface)]/90 px-3 py-1 text-center text-[0.75rem] font-semibold opacity-0 backdrop-blur transition-opacity group-hover:opacity-100">{(x as PublicMenu).name}</figcaption>}
              </figure>
            ))}
          </div>
        </Wrap>
      );
    }
    case "reviews":
      return (
        <Wrap id={b.id} tone="soft">
          <Head b={b} c={c} serif={serif} center ph="Kata tamu" />
          <div className="mt-12 grid gap-5 @3xl:grid-cols-3">{(p.items || []).map((r: any, i: number) => (
            <figure key={i} className="flex flex-col rounded-[22px] border border-[var(--s-line)] bg-[var(--s-surface)] p-7 shadow-[0_20px_50px_-36px_rgba(0,0,0,.5)]">
              <div className="flex gap-0.5 text-[var(--s-brass)]" aria-label={`${r.rating || 5} dari 5 bintang`}>{Array.from({ length: 5 }).map((_, k) => <Star key={k} size={15} className={k < (r.rating || 5) ? "fill-current" : "opacity-30"} />)}</div>
              <blockquote className={cx("mt-4 flex-1 text-[1.0625rem] leading-relaxed", serif && "font-display")}>“<Ed c={c} b={b} k={`items.${i}.text`} multiline ph="Isi ulasan" />”</blockquote>
              <figcaption className="mt-6 flex items-center gap-3 border-t border-[var(--s-line)] pt-4">
                <span className="grid size-9 place-items-center rounded-full bg-[var(--s-accent)] [background-image:var(--s-grad)] text-[0.8125rem] font-semibold text-[var(--s-accentInk)]">{(r.name || "?").trim().charAt(0).toUpperCase()}</span>
                <Ed c={c} b={b} k={`items.${i}.name`} className="text-[0.875rem] font-semibold" ph="Nama tamu" />
              </figcaption>
            </figure>
          ))}</div>
        </Wrap>
      );
    case "cta":
      return (
        <Wrap id={b.id} tone="accent">
          <div aria-hidden className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full border border-white/15" />
          <div aria-hidden className="pointer-events-none absolute -bottom-32 left-1/3 size-80 rounded-full border border-white/10" />
          <div className="relative flex flex-col items-start gap-8 @3xl:flex-row @3xl:items-center @3xl:justify-between">
            <div className="max-w-2xl">
              <Ornament className="mb-4 text-current opacity-80" />
              <Ed c={c} b={b} k="title" as="h2" multiline className={cx("block text-[1.9rem] leading-tight @3xl:text-[2.5rem]", disp)} ph="Judul ajakan" />
              <Ed c={c} b={b} k="text" as="p" multiline className="mt-3 block opacity-85" ph="Keterangan" />
            </div>
            <CtaButton cta={p.button} c={c} variant="light" />
          </div>
        </Wrap>
      );
    case "faq":
      return (
        <Wrap id={b.id}>
          <div className="grid gap-12 @3xl:grid-cols-[1fr_1.5fr]">
            <div><Head b={b} c={c} serif={serif} ph="Tanya jawab" /><p className="mt-4 text-[0.9375rem] text-[var(--s-muted)]">Pertanyaan lain? <CtaButton cta={{ label: "Tanya lewat WhatsApp", to: { kind: "whatsapp" } }} c={c} variant="ghost" /></p></div>
            <div className="grid gap-3">{(p.items || []).map((f: any, i: number) => (
              <details key={i} open={!!c.edit || i === 0} className="group rounded-2xl border border-[var(--s-line)] bg-[var(--s-surface)] px-6 py-1 transition-shadow open:shadow-[0_18px_40px_-30px_rgba(0,0,0,.5)]">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[1.0625rem] font-semibold"><Ed c={c} b={b} k={`items.${i}.q`} ph="Pertanyaan" /><span className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--s-soft)] transition-transform group-open:rotate-180"><ChevronDown size={16} /></span></summary>
                <Ed c={c} b={b} k={`items.${i}.a`} as="p" multiline className="block pb-5 leading-relaxed text-[var(--s-muted)]" ph="Jawaban" />
              </details>
            ))}</div>
          </div>
        </Wrap>
      );
    case "virtual":
      return (
        <Wrap id={b.id} tone="soft">
          <div className="mb-10"><Head b={b} c={c} serif={serif} textKey="text" ph="Rumah makan virtual" /></div>
          <Suspense fallback={<div className="grid aspect-[16/9] place-items-center rounded-[28px] bg-[var(--s-surface)] text-[var(--s-muted)]">Memuat ruang 3D…</div>}>
            <Virtual3D view={c.view} live={!c.edit} />
          </Suspense>
        </Wrap>
      );
    case "text":
      return (
        <Wrap id={b.id}>
          <div className="max-w-3xl">
            <Head b={b} c={c} serif={serif} textKey="text" />
            {p.button?.label && <div className="mt-8"><CtaButton cta={p.button} c={c} /></div>}
          </div>
        </Wrap>
      );
  }
  void page;
  return null;
}

const EmptyNote = ({ c, children }: { c: LinkCtx; children: ReactNode }) => (c.edit ? <p className="rounded-2xl border border-dashed border-[var(--s-brass)]/60 p-8 text-center text-[var(--s-muted)]">{children}</p> : null);

function MenuRow({ m }: { m: PublicMenu }) {
  const out = m.portions <= 0;
  return (
    <li className={cx("group flex gap-4", out && "opacity-60")}>
      <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-2xl bg-[var(--s-soft)]"><FoodArt art={m.art} photo={m.photo} size={56} className={cx("transition-transform duration-500 group-hover:scale-110", out && "grayscale")} /></span>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2"><span className={cx("min-w-0 font-semibold", out && "line-through")}>{m.name}</span>{m.featured && <Star size={12} className="shrink-0 fill-[var(--s-brass)] text-[var(--s-brass)]" aria-label="Andalan" />}<span className="mb-1 flex-1 self-end border-b border-dotted border-[var(--s-muted)]/40" /><span className="shrink-0 font-semibold text-[var(--s-accent)] num">{out ? "Habis" : money(m.price)}</span></div>
        <p className="mt-1 text-[0.875rem] leading-snug text-[var(--s-muted)]">{m.desc}</p>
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

const Virtual3D = lazy(() => import("./Virtual3D"));

export type FacItem = { t: string; icon?: string };
export const facItem = (x: any): FacItem => (typeof x === "string" ? { t: x } : { t: x?.t || "", icon: x?.icon });
/** Ikon fasilitas yang bisa dipilih pemilik. */
export const FAC_ICONS: Record<string, { label: string; icon: typeof Check }> = {
  toilet: { label: "Toilet", icon: Droplets }, parkir: { label: "Parkir mobil", icon: Car }, motor: { label: "Parkir motor", icon: Bike }, ac: { label: "Ber-AC", icon: Wind },
  wifi: { label: "Wi-Fi", icon: Wifi }, anak: { label: "Ramah anak", icon: Baby }, mushola: { label: "Mushola", icon: Moon }, lift: { label: "Lift", icon: ArrowUpDown },
  keluarga: { label: "Ruang keluarga", icon: Users }, sofa: { label: "Lounge", icon: Sofa }, kopi: { label: "Kopi", icon: Coffee }, musik: { label: "Musik", icon: Music },
  rokok: { label: "Area merokok", icon: Cigarette }, kartu: { label: "Kartu & QRIS", icon: CreditCard }, hewan: { label: "Ramah hewan", icon: PawPrint }, difabel: { label: "Akses difabel", icon: Accessibility },
  tv: { label: "TV & nobar", icon: Tv }, privat: { label: "Ruang privat", icon: DoorOpen }, colokan: { label: "Colokan", icon: Plug }, catering: { label: "Katering", icon: Utensils },
  ultah: { label: "Pesta ulang tahun", icon: Cake }, hadiah: { label: "Voucher", icon: Gift }, taman: { label: "Taman", icon: TreePine }, akuarium: { label: "Akuarium", icon: Fish },
  halal: { label: "Halal", icon: ShieldCheck }, lain: { label: "Centang", icon: Check },
};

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

/* ===== Halaman lengkap: navigasi, blok, kaki ===== */
export function SiteLogo({ view, size = 40 }: { view: PublicView; size?: number }) {
  if (view.site.logo) return <img src={view.site.logo} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover ring-2 ring-[var(--s-brass)]/40 ring-offset-2 ring-offset-[var(--s-bg)]" style={{ width: size, height: size }} />;
  return <span className="grid shrink-0 place-items-center rounded-full bg-[var(--s-accent)] [background-image:var(--s-grad)] font-display font-semibold text-[var(--s-accentInk)] ring-2 ring-[var(--s-brass)]/40 ring-offset-2 ring-offset-[var(--s-bg)]" style={{ width: size, height: size, fontSize: size * 0.46 }}>{(view.settings.name || "?").trim().charAt(0).toUpperCase()}</span>;
}

export function SitePageView({ view, page, c, mobileNav, setMobileNav, wrap, wrapHeader }: { view: PublicView; page: SitePage; c: LinkCtx; mobileNav: boolean; setMobileNav: (v: boolean) => void; wrap?: (b: Block, node: ReactNode) => ReactNode; wrapHeader?: (node: ReactNode) => ReactNode }) {
  const t = THEMES[view.site.theme] ? view.site.theme : "maison";
  const serif = THEMES[t].serif;
  const nav = view.site.pages.filter((p) => p.inNav);
  const link = (p: SitePage) => {
    const href = `${c.base}${p.slug ? "/" + p.slug : ""}`;
    const cls = cx("relative text-[0.9375rem] font-medium transition-colors hover:text-[var(--s-accent)]", p.id === page.id && "text-[var(--s-accent)] after:absolute after:-bottom-2 after:left-1/2 after:size-1.5 after:-translate-x-1/2 after:rotate-45 after:bg-[var(--s-brass)]");
    return c.onNav ? <button key={p.id} type="button" className={cls} onClick={() => { c.onNav!(p.id); setMobileNav(false); }}>{p.title}</button> : <a key={p.id} href={href} className={cls}>{p.title}</a>;
  };
  const contacts: ContactItem[] = view.site.pages.flatMap((p) => p.blocks).find((b) => b.type === "location" && !b.hidden)?.props.items || [];
  return (
    <div style={{ ...themeStyle(t), ...fontStyle(view.site) }} className="site-root @container min-h-full bg-[var(--s-bg)] font-sans text-[var(--s-ink)]">
      {(wrapHeader || ((n: ReactNode) => n))(<header className="sticky top-0 z-20 border-b border-[var(--s-line)] bg-[var(--s-bg)]/90 backdrop-blur-lg">
        <div className="mx-auto grid h-[72px] max-w-6xl grid-cols-[1fr_auto] items-center gap-6 px-5 @3xl:grid-cols-[1fr_auto_1fr] @3xl:px-8">
          <span className="flex min-w-0 items-center gap-3"><SiteLogo view={view} /><span className={cx("truncate text-[1.2rem]", serif ? "font-display font-semibold" : "font-semibold")}>{view.settings.name}</span></span>
          <nav aria-label="Menu website" className="hidden items-center gap-8 @3xl:flex">{nav.map(link)}</nav>
          <span className="flex items-center justify-end gap-2"><span className="hidden @lg:block"><CtaButton cta={view.site.navCta} c={c} className="h-10 px-5 text-[0.875rem]" /></span>
            <SiteAccount wsId={view.id} restoName={view.settings.name} preview={!!c.edit} />
            <button type="button" className="grid size-10 place-items-center rounded-full border border-[var(--s-line)] @3xl:hidden" aria-label="Buka menu halaman" aria-expanded={mobileNav} onClick={() => setMobileNav(!mobileNav)}><span className="grid gap-1.5"><span className="h-0.5 w-4 bg-current" /><span className="h-0.5 w-4 bg-current" /></span></button></span>
        </div>
        {mobileNav && <nav className="grid gap-4 border-t border-[var(--s-line)] px-5 py-5 @3xl:hidden">{nav.map(link)}<CtaButton cta={view.site.navCta} c={c} className="w-full" /></nav>}
      </header>)}
      <main>{page.blocks.filter((b) => !b.hidden).map((b) => { const n = <BlockView key={b.id} b={b} c={c} theme={t} page={page} />; return wrap ? wrap(b, n) : n; })}</main>
      <footer className="bg-[var(--s-ink)] px-5 pt-16 pb-10 text-[var(--s-bg)] @3xl:px-8">
        <div className="mx-auto grid max-w-6xl gap-10 text-[0.9rem] @3xl:grid-cols-[1.4fr_1fr_1fr]">
          <div><p className={cx("flex items-center gap-3 text-[1.5rem]", serif ? "font-display" : "font-semibold")}><SiteLogo view={view} size={44} />{view.settings.name}</p><p className="mt-2 max-w-sm opacity-70">{view.settings.tagline}</p>
            {!!contacts.length && <div className="mt-6 flex flex-wrap gap-2">{contacts.map((it, i) => <Go key={i} to={contactTarget(it)} c={c} label={PLATFORMS[it.platform]?.label} className="grid size-10 place-items-center rounded-full border border-current/20 opacity-80 transition hover:border-[var(--s-brass)] hover:text-[var(--s-brass)] hover:opacity-100"><PlatformIcon p={it.platform} size={17} /></Go>)}</div>}
          </div>
          <div className="opacity-75"><p className="mb-3 text-[0.6875rem] font-semibold tracking-[0.18em] uppercase opacity-70">Kunjungi</p><p>{view.settings.address}, {view.settings.city}</p><p className="mt-1">{view.settings.phone}</p><p className="mt-1">{todayHours(view.settings)}</p></div>
          <div><p className="mb-3 text-[0.6875rem] font-semibold tracking-[0.18em] uppercase opacity-50">Halaman</p><div className="flex flex-col items-start gap-2 opacity-80">{nav.map(link)}</div></div>
        </div>
        <p className="mx-auto mt-12 max-w-6xl border-t border-current/15 pt-6 text-[0.75rem] opacity-60">© {new Date().getFullYear()} {view.settings.name} · Website dibuat dengan <a href="/" className="underline underline-offset-2">MaisonGrid</a></p>
      </footer>
    </div>
  );
}
