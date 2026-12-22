import { create } from "zustand";
import { cx } from "../lib/format";

/*
  Bahasa tampilan ID/EN.
  Teks aplikasi ditulis dalam bahasa Indonesia. Saat EN aktif, penerjemah memantau DOM dan menukar setiap teks
  (termasuk placeholder, title, aria-label) dengan padanannya dari kamus `i18n-en.json`. Teks berpola seperti
  "{0} menit lalu" dicocokkan sebagai templat. Konten website restoran (.site-root) dan isian pengguna tidak disentuh.
  Kamus dimuat terpisah (lazy) sehingga pengguna bahasa Indonesia tidak mengunduhnya.
*/
export type Lang = "id" | "en";
const KEY = "mg:lang";

const initial = (): Lang => {
  try { return localStorage.getItem(KEY) === "en" ? "en" : "id"; } catch { return "id"; }
};

export const useLang = create<{ lang: Lang; set: (l: Lang) => void }>((set) => ({
  lang: initial(),
  set: (lang) => {
    set({ lang });
    try { localStorage.setItem(KEY, lang); } catch {}
    void apply(lang);
  },
}));

/* ---------- kamus ---------- */
type Tpl = { re: RegExp; out: string; order: number[]; lit: string; all: number };
let dict: Record<string, string> | null = null;
let tpls: Tpl[] = [];
const cache = new Map<string, string | null>();
const norm = (s: string) => s.replace(/\s+/g, " ").trim();
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

async function loadDict() {
  if (dict) return;
  const mod = await import("../i18n-en.json");
  dict = (mod.default || mod) as Record<string, string>;
  tpls = [];
  for (const [k, v] of Object.entries(dict)) {
    if (!/\{\d+\}/.test(k)) continue;
    const parts = k.split(/\{(\d+)\}/);
    const order: number[] = [];
    let src = "^";
    parts.forEach((p, i) => { if (i % 2) { order.push(+p); src += "(.+?)"; } else src += esc(p); });
    const lits = parts.filter((_, i) => i % 2 === 0).sort((a, b) => b.length - a.length);
    if (!lits[0] || lits[0].trim().length < 2) continue; // templat tanpa teks tetap (mis. "{0}{1}") tidak berguna
    tpls.push({ re: new RegExp(src + "$", "s"), out: v, order, lit: lits[0], all: lits.join("").length });
  }
  // templat dengan teks tetap terpanjang dicoba lebih dulu (lebih spesifik)
  tpls.sort((a, b) => b.lit.length - a.lit.length || b.all - a.all);
}

const DAYS: Record<string, string> = { Senin: "Monday", Selasa: "Tuesday", Rabu: "Wednesday", Kamis: "Thursday", Jumat: "Friday", Sabtu: "Saturday", Minggu: "Sunday" };
const MONTHS: Record<string, string> = { Januari: "January", Februari: "February", Maret: "March", April: "April", Mei: "May", Juni: "June", Juli: "July", Agustus: "August", September: "September", Oktober: "October", November: "November", Desember: "December", Agu: "Aug", Okt: "Oct", Des: "Dec" };
const WORDS = new RegExp(`\\b(${[...Object.keys(DAYS), ...Object.keys(MONTHS)].join("|")})\\b`, "g");

/** Terjemahkan satu teks utuh (tanpa spasi di tepi). null bila tidak dikenal. */
/** "1 portions" → "1 portion": templat Inggris ditulis jamak, angka 1 dibuat tunggal. */
const PLURAL = /(^|[^\d.,])1 (portions|items|orders|tables|guests|people|minutes|hours|days|packs|bills|menus|dishes|seats|units|times|floors|staff members|notifications|bookings)\b/g;
const IRREG: Record<string, string> = { people: "person", dishes: "dish" };
const singular = (s: string) => s.replace(PLURAL, (_, pre, w) => `${pre}1 ${IRREG[w] || w.replace(/s$/, "")}`);

function trCore(core: string, depth = 0): string | null {
  if (!dict) return null;
  const hit = cache.get(core);
  if (hit !== undefined) return hit;
  let out: string | null = dict[core] ?? null;
  if (out == null && depth < 2) {
    for (const t of tpls) {
      if (!core.includes(t.lit)) continue;
      const m = t.re.exec(core);
      if (!m) continue;
      const vals: Record<number, string> = {};
      t.order.forEach((n, i) => { const v = m[i + 1]; vals[n] = trCore(v.trim(), depth + 1) ?? v; });
      out = singular(t.out.replace(/\{(\d+)\}/g, (_, n) => vals[+n] ?? ""));
      break;
    }
  }
  if (out == null && WORDS.test(core)) { WORDS.lastIndex = 0; out = core.replace(WORDS, (w) => DAYS[w] || MONTHS[w] || w); }
  WORDS.lastIndex = 0;
  if (cache.size > 20000) cache.clear();
  cache.set(core, out);
  return out;
}

export function tr(s: string): string {
  if (!/[A-Za-zÀ-ÿ]/.test(s)) return s;
  const core = norm(s);
  const out = trCore(core);
  if (out == null || out === core) return s;
  const lead = s.match(/^\s*/)![0], trail = s.match(/\s*$/)![0];
  return lead + out + trail;
}

/* ---------- penerapan ke DOM ---------- */
type Rec = { src: string; out: string };
const textRec = new WeakMap<Text, Rec>();
const attrRec = new WeakMap<Element, Record<string, Rec>>();
const ATTRS = ["placeholder", "title", "aria-label", "alt"] as const;
let current: Lang = "id";
let obs: MutationObserver | null = null;

const skipEl = (el: Element | null): boolean => {
  for (let e = el; e; e = e.parentElement) {
    const tag = e.tagName;
    if (tag === "SCRIPT" || tag === "STYLE" || tag === "TEXTAREA" || tag === "CODE" || tag === "NOSCRIPT") return true;
    if (e.classList.contains("site-root") || e.hasAttribute("data-no-i18n") || e.getAttribute("translate") === "no" || (e as HTMLElement).isContentEditable) return true;
  }
  return false;
};

function doText(n: Text) {
  const cur = n.data;
  const rec = textRec.get(n);
  if (current === "id") { if (rec && cur === rec.out) n.data = rec.src; return; }
  if (rec && cur === rec.out) return;
  if (!/[A-Za-zÀ-ÿ]/.test(cur)) return;
  const p = n.parentElement;
  if (!p || skipEl(p)) return;
  const override = p.getAttribute("data-en");
  const out = override != null && p.childNodes.length === 1 ? override : tr(cur);
  if (out !== cur) { textRec.set(n, { src: cur, out }); n.data = out; }
}

function doAttrs(el: Element) {
  let recs = attrRec.get(el);
  for (const a of ATTRS) {
    const cur = el.getAttribute(a);
    if (cur == null) continue;
    const rec = recs?.[a];
    if (current === "id") { if (rec && cur === rec.out) el.setAttribute(a, rec.src); continue; }
    if (rec && cur === rec.out) continue;
    const out = tr(cur);
    if (out !== cur) { if (!recs) attrRec.set(el, (recs = {})); recs[a] = { src: cur, out }; el.setAttribute(a, out); }
  }
}

function walk(root: Node) {
  if (root.nodeType === 3) { doText(root as Text); return; }
  if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
  if (root.nodeType === 1 && skipEl(root as Element)) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.nodeType === 1 && skipEl(n as Element) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  if (root.nodeType === 1) doAttrs(root as Element);
  for (let n = w.nextNode(); n; n = w.nextNode()) n.nodeType === 3 ? doText(n as Text) : doAttrs(n as Element);
}

async function apply(lang: Lang) {
  current = lang;
  document.documentElement.lang = lang;
  if (lang === "en") {
    await loadDict();
    if (current !== "en") return;
    walk(document.documentElement);
    if (!obs) {
      obs = new MutationObserver((list) => {
        for (const m of list) {
          if (m.type === "characterData") doText(m.target as Text);
          else if (m.type === "attributes") doAttrs(m.target as Element);
          else m.addedNodes.forEach((n) => walk(n));
        }
      });
      obs.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRS] });
    }
  } else {
    obs?.disconnect(); obs = null;
    walk(document.documentElement); // kembalikan teks asli
  }
}

/** Panggil sekali saat aplikasi mulai. */
export function startLang() { if (initial() === "en") void apply("en"); }

/** Tombol ID/EN untuk navbar. */
export function LangToggle({ className }: { className?: string }) {
  const { lang, set } = useLang();
  return (
    <div role="group" aria-label="Bahasa / Language" translate="no" data-no-i18n
      className={cx("relative inline-grid h-9 shrink-0 grid-cols-2 items-center rounded-full bg-[#f4e6d6]/70 p-0.5 text-[0.72rem] font-bold tracking-[0.06em]", className)}>
      <span aria-hidden className={cx("absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-full bg-forest shadow-[0_4px_10px_-4px_rgba(122,31,58,.7)] transition-transform duration-300 ease-[var(--ease-soft)]", lang === "en" && "translate-x-full")} />
      {(["id", "en"] as const).map((l) => (
        <button key={l} type="button" onClick={() => set(l)} aria-pressed={lang === l}
          title={l === "id" ? "Bahasa Indonesia" : "English"} aria-label={l === "id" ? "Bahasa Indonesia" : "English"}
          className={cx("relative z-10 grid h-8 w-9 place-items-center rounded-full uppercase transition-colors", lang === l ? "text-[#fff7ec]" : "text-ink-2 hover:text-ink")}>
          {l}
        </button>
      ))}
    </div>
  );
}
