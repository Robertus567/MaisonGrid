import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft, ArrowDown, ArrowUp, Eye, EyeOff, Trash2, Plus, Laptop, Tablet, Smartphone, Undo2, ExternalLink, ChevronLeft,
  Megaphone, PanelTop, Star, BookOpen, Feather, Clock, MapPin, ListChecks, Images, Quote, MousePointerClick, HelpCircle, Type, Wand2, Check, AlertTriangle, GripVertical, MousePointer2,
  Box, Navigation as NavIcon, Upload, Info, Lock, CloudCheck, Loader2, Redo2, Files, Globe, Layers, PenLine, Palette, Copy, X,
} from "lucide-react";
import { useMedia } from "../app/useNow";
import type { Block, BlockType, ContactItem, ContactPlatform, Cta, LinkTarget, MenuItem, Site, SitePage, SiteTheme } from "../domain/types";
import { publicView } from "../domain/public";
import type { SiteCopyInput, SiteCopyOutput } from "../domain/ai-shared";
import { useWs, act } from "../store/ws";
import { toast } from "../store/toast";
import { askAi, AI_SOURCE_LABEL } from "../lib/ai";
import { siteUrl } from "../lib/links";
import { cx, slugify, uid } from "../lib/format";
import { Badge, Button, Field, Input, Modal, Segmented, Select, Stepper, Switch, Textarea } from "../ui/kit";
import { ART_OPTIONS } from "../ui/FoodArt";
import { LogoMark } from "../ui/Logo";
import { SitePageView, THEMES, FONTS, FAC_ICONS, facItem, resolve, PLATFORMS, PlatformIcon, defaultContacts, SiteLogo, type FacItem } from "./blocks";
import type { SiteFont } from "../domain/types";

/* ===== Katalog widget rumah makan ===== */
type Meta = { label: string; desc: string; icon: typeof Star; make: () => Record<string, any> };
export const BLOCKS: Record<BlockType, Meta> = {
  hero: { label: "Sambutan utama", desc: "Judul besar, kalimat pembuka, dan dua tombol.", icon: PanelTop, make: () => ({ eyebrow: "Selamat datang", title: "Judul utama halaman", text: "Ceritakan dalam satu atau dua kalimat apa yang membuat rumah makan Anda istimewa.", primary: { label: "Lihat menu", to: { kind: "order" } }, secondary: { label: "", to: { kind: "none" } }, art: "rice-plate" }) },
  announce: { label: "Pengumuman", desc: "Kabar singkat di paling atas dengan tombol opsional. Kosongkan teks untuk menyembunyikan.", icon: Megaphone, make: () => ({ text: "Tulis kabar singkat, misalnya jam buka saat libur.", cta: { label: "", to: { kind: "none" } } }) },
  signature: { label: "Menu andalan", desc: "Hidangan unggulan: otomatis dari menu bertanda andalan, atau pilih sendiri.", icon: Star, make: () => ({ eyebrow: "Paling sering dipesan", title: "Hidangan andalan", mode: "auto", ids: [], count: 3, cta: { label: "Semua menu", to: { kind: "none" } } }) },
  menu: { label: "Daftar menu lengkap", desc: "Semua menu aktif per kategori (otomatis), atau hanya menu yang dipilih.", icon: BookOpen, make: () => ({ eyebrow: "", title: "", mode: "auto", ids: [], showSoldOut: true, showOrderBar: true }) },
  about: { label: "Cerita usaha", desc: "Kisah singkat dan tiga angka penting.", icon: Feather, make: () => ({ eyebrow: "Cerita kami", title: "Tentang kami", text: "Tuliskan asal-usul rumah makan, resep keluarga, atau cara Anda memasak.", stat1: "", stat1Label: "", stat2: "", stat2Label: "", stat3: "", stat3Label: "" }) },
  hours: { label: "Jam buka", desc: "Otomatis dari Pengaturan (hari ini ditandai), atau jadwal khusus.", icon: Clock, make: () => ({ eyebrow: "Datang kapan saja", title: "Jam buka", mode: "auto", rows: [], note: "" }) },
  location: { label: "Lokasi & kontak", desc: "Kartu alamat dengan petunjuk arah, plus WhatsApp dan media sosial.", icon: MapPin, make: () => ({ eyebrow: "Mampir ke rumah", title: "Lokasi dan kontak", note: "", items: defaultContacts() }) },
  facilities: { label: "Fasilitas", desc: "Daftar fasilitas, masing-masing dengan ikon pilihan Anda.", icon: ListChecks, make: () => ({ title: "Fasilitas", items: [{ t: "Toilet pria & wanita", icon: "toilet" }, { t: "Parkir", icon: "parkir" }, { t: "Ruang ber-AC", icon: "ac" }] }) },
  virtual: { label: "Rumah makan virtual 3D", desc: "Ruang makan 3D langsung: meja kosong/terisi ikut kasir & pelayan. Tamu bisa jalan-jalan di dalamnya.", icon: Box, make: () => ({ eyebrow: "Intip dari rumah", title: "Jalan-jalan di rumah makan kami", text: "Lihat meja yang masih kosong sekarang juga, lalu berjalan-jalan seperti sedang berkunjung." }) },
  gallery: { label: "Galeri", desc: "Kisi foto hidangan dari menu Anda.", icon: Images, make: () => ({ title: "Galeri" }) },
  reviews: { label: "Ulasan tamu", desc: "Kutipan pelanggan dengan bintang.", icon: Quote, make: () => ({ eyebrow: "Ulasan", title: "Kata tamu kami", items: [
    { name: "Jessica, pelanggan setia", rating: 5, text: "Masakannya rumahan sekali, porsinya pas dan harganya jelas." },
    { name: "Pak Hendra", rating: 5, text: "Pesan dari meja cepat, makanan datang masih panas." },
    { name: "Keluarga Wibowo", rating: 4, text: "Tempatnya bersih dan nyaman untuk makan bersama anak-anak." },
  ] }) },
  cta: { label: "Ajakan bertindak", desc: "Pita berwarna dengan satu tombol penting.", icon: MousePointerClick, make: () => ({ title: "Mau pesan tempat?", text: "Hubungi kami sehari sebelumnya.", button: { label: "Hubungi via WhatsApp", to: { kind: "whatsapp" } } }) },
  faq: { label: "Tanya jawab", desc: "Pertanyaan yang sering diajukan tamu.", icon: HelpCircle, make: () => ({ eyebrow: "Tanya jawab", title: "Pertanyaan umum", items: [
    { q: "Apakah bisa pesan untuk dibawa pulang?", a: "Bisa. Pesan lewat halaman pesan online atau WhatsApp, lalu ambil di kasir." },
    { q: "Metode pembayaran apa saja yang diterima?", a: "Tunai, QRIS, kartu debit, dan transfer bank." },
    { q: "Apakah bisa reservasi untuk rombongan?", a: "Bisa, kabari kami minimal sehari sebelumnya lewat WhatsApp." },
  ] }) },
  text: { label: "Teks bebas", desc: "Judul, paragraf, dan tombol opsional.", icon: Type, make: () => ({ eyebrow: "", title: "Judul bagian", text: "Isi paragraf.", button: { label: "", to: { kind: "none" } } }) },
};

type FieldDef = { k: string; label: string; kind: "text" | "area" | "cta" | "count" | "switch" | "art" | "strings" | "facilities" | "reviews" | "faq" | "menupick" | "hours" | "contacts"; hint?: string; req?: boolean };
const FIELDS: Record<BlockType, FieldDef[]> = {
  announce: [{ k: "text", label: "Isi pengumuman", kind: "text", hint: "Kosongkan untuk menyembunyikan pengumuman dari website." }, { k: "cta", label: "Tombol di pengumuman (opsional)", kind: "cta" }],
  hero: [{ k: "eyebrow", label: "Teks kecil di atas judul", kind: "text" }, { k: "title", label: "Judul", kind: "area", req: true }, { k: "text", label: "Kalimat pembuka", kind: "area" }, { k: "primary", label: "Tombol utama", kind: "cta" }, { k: "secondary", label: "Tombol kedua", kind: "cta" }, { k: "art", label: "Gambar hidangan", kind: "art" }],
  signature: [{ k: "eyebrow", label: "Teks kecil", kind: "text" }, { k: "title", label: "Judul", kind: "text", req: true }, { k: "mode", label: "Hidangan yang tampil", kind: "menupick" }, { k: "cta", label: "Tombol", kind: "cta" }],
  menu: [{ k: "eyebrow", label: "Teks kecil (opsional)", kind: "text" }, { k: "title", label: "Judul (opsional)", kind: "text" }, { k: "mode", label: "Menu yang tampil", kind: "menupick" }, { k: "showSoldOut", label: "Tampilkan menu yang habis", kind: "switch", hint: "Dicoret dengan tulisan Habis, supaya tamu tahu menu itu ada." }, { k: "showOrderBar", label: "Tampilkan ajakan pesan dari meja", kind: "switch" }],
  about: [{ k: "eyebrow", label: "Teks kecil", kind: "text" }, { k: "title", label: "Judul", kind: "text", req: true }, { k: "text", label: "Cerita", kind: "area" }, { k: "stat1", label: "Angka 1", kind: "text" }, { k: "stat1Label", label: "Keterangan angka 1", kind: "text" }, { k: "stat2", label: "Angka 2", kind: "text" }, { k: "stat2Label", label: "Keterangan angka 2", kind: "text" }, { k: "stat3", label: "Angka 3", kind: "text" }, { k: "stat3Label", label: "Keterangan angka 3", kind: "text" }],
  hours: [{ k: "eyebrow", label: "Teks kecil", kind: "text" }, { k: "title", label: "Judul", kind: "text" }, { k: "mode", label: "Jadwal", kind: "hours" }, { k: "note", label: "Catatan", kind: "area" }],
  location: [{ k: "eyebrow", label: "Teks kecil", kind: "text" }, { k: "title", label: "Judul", kind: "text" }, { k: "note", label: "Petunjuk arah", kind: "area" }, { k: "items", label: "Kartu kontak", kind: "contacts", hint: "Kartu Lokasi menjadi kartu alamat besar; isinya bisa diganti dengan patokan." }],
  facilities: [{ k: "eyebrow", label: "Teks kecil", kind: "text" }, { k: "title", label: "Judul", kind: "text" }, { k: "items", label: "Fasilitas", kind: "facilities" }],
  virtual: [{ k: "eyebrow", label: "Teks kecil", kind: "text" }, { k: "title", label: "Judul", kind: "text" }, { k: "text", label: "Keterangan", kind: "area", hint: "Meja, lantai, dan jumlah tamu diambil langsung dari Meja & antar dan Kasir. Nama tamu tidak pernah ditampilkan." }],
  gallery: [{ k: "eyebrow", label: "Teks kecil", kind: "text" }, { k: "title", label: "Judul", kind: "text", hint: "Gambar diambil dari foto menu." }],
  reviews: [{ k: "eyebrow", label: "Teks kecil", kind: "text" }, { k: "title", label: "Judul", kind: "text" }, { k: "items", label: "Ulasan", kind: "reviews" }],
  cta: [{ k: "title", label: "Judul", kind: "text", req: true }, { k: "text", label: "Keterangan", kind: "area" }, { k: "button", label: "Tombol", kind: "cta" }],
  faq: [{ k: "eyebrow", label: "Teks kecil", kind: "text" }, { k: "title", label: "Judul", kind: "text" }, { k: "items", label: "Pertanyaan", kind: "faq" }],
  text: [{ k: "eyebrow", label: "Teks kecil", kind: "text" }, { k: "title", label: "Judul", kind: "text" }, { k: "text", label: "Paragraf", kind: "area" }, { k: "button", label: "Tombol", kind: "cta" }],
};

/* ===== Pemeriksaan sebelum simpan ===== */
type Problem = { pageId: string; blockId?: string; msg: string };
function ctaProblem(c: Cta | undefined, site: Site): string | null {
  if (!c || !c.label?.trim() || c.to.kind === "none") return null;
  if (c.to.kind === "url" && !/^https?:\/\/\S+\.\S+/.test(c.to.url || "")) return `Tombol "${c.label}": alamat web harus diawali https://`;
  if ((c.to.kind === "page" || c.to.kind === "section") && !site.pages.some((p) => p.id === (c.to as any).pageId)) return `Tombol "${c.label}" menuju halaman yang sudah dihapus.`;
  if (c.to.kind === "section") { const pg = site.pages.find((p) => p.id === (c.to as any).pageId); if (pg && !pg.blocks.some((b) => b.id === (c.to as any).blockId)) return `Tombol "${c.label}" menuju bagian yang sudah dihapus.`; }
  return null;
}
export function problemsOf(site: Site): Problem[] {
  const out: Problem[] = [];
  const slugs = new Set<string>();
  for (const p of site.pages) {
    if (!p.title.trim()) out.push({ pageId: p.id, msg: "Ada halaman tanpa nama." });
    if (slugs.has(p.slug)) out.push({ pageId: p.id, msg: `Alamat halaman "${p.title}" sama dengan halaman lain.` });
    slugs.add(p.slug);
    for (const b of p.blocks) {
      for (const f of FIELDS[b.type]) {
        if (f.req && !String(b.props[f.k] ?? "").trim()) out.push({ pageId: p.id, blockId: b.id, msg: `${BLOCKS[b.type].label}: ${f.label.toLowerCase()} wajib diisi.` });
        if (f.kind === "cta") { const m = ctaProblem(b.props[f.k], site); if (m) out.push({ pageId: p.id, blockId: b.id, msg: m }); }
        if (f.kind === "menupick" && b.props.mode === "manual" && !(b.props.ids || []).length) out.push({ pageId: p.id, blockId: b.id, msg: `${BLOCKS[b.type].label}: pilih minimal satu hidangan, atau ubah ke Otomatis.` });
        if (f.kind === "hours" && b.props.mode === "manual") for (const r of b.props.rows || []) { if (!String(r.day || "").trim()) out.push({ pageId: p.id, blockId: b.id, msg: "Jam buka: nama hari/keterangan wajib diisi." }); else if (!r.closed && !(r.open < r.close)) out.push({ pageId: p.id, blockId: b.id, msg: `Jam buka ${r.day}: jam tutup harus setelah jam buka.` }); }
        if (f.kind === "contacts") (b.props.items || []).forEach((it: ContactItem) => { const m = ctaProblem({ label: PLATFORMS[it.platform]?.label || "Kontak", to: it.to }, site); if (m) out.push({ pageId: p.id, blockId: b.id, msg: `Kartu ${m}` }); if (!PLATFORMS[it.platform]?.auto && it.to.kind === "none") out.push({ pageId: p.id, blockId: b.id, msg: `Kartu ${PLATFORMS[it.platform]?.label}: pilih tujuan tautan.` }); });
      }
    }
  }
  const n = ctaProblem(site.navCta, site); if (n) out.push({ pageId: site.pages[0]?.id, msg: `Tombol navigasi: ${n}` });
  return out;
}

const DEVICES = { laptop: { w: 1240, label: "Laptop", icon: Laptop }, tablet: { w: 820, label: "Tablet", icon: Tablet }, hp: { w: 390, label: "HP", icon: Smartphone } } as const;
type Device = keyof typeof DEVICES;

export default function SiteEditor() {
  const ws = useWs((s) => s.ws)!;
  const nav = useNavigate();
  const [draft, setDraft] = useState<Site>(() => structuredClone(ws.siteDraft ?? ws.site));
  const [hist, setHist] = useState<Site[]>([]);
  const [pageId, setPageId] = useState(draft.pages[0].id);
  const [sel, setSel] = useState<string | null>(null);
  const [tab, setTab] = useState<"bagian" | "halaman" | "tema">("bagian");
  const [device, setDevice] = useState<Device>(() => (innerWidth < 900 ? "hp" : "laptop"));
  const narrow = useMedia("(max-width: 1023px)");
  // editor HP: satu kanvas penuh + lembar bawah (Widget, Susunan, Ubah isi, Tema, Halaman), tanpa tab Edit/Lihat terpisah
  const [sheet, setSheet] = useState<null | "widget" | "susunan" | "isi" | "tema" | "halaman">(null);
  const [fut, setFut] = useState<Site[]>([]);
  const [palette, setPalette] = useState(false);
  const [mnav, setMnav] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const frame = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [boxW, setBoxW] = useState(1000);
  const [boxH, setBoxH] = useState(700);

  // draf: semua perubahan disimpan otomatis sebagai draf; tamu baru melihatnya setelah Terbitkan
  const norm = (x: Site) => JSON.stringify({ ...x, published: undefined, publishedAt: undefined });
  const base = ws.siteDraft ?? ws.site;
  const dirty = norm(draft) !== norm(base);
  const pending = dirty || (!!ws.siteDraft && norm(ws.siteDraft) !== norm(ws.site));
  const isLive = ws.site.published;
  const statusText = dirty ? "Menyimpan draf…" : pending ? (isLive ? "Draf tersimpan · belum tayang" : "Draf tersimpan") : isLive ? "Semua perubahan sudah tayang" : "Draf tersimpan · website belum terbit";
  const problems = useMemo(() => problemsOf(draft), [draft]);
  const page = draft.pages.find((p) => p.id === pageId) || draft.pages[0];
  const block = page.blocks.find((b) => b.id === sel) || null;
  const view = useMemo(() => ({ ...publicView(ws), site: draft }), [ws, draft]);

  // simpan otomatis sebagai draf; tamu baru melihat perubahan setelah Terbitkan
  const [auto, setAuto] = useState<"idle" | "wait" | "saved">("idle");
  useEffect(() => {
    if (!dirty) return;
    if (problems.length) { setAuto("idle"); return; }
    setAuto("wait");
    const t = setTimeout(() => { const r = act({ type: "site/save", site: draft } as any); if (r.ok) setAuto("saved"); }, 900);
    return () => clearTimeout(t);
  }, [draft, dirty, problems.length]);
  useEffect(() => { const h = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); e.returnValue = ""; } }; addEventListener("beforeunload", h); return () => removeEventListener("beforeunload", h); }, [dirty]);
  useEffect(() => { document.title = `Website restoran · ${ws.settings.name}`; }, [ws.settings.name]);
  useEffect(() => {
    if (!box.current) return;
    const ro = new ResizeObserver(([e]) => { setBoxW(e.contentRect.width); setBoxH(e.contentRect.height); });
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !(e.target as HTMLElement).closest("input,textarea")) { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y" && !(e.target as HTMLElement).closest("input,textarea")) { e.preventDefault(); redo(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); save(); }
    };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  });

  /* --- perubahan --- */
  const commit = (fn: (s: Site) => void) => {
    setHist((h) => [...h.slice(-39), draft]); setFut([]);
    const next = structuredClone(draft); fn(next); setDraft(next);
  };
  const undo = () => { if (!hist.length) return; setFut((f) => [draft, ...f].slice(0, 40)); setDraft(hist[hist.length - 1]); setHist((h) => h.slice(0, -1)); };
  const redo = () => { if (!fut.length) return; setHist((h) => [...h.slice(-39), draft]); setDraft(fut[0]); setFut((f) => f.slice(1)); };
  const pg = (s: Site) => s.pages.find((p) => p.id === page.id)!;
  const setProp = (k: string | Record<string, any>, v?: any) => commit((s) => { const b = pg(s).blocks.find((x) => x.id === sel); if (b) Object.assign(b.props, typeof k === "string" ? { [k]: v } : k); });
  /** ubah satu nilai lewat jalur, mis. "items.1.text" (dipakai edit langsung di kanvas) */
  const setAt = (bid: string, path: string, v: any) => commit((s) => {
    const b = pg(s).blocks.find((x) => x.id === bid); if (!b) return;
    const ks = path.split("."); let o: any = b.props;
    for (const k of ks.slice(0, -1)) { if (o[k] == null) o[k] = /^\d+$/.test(k) ? [] : {}; o = o[k]; }
    o[ks[ks.length - 1]] = v;
  });
  /** ketik langsung di kanvas: riwayat Urungkan dicatat sekali saat mulai mengetik, isi diperbarui tiap huruf */
  const begin = () => { setHist((h) => [...h.slice(-39), draft]); setFut([]); };
  const live = (bid: string, path: string, v: any) => setDraft((d) => {
    const next = structuredClone(d); const b = next.pages.find((x) => x.id === page.id)?.blocks.find((x) => x.id === bid); if (!b) return d;
    const ks = path.split("."); let o: any = b.props;
    for (const k of ks.slice(0, -1)) { if (o[k] == null) o[k] = /^\d+$/.test(k) ? [] : {}; o = o[k]; }
    o[ks[ks.length - 1]] = v; return next;
  });
  /** tukar posisi dua bagian (seret A ke B) */
  const swap = (a: string, b: string) => { if (a === b) return; commit((s) => { const bs = pg(s).blocks; const i = bs.findIndex((x) => x.id === a), j = bs.findIndex((x) => x.id === b); if (i < 0 || j < 0) return; [bs[i], bs[j]] = [bs[j], bs[i]]; }); toast({ tone: "info", title: "Posisi bagian ditukar", body: "Tekan Urungkan (Ctrl+Z) untuk mengembalikan." }); };
  const dragProps = (id: string) => ({
    onDragOver: (e: React.DragEvent) => { if (drag && drag !== id) { e.preventDefault(); e.dataTransfer.dropEffect = "move"; if (over !== id) setOver(id); } },
    onDragLeave: () => { if (over === id) setOver(null); },
    onDrop: (e: React.DragEvent) => { e.preventDefault(); if (drag) swap(drag, id); setDrag(null); setOver(null); },
  });
  const startDrag = (id: string) => (e: React.DragEvent) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", id); setDrag(id); };
  const endDrag = () => { setDrag(null); setOver(null); };
  const move = (id: string, d: -1 | 1) => commit((s) => { const bs = pg(s).blocks; const i = bs.findIndex((b) => b.id === id); const j = i + d; if (j < 0 || j >= bs.length) return; [bs[i], bs[j]] = [bs[j], bs[i]]; });
  const toggle = (id: string) => commit((s) => { const b = pg(s).blocks.find((x) => x.id === id)!; b.hidden = !b.hidden; });
  const remove = (id: string) => { commit((s) => { const p = pg(s); p.blocks = p.blocks.filter((b) => b.id !== id); }); if (sel === id) setSel(null); toast({ tone: "info", title: "Bagian dihapus", body: "Tekan Urungkan (Ctrl+Z) bila tidak sengaja." }); };
  const dup = (id: string) => {
    const nid = uid("b-");
    commit((s) => { const bs = pg(s).blocks; const i = bs.findIndex((x) => x.id === id); if (i >= 0) bs.splice(i + 1, 0, { ...structuredClone(bs[i]), id: nid }); });
    setSel(nid); toast({ tone: "good", title: "Bagian digandakan", body: "Salinannya ada tepat di bawah." });
    setTimeout(() => frame.current?.querySelector(`[data-bid="${nid}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
  };
  const add = (t: BlockType) => {
    const b: Block = { id: uid("b-"), type: t, props: BLOCKS[t].make() };
    commit((s) => { const bs = pg(s).blocks; const i = sel ? bs.findIndex((x) => x.id === sel) : -1; bs.splice(i >= 0 ? i + 1 : bs.length, 0, b); });
    setSel(b.id); setPalette(false); setTab("bagian"); setSheet(null);
    setTimeout(() => frame.current?.querySelector(`[data-bid="${b.id}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
  };

  const save = (): boolean => {
    if (problems.length) { toast({ tone: "bad", title: "Belum bisa disimpan", body: problems[0].msg }); jump(problems[0]); return false; }
    if (!dirty) return true;
    const r = act({ type: "site/save", site: draft } as any);
    if (r.ok) { setHist([]); toast({ tone: "good", title: "Draf tersimpan", body: "Tekan Terbitkan agar perubahan tampil di website." }); }
    return r.ok;
  };
  const publish = (on: boolean) => {
    if (on && problems.length) { toast({ tone: "bad", title: "Belum bisa diterbitkan", body: problems[0].msg }); jump(problems[0]); return; }
    const r = act((on ? { type: "site/publish", published: true, site: draft } : { type: "site/publish", published: false }) as any);
    if (!r.ok) return;
    setDraft((d) => ({ ...d, published: on }));
    toast(on ? { tone: "good", title: isLive ? "Perubahan diterbitkan" : "Website terbit", body: "Tamu sekarang melihat versi terbaru." } : { tone: "info", title: "Website disembunyikan", body: "Tamu yang membuka tautan akan melihat pesan belum terbit." });
  };
  const discard = () => {
    const r = act({ type: "site/discard" } as any);
    if (r.ok) { setDraft(structuredClone(ws.site)); setHist([]); setFut([]); setSel(null); toast({ tone: "info", title: "Draf dibuang", body: "Editor kembali ke versi yang sedang tayang." }); }
  };
  const PublishBtn = ({ size = "sm" as const }) => <Button size={size} onClick={() => publish(true)} disabled={isLive && !pending}>{!isLive ? "Terbitkan" : pending ? "Terbitkan perubahan" : "Sudah tayang"}</Button>;
  const jump = (p: Problem) => { setPageId(p.pageId); setSel(p.blockId || null); setTab("bagian"); if (narrow) setSheet(p.blockId ? "isi" : "susunan"); };
  const pick = (id: string) => { setSel(id); frame.current?.querySelector(`[data-bid="${id}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  const leave = () => (dirty ? setConfirmLeave(true) : nav("/app"));

  /* --- pratinjau --- */
  const dev = DEVICES[device];
  const scale = Math.min(1, (boxW - (narrow ? 24 : 32)) / dev.w);
  const onPreviewClick = (e: React.MouseEvent) => {
    const a = (e.target as HTMLElement).closest("a");
    if (a) {
      e.preventDefault();
      const href = a.getAttribute("href") || "";
      toast({ tone: "info", title: "Di website asli, tombol ini membuka:", body: href.startsWith("/tamu") ? "Halaman pesan online untuk tamu" : href.startsWith("https://wa.me") ? "WhatsApp rumah makan" : href.startsWith("tel:") ? "Panggilan telepon" : href });
    }
  };
  const site = siteUrl(ws);
  const WidgetGrid = (
    <div className="grid gap-2 sm:grid-cols-2">
          {(Object.keys(BLOCKS) as BlockType[]).map((t) => { const M = BLOCKS[t]; return (
            <button key={t} type="button" onClick={() => add(t)} className="flex items-start gap-3 rounded-md border border-line p-3 text-left transition-colors hover:border-forest hover:bg-forest-soft/40">
              <span className="grid size-10 shrink-0 place-items-center rounded-md bg-forest-soft text-forest"><M.icon size={18} /></span>
              <span><span className="block font-semibold">{M.label}</span><span className="block text-[0.8125rem] leading-snug text-ink-3">{M.desc}</span></span>
            </button>
          ); })}
        </div>
  );
  const OrderList = (
    <ol className="grid gap-1.5">
      {page.blocks.map((b, i) => {
        const M = BLOCKS[b.type];
        return (
          <li key={b.id} draggable onDragStart={startDrag(b.id)} onDragEnd={endDrag} {...dragProps(b.id)}
            className={cx("group flex min-w-0 items-center gap-1.5 rounded-xl border bg-card p-1.5 pl-1 transition-all", b.hidden ? "border-dashed border-line-2 opacity-60" : "border-line", drag === b.id && "opacity-40", over === b.id && "border-[#c09248] bg-[#fbf1dd] ring-2 ring-[#d4a857]/50")}>
            <span className="grid h-8 w-5 shrink-0 cursor-grab place-items-center text-ink-3 active:cursor-grabbing" title="Seret ke bagian lain untuk menukar posisi" aria-hidden><GripVertical size={15} /></span>
            <button type="button" onClick={() => { pick(b.id); if (narrow) setSheet(null); }} className="flex min-w-0 flex-1 items-center gap-2.5 rounded py-1 text-left">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[linear-gradient(135deg,#f6e7bf,#e9cf96)] text-[#6d3a1c]"><M.icon size={16} /></span>
              <span className="min-w-0 flex-1 overflow-hidden"><span className="block text-[0.875rem] leading-snug font-semibold">{M.label}</span>{b.hidden ? <span className="block truncate text-[0.75rem] text-ink-3">Disembunyikan</span> : <span data-no-i18n className="line-clamp-2 text-[0.75rem] leading-snug text-ink-3">{summary(b)}</span>}</span>
            </button>
            <span className="flex shrink-0">
              <Mini label="Naikkan" onClick={() => move(b.id, -1)} disabled={i === 0}><ArrowUp size={15} /></Mini>
              <Mini label="Turunkan" onClick={() => move(b.id, 1)} disabled={i === page.blocks.length - 1}><ArrowDown size={15} /></Mini>
              <Mini label={b.hidden ? "Tampilkan" : "Sembunyikan"} onClick={() => toggle(b.id)}>{b.hidden ? <EyeOff size={15} /> : <Eye size={15} />}</Mini>
            </span>
          </li>
        );
      })}
    </ol>
  );

  return (
    <div className="flex h-dvh flex-col bg-paper-2">
      {/* Bar atas */}
      {narrow && (
        <>
          <header className="flex h-14 shrink-0 items-center gap-1 border-b border-line bg-card px-2">
            <TBtn label="Kembali ke aplikasi" onClick={leave}><ArrowLeft size={18} /></TBtn>
            <TBtn label="Halaman website" onClick={() => setSheet("halaman")} on={sheet === "halaman"}><Files size={18} /></TBtn>
            <div role="radiogroup" aria-label="Ukuran pratinjau" className="mx-auto flex rounded-[14px] bg-paper-2 p-1">
              {(Object.keys(DEVICES) as Device[]).map((d) => { const I = DEVICES[d].icon; return (
                <button key={d} type="button" role="radio" aria-checked={device === d} aria-label={DEVICES[d].label} title={DEVICES[d].label} onClick={() => setDevice(d)}
                  className={cx("grid h-8 w-9 place-items-center rounded-[10px] transition-colors", device === d ? "bg-forest text-white shadow-[0_6px_14px_-8px_rgba(122,31,58,.9)]" : "text-ink-3 hover:text-ink")}><I size={16} /></button>
              ); })}
            </div>
            <TBtn label="Urungkan" onClick={undo} disabled={!hist.length}><Undo2 size={18} /></TBtn>
            <TBtn label="Ulangi" onClick={redo} disabled={!fut.length}><Redo2 size={18} /></TBtn>
            <a href={site} target="_blank" rel="noopener noreferrer" aria-label="Buka website" title="Buka website" className="grid size-10 shrink-0 place-items-center rounded-xl bg-brass-soft text-[#7a5410] transition-colors hover:bg-brass hover:text-white"><Globe size={18} /></a>
          </header>
          <div className="flex h-9 shrink-0 items-center gap-2 border-b border-line bg-paper px-3 text-[0.75rem]">
            <b className="max-w-[40%] truncate font-semibold text-ink">{page.title}</b>
            <span className="text-line-2">·</span>
            {dirty && problems.length
              ? <button type="button" onClick={() => jump(problems[0])} className="inline-flex min-w-0 items-center gap-1 font-semibold text-warn"><AlertTriangle size={12} className="shrink-0" /><span className="truncate">Perbaiki {problems.length} hal</span></button>
              : <span className="inline-flex min-w-0 items-center gap-1 text-ink-3">{dirty || auto === "wait" ? <Loader2 size={12} className="shrink-0 animate-spin" /> : <CloudCheck size={13} className="shrink-0 text-ok" />}<span className="truncate">{statusText}</span></span>}
            <span className="ml-auto shrink-0">{isLive && !pending ? <Badge tone="good" dot>Tayang</Badge> : <button type="button" onClick={() => publish(true)} className="rounded-full bg-forest px-3 py-1 text-[0.75rem] font-semibold whitespace-nowrap text-white">{isLive ? "Terbitkan perubahan" : "Terbitkan"}</button>}</span>
          </div>
        </>
      )}
      <header className={cx("h-14 shrink-0 items-center gap-2 border-b border-line bg-card px-2 sm:gap-3 sm:px-4", narrow ? "hidden" : "flex")}>
        <button type="button" onClick={leave} className="inline-flex h-10 items-center gap-2 rounded-md px-2 text-[0.9rem] font-semibold text-ink-2 hover:bg-paper-2 hover:text-ink" aria-label="Kembali ke aplikasi">
          <ArrowLeft size={18} /><LogoMark size={26} className="hidden sm:block" /><span className="hidden md:inline">Kembali</span>
        </button>
        <div className="min-w-0">
          <p className="truncate text-[0.9375rem] font-semibold leading-tight">Website restoran</p>
          <p className={cx("flex items-center gap-1 truncate text-[0.75rem]", dirty && problems.length ? "text-warn" : "text-ink-3")}>
            {dirty && problems.length ? <><AlertTriangle size={12} />Perbaiki {problems.length} hal agar tersimpan</> : dirty || auto === "wait" ? <><Loader2 size={12} className="animate-spin" />{statusText}</> : <><CloudCheck size={13} className={pending ? "text-warn" : "text-ok"} />{statusText}</>}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <div className="hidden shrink-0 lg:block"><Segmented size="sm" label="Ukuran pratinjau" value={device} onChange={setDevice} options={(Object.keys(DEVICES) as Device[]).map((d) => { const I = DEVICES[d].icon; return { value: d, label: <span className="inline-flex items-center gap-1.5 whitespace-nowrap" title={DEVICES[d].label}><I size={15} /><span className="hidden 2xl:inline">{DEVICES[d].label}</span><span className="sr-only 2xl:hidden">{DEVICES[d].label}</span></span> }; })} /></div>
          {problems.length > 0 && <button type="button" onClick={() => jump(problems[0])} className="hidden items-center gap-1.5 rounded-md bg-warn-soft px-2.5 py-1.5 text-[0.8125rem] font-semibold text-warn sm:inline-flex"><AlertTriangle size={14} />{problems.length} perlu diperbaiki</button>}
          <Button variant="ghost" size="sm" icon={<Undo2 size={16} />} onClick={undo} disabled={!hist.length} aria-label="Urungkan"><span className="hidden xl:inline">Urungkan</span></Button>
          <Button variant="ghost" size="sm" icon={<Redo2 size={16} />} onClick={redo} disabled={!fut.length} aria-label="Ulangi" title="Ulangi (Ctrl+Shift+Z)" />
          <a href={site} target="_blank" rel="noopener noreferrer" title="Buka website yang sedang tayang" aria-label="Buka website" className="hidden h-9 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-[0.875rem] font-semibold whitespace-nowrap text-ink-2 hover:bg-paper-2 hover:text-ink md:inline-flex"><ExternalLink size={15} /><span className="hidden 2xl:inline">Buka website</span></a>
          {isLive && pending && <Button size="sm" variant="ghost" onClick={discard} title="Kembali ke versi yang sedang tayang" className="whitespace-nowrap">Buang draf</Button>}
          {isLive && <Button size="sm" variant="ghost" icon={<EyeOff size={15} />} onClick={() => publish(false)} title="Sembunyikan website dari tamu" aria-label="Sembunyikan website" />}
          <PublishBtn />
        </div>
      </header>


      <div className="flex min-h-0 flex-1">
        {/* Panel kiri */}
        <aside className={cx("min-h-0 w-[360px] shrink-0 flex-col border-r border-line bg-card", narrow ? "hidden" : "flex")} aria-label="Pengaturan website">
          {sel === "header" ? (
            <HeaderPanel site={draft} commit={commit} ws={ws} onBack={() => setSel(null)} />
          ) : block ? (
            <BlockPanel key={block.id} block={block} site={draft} onBack={() => { setSel(null); setFocusKey(null); }} setProp={setProp} onRemove={() => remove(block.id)} ws={ws} problems={problems.filter((p) => p.blockId === block.id)} focusKey={focusKey} />
          ) : (
            <>
              <div className="flex shrink-0 gap-1 border-b border-line p-2">
                {(["bagian", "halaman", "tema"] as const).map((t) => (
                  <button key={t} type="button" onClick={() => setTab(t)} aria-pressed={tab === t} className={cx("h-9 flex-1 rounded-md text-[0.875rem] font-semibold capitalize", tab === t ? "bg-forest text-white" : "text-ink-2 hover:bg-paper-2")}>{t}</button>
                ))}
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto p-4">
                {tab === "bagian" && (
                  <>
                    <Field label="Halaman yang diubah">
                      <Select value={page.id} onChange={(e) => { setPageId(e.target.value); setSel(null); }}>
                        {draft.pages.map((p) => <option key={p.id} value={p.id}>{p.title}{p.slug ? ` (/${p.slug})` : " (beranda)"}</option>)}
                      </Select>
                    </Field>
                    <p className="mt-5 mb-2 text-[0.75rem] font-semibold tracking-[0.12em] text-ink-3 uppercase">Tetap di semua halaman</p>
                    <button type="button" onClick={() => { setSel("header"); frame.current?.scrollTo({ top: 0, behavior: "smooth" }); }} className="flex w-full items-center gap-2.5 rounded-xl border border-line bg-card p-2 text-left hover:border-line-2">
                      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[linear-gradient(135deg,#4a0f24,#7a1f3a)] text-[#f6e7bf]"><NavIcon size={15} /></span>
                      <span className="min-w-0 flex-1"><span className="block text-[0.875rem] font-semibold">Header & navigasi</span><span className="block text-[0.75rem] leading-snug text-ink-3">Logo, nama, menu halaman, tombol pesan</span></span>
                      <Lock size={14} className="mr-1 shrink-0 text-ink-3" aria-label="Tidak bisa dihapus" />
                    </button>
                    <p className="mt-5 mb-2 text-[0.75rem] font-semibold tracking-[0.12em] text-ink-3 uppercase">Urutan bagian · atas ke bawah</p>
                    {OrderList}
                    {!page.blocks.length && <p className="rounded-md border border-dashed border-line-2 p-4 text-center text-[0.875rem] text-ink-3">Halaman ini masih kosong.</p>}
                    <Button block variant="secondary" className="mt-3" icon={<Plus size={16} />} onClick={() => setPalette(true)}>Tambah bagian</Button>
                    <p className="mt-4 flex gap-2 rounded-xl bg-paper px-3 py-2.5 text-[0.8125rem] leading-relaxed text-ink-3"><MousePointer2 size={15} className="mt-0.5 shrink-0 text-[#a8772f]" /><span>Klik teks di pratinjau untuk langsung mengetik; panel ini ikut berubah. Seret bagian ke bagian lain (di daftar atau lewat pegangan di pratinjau) untuk menukar posisinya.</span></p>
                  </>
                )}
                {tab === "halaman" && <PagesPanel site={draft} commit={commit} current={page.id} open={(id) => { setPageId(id); setTab("bagian"); setSel(null); }} />}
                {tab === "tema" && <ThemePanel site={draft} commit={commit} />}
              </div>
              <div className="shrink-0 border-t border-line bg-paper px-4 py-3 text-[0.8125rem]">
                <p className="flex items-center gap-2">{isLive ? <Badge tone={pending ? "warn" : "good"} dot>{pending ? "Ada draf belum tayang" : "Sudah terbit"}</Badge> : <Badge tone="warn" dot>Belum terbit</Badge>}<span className="min-w-0 break-all text-ink-3">{location.host}{site}</span></p>
              </div>
            </>
          )}
        </aside>

        {/* Pratinjau */}
        <div ref={box} className={cx("flex min-h-0 min-w-0 flex-1 flex-col items-center overflow-auto", narrow ? "p-3 [background-image:radial-gradient(var(--color-line-2)_1px,transparent_1px)] [background-size:18px_18px]" : "p-4")}>
          <div className={cx("mb-3 w-full max-w-full items-center justify-between gap-2 text-[0.8125rem] text-ink-3", narrow ? "hidden" : "flex")}>
            <span className="truncate">Pratinjau: <b className="text-ink-2">{page.title}</b> · {dev.label} {Math.round(scale * 100) < 100 && `(diperkecil ${Math.round(scale * 100)}%)`}</span>
            <span className="lg:hidden"><Segmented size="sm" label="Ukuran pratinjau" value={device} onChange={setDevice} options={(Object.keys(DEVICES) as Device[]).map((d) => { const I = DEVICES[d].icon; return { value: d, label: <I size={15} aria-label={DEVICES[d].label} /> }; })} /></span>
          </div>
          <div style={{ width: dev.w * scale, height: Math.max(320, boxH - (narrow ? 24 : 44)) }} className="shrink-0">
            <div ref={frame} onClickCapture={onPreviewClick} style={{ width: dev.w, height: Math.max(320, boxH - (narrow ? 24 : 44)) / scale, transform: `scale(${scale})`, transformOrigin: "top left" }}
              className="overflow-y-auto rounded-[10px] border border-line-2 bg-white shadow-[var(--shadow-2)]">
              <SitePageView view={view} page={page} mobileNav={mnav} setMobileNav={setMnav}
                c={{ view, base: site, edit: { on: (bid, path, v) => setAt(bid, path, v), live, begin, focus: (bid, path) => { setSel(bid); setFocusKey(path); } }, onNav: (pid, bid) => { setPageId(pid); setSel(null); setTimeout(() => { const el = bid ? frame.current?.querySelector(`[data-bid="${bid}"]`) : null; el ? el.scrollIntoView() : frame.current?.scrollTo(0, 0); }, 40); } }}
                wrapHeader={(node) => (
                  <div onClick={() => setSel("header")} className={cx("group/blk sticky top-0 z-20 cursor-pointer outline-offset-[-3px] hover:outline-2 hover:outline-dashed hover:outline-[#a8792e]", sel === "header" && "outline-3 outline-solid! outline-[#a8792e]")}>
                    <span className={cx("pointer-events-none absolute top-full left-3 z-30 mt-2 flex items-center gap-1.5 rounded-full bg-[#2a1320] px-3 py-1 text-[12px] font-semibold text-[#fbf1e2] shadow-lg transition-opacity", sel === "header" ? "opacity-100" : "opacity-0 group-hover/blk:opacity-100")}><Lock size={12} />Header · tampil di semua halaman</span>
                    {node}
                  </div>
                )}
                wrap={(b, node) => (
                  <div key={b.id} data-bid={b.id} onClick={() => { if (sel !== b.id) { setSel(b.id); setFocusKey(null); } }} {...dragProps(b.id)}
                    className={cx("group/blk relative cursor-pointer outline-offset-[-3px] transition-opacity hover:outline-2 hover:outline-dashed hover:outline-[#a8792e]", sel === b.id && "outline-3 outline-solid! outline-[#a8792e]", drag === b.id && "opacity-40", over === b.id && "outline-4 outline-solid! outline-[#d4a857] after:pointer-events-none after:absolute after:inset-0 after:bg-[#d4a857]/15")}>
                    {narrow && sel === b.id && (() => { const i = page.blocks.findIndex((x) => x.id === b.id); const M = BLOCKS[b.type]; return (
                      <div aria-hidden={false} className="pointer-events-none sticky top-[84px] z-30 h-0">
                      <div onClick={(e) => e.stopPropagation()} style={{ transform: `scale(${1 / scale})`, transformOrigin: "top left" }} className="pointer-events-auto absolute top-2 left-2">
                        <div role="toolbar" aria-label={`Atur ${M.label}`} className="anim-rise flex items-center gap-0.5 rounded-full bg-[linear-gradient(135deg,#3a1226,#7a1f3a)] p-1 pr-1.5 text-[#fbf1e2] shadow-[0_14px_30px_-12px_rgba(42,19,32,.8)] ring-1 ring-white/10">
                          <span className="flex items-center gap-1.5 pr-1.5 pl-2.5 text-[13px] font-semibold whitespace-nowrap"><M.icon size={15} className="text-[#f0cf8f]" />{M.label}</span>
                          <span className="mx-0.5 h-5 w-px bg-white/20" />
                          <CanvasBtn label="Ubah isi" onClick={() => setSheet("isi")}><PenLine size={16} /></CanvasBtn>
                          <CanvasBtn label="Naikkan bagian" onClick={() => move(b.id, -1)} disabled={i === 0}><ArrowUp size={16} /></CanvasBtn>
                          <CanvasBtn label="Turunkan bagian" onClick={() => move(b.id, 1)} disabled={i === page.blocks.length - 1}><ArrowDown size={16} /></CanvasBtn>
                          <CanvasBtn label="Gandakan bagian" onClick={() => dup(b.id)}><Copy size={15} /></CanvasBtn>
                          <CanvasBtn label="Hapus bagian" danger onClick={() => remove(b.id)}><Trash2 size={15} /></CanvasBtn>
                        </div>
                      </div>
                      </div>
                    ); })()}
                    <span className={cx("absolute top-3 left-3 z-10 items-center gap-1 rounded-full bg-[#2a1320] py-1 pr-3 pl-1", narrow ? "hidden" : "flex", "text-[12px] font-semibold text-[#fbf1e2] shadow-lg transition-opacity", sel === b.id ? "opacity-100" : "opacity-0 group-hover/blk:opacity-100")}>
                      <span draggable onDragStart={startDrag(b.id)} onDragEnd={endDrag} title="Seret ke bagian lain untuk menukar posisi" className="grid size-6 cursor-grab place-items-center rounded-full bg-[linear-gradient(135deg,#f6e7bf,#c09248)] text-[#2a180c] active:cursor-grabbing"><GripVertical size={14} /></span>
                      {BLOCKS[b.type].label}
                    </span>
                    <span className={cx("absolute top-3 right-3 z-10 items-center gap-0.5 rounded-full bg-[#2a1320] p-1", narrow ? "hidden" : "flex", "text-[#fbf1e2] shadow-lg transition-opacity", sel === b.id ? "opacity-100" : "opacity-0 group-hover/blk:opacity-100")} onClick={(e) => e.stopPropagation()}>
                      {(() => { const i = page.blocks.findIndex((x) => x.id === b.id); return <>
                        <CanvasBtn label="Naikkan bagian" onClick={() => move(b.id, -1)} disabled={i === 0}><ArrowUp size={15} /></CanvasBtn>
                        <CanvasBtn label="Turunkan bagian" onClick={() => move(b.id, 1)} disabled={i === page.blocks.length - 1}><ArrowDown size={15} /></CanvasBtn>
                        <CanvasBtn label="Gandakan bagian" onClick={() => dup(b.id)}><Copy size={14} /></CanvasBtn>
                        <CanvasBtn label="Sembunyikan bagian" onClick={() => toggle(b.id)}><EyeOff size={15} /></CanvasBtn>
                        <span className="mx-0.5 h-4 w-px bg-white/20" />
                        <CanvasBtn label="Hapus bagian" danger onClick={() => remove(b.id)}><Trash2 size={15} /></CanvasBtn>
                      </>; })()}
                    </span>
                    {over === b.id && drag && <span className="pointer-events-none absolute inset-x-0 top-1/2 z-10 mx-auto w-max -translate-y-1/2 rounded-full bg-[#2a1320] px-4 py-2 text-[13px] font-semibold text-[#f6e7bf] shadow-xl">Lepas untuk menukar dengan {BLOCKS[drag && page.blocks.find((x) => x.id === drag)?.type || b.type].label}</span>}
                    {node}
                  </div>
                )} />
            </div>
          </div>
        </div>
      </div>

      {narrow && (
        <>
          <nav aria-label="Alat editor" className="relative z-[61] grid shrink-0 grid-cols-4 border-t border-line bg-card pb-[env(safe-area-inset-bottom)]">
            {([["widget", "Widget", Plus], ["susunan", "Susunan", Layers], ["isi", "Ubah isi", PenLine], ["tema", "Tema", Palette]] as const).map(([k, l, I]) => {
              const on = sheet === k;
              const off = k === "isi" && !sel;
              return (
                <button key={k} type="button" aria-pressed={on}
                  onClick={() => { if (on) return setSheet(null); if (off) { toast({ tone: "info", title: "Pilih bagian dulu", body: "Ketuk bagian di pratinjau atau pilih dari Susunan." }); return setSheet("susunan"); } setSheet(k); }}
                  className={cx("relative flex h-16 flex-col items-center justify-center gap-1 text-[0.75rem] font-semibold transition-colors", on ? "text-forest" : off ? "text-ink-3" : "text-ink-2 hover:text-ink")}>
                  <span aria-hidden className={cx("absolute top-0 h-[3px] w-10 rounded-b-full transition-colors", on ? "bg-forest" : "bg-transparent")} />
                  <I size={20} strokeWidth={on ? 2.2 : 1.8} />{l}
                </button>
              );
            })}
          </nav>
          {sheet === "widget" && <Sheet title="Tambah widget" icon={<Plus size={16} />} onClose={() => setSheet(null)} tall>
            <p className="mb-3 text-[0.8125rem] text-ink-3">Diletakkan {sel && sel !== "header" ? "setelah bagian yang dipilih" : "di akhir halaman"} {page.title}.</p>
            {WidgetGrid}
          </Sheet>}
          {sheet === "susunan" && <Sheet title={`Susunan · ${page.title}`} icon={<Layers size={16} />} onClose={() => setSheet(null)} tall>
            <button type="button" onClick={() => { setSel("header"); setSheet("isi"); frame.current?.scrollTo({ top: 0, behavior: "smooth" }); }} className="mb-3 flex w-full items-center gap-2.5 rounded-xl border border-line bg-card p-2 text-left">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[linear-gradient(135deg,#4a0f24,#7a1f3a)] text-[#f6e7bf]"><NavIcon size={15} /></span>
              <span className="min-w-0 flex-1"><span className="block text-[0.875rem] font-semibold">Header & navigasi</span><span className="block truncate text-[0.75rem] text-ink-3">Tampil di semua halaman</span></span>
              <Lock size={14} className="mr-1 shrink-0 text-ink-3" />
            </button>
            {OrderList}
            {!page.blocks.length && <p className="rounded-md border border-dashed border-line-2 p-4 text-center text-[0.875rem] text-ink-3">Halaman ini masih kosong.</p>}
            <Button block variant="secondary" className="mt-3" icon={<Plus size={16} />} onClick={() => setSheet("widget")}>Tambah widget</Button>
          </Sheet>}
          {sheet === "isi" && sel && <Sheet title="Ubah isi" icon={<PenLine size={16} />} onClose={() => setSheet(null)} raw tall>
            {sel === "header"
              ? <HeaderPanel site={draft} commit={commit} ws={ws} onBack={() => setSheet("susunan")} />
              : block ? <BlockPanel key={block.id} block={block} site={draft} onBack={() => setSheet("susunan")} setProp={setProp} onRemove={() => { remove(block.id); setSheet(null); }} ws={ws} problems={problems.filter((p) => p.blockId === block.id)} focusKey={focusKey} /> : null}
          </Sheet>}
          {sheet === "tema" && <Sheet title="Tema website" icon={<Palette size={16} />} onClose={() => setSheet(null)} tall><ThemePanel site={draft} commit={commit} /></Sheet>}
          {sheet === "halaman" && <Sheet title="Halaman website" icon={<Files size={16} />} onClose={() => setSheet(null)} tall>
            <PagesPanel site={draft} commit={commit} current={page.id} open={(id) => { setPageId(id); setSel(null); setSheet(null); frame.current?.scrollTo(0, 0); }} />
            <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-line bg-paper px-3 py-2.5 text-[0.8125rem]">
              <span className="min-w-0">{isLive ? <Badge tone={pending ? "warn" : "good"} dot>{pending ? "Ada draf belum tayang" : "Sudah terbit"}</Badge> : <Badge tone="warn" dot>Belum terbit</Badge>}<span className="mt-1 block break-all text-ink-3">{location.host}{site}</span></span>
              <span className="flex shrink-0 flex-col items-end gap-1.5"><PublishBtn />{isLive && pending && <Button size="sm" variant="ghost" onClick={discard}>Buang draf</Button>}{isLive && <Button size="sm" variant="ghost" onClick={() => publish(false)}>Sembunyikan</Button>}</span>
            </div>
          </Sheet>}
        </>
      )}

      <Modal open={palette} onClose={() => setPalette(false)} title="Tambah bagian" desc={`Bagian baru diletakkan ${sel ? "setelah bagian yang dipilih" : "di akhir halaman"} ${page.title}.`} size="lg">
        {WidgetGrid}
      </Modal>

      <Modal open={confirmLeave} onClose={() => setConfirmLeave(false)} size="sm" title="Simpan perubahan dulu?" desc="Perubahan website belum disimpan. Kalau keluar sekarang, perubahan itu hilang."
        footer={<><Button variant="ghost" onClick={() => nav("/app")}>Keluar tanpa simpan</Button><Button onClick={() => { if (save()) nav("/app"); else setConfirmLeave(false); }}>Simpan lalu keluar</Button></>}>
        <span />
      </Modal>
    </div>
  );
}

function summary(b: Block) {
  const p = b.props;
  return p.title || p.text || (b.type === "menu" ? "Semua menu aktif" : "") || BLOCKS[b.type].desc;
}
const CanvasBtn = ({ label, children, danger, ...r }: { label: string; children: ReactNode; onClick: () => void; disabled?: boolean; danger?: boolean }) => (
  <button type="button" aria-label={label} title={label} className={cx("grid size-8 place-items-center rounded-full transition-colors disabled:opacity-30", danger ? "hover:bg-[#c0392b]" : "hover:bg-white/15")} {...r}>{children}</button>
);
const Mini = ({ label, children, ...r }: { label: string; children: ReactNode; onClick: () => void; disabled?: boolean }) => (
  <button type="button" aria-label={label} title={label} className="grid size-8 place-items-center rounded text-ink-3 hover:bg-paper-2 hover:text-ink disabled:opacity-30" {...r}>{children}</button>
);

/** tombol ikon bilah atas editor HP */
const TBtn = ({ label, children, on, ...r }: { label: string; children: ReactNode; onClick: () => void; disabled?: boolean; on?: boolean }) => (
  <button type="button" aria-label={label} title={label} className={cx("grid size-10 shrink-0 place-items-center rounded-xl border transition-colors disabled:opacity-35", on ? "border-forest bg-forest-soft text-forest" : "border-line-2 bg-card text-ink-2 hover:border-ink-3 hover:text-ink")} {...r}>{children}</button>
);

/** lembar bawah editor HP: pratinjau tetap terlihat di atasnya */
function Sheet({ title, icon, onClose, children, raw, tall }: { title: string; icon: ReactNode; onClose: () => void; children: ReactNode; raw?: boolean; tall?: boolean }) {
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [onClose]);
  return (
    <div className="fixed inset-x-0 top-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-[60]" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-[#1a0d13]/25 anim-fade" onClick={onClose} />
      <div className={cx("absolute inset-x-0 bottom-0 flex flex-col overflow-hidden rounded-t-[26px] border-t border-line bg-card shadow-[0_-24px_60px_-24px_rgba(42,19,32,.55)] anim-sheet", tall ? "h-[78%]" : "max-h-[66%]")}>
        <div className="mx-auto mt-2 h-1.5 w-10 shrink-0 rounded-full bg-line-2" aria-hidden />
        <div className="flex shrink-0 items-center gap-2.5 border-b border-line px-4 pt-2 pb-3">
          <span className="grid size-8 place-items-center rounded-lg bg-forest-soft text-forest">{icon}</span>
          <h2 className="flex-1 font-sans text-[1rem] font-semibold tracking-normal">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Tutup" className="grid size-9 place-items-center rounded-full text-ink-3 hover:bg-paper-2 hover:text-ink"><X size={18} /></button>
        </div>
        {raw ? <div className="flex min-h-0 flex-1 flex-col">{children}</div> : <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">{children}</div>}
      </div>
    </div>
  );
}

/* ===== Panel ubah bagian ===== */
function BlockPanel({ block, site, onBack, setProp, onRemove, ws, problems, focusKey }: { block: Block; site: Site; onBack: () => void; setProp: (k: string | Record<string, any>, v?: any) => void; onRemove: () => void; ws: any; problems: Problem[]; focusKey: string | null }) {
  const root = useRef<HTMLDivElement>(null);
  const fk = focusKey?.split(".")[0];
  useEffect(() => { if (fk) root.current?.querySelector(`[data-k="${fk}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" }); }, [fk, focusKey]);
  const M = BLOCKS[block.type];
  const [ai, setAi] = useState<{ busy: boolean; src?: string }>({ busy: false });
  const [del, setDel] = useState(false);
  const canAi = block.type === "hero" || block.type === "about";
  const runAi = async () => {
    setAi({ busy: true });
    const input: SiteCopyInput = {
      name: ws.settings.name, city: ws.settings.city, tagline: ws.settings.tagline,
      dishes: ws.menu.filter((m: any) => m.active).sort((a: any, b: any) => Number(!!b.featured) - Number(!!a.featured)).slice(0, 5).map((m: any) => m.name),
      facilities: (site.pages.flatMap((p) => p.blocks).find((b) => b.type === "facilities")?.props.items || []).slice(0, 6),
    };
    const r = await askAi<SiteCopyOutput>("site-copy", input);
    setProp(block.type === "hero" ? { title: r.data.heroTitle, text: r.data.heroText } : { title: r.data.aboutTitle, text: r.data.aboutText });
    setAi({ busy: false, src: AI_SOURCE_LABEL[r.source] });
  };
  return (
    <>
      <div className="flex shrink-0 items-center gap-2 border-b border-line p-2">
        <button type="button" onClick={onBack} className="inline-flex h-9 items-center gap-1 rounded-md px-2 text-[0.875rem] font-semibold text-ink-2 hover:bg-paper-2"><ChevronLeft size={17} />Semua bagian</button>
      </div>
      <div ref={root} className="min-h-0 flex-1 overflow-y-auto p-4">
        <div className="mb-5 flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-md bg-forest-soft text-forest"><M.icon size={18} /></span>
          <div><h2 className="font-display text-[1.25rem] leading-tight">{M.label}</h2><p className="text-[0.8125rem] text-ink-3">{M.desc}</p></div>
        </div>
        {problems.map((p, i) => <p key={i} role="alert" className="mb-3 flex gap-2 rounded-md bg-warn-soft px-3 py-2 text-[0.8125rem] text-warn"><AlertTriangle size={15} className="mt-0.5 shrink-0" />{p.msg}</p>)}
        {canAi && (
          <div className="mb-5 rounded-md border border-brass/30 bg-brass-soft/60 p-3">
            <p className="text-[0.8125rem] text-ink-2">Bingung merangkai kata? AI menulis {block.type === "hero" ? "judul dan kalimat pembuka" : "cerita usaha"} dari nama, kota, dan menu andalan Anda.</p>
            <Button size="sm" variant="secondary" className="mt-2" icon={<Wand2 size={15} />} loading={ai.busy} onClick={runAi}>Tulis dengan AI</Button>
            {ai.src && <p className="mt-2 flex items-center gap-1.5 text-[0.75rem] text-ink-3"><Check size={13} />{ai.src}. Silakan sunting bila perlu.</p>}
          </div>
        )}
        <div className="grid gap-4">
          {FIELDS[block.type].map((f) => (
            <div key={f.k} data-k={f.k} className={cx("-m-2 rounded-xl p-2 transition-[background,box-shadow] duration-500", fk === f.k && "bg-[#fbf1dd] shadow-[0_0_0_2px_#d4a857]")}>
              <FieldEditor f={f} value={block.props[f.k]} props={block.props} onChange={(v) => setProp(f.k, v)} setProp={setProp} site={site} menu={ws.menu} />
            </div>
          ))}
        </div>
        <div className="mt-8 border-t border-line pt-4">
          {del ? (
            <div className="flex flex-wrap items-center gap-2"><span className="text-[0.875rem]">Hapus bagian ini?</span><Button size="sm" variant="danger" onClick={onRemove}>Ya, hapus</Button><Button size="sm" variant="ghost" onClick={() => setDel(false)}>Batal</Button></div>
          ) : <Button size="sm" variant="ghost" icon={<Trash2 size={15} />} onClick={() => setDel(true)} className="text-bad">Hapus bagian</Button>}
        </div>
      </div>
    </>
  );
}

function FieldEditor({ f, value, onChange, site, props, setProp, menu }: { f: FieldDef; value: any; onChange: (v: any) => void; site: Site; props: Record<string, any>; setProp: (k: string | Record<string, any>, v?: any) => void; menu: MenuItem[] }) {
  const err = f.req && !String(value ?? "").trim() ? "Wajib diisi." : null;
  switch (f.kind) {
    case "text": return <Field label={f.label} hint={f.hint} error={err} required={f.req}><Input value={value || ""} onChange={(e) => onChange(e.target.value)} invalid={!!err} /></Field>;
    case "area": return <Field label={f.label} hint={f.hint} error={err} required={f.req}><Textarea rows={3} value={value || ""} onChange={(e) => onChange(e.target.value)} invalid={!!err} /></Field>;
    case "count": return <Field label={f.label} hint={f.hint}><Stepper label={f.label} value={value || 3} min={1} max={6} onChange={onChange} /></Field>;
    case "switch": return <Switch label={f.label} desc={f.hint} checked={!!value} onChange={onChange} />;
    case "art": return <Field label={f.label}><Select value={value || "rice-plate"} onChange={(e) => onChange(e.target.value)}>{ART_OPTIONS.map((a) => <option key={a.key} value={a.key}>{a.label}</option>)}</Select></Field>;
    case "cta": return <CtaEditor label={f.label} value={value || { label: "", to: { kind: "none" } }} onChange={onChange} site={site} />;
    case "strings": {
      const items: string[] = value || [];
      return (
        <fieldset className="min-w-0"><legend className="mb-1.5 text-[0.875rem] font-semibold">{f.label}</legend>
          <div className="grid gap-2">{items.map((s, i) => (
            <div key={i} className="flex gap-2"><Input aria-label={`${f.label} ${i + 1}`} value={s} onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))} /><Mini label="Hapus" onClick={() => onChange(items.filter((_, j) => j !== i))}><Trash2 size={15} /></Mini></div>
          ))}</div>
          <Button size="sm" variant="ghost" className="mt-2" icon={<Plus size={15} />} onClick={() => onChange([...items, ""])} disabled={items.length >= 12}>Tambah fasilitas</Button>
        </fieldset>
      );
    }
    case "facilities": return <FacilitiesEditor label={f.label} items={(value || []).map(facItem)} onChange={onChange} />;
    case "menupick": return <MenuPicker label={f.label} props={props} setProp={setProp} menu={menu} withCount={"count" in props || props.count != null} />;
    case "hours": return <HoursEditor props={props} setProp={setProp} />;
    case "contacts": return <ContactsEditor items={value?.length ? value : defaultContacts()} onChange={onChange} site={site} />;
    case "reviews":
    case "faq": {
      const items: any[] = value || [];
      const [a, b, la, lb] = f.kind === "reviews" ? ["name", "text", "Nama tamu", "Ulasan"] : ["q", "a", "Pertanyaan", "Jawaban"];
      return (
        <fieldset className="min-w-0"><legend className="mb-1.5 text-[0.875rem] font-semibold">{f.label}</legend>
          <div className="grid gap-3">{items.map((it, i) => (
            <div key={i} className="grid gap-2 rounded-md border border-line p-3">
              <div className="flex gap-2"><Input aria-label={`${la} ${i + 1}`} placeholder={la} value={it[a] || ""} onChange={(e) => onChange(items.map((x, j) => (j === i ? { ...x, [a]: e.target.value } : x)))} /><Mini label="Hapus" onClick={() => onChange(items.filter((_, j) => j !== i))}><Trash2 size={15} /></Mini></div>
              <Textarea aria-label={`${lb} ${i + 1}`} placeholder={lb} rows={2} value={it[b] || ""} onChange={(e) => onChange(items.map((x, j) => (j === i ? { ...x, [b]: e.target.value } : x)))} />
              {f.kind === "reviews" && <div className="flex items-center gap-1" role="radiogroup" aria-label={`Bintang ulasan ${i + 1}`}>{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={(it.rating || 5) === n} aria-label={`${n} bintang`} onClick={() => onChange(items.map((x, j) => (j === i ? { ...x, rating: n } : x)))} className="rounded p-0.5 text-[#c09248] hover:scale-110"><Star size={17} className={n <= (it.rating || 5) ? "fill-current" : "opacity-35"} /></button>)}</div>}
            </div>
          ))}</div>
          <Button size="sm" variant="ghost" className="mt-2" icon={<Plus size={15} />} onClick={() => onChange([...items, { [a]: "", [b]: "" }])} disabled={items.length >= 8}>Tambah</Button>
        </fieldset>
      );
    }
  }
}

/* ===== Fasilitas: teks + ikon pilihan ===== */
function FacilitiesEditor({ label, items, onChange }: { label: string; items: FacItem[]; onChange: (v: FacItem[]) => void }) {
  const [open, setOpen] = useState<number | null>(null);
  const set = (i: number, p: Partial<FacItem>) => onChange(items.map((x, j) => (j === i ? { ...x, ...p } : x)));
  return (
    <fieldset className="min-w-0"><legend className="mb-1.5 text-[0.875rem] font-semibold">{label}</legend>
      <div className="grid gap-2">{items.map((it, i) => { const I = (it.icon && FAC_ICONS[it.icon]?.icon) || Check; return (
        <div key={i} className="rounded-xl border border-line bg-card p-2">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} aria-label={`Pilih ikon ${it.t || "fasilitas"}`} title="Pilih ikon"
              className={cx("grid size-10 shrink-0 place-items-center rounded-lg border transition-colors", open === i ? "border-[#c09248] bg-[#fbf1dd] text-[#7a1f3a]" : "border-line-2 text-[#7a1f3a] hover:border-[#c09248]")}><I size={18} /></button>
            <Input aria-label={`${label} ${i + 1}`} value={it.t} placeholder="Nama fasilitas" onChange={(e) => set(i, { t: e.target.value })} />
            <Mini label="Hapus" onClick={() => onChange(items.filter((_, j) => j !== i))}><Trash2 size={15} /></Mini>
          </div>
          {open === i && (
            <div role="radiogroup" aria-label="Ikon" className="mt-2 grid grid-cols-6 gap-1 rounded-lg bg-paper p-1.5">
              {Object.entries(FAC_ICONS).map(([k, v]) => { const on = it.icon === k; return (
                <button key={k} type="button" role="radio" aria-checked={on} aria-label={v.label} title={v.label} onClick={() => { set(i, { icon: k }); setOpen(null); }}
                  className={cx("grid aspect-square place-items-center rounded-md transition-colors", on ? "bg-[#7a1f3a] text-white" : "text-ink-2 hover:bg-card hover:text-[#7a1f3a]")}><v.icon size={17} /></button>
              ); })}
            </div>
          )}
        </div>
      ); })}</div>
      <Button size="sm" variant="ghost" className="mt-2" icon={<Plus size={15} />} onClick={() => { onChange([...items, { t: "", icon: "lain" }]); setOpen(items.length); }} disabled={items.length >= 12}>Tambah fasilitas</Button>
    </fieldset>
  );
}

/* ===== Tombol & tujuannya: dipilih dari daftar, bukan diketik ===== */
const enc = (t: LinkTarget) => (t.kind === "page" ? `page:${t.pageId}` : t.kind === "section" ? `section:${t.pageId}:${t.blockId}` : t.kind);
function dec(v: string, prev: LinkTarget): LinkTarget {
  const [k, a, b] = v.split(":");
  if (k === "page") return { kind: "page", pageId: a };
  if (k === "section") return { kind: "section", pageId: a, blockId: b };
  if (k === "whatsapp") return { kind: "whatsapp", text: prev.kind === "whatsapp" ? prev.text : "" };
  if (k === "url") return { kind: "url", url: prev.kind === "url" ? prev.url : "https://" };
  return { kind: k as any };
}
export function CtaEditor({ label, value, onChange, site }: { label: string; value: Cta; onChange: (c: Cta) => void; site: Site }) {
  const t = value.to;
  const urlErr = t.kind === "url" && !/^https?:\/\/\S+\.\S+/.test(t.url || "") ? "Alamat harus lengkap, contoh https://instagram.com/namaresto" : null;
  const labelErr = t.kind !== "none" && !value.label.trim() ? "Tulis teks tombol, atau pilih Tanpa tombol." : null;
  return (
    <fieldset className="min-w-0 grid gap-2.5 rounded-md border border-line bg-paper/60 p-3">
      <legend className="px-1 text-[0.875rem] font-semibold">{label}</legend>
      <Field label="Teks tombol" error={labelErr}><Input value={value.label} placeholder="Contoh: Pesan sekarang" onChange={(e) => onChange({ ...value, label: e.target.value })} invalid={!!labelErr} /></Field>
      <Field label="Saat diklik, buka">
        <Select value={enc(t)} onChange={(e) => onChange({ ...value, to: dec(e.target.value, t) })}>
          <optgroup label="Tindakan untuk tamu">
            <option value="order">Halaman pesan online (dari meja / bawa pulang)</option>
            <option value="whatsapp">Chat WhatsApp rumah makan</option>
            <option value="phone">Telepon rumah makan</option>
            <option value="maps">Petunjuk arah di Google Maps</option>
          </optgroup>
          <optgroup label="Halaman di website ini">
            {site.pages.map((p) => <option key={p.id} value={`page:${p.id}`}>Halaman: {p.title}</option>)}
          </optgroup>
          <optgroup label="Bagian tertentu (gulir langsung)">
            {site.pages.flatMap((p) => p.blocks.map((b) => <option key={b.id} value={`section:${p.id}:${b.id}`}>{p.title} › {BLOCKS[b.type].label}{b.props.title ? `: ${String(b.props.title).slice(0, 28)}` : ""}</option>))}
          </optgroup>
          <optgroup label="Lainnya">
            <option value="url">Alamat web lain (Instagram, GoFood, dll.)</option>
            <option value="none">Tanpa tombol</option>
          </optgroup>
        </Select>
      </Field>
      {t.kind === "whatsapp" && <Field label="Pesan pembuka (opsional)" hint="Terisi otomatis di WhatsApp tamu."><Input value={t.text || ""} onChange={(e) => onChange({ ...value, to: { kind: "whatsapp", text: e.target.value } })} /></Field>}
      {t.kind === "url" && <Field label="Alamat web" error={urlErr}><Input type="url" inputMode="url" value={t.url} onChange={(e) => onChange({ ...value, to: { kind: "url", url: e.target.value.trim() } })} invalid={!!urlErr} /></Field>}
      {t.kind !== "none" && t.kind !== "url" && <p className="text-[0.75rem] text-ink-3">Tujuan: {resolve(t, { view: { site, settings: {} as any } as any, base: "" }).label}{t.kind === "whatsapp" || t.kind === "phone" || t.kind === "maps" ? " · nomor & alamat dari Pengaturan" : ""}</p>}
    </fieldset>
  );
}

/* ===== Halaman ===== */
function PagesPanel({ site, commit, current, open }: { site: Site; commit: (fn: (s: Site) => void) => void; current: string; open: (id: string) => void }) {
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [del, setDel] = useState<string | null>(null);
  const taken = (slug: string, except?: string) => site.pages.some((p) => p.slug === slug && p.id !== except);
  const newSlug = slugify(title) || "halaman";
  const tErr = adding && title.trim() && taken(newSlug) ? "Sudah ada halaman dengan nama ini." : null;
  const create = () => {
    if (!title.trim() || tErr) return;
    const id = uid("pg-");
    commit((s) => { s.pages.push({ id, title: title.trim(), slug: newSlug, inNav: true, blocks: [{ id: uid("b-"), type: "text", props: { eyebrow: "", title: title.trim(), text: "Tulis isi halaman ini.", button: { label: "", to: { kind: "none" } } } }] }); });
    setAdding(false); setTitle(""); open(id);
  };
  const usedBy = (pid: string) => [...site.pages.flatMap((p) => p.blocks.flatMap((b) => Object.values(b.props))), site.navCta].filter((v: any) => v?.to && (v.to.pageId === pid)).length;
  return (
    <div>
      <ul className="grid gap-2">
        {site.pages.map((p, i) => (
          <li key={p.id} className={cx("rounded-md border p-3", p.id === current ? "border-forest bg-forest-soft/40" : "border-line")}>
            <div className="grid gap-2.5">
              <Field label={i === 0 ? "Nama halaman (beranda)" : "Nama halaman"} error={!p.title.trim() ? "Wajib diisi." : null}>
                <Input value={p.title} onChange={(e) => commit((s) => { const x = s.pages.find((q) => q.id === p.id)!; x.title = e.target.value; if (i > 0) { const sl = slugify(e.target.value) || x.slug; if (!taken(sl, p.id)) x.slug = sl; } })} />
              </Field>
              <p className="text-[0.75rem] text-ink-3">Alamat: …/{p.slug || "(beranda)"}</p>
              <Switch label="Tampil di menu navigasi" checked={p.inNav} onChange={(v) => commit((s) => { s.pages.find((q) => q.id === p.id)!.inNav = v; })} />
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" onClick={() => open(p.id)}>Ubah isi</Button>
                {i > 0 && <Mini label="Geser ke atas di navigasi" onClick={() => commit((s) => { const a = s.pages; const k = a.findIndex((q) => q.id === p.id); if (k > 1) [a[k - 1], a[k]] = [a[k], a[k - 1]]; })} disabled={i <= 1}><ArrowUp size={15} /></Mini>}
                {i > 0 && (del === p.id
                  ? <span className="flex items-center gap-2 text-[0.8125rem]">{usedBy(p.id) > 0 && <span className="text-warn">Dipakai {usedBy(p.id)} tombol.</span>}<Button size="sm" variant="danger" onClick={() => { commit((s) => { s.pages = s.pages.filter((q) => q.id !== p.id); }); setDel(null); if (current === p.id) open(site.pages[0].id); }}>Hapus</Button><Button size="sm" variant="ghost" onClick={() => setDel(null)}>Batal</Button></span>
                  : <Button size="sm" variant="ghost" className="ml-auto text-bad" icon={<Trash2 size={15} />} onClick={() => setDel(p.id)}>Hapus</Button>)}
              </div>
            </div>
          </li>
        ))}
      </ul>
      {adding ? (
        <form className="mt-3 grid gap-2 rounded-md border border-line p-3" onSubmit={(e) => { e.preventDefault(); create(); }}>
          <Field label="Nama halaman baru" hint={title ? `Alamat: …/${newSlug}` : "Contoh: Promo Ramadan, Paket Nasi Kotak"} error={tErr}><Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={30} autoFocus /></Field>
          <div className="flex gap-2"><Button size="sm" type="submit" disabled={!title.trim() || !!tErr}>Buat halaman</Button><Button size="sm" variant="ghost" onClick={() => setAdding(false)}>Batal</Button></div>
        </form>
      ) : <Button block variant="secondary" className="mt-3" icon={<Plus size={16} />} onClick={() => setAdding(true)} disabled={site.pages.length >= 8}>Tambah halaman</Button>}
    </div>
  );
}

/* ===== Header: logo, nama, tombol navigasi ===== */
async function shrinkImage(file: File, size = 192): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = url; });
    const c = document.createElement("canvas"); c.width = c.height = size;
    const g = c.getContext("2d")!; const s = Math.min(img.width, img.height);
    g.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
    const webp = c.toDataURL("image/webp", 0.86);
    return webp.startsWith("data:image/webp") ? webp : c.toDataURL("image/png");
  } finally { URL.revokeObjectURL(url); }
}
function HeaderPanel({ site, commit, ws, onBack }: { site: Site; commit: (fn: (s: Site) => void) => void; ws: any; onBack: () => void }) {
  const [err, setErr] = useState<string | null>(null);
  const view = { ...publicView(ws), site };
  const pick = async (f?: File) => {
    setErr(null); if (!f) return;
    if (!f.type.startsWith("image/")) return setErr("Pilih berkas gambar (PNG, JPG, atau WebP).");
    if (f.size > 8 * 1024 * 1024) return setErr("Gambar terlalu besar. Maksimal 8 MB.");
    try { const d = await shrinkImage(f); commit((s) => { s.logo = d; }); } catch { setErr("Gambar tidak bisa dibaca. Coba berkas lain."); }
  };
  return (
    <>
      <div className="flex shrink-0 items-center gap-2 border-b border-line p-2">
        <button type="button" onClick={onBack} className="inline-flex h-9 items-center gap-1 rounded-md px-2 text-[0.875rem] font-semibold text-ink-2 hover:bg-paper-2"><ChevronLeft size={17} />Semua bagian</button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        <div className="mb-5 flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-md bg-forest-soft text-forest"><NavIcon size={18} /></span>
          <div><h2 className="font-display text-[1.25rem] leading-tight">Header & navigasi</h2><p className="text-[0.8125rem] text-ink-3">Tetap tampil di atas semua halaman, tidak bisa dihapus.</p></div>
        </div>
        <fieldset className="grid gap-3 rounded-xl border border-line bg-paper/60 p-3">
          <legend className="px-1 text-[0.875rem] font-semibold">Logo</legend>
          <div className="flex items-center gap-4">
            <div style={THEMES[site.theme]?.vars ? Object.fromEntries(Object.entries(THEMES[site.theme].vars).map(([k, v]) => [`--s-${k}`, v])) : undefined}><SiteLogo view={view} size={64} /></div>
            <div className="grid gap-2">
              <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-line-2 bg-card px-3 text-[0.875rem] font-semibold hover:border-forest">
                <Upload size={15} />{site.logo ? "Ganti gambar" : "Unggah logo"}
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
              </label>
              {site.logo && <Button size="sm" variant="ghost" className="text-bad" icon={<Trash2 size={14} />} onClick={() => commit((s) => { delete s.logo; })}>Pakai huruf awal</Button>}
            </div>
          </div>
          <p className="text-[0.75rem] text-ink-3">{site.logo ? "Gambar dipotong persegi dan diperkecil otomatis." : `Belum ada gambar: logo memakai huruf pertama nama, "${(ws.settings.name || "?").charAt(0).toUpperCase()}".`}</p>
          {err && <p role="alert" className="text-[0.8125rem] text-bad">{err}</p>}
        </fieldset>
        <div className="mt-4"><CtaEditor label="Tombol di pojok kanan atas" value={site.navCta} onChange={(c) => commit((s) => { s.navCta = c; })} site={site} /></div>
        <p className="mt-4 text-[0.8125rem] leading-relaxed text-ink-3">Menu halaman di header mengikuti tab <b>Halaman</b> (atur nama & urutan di sana). Nama rumah makan diambil dari <Link to="/app/pengaturan" className="font-semibold text-forest underline underline-offset-2">Pengaturan</Link>.</p>
      </div>
    </>
  );
}

/* ===== Tema & tombol navigasi ===== */
function ThemePanel({ site, commit }: { site: Site; commit: (fn: (s: Site) => void) => void }) {
  return (
    <div className="grid gap-6">
      <fieldset>
        <legend className="mb-2 text-[0.875rem] font-semibold">Tema warna</legend>
        <div className="grid gap-2" role="radiogroup">
          {(Object.keys(THEMES) as SiteTheme[]).map((k) => { const T = THEMES[k]; const on = site.theme === k; return (
            <button key={k} type="button" role="radio" aria-checked={on} onClick={() => commit((s) => { s.theme = k; })} className={cx("flex items-center gap-3 rounded-md border p-3 text-left", on ? "border-forest ring-2 ring-forest/25" : "border-line hover:border-line-2")}>
              <span className="flex overflow-hidden rounded-md border border-black/10">{["bg", "accent", "brass", "soft"].map((c) => <span key={c} className="h-9 w-5" style={{ background: T.vars[c] }} />)}</span>
              <span className="min-w-0 flex-1"><span className={cx("block font-semibold", T.serif && "font-display text-[1.05rem]")}>{T.name}</span><span className="block text-[0.8125rem] text-ink-3">{T.desc}</span></span>
              {on && <Check size={18} className="text-forest" />}
            </button>
          ); })}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-[0.875rem] font-semibold">Huruf</legend>
        <div className="grid gap-2" role="radiogroup">
          {(Object.keys(FONTS) as SiteFont[]).map((k) => { const F = FONTS[k]; const on = (site.font || "klasik") === k; return (
            <button key={k} type="button" role="radio" aria-checked={on} onClick={() => commit((s) => { s.font = k; })} className={cx("flex items-center gap-3 rounded-md border p-3 text-left", on ? "border-forest ring-2 ring-forest/25" : "border-line hover:border-line-2")}>
              <span className="grid size-11 shrink-0 place-items-center rounded-md bg-paper text-[1.4rem]" style={{ fontFamily: F.display }}>Aa</span>
              <span className="min-w-0 flex-1"><span className="block text-[1.1rem] leading-tight" style={{ fontFamily: F.display }}>{F.name}</span><span className="block text-[0.8125rem] text-ink-3" style={{ fontFamily: F.body }}>{F.desc}</span></span>
              {on && <Check size={18} className="text-forest" />}
            </button>
          ); })}
        </div>
      </fieldset>
      <div className="grid gap-3">
        <Field label="Ukuran judul"><Segmented size="sm" label="Ukuran judul" value={site.headScale || "m"} onChange={(v) => commit((s) => { s.headScale = v; })} options={[{ value: "s", label: "Kecil" }, { value: "m", label: "Sedang" }, { value: "l", label: "Besar" }]} /></Field>
        <Field label="Ketebalan judul"><Segmented size="sm" label="Ketebalan judul" value={site.headWeight || "regular"} onChange={(v) => commit((s) => { s.headWeight = v; })} options={[{ value: "light", label: "Tipis" }, { value: "regular", label: "Normal" }, { value: "bold", label: "Tebal" }]} /></Field>
      </div>
      <p className="text-[0.8125rem] leading-relaxed text-ink-3">Logo & tombol pojok kanan atas diatur di bagian <b>Header & navigasi</b>. Alamat, nomor WhatsApp, dan jam buka diambil dari <Link to="/app/pengaturan" className="font-semibold text-forest underline underline-offset-2">Pengaturan</Link>.</p>
    </div>
  );
}

/* ===== Pilih hidangan: otomatis atau manual ===== */
function MenuPicker({ label, props, setProp, menu, withCount }: { label: string; props: Record<string, any>; setProp: (k: string | Record<string, any>, v?: any) => void; menu: MenuItem[]; withCount: boolean }) {
  const mode: "auto" | "manual" = props.mode === "manual" ? "manual" : "auto";
  const ids: string[] = props.ids || [];
  const [q, setQ] = useState("");
  const list = menu.filter((m) => m.active && (!q || m.name.toLowerCase().includes(q.toLowerCase())));
  const toggle = (id: string) => setProp("ids", ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
  return (
    <fieldset className="min-w-0 grid gap-3 rounded-xl border border-line bg-paper/60 p-3">
      <legend className="px-1 text-[0.875rem] font-semibold">{label}</legend>
      <Segmented size="sm" label={label} value={mode} onChange={(v) => setProp({ mode: v, ids: v === "manual" && !ids.length ? menu.filter((m) => m.active && m.featured).map((m) => m.id) : ids })}
        options={[{ value: "auto", label: "Otomatis" }, { value: "manual", label: "Pilih sendiri" }]} />
      {mode === "auto" ? (
        <>
          {withCount ? (() => {
            const fav = menu.filter((m) => m.active && m.featured);
            const auto = (fav.length ? fav : menu.filter((m) => m.active).sort((a, b) => b.price - a.price)).slice(0, props.count || 3);
            return (
              <div className="grid gap-2 rounded-lg bg-card p-3 text-[0.8125rem] leading-relaxed text-ink-2">
                <p className="flex gap-2"><Info size={15} className="mt-0.5 shrink-0 text-[#a8772f]" /><span><b>Kenapa otomatis?</b> Hidangan diambil dari menu yang Anda beri tanda <b>bintang “Andalan”</b> di <Link to="/app/menu" className="font-semibold text-forest underline underline-offset-2">Menu & resep</Link>{fav.length ? "" : " (belum ada, jadi dipakai menu termahal)"}. Mengubah tanda bintang langsung mengubah website, dan menu yang bahannya habis otomatis berlabel “Habis”.</span></p>
                <p className="text-ink-3">Tampil sekarang: {auto.map((m) => m.name).join(", ") || "—"}</p>
              </div>
            );
          })() : <p className="text-[0.8125rem] text-ink-3">Semua menu aktif, dikelompokkan per kategori. Menu baru langsung ikut tampil.</p>}
          {withCount && <Field label="Jumlah hidangan"><Stepper label="Jumlah hidangan" value={props.count || 3} min={1} max={6} onChange={(v) => setProp("count", v)} /></Field>}
        </>
      ) : (
        <>
          <label className="relative block"><span className="sr-only">Cari menu</span><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari menu…" /></label>
          <ul className="grid max-h-60 gap-1 overflow-y-auto pr-1 scroll-thin">
            {list.map((m) => { const on = ids.includes(m.id); return (
              <li key={m.id}><label className={cx("flex cursor-pointer items-center gap-2.5 rounded-lg border px-2.5 py-2 text-[0.875rem] transition-colors", on ? "border-[#c09248] bg-[#fbf1dd]" : "border-transparent hover:bg-paper-2")}>
                <input type="checkbox" checked={on} onChange={() => toggle(m.id)} className="size-4 accent-[#7a1f3a]" />
                <span className="min-w-0 flex-1 truncate">{m.name}</span>{on && <span className="text-[0.75rem] font-semibold text-[#a8772f] num">#{ids.indexOf(m.id) + 1}</span>}
              </label></li>); })}
          </ul>
          <p className="text-[0.75rem] text-ink-3">{ids.length} dipilih · urutan tampil mengikuti urutan dicentang.</p>
        </>
      )}
    </fieldset>
  );
}

/* ===== Jam buka: otomatis dari Pengaturan atau jadwal khusus ===== */
function HoursEditor({ props, setProp }: { props: Record<string, any>; setProp: (k: string | Record<string, any>, v?: any) => void }) {
  const ws = useWs((s) => s.ws)!;
  const mode: "auto" | "manual" = props.mode === "manual" ? "manual" : "auto";
  const rows: { day: string; open: string; close: string; closed?: boolean }[] = props.rows || [];
  const set = (i: number, p: Partial<(typeof rows)[number]>) => setProp("rows", rows.map((r, j) => (j === i ? { ...r, ...p } : r)));
  return (
    <fieldset className="min-w-0 grid gap-3 rounded-xl border border-line bg-paper/60 p-3">
      <legend className="px-1 text-[0.875rem] font-semibold">Jadwal</legend>
      <Segmented size="sm" label="Sumber jadwal" value={mode} onChange={(v) => setProp({ mode: v, rows: v === "manual" && !rows.length ? ws.settings.hours.map((h) => ({ ...h })) : rows })}
        options={[{ value: "auto", label: "Otomatis" }, { value: "manual", label: "Atur sendiri" }]} />
      {mode === "auto" ? <p className="text-[0.8125rem] text-ink-3">Ikut <Link to="/app/pengaturan" className="font-semibold text-forest underline underline-offset-2">Pengaturan › Jam buka</Link>. Hari ini ditandai otomatis.</p> : (
        <>
          <ul className="grid gap-2">
            {rows.map((r, i) => (
              <li key={i} className="grid gap-2 rounded-lg border border-line bg-card p-2">
                <div className="flex gap-2"><Input aria-label={`Hari ${i + 1}`} value={r.day} onChange={(e) => set(i, { day: e.target.value })} placeholder="Senin, atau Libur Natal" /><Mini label="Hapus baris" onClick={() => setProp("rows", rows.filter((_, j) => j !== i))}><Trash2 size={15} /></Mini></div>
                <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
                  <Input aria-label={`Buka ${r.day}`} type="time" value={r.open} disabled={r.closed} onChange={(e) => set(i, { open: e.target.value })} />
                  <span className="text-ink-3">–</span>
                  <Input aria-label={`Tutup ${r.day}`} type="time" value={r.close} disabled={r.closed} onChange={(e) => set(i, { close: e.target.value })} />
                </div>
                <label className="flex items-center gap-2 text-[0.8125rem]"><input type="checkbox" checked={!!r.closed} onChange={(e) => set(i, { closed: e.target.checked })} className="size-4 accent-[#7a1f3a]" />Tutup di hari ini</label>
              </li>
            ))}
          </ul>
          <Button size="sm" variant="ghost" icon={<Plus size={15} />} onClick={() => setProp("rows", [...rows, { day: "", open: "09:00", close: "21:00" }])} disabled={rows.length >= 10}>Tambah baris</Button>
        </>
      )}
    </fieldset>
  );
}

/* ===== Kartu kontak per platform ===== */
const ORDER_P: ContactPlatform[] = ["lokasi", "whatsapp", "telepon", "instagram", "facebook", "tiktok", "youtube", "x"];
function ContactsEditor({ items, onChange, site }: { items: ContactItem[]; onChange: (v: ContactItem[]) => void; site: Site }) {
  const set = (i: number, p: Partial<ContactItem>) => onChange(items.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const used = new Set(items.map((x) => x.platform));
  const next = ORDER_P.find((p) => !used.has(p));
  return (
    <fieldset className="min-w-0 grid gap-3">
      <legend className="mb-1.5 text-[0.875rem] font-semibold">Kartu kontak</legend>
      {items.map((it, i) => {
        const P = PLATFORMS[it.platform];
        const kind = it.to.kind === "page" || it.to.kind === "section" ? "page" : it.to.kind === "url" ? "url" : "auto";
        const urlErr = kind === "url" && !/^https?:\/\/\S+\.\S+/.test((it.to as any).url || "") ? "Alamat harus lengkap, contoh https://instagram.com/namaresto" : null;
        return (
          <div key={i} className="grid gap-2.5 rounded-xl border border-line bg-paper/60 p-3">
            <div className="flex items-center gap-2">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[linear-gradient(135deg,#4a0f24,#7a1f3a)] text-[#f6e7bf]"><PlatformIcon p={it.platform} size={17} /></span>
              <Select aria-label={`Platform kartu ${i + 1}`} value={it.platform} onChange={(e) => { const np = e.target.value as ContactPlatform; set(i, { platform: np, to: PLATFORMS[np].auto || (it.to.kind === "url" || it.to.kind === "page" ? it.to : { kind: "url", url: "https://" }) }); }}>
                {ORDER_P.map((p) => <option key={p} value={p}>{PLATFORMS[p].label}</option>)}
              </Select>
              <Mini label="Naikkan" onClick={() => { const a = [...items]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; onChange(a); }} disabled={i === 0}><ArrowUp size={15} /></Mini>
              <Mini label="Hapus kartu" onClick={() => onChange(items.filter((_, j) => j !== i))}><Trash2 size={15} /></Mini>
            </div>
            <Field label="Teks di kartu" hint={P.auto && !it.text ? "Kosong = otomatis dari Pengaturan." : undefined}><Input value={it.text} placeholder={P.ph} onChange={(e) => set(i, { text: e.target.value })} /></Field>
            <Field label="Saat diklik, buka">
              <Select value={kind === "page" ? `page:${(it.to as any).pageId}` : kind} onChange={(e) => { const v = e.target.value; if (v === "auto") set(i, { to: P.auto! }); else if (v === "url") set(i, { to: { kind: "url", url: it.to.kind === "url" ? it.to.url : "https://" } }); else set(i, { to: { kind: "page", pageId: v.slice(5) } }); }}>
                {P.auto && <option value="auto">Otomatis: {resolve(P.auto, { view: { site, settings: {} as any } as any, base: "" }).label}</option>}
                <optgroup label="Halaman di website ini">{site.pages.map((p) => <option key={p.id} value={`page:${p.id}`}>Halaman: {p.title}</option>)}</optgroup>
                <option value="url">URL kustom…</option>
              </Select>
            </Field>
            {kind === "url" && <Field label="URL" error={urlErr}><Input type="url" inputMode="url" value={(it.to as any).url || ""} onChange={(e) => set(i, { to: { kind: "url", url: e.target.value.trim() } })} invalid={!!urlErr} placeholder="https://" /></Field>}
          </div>
        );
      })}
      <Button size="sm" variant="ghost" icon={<Plus size={15} />} disabled={!next || items.length >= 8} onClick={() => next && onChange([...items, { platform: next, text: "", to: PLATFORMS[next].auto || { kind: "url", url: "https://" } }])}>Tambah kartu{next ? ` (${PLATFORMS[next].label})` : ""}</Button>
    </fieldset>
  );
}
