import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft, ArrowRight, Eye, EyeOff, LogIn, KeyRound, Search, Store, UtensilsCrossed, ChefHat, CalendarCheck2,
  Wallet, Globe2, Check, Building2, UserPlus, Users, RefreshCcw, MapPin, Hash,
} from "lucide-react";
import { useWs, useMe, DEMO_PASSWORD, ensureDemo, fetchDirectory, type DirEntry } from "../../store/ws";
import { ROLE_LABEL } from "../../domain/roles";
import type { Role } from "../../domain/types";
import { DomainError } from "../../domain/reducer";
import { Logo, LogoMark } from "../../ui/Logo";
import { Avatar } from "../Shell";
import { Button, Field, Input, Stepper, Switch } from "../../ui/kit";
import { ThemeToggle } from "../../ui/theme";
import { LangToggle } from "../../ui/lang";
import { cx } from "../../lib/format";

const ORDER: Role[] = ["owner", "deputy", "cashier", "chef", "waiter"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/** entri tetap untuk rumah makan contoh, supaya selalu ada di daftar meski perangkat ini belum pernah membukanya */
const DEMO: DirEntry = { id: "__demo", name: "Maison Céleste", city: "Semarang", tagline: "Rumah makan contoh berisi data lengkap", slug: "maison-celeste", logoText: "", logo: "", theme: "maison", published: true, demo: true, tables: 12, floors: 2 };

/* Halaman masuk & daftar MaisonGrid.
   - Masuk › Staf/pemilik: pilih rumah makan → email & kata sandi (akun contoh tersedia di rumah makan contoh).
   - Masuk › Tamu: pilih rumah makan → dibawa ke websitenya untuk booking atau memesan.
   - Daftar: membuat akun pemilik beserta rumah makan baru. */
export default function Auth() {
  const [sp, setSp] = useSearchParams();
  const mode: "masuk" | "daftar" = sp.get("daftar") ? "daftar" : "masuk";
  const setMode = (m: "masuk" | "daftar") => {
    const n = new URLSearchParams(sp);
    if (m === "daftar") n.set("daftar", "1"); else n.delete("daftar");
    setSp(n, { replace: true });
  };

  return (
    <div className="min-h-dvh bg-paper lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <BrandPanel mode={mode} />
      <main className="flex min-h-dvh flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between gap-3 px-5 md:px-8">
          <Link to="/" aria-label="Beranda MaisonGrid" className="lg:hidden"><Logo size={34} /></Link>
          <Link to="/" className="hidden items-center gap-1.5 rounded-full px-3 py-2 text-[0.875rem] font-semibold text-ink-2 transition hover:bg-paper-2 hover:text-ink lg:inline-flex"><ArrowLeft size={16} />Beranda</Link>
          <div className="flex items-center gap-1.5">
            <LangToggle />
            <ThemeToggle />
          </div>
        </header>
        <div className="flex flex-1 flex-col items-center px-5 pt-4 pb-10 md:px-8 lg:justify-center lg:pt-0">
          <div className="w-full max-w-[500px]">
            <PillToggle label="Masuk atau daftar" value={mode} onChange={setMode}
              options={[{ value: "masuk", label: "Masuk", icon: <LogIn size={17} /> }, { value: "daftar", label: "Daftar", icon: <UserPlus size={17} /> }]} />
            <div key={mode} className="anim-rise mt-7">
              {mode === "masuk" ? <SignIn /> : <Register />}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

/* ---------- Panel merek (layar lebar) ---------- */
function BrandPanel({ mode }: { mode: "masuk" | "daftar" }) {
  return (
    <aside className="relative hidden overflow-hidden bg-[radial-gradient(120%_90%_at_15%_0%,#6a1830,#2c0d19_55%,#150a10)] text-[#f6ecdd] lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:px-10 lg:py-8 xl:px-14 [@media(max-height:700px)]:lg:py-6">
      <div aria-hidden className="pointer-events-none absolute -top-40 -right-40 size-[520px] rounded-full border border-[#d4a857]/15" />
      <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 size-[360px] rounded-full border border-[#d4a857]/20" />
      <div aria-hidden className="pointer-events-none absolute -bottom-32 -left-20 size-[420px] rounded-full bg-[#d4a857]/[0.06] blur-3xl" />
      <Link to="/" aria-label="Beranda MaisonGrid" className="relative w-fit"><Logo invert /></Link>

      <div className="relative my-auto min-h-0 py-8 [@media(max-height:700px)]:py-4">
        <p className="text-[0.75rem] font-semibold tracking-[0.24em] uppercase text-[#d9b46a]">{mode === "masuk" ? "Selamat datang kembali" : "Mulai gratis"}</p>
        <h1 className="mt-3 max-w-[16ch] font-display text-[clamp(2.25rem,min(3.4vw,6.2vh),3.1rem)] leading-[1.04] font-medium text-[#fffaf3]">
          {mode === "masuk" ? "Rumah makanmu sudah menunggu." : "Buka rumah makanmu dalam dua menit."}
        </h1>
        <p className="mt-4 max-w-[44ch] text-[1rem] leading-relaxed text-[#e8d7c0] [@media(max-height:620px)]:mt-3 [@media(max-height:620px)]:text-[0.9375rem]">
          {mode === "masuk"
            ? "Setiap peran langsung melihat pekerjaannya sendiri: koki ke dapur, kasir ke meja kasir, pelayan ke ruang makan."
            : "Isi nama rumah makan dan akun pemilik. Meja, lantai, dan menu contoh disiapkan otomatis, bisa diubah kapan saja."}
        </p>

        {/* cuplikan layar sungguhan dalam bentuk kartu kecil */}
        <div aria-hidden className="relative mt-9 h-[292px] max-w-[470px] origin-top-left [@media(max-height:860px)]:mt-6 [@media(max-height:860px)]:mb-[-58px] [@media(max-height:860px)]:scale-[0.8] [@media(max-height:740px)]:mt-5 [@media(max-height:740px)]:mb-[-102px] [@media(max-height:740px)]:scale-[0.65] [@media(max-height:659px)]:hidden">
          <MiniCard className="absolute top-0 left-0 w-[60%] -rotate-[1.5deg]" icon={<ChefHat size={15} />} title="Dapur · P-024" tag="Dimasak" tagTone="amber">
            <ul className="grid gap-1 text-[0.8125rem] text-[#5a4148]">
              <li className="flex justify-between"><span>2× Nasi Rendang Sapi</span><span className="text-[#9b7b5a]">6 mnt</span></li>
              <li className="flex justify-between"><span>1× Es Jeruk Peras</span><span className="text-[#2f7a55]">Siap</span></li>
            </ul>
          </MiniCard>
          <MiniCard className="absolute top-[116px] right-0 w-[56%] rotate-[1.5deg]" icon={<CalendarCheck2 size={15} />} title="Booking R-007" tag="Lunas QRIS" tagTone="green">
            <p className="text-[0.8125rem] text-[#5a4148]">Meja A2 · Sabtu 19.00 · 4 orang</p>
          </MiniCard>
          <MiniCard className="absolute bottom-0 left-[4%] w-[50%] -rotate-[0.5deg]" icon={<Wallet size={15} />} title="Pemasukan hari ini" tag="+12%" tagTone="green">
            <div className="flex items-end justify-between gap-3">
              <span className="font-display text-[1.35rem] leading-none font-semibold text-[#3a0d1d]">Rp 4,2 jt</span>
              <span aria-hidden className="flex h-7 items-end gap-[3px]">{[40, 62, 48, 75, 58, 90, 100].map((h, i) => <span key={i} style={{ height: `${h}%` }} className="w-[5px] rounded-t-[2px] bg-gradient-to-t from-[#8c2443] to-[#d9a85a]" />)}</span>
            </div>
          </MiniCard>
        </div>
      </div>

      <ul className="relative grid grid-cols-3 gap-4 border-t border-white/10 pt-5 text-[0.8125rem] text-[#dcc8b2]">
        <li className="flex items-center gap-2"><UtensilsCrossed size={15} className="shrink-0 text-[#d9b46a]" />Pesanan & dapur</li>
        <li className="flex items-center gap-2"><Globe2 size={15} className="shrink-0 text-[#d9b46a]" />Website & booking</li>
        <li className="flex items-center gap-2"><Wallet size={15} className="shrink-0 text-[#d9b46a]" />Kasir & keuangan</li>
      </ul>
    </aside>
  );
}

function MiniCard({ className, icon, title, tag, tagTone, children }: { className?: string; icon: ReactNode; title: string; tag: string; tagTone: "amber" | "green"; children: ReactNode }) {
  return (
    <div className={cx("rounded-2xl border border-[#ecdcc4] bg-[#fffaf2] p-3.5 shadow-[0_18px_40px_-18px_rgba(0,0,0,.6)] transition duration-300 hover:-translate-y-1 hover:rotate-0", className)}>
      <div className="mb-2 flex items-center gap-2">
        <span className="grid size-7 place-items-center rounded-lg bg-[#f4e3e8] text-[#7a1f3a]">{icon}</span>
        <span className="min-w-0 flex-1 text-[0.8125rem] leading-tight font-semibold text-[#3a0d1d]">{title}</span>
        <span className={cx("rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold", tagTone === "green" ? "bg-[#e1f1e7] text-[#23704a]" : "bg-[#fbeccd] text-[#8a5a12]")}>{tag}</span>
      </div>
      {children}
    </div>
  );
}

/* ---------- Saklar bergeser (Masuk | Daftar, Staf | Tamu) ---------- */
function PillToggle<T extends string>({ value, onChange, options, label, size = "lg" }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; icon?: ReactNode }[]; label: string; size?: "lg" | "md" }) {
  const i = Math.max(0, options.findIndex((o) => o.value === value));
  return (
    <div role="tablist" aria-label={label} className={cx("relative grid rounded-full border border-line bg-paper-2 p-1", size === "lg" ? "h-[52px]" : "h-11")} style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      <span aria-hidden className="absolute inset-y-1 left-1 rounded-full bg-[linear-gradient(135deg,#5a1428,#8c2443)] shadow-[0_8px_18px_-8px_rgba(122,31,58,.7)] transition-transform duration-300 ease-[cubic-bezier(.2,.8,.2,1)]"
        style={{ width: `calc((100% - 0.5rem) / ${options.length})`, transform: `translateX(${i * 100}%)` }} />
      {options.map((o) => (
        <button key={o.value} type="button" role="tab" aria-selected={o.value === value} onClick={() => onChange(o.value)}
          className={cx("relative z-10 inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-colors", size === "lg" ? "text-[1rem]" : "text-[0.9rem]",
            o.value === value ? "text-[#fff7ec]" : "text-ink-2 hover:text-ink")}>
          {o.icon}{o.label}
        </button>
      ))}
    </div>
  );
}

/* ---------- Masuk ---------- */
function SignIn() {
  const [sp, setSp] = useSearchParams();
  const as: "staf" | "tamu" = sp.get("sebagai") === "tamu" ? "tamu" : "staf";
  const setAs = (v: "staf" | "tamu") => { const n = new URLSearchParams(sp); if (v === "tamu") n.set("sebagai", "tamu"); else n.delete("sebagai"); setSp(n, { replace: true }); };
  const ws = useWs((s) => s.ws);
  const status = useWs((s) => s.status);
  const boot = useWs((s) => s.boot);
  const nav = useNavigate();
  const wsParam = sp.get("ws");
  // rumah makan yang dipilih untuk masuk staf: dari ?ws=, atau rumah makan terakhir di perangkat ini
  const [picked, setPicked] = useState<string | null>(wsParam);
  const [opening, setOpening] = useState<string | null>(null);
  const [openErr, setOpenErr] = useState<string | null>(null);

  useEffect(() => { if (wsParam) { setPicked(wsParam); boot(wsParam); } }, [wsParam]);

  const choose = async (e: DirEntry) => {
    setOpening(e.id); setOpenErr(null);
    try {
      const id = e.id === "__demo" ? await ensureDemo() : e.id;
      if (as === "tamu") {
        // tamu dibawa ke website rumah makan (atau halaman pesan bila website belum terbit)
        const slug = e.id === "__demo" ? useWs.getState().ws?.settings.slug || e.slug : e.slug;
        nav(e.published ? `/s/${slug || "rumah-makan"}-${id}` : `/tamu/${id}`);
        return;
      }
      await boot(id);
      if (useWs.getState().ws?.id !== id) throw new Error();
      setPicked(id);
      const n = new URLSearchParams(sp); n.set("ws", id); setSp(n, { replace: true });
    } catch {
      setOpenErr("Rumah makan ini belum bisa dibuka. Periksa koneksi lalu coba lagi.");
    } finally { setOpening(null); }
  };

  const ready = as === "staf" && picked && ws?.id === picked && status === "ready";

  return (
    <>
      <h2 className="font-display text-[2.1rem] leading-tight font-medium">Masuk</h2>
      <p className="mt-1.5 text-[0.975rem] text-ink-2">{as === "staf" ? "Untuk pemilik dan karyawan rumah makan." : "Pilih rumah makan, lalu booking meja atau pesan dari websitenya."}</p>
      <div className="mt-5">
        <PillToggle size="md" label="Masuk sebagai" value={as} onChange={(v) => { setAs(v); setOpenErr(null); }}
          options={[{ value: "staf", label: "Pemilik / staf", icon: <Store size={16} /> }, { value: "tamu", label: "Tamu", icon: <UtensilsCrossed size={16} /> }]} />
      </div>
      {openErr && <p role="alert" className="mt-4 rounded-xl border border-bad/30 bg-bad-soft px-3.5 py-2.5 text-[0.875rem] text-bad">{openErr}</p>}
      <div className="mt-6">
        {ready ? (
          <StaffForm onSwitch={() => { setPicked(null); const n = new URLSearchParams(sp); n.delete("ws"); setSp(n, { replace: true }); }} />
        ) : as === "staf" && picked && status === "loading" ? (
          <div className="grid place-items-center rounded-2xl border border-line bg-card py-12"><span className="size-6 animate-spin rounded-full border-2 border-forest border-t-transparent" /></div>
        ) : (
          <Directory guest={as === "tamu"} onPick={choose} opening={opening} />
        )}
      </div>
    </>
  );
}

/** Daftar rumah makan terdaftar di MaisonGrid, bisa dicari. */
function Directory({ guest, onPick, opening }: { guest: boolean; onPick: (e: DirEntry) => void; opening: string | null }) {
  const [list, setList] = useState<DirEntry[] | null>(null);
  const [err, setErr] = useState(false);
  const [q, setQ] = useState("");
  const [code, setCode] = useState("");
  const [codeErr, setCodeErr] = useState<string | null>(null);
  const load = () => { setErr(false); setList(null); fetchDirectory().then(setList).catch(() => { setErr(true); setList([]); }); };
  useEffect(load, []);

  const all = useMemo(() => {
    const l = list || [];
    // rumah makan contoh perangkat ini menggantikan entri contoh bawaan
    const mine = l.find((x) => x.demo);
    const rest = l.filter((x) => !x.demo);
    return [mine ? { ...DEMO, ...mine, id: "__demo" } : DEMO, ...rest];
  }, [list]);
  // nama + kota yang sama persis: tampilkan potongan kode supaya tetap bisa dibedakan
  const twin = useMemo(() => { const c = new Map<string, number>(); all.forEach((x) => { const k = `${x.name}|${x.city}`.toLowerCase(); c.set(k, (c.get(k) || 0) + 1); }); return (x: DirEntry) => (c.get(`${x.name}|${x.city}`.toLowerCase()) || 0) > 1; }, [all]);
  const shown = all.filter((x) => !q.trim() || `${x.name} ${x.city}`.toLowerCase().includes(q.trim().toLowerCase()));

  const join = (e: React.FormEvent) => {
    e.preventDefault();
    const c = code.trim().toLowerCase().replace(/^.*[?&]ws=/, "").replace(/[^a-z0-9]/g, "");
    if (c.length < 8) { setCodeErr("Kode berisi 8–24 huruf atau angka. Pemilik bisa melihatnya di Pengaturan › Perangkat."); return; }
    setCodeErr(null);
    onPick({ ...DEMO, id: c, demo: false, name: "", published: false });
  };

  return (
    <section aria-label="Pilih rumah makan">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h3 className="font-sans text-[1.0625rem] font-semibold">Pilih rumah makan</h3>
          <p className="text-[0.875rem] text-ink-3">{guest ? "Kamu akan dibawa ke website rumah makan ini." : "Rumah makan tempatmu bekerja."}</p>
        </div>
        {all.length > 3 && <span className="shrink-0 text-[0.8125rem] text-ink-3">{all.length} terdaftar</span>}
      </div>
      {all.length > 4 && (
        <div className="mt-3"><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama atau kota" prefix={<Search size={17} />} aria-label="Cari rumah makan" /></div>
      )}
      <ul className="mt-3 grid max-h-[min(420px,52dvh)] gap-2 overflow-y-auto overscroll-contain p-0.5">
        {shown.map((e) => (
          <li key={e.id}>
            <button type="button" disabled={!!opening} onClick={() => onPick(e)}
              className="group flex w-full items-center gap-3.5 rounded-2xl border border-line bg-card p-3 text-left transition duration-200 hover:-translate-y-px hover:border-[#c9a46a] hover:shadow-[0_12px_28px_-16px_rgba(122,31,58,.45)] disabled:opacity-60">
              <RestoMark e={e} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate text-[1rem] font-semibold">{e.name}</span>
                  {e.demo && <span className="shrink-0 rounded-full bg-brass-soft px-2 py-0.5 text-[0.6875rem] font-semibold text-[#7d5718]">Contoh</span>}
                </span>
                <span className="mt-0.5 flex items-center gap-3 text-[0.8125rem] text-ink-3">
                  {e.city && <span className="inline-flex items-center gap-1 truncate"><MapPin size={13} />{e.city}</span>}
                  {e.tables > 0 && <span className="inline-flex shrink-0 items-center gap-1"><Hash size={13} />{e.tables} meja</span>}
                  {guest && !e.published && <span className="shrink-0">Pesan dari HP</span>}
                  {twin(e) && !e.demo && <span className="shrink-0 font-mono text-[0.75rem]">#{e.id.slice(-4)}</span>}
                </span>
              </span>
              {opening === e.id ? <span className="size-5 shrink-0 animate-spin rounded-full border-2 border-forest border-t-transparent" /> : <ArrowRight size={18} className="shrink-0 text-ink-3 transition group-hover:translate-x-0.5 group-hover:text-forest" />}
            </button>
          </li>
        ))}
        {list === null && [0, 1].map((i) => <li key={i} className="h-[70px] animate-pulse rounded-2xl bg-paper-2" />)}
        {list && shown.length === 0 && <li className="rounded-2xl border border-dashed border-line px-4 py-6 text-center text-[0.9rem] text-ink-3">Tidak ada rumah makan dengan nama “{q}”.</li>}
      </ul>
      {err && (
        <p className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-paper-2 px-3.5 py-2.5 text-[0.875rem] text-ink-2">
          Daftar lengkap belum termuat.
          <button type="button" onClick={load} className="inline-flex items-center gap-1.5 font-semibold text-forest hover:underline"><RefreshCcw size={14} />Coba lagi</button>
        </p>
      )}
      {!guest && (
        <form onSubmit={join} noValidate className="mt-5 rounded-2xl border border-line bg-paper-2/60 p-4">
          <label htmlFor="code" className="flex items-center gap-2 text-[0.9375rem] font-semibold"><Building2 size={16} className="text-brass" />Punya kode rumah makan?</label>
          <p className="mt-0.5 text-[0.8125rem] text-ink-3">Untuk rumah makan yang belum tampil di daftar. Minta kodenya ke pemilik.</p>
          <div className="mt-3 flex gap-2">
            <Input id="code" value={code} invalid={!!codeErr} onChange={(e) => { setCode(e.target.value); setCodeErr(null); }} placeholder="contoh: k3v9x2m1pq" autoCapitalize="none" className="flex-1" />
            <Button type="submit" variant="secondary" loading={!!opening && opening !== "__demo" && !all.some((x) => x.id === opening)}>Buka</Button>
          </div>
          {codeErr && <p className="mt-1.5 text-[0.8125rem] text-bad">{codeErr}</p>}
        </form>
      )}
    </section>
  );
}

function RestoMark({ e }: { e: DirEntry }) {
  if (e.demo) return <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl"><LogoMark size={48} /></span>;
  if (e.logo) return <img src={e.logo} alt="" className="size-12 shrink-0 rounded-xl border border-line bg-white object-contain p-1" />;
  const ini = (e.logoText || e.name).split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[linear-gradient(140deg,#3a0d1d,#8c2443)] font-display text-[1.15rem] font-semibold text-[#f3d9a4]">{ini || "R"}</span>;
}

function StaffForm({ onSwitch }: { onSwitch: () => void }) {
  const ws = useWs((s) => s.ws)!;
  const login = useWs((s) => s.login);
  const me = useMe();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState<{ email?: string; pw?: string; form?: string }>({});
  const [busy, setBusy] = useState<string | null>(null);

  const go = async (em: string, p: string, key: string) => {
    setBusy(key);
    const r = await login(em, p);
    setBusy(null);
    if (r.ok) nav("/app", { replace: true });
    else setErr({ form: r.error });
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: typeof err = {};
    if (!EMAIL_RE.test(email.trim())) er.email = "Tulis email yang terdaftar, misalnya nama@rumahmakan.id.";
    if (!pw) er.pw = "Tulis kata sandimu.";
    setErr(er);
    if (!er.email && !er.pw) go(email, pw, "form");
  };
  const demoPeople = ws.demo ? ORDER.flatMap((r) => ws.staff.filter((s) => s.role === r && s.active && !s.removed && s.email)) : [];

  return (
    <div className="grid gap-6">
      <div className="flex items-center gap-3.5 rounded-2xl border border-line bg-card p-3">
        <RestoMark e={{ ...DEMO, id: ws.id, name: ws.settings.name, logo: ws.site?.logo || "", logoText: ws.settings.logoText || "", demo: !!ws.demo }} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[1rem] font-semibold">{ws.settings.name}</span>
          <span className="block truncate text-[0.8125rem] text-ink-3">{[ws.settings.city, `${ws.tables.length} meja`].filter(Boolean).join(" · ")}</span>
        </span>
        <button type="button" onClick={onSwitch} className="shrink-0 rounded-full border border-line px-3.5 py-2 text-[0.875rem] font-semibold text-ink-2 transition hover:border-forest hover:text-forest">Ganti</button>
      </div>

      {me && (
        <button type="button" onClick={() => nav("/app")} className="group flex items-center gap-3 rounded-2xl border border-[#c9a46a] bg-brass-soft/60 p-3 text-left transition hover:shadow-[0_12px_28px_-16px_rgba(122,31,58,.45)]">
          <Avatar name={me.name} size={36} />
          <span className="min-w-0 flex-1"><span className="block text-[0.9375rem] font-semibold">Lanjut sebagai {me.name}</span><span className="block text-[0.8125rem] text-ink-2">Kamu masih masuk di perangkat ini.</span></span>
          <ArrowRight size={18} className="text-ink-2 transition group-hover:translate-x-0.5" />
        </button>
      )}

      <form onSubmit={submit} noValidate className="grid gap-4">
        <Field label="Email" htmlFor="em" error={err.email}>
          <Input id="em" type="email" autoComplete="username" value={email} invalid={!!err.email} onChange={(e) => { setEmail(e.target.value); setErr({}); }} placeholder="nama@rumahmakan.id" />
        </Field>
        <Field label="Kata sandi" htmlFor="pw" error={err.pw}>
          <PasswordInput id="pw" value={pw} show={show} setShow={setShow} invalid={!!err.pw} onChange={(v) => { setPw(v); setErr({}); }} auto="current-password" />
        </Field>
        {err.form && <p role="alert" className="rounded-xl border border-bad/30 bg-bad-soft px-3.5 py-2.5 text-[0.875rem] text-bad">{err.form}</p>}
        <Button type="submit" size="lg" block loading={busy === "form"} icon={<LogIn size={18} />}>Masuk</Button>
        <p className="text-[0.8125rem] text-ink-3">Lupa kata sandi? Minta pemilik mengatur ulang dari menu <b className="font-semibold text-ink-2">Tim</b>.</p>
      </form>

      {demoPeople.length > 0 && (
        <section aria-labelledby="demo-h" className="rounded-2xl border border-line bg-card p-4 md:p-5">
          <div className="flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brass-soft text-brass"><KeyRound size={17} /></span>
            <div>
              <h3 id="demo-h" className="font-sans text-[0.975rem] font-semibold">Akun contoh</h3>
              <p className="text-[0.8125rem] text-ink-2">Kata sandi semua akun <code className="rounded bg-paper-2 px-1.5 py-0.5 font-mono text-[0.8rem] text-ink">{DEMO_PASSWORD}</code>. Klik untuk langsung masuk.</p>
            </div>
          </div>
          <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
            {demoPeople.map((p) => (
              <li key={p.id}>
                <button type="button" disabled={!!busy} onClick={() => { setEmail(p.email!); setPw(DEMO_PASSWORD); go(p.email!, DEMO_PASSWORD, p.id); }}
                  className="group flex w-full items-center gap-2.5 rounded-xl border border-transparent px-2.5 py-2 text-left transition hover:border-line hover:bg-paper disabled:opacity-60">
                  <Avatar name={p.name} size={34} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.875rem] font-semibold">{p.name}</span>
                    <span className="block truncate text-[0.75rem] text-ink-3">{ROLE_LABEL[p.role]}</span>
                  </span>
                  {busy === p.id ? <span className="size-4 animate-spin rounded-full border-2 border-forest border-t-transparent" /> : <ArrowRight size={16} className="shrink-0 text-ink-3 transition group-hover:translate-x-0.5 group-hover:text-forest" />}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function PasswordInput({ id, value, onChange, show, setShow, invalid, auto }: { id: string; value: string; onChange: (v: string) => void; show: boolean; setShow: (v: boolean) => void; invalid?: boolean; auto: string }) {
  return (
    <div className="relative">
      <Input id={id} type={show ? "text" : "password"} autoComplete={auto} value={value} invalid={invalid} onChange={(e) => onChange(e.target.value)} className="pr-12" />
      <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} className="absolute inset-y-0 right-1 my-auto grid size-10 place-items-center rounded-full text-ink-3 hover:text-ink">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
    </div>
  );
}

/* ---------- Daftar: akun pemilik + rumah makan baru ---------- */
function Register() {
  const nav = useNavigate();
  const createFresh = useWs((s) => s.createFresh);
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [f, setF] = useState({ name: "", ownerName: "", ownerEmail: "", password: "", password2: "", floors: 1, tables: 6, withSampleMenu: true });
  const [err, setErr] = useState<Record<string, string>>({});
  const upd = (k: keyof typeof f, v: any) => { setF({ ...f, [k]: v }); setErr({ ...err, [k]: "" }); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (f.name.trim().length < 3) er.name = "Tulis nama rumah makan, minimal 3 huruf.";
    if (f.ownerName.trim().length < 2) er.ownerName = "Tulis nama lengkapmu, minimal 2 huruf.";
    if (!EMAIL_RE.test(f.ownerEmail.trim())) er.ownerEmail = "Tulis email yang valid, misalnya nama@gmail.com.";
    if (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) er.password = "Minimal 8 karakter, berisi huruf dan angka.";
    else if (f.password !== f.password2) er.password2 = "Kata sandi tidak sama.";
    setErr(er);
    if (Object.values(er).some(Boolean)) return;
    setBusy(true);
    try {
      await createFresh({ name: f.name, ownerName: f.ownerName, ownerEmail: f.ownerEmail, password: f.password, floors: f.floors, tables: f.tables, withSampleMenu: f.withSampleMenu });
      nav("/app");
    } catch (e) {
      if (e instanceof DomainError) setErr({ name: e.message });
      setBusy(false);
    }
  };

  return (
    <>
      <h2 className="font-display text-[2.1rem] leading-tight font-medium">Daftar</h2>
      <p className="mt-1.5 text-[0.975rem] text-ink-2">Buat akun pemilik dan rumah makanmu. Karyawan diundang nanti dari menu Tim.</p>
      <form onSubmit={submit} noValidate className="mt-6 grid gap-5">
        <fieldset className="grid gap-4">
          <legend className="mb-3 flex items-center gap-2 text-[0.75rem] font-semibold tracking-[0.16em] uppercase text-brass"><Store size={14} />Rumah makan</legend>
          <Field label="Nama rumah makan" htmlFor="r-name" error={err.name}>
            <Input id="r-name" value={f.name} invalid={!!err.name} onChange={(e) => upd("name", e.target.value)} placeholder="contoh: Warung Bu Sari" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-line bg-card p-3">
              <p className="mb-2 text-[0.875rem] font-semibold">Jumlah lantai</p>
              <Stepper label="Jumlah lantai" value={f.floors} min={1} max={4} onChange={(v) => upd("floors", v)} />
            </div>
            <div className="rounded-xl border border-line bg-card p-3">
              <p className="mb-2 text-[0.875rem] font-semibold">Meja per lantai</p>
              <Stepper label="Meja per lantai" value={f.tables} min={1} max={16} onChange={(v) => upd("tables", v)} />
            </div>
          </div>
          <div className="rounded-xl border border-line bg-card p-3.5">
            <Switch checked={f.withSampleMenu} onChange={(v) => upd("withSampleMenu", v)} label="Isi menu contoh" desc="18 menu masakan Indonesia beserta resep dan bahannya. Bisa dihapus kapan saja." />
          </div>
        </fieldset>
        <fieldset className="grid gap-4">
          <legend className="mb-3 flex items-center gap-2 text-[0.75rem] font-semibold tracking-[0.16em] uppercase text-brass"><Users size={14} />Akun pemilik</legend>
          <Field label="Nama lengkap" htmlFor="r-own" error={err.ownerName}>
            <Input id="r-own" value={f.ownerName} autoComplete="name" invalid={!!err.ownerName} onChange={(e) => upd("ownerName", e.target.value)} />
          </Field>
          <Field label="Email" htmlFor="r-em" error={err.ownerEmail}>
            <Input id="r-em" type="email" autoComplete="email" value={f.ownerEmail} invalid={!!err.ownerEmail} onChange={(e) => upd("ownerEmail", e.target.value)} placeholder="nama@gmail.com" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Kata sandi" htmlFor="r-pw" error={err.password} hint={!err.password ? "Minimal 8 karakter, huruf dan angka." : undefined}>
              <PasswordInput id="r-pw" value={f.password} show={show} setShow={setShow} invalid={!!err.password} onChange={(v) => upd("password", v)} auto="new-password" />
            </Field>
            <Field label="Ulangi kata sandi" htmlFor="r-pw2" error={err.password2}>
              <PasswordInput id="r-pw2" value={f.password2} show={show} setShow={setShow} invalid={!!err.password2} onChange={(v) => upd("password2", v)} auto="new-password" />
            </Field>
          </div>
        </fieldset>
        <Button type="submit" size="lg" block loading={busy} icon={<Check size={18} />}>Buat rumah makan</Button>
        <p className="text-center text-[0.875rem] text-ink-3">Hanya ingin melihat-lihat? <Link to="/coba" className="font-semibold text-forest hover:underline">Coba rumah makan contoh</Link></p>
      </form>
    </>
  );
}
