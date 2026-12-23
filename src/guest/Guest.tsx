import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  Bell, Box, Map as MapIcon, Sparkles, Send, Clock, CheckCircle2, ChefHat, UtensilsCrossed, Receipt, X, MapPin, Armchair, ShoppingBag,
  CalendarCheck2, ArrowLeft, ArrowRight, QrCode, CreditCard, Banknote, LogOut, Check, CalendarDays, Users, DoorOpen, Lock,
} from "lucide-react";
import { LangToggle } from "../ui/lang";
import { ThemeToggle } from "../ui/theme";
import { useWs, act, customerLogout } from "../store/ws";
import type { Bill, Booking, CustomerProfile, Table, WorkspaceState } from "../domain/types";
import { availabilityAll, billTotals, ITEM_LABEL_GUEST, tableLabel, tableState, linesCharge, bookingClash, bookingBlocked, upcomingOf, BOOK_BEFORE_MIN } from "../domain/logic";
import { PAY_LABEL, hhmm, dayDate } from "../domain/reducer";
import type { GuestAssistOutput } from "../domain/ai-shared";
import { askAi } from "../lib/ai";
import { Badge, Button, Field, Input, Segmented, Stepper, Empty, Modal, Textarea } from "../ui/kit";
import { LogoMark } from "../ui/Logo";
import { FoodArt } from "../ui/FoodArt";
import { QR } from "../ui/QR";
import { MenuPicker, BillLines, type CartLine } from "../app/parts/order";
import { NoticePanel, useMyNotices, useNoticeToasts, type Viewer } from "../app/notices";
import { Plan2D } from "../world/Plan2D";
import { hasWebGL, isMobile } from "../world/env";
import { cx, money, time, uid } from "../lib/format";
import { toast } from "../store/toast";
import { Loading, Centered } from "../app/Shell";
import { CustomerAuthForm } from "./CustomerAuth";

const World = lazy(() => import("../world/World").then((m) => ({ default: m.World })));
type Mode = "dinein" | "booking" | "takeaway";
type Pay = "qris" | "debit" | "cash";
const DAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
/** tanggal & jam dalam WIB (server dan HP tamu bisa beda zona waktu) */
const wib = (ms: number) => new Date(ms + 7 * 3600e3);
const fromWib = (y: number, m: number, d: number, h: number, min: number) => Date.UTC(y, m, d, h - 7, min);

export default function Guest() {
  const { id = "" } = useParams();
  const boot = useWs((s) => s.boot);
  const status = useWs((s) => s.status);
  const ws = useWs((s) => s.ws);
  useEffect(() => { boot(id); }, [id, boot]);
  if (status === "missing") return <Centered title="Rumah makan tidak ditemukan" desc="Tautan ini mungkin salah ketik atau sudah tidak berlaku. Minta tautan baru ke pelayan." />;
  if (status === "error") return <Centered title="Tidak bisa terhubung" desc="Periksa sambungan internet, lalu muat ulang halaman." />;
  if (!ws || ws.id !== id) return <Loading />;
  return <GuestApp ws={ws} />;
}

function RestoMark({ ws, size = 38 }: { ws: WorkspaceState; size?: number }) {
  if (ws.site?.logo) return <img src={ws.site.logo} alt="" className="shrink-0 rounded-xl object-cover" style={{ width: size, height: size }} />;
  return <span className="grid shrink-0 place-items-center rounded-xl bg-[linear-gradient(140deg,#3a0d1d,#8c2443)] font-display font-semibold text-[#f3d9a4]" style={{ width: size, height: size, fontSize: size * 0.46 }}>{(ws.settings.logoText || ws.settings.name).charAt(0).toUpperCase()}</span>;
}

function GuestApp({ ws }: { ws: WorkspaceState }) {
  const customer = useWs((s) => s.customer);
  const guestBill = useWs((s) => s.guestBill);
  const setGuest = useWs((s) => s.setGuest);
  const [params, setParams] = useSearchParams();
  // QR di meja hanya membawa ?meja=, jadi langsung ke alur makan di tempat
  const rawMode = params.get("mode") || (params.get("meja") ? "dinein" : "");
  const mode = (["dinein", "booking", "takeaway"].includes(rawMode) ? rawMode : null) as Mode | null;
  const setMode = (m: Mode | null, keepTable = false) => {
    const n = new URLSearchParams(params);
    if (m) n.set("mode", m); else n.delete("mode");
    if (!keepTable) n.delete("meja");
    setParams(n, { replace: false });
  };
  // kunjungan aktif milik akun ini (bisa dibuka dari HP lain), atau tagihan yang dibuka di perangkat ini
  const myBills = customer ? ws.bills.filter((b) => b.customerId === customer.id) : [];
  const active = myBills.find((b) => (b.status === "open" || b.status === "requested") && !b.leftAt) || null;
  const recent = ws.bills.find((b) => b.id === guestBill) || null;
  const showPaid = !active && recent && (recent.status === "paid" || !!recent.leftAt) && recent.customerId === customer?.id ? recent : null;
  const viewer: Viewer = { customerId: customer?.id, billIds: myBills.map((b) => b.id), reader: "cust:" + (customer?.id || "none") };
  const { unread } = useMyNotices(viewer);
  useNoticeToasts(viewer, "/tamu");
  const [bell, setBell] = useState(false);
  useEffect(() => { document.title = `${ws.settings.name} · Pesan & booking`; }, [ws.settings.name]);
  useEffect(() => { if (active && active.id !== guestBill) setGuest(active.id); }, [active?.id]);

  const sub = active ? `${active.type === "takeaway" ? "Bawa pulang" : tableLabel(ws, active.tableId)} · ${active.no}` : ws.settings.tagline;
  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur-xl pt-safe">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 md:px-6">
          <button type="button" onClick={() => setMode(null)} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-label={`${ws.settings.name}, halaman utama tamu`}>
            <RestoMark ws={ws} />
            <span className="min-w-0"><span className="block truncate font-display text-[1.15rem] leading-tight font-semibold">{ws.settings.name}</span><span className="line-clamp-2 text-[0.78rem] leading-snug text-ink-3">{sub}</span></span>
          </button>
          <span className="hidden sm:contents"><LangToggle /></span>
          <ThemeToggle />
          {customer && (
            <div className="relative">
              <button data-bell type="button" onClick={() => setBell(!bell)} aria-label={`Kabar pesanan${unread ? `, ${unread} baru` : ""}`} className="relative grid size-10 place-items-center rounded-full text-ink-2 transition hover:bg-paper-2 hover:text-ink">
                <Bell size={20} />{!!unread && <span className="absolute top-1 right-1 min-w-[18px] rounded-full bg-chili px-1 text-center text-[11px] leading-[18px] font-bold text-white">{unread}</span>}
              </button>
              <NoticePanel open={bell} onClose={() => setBell(false)} viewer={viewer} asGuest />
            </div>
          )}
          {customer && <AccountChip ws={ws} customer={customer} />}
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-32 md:px-6 md:pt-8">
        {!customer ? <AuthGate ws={ws} mode={mode} />
          : active ? <Active ws={ws} bill={active} />
          : showPaid ? <Paid ws={ws} bill={showPaid} onNew={() => setGuest(null)} />
          : mode ? <Flow key={mode} ws={ws} mode={mode} customer={customer} onBack={() => setMode(null)} onDone={(m) => { if (m === "booking") setMode(null); }} />
          : <Home ws={ws} customer={customer} onPick={(m) => setMode(m)} />}
      </main>
      <footer className="pb-safe">
        <p className="flex items-center justify-center gap-1.5 pb-6 text-[0.8125rem] text-ink-3">
          Dikelola dengan
          <Link to="/" className="inline-flex items-center gap-1.5 font-semibold text-forest transition hover:opacity-80"><LogoMark size={18} className="-my-1" />MaisonGrid</Link>
        </p>
      </footer>
    </div>
  );
}

function AccountChip({ ws, customer }: { ws: WorkspaceState; customer: CustomerProfile }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const d = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", d); return () => document.removeEventListener("mousedown", d);
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`Akun ${customer.name}`} className="grid size-10 place-items-center rounded-full bg-[linear-gradient(135deg,#5a1428,#8c2443)] text-[0.875rem] font-bold text-[#fff3df] ring-2 ring-transparent transition hover:ring-[#d9b46a]/60">
        {customer.name.charAt(0).toUpperCase()}
      </button>
      {open && (
        <div role="menu" className="anim-rise absolute top-12 right-0 z-40 w-64 rounded-2xl border border-line bg-card p-1.5 shadow-[var(--shadow-3)]">
          <div className="px-3 py-2.5"><p className="truncate font-semibold">{customer.name}</p><p className="truncate text-[0.8125rem] text-ink-3">{customer.email}</p></div>
          <a role="menuitem" href={`/s/${ws.settings.slug}-${ws.id}`} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[0.9rem] font-medium hover:bg-paper-2"><DoorOpen size={16} className="text-forest" />Website {ws.settings.name}</a>
          <button role="menuitem" type="button" onClick={() => { customerLogout(ws.id); setOpen(false); }} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[0.9rem] font-medium hover:bg-paper-2"><LogOut size={16} className="text-ink-3" />Keluar</button>
        </div>
      )}
    </div>
  );
}

/* ===== Belum masuk: perkenalan + masuk/daftar ===== */
function AuthGate({ ws, mode }: { ws: WorkspaceState; mode: Mode | null }) {
  const today = ws.settings.hours.find((h) => h.day === DAYS[wib(Date.now()).getUTCDay()]);
  const why = mode === "booking" ? "untuk booking meja" : mode === "takeaway" ? "untuk pesan bawa pulang" : mode === "dinein" ? "untuk memesan dari meja" : "untuk memesan dan booking meja";
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-14 lg:pt-6">
      <section>
        <p className="text-[0.75rem] font-semibold tracking-[0.18em] text-brass uppercase">Selamat datang</p>
        <h1 className="mt-2 max-w-[18ch] font-display text-[2.2rem] leading-[1.05] md:text-[3rem]">Pesan & booking di {ws.settings.name}.</h1>
        <p className="mt-3 max-w-[52ch] text-[1rem] text-ink-2">Masuk dengan akun pelanggan {why}. Pesanan langsung masuk ke dapur, dan kamu dikabari setiap kali statusnya berubah.</p>
        <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-[0.875rem] text-ink-3">
          <span className="inline-flex items-center gap-1.5"><Clock size={15} />{today?.closed ? "Hari ini tutup" : `Hari ini ${today?.open}–${today?.close}`}</span>
          <span className="inline-flex items-center gap-1.5"><MapPin size={15} />{ws.settings.address}, {ws.settings.city}</span>
        </p>
        <ul className="mt-7 grid gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
          {MODES.map((m) => (
            <li key={m.id} className="rounded-2xl border border-line bg-card p-4">
              <span className={cx("grid size-10 place-items-center rounded-xl", m.tone)}><m.icon size={19} /></span>
              <p className="mt-3 font-semibold">{m.title}</p>
              <p className="mt-0.5 text-[0.8125rem] text-ink-3">{m.short}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className="rounded-[28px] border border-line bg-card p-5 shadow-[0_30px_60px_-40px_rgba(74,15,36,.5)] md:p-7">
        <CustomerAuthForm wsId={ws.id} restoName={ws.settings.name} onDone={() => toast({ tone: "good", title: "Berhasil masuk", body: "Silakan pilih cara makanmu." })} />
      </section>
    </div>
  );
}

const MODES: { id: Mode; title: string; desc: string; short: string; icon: typeof Armchair; tone: string }[] = [
  { id: "dinein", title: "Makan di sini", desc: "Sudah di rumah makan? Pilih meja kosong lalu pesan dari HP.", short: "Pilih meja, pesan, bayar dari HP.", icon: Armchair, tone: "bg-[#f4e3e8] text-[#7a1f3a]" },
  { id: "booking", title: "Booking meja", desc: "Pesan meja untuk nanti atau hari lain. Menu bisa dipesan sekalian.", short: "Pilih jam, meja, dan menu di muka.", icon: CalendarCheck2, tone: "bg-[#ece1f6] text-[#5b3590]" },
  { id: "takeaway", title: "Bawa pulang", desc: "Pesan sekarang, ambil di kasir saat sudah siap.", short: "Pesan dulu, ambil saat siap.", icon: ShoppingBag, tone: "bg-[#fbeccd] text-[#8a5a12]" },
];

/* ===== Beranda tamu: pilih cara makan + booking saya ===== */
function Home({ ws, customer, onPick }: { ws: WorkspaceState; customer: CustomerProfile; onPick: (m: Mode) => void }) {
  const mine = (ws.bookings || []).filter((b) => b.customerId === customer.id);
  const upcoming = mine.filter((b) => b.status === "booked").sort((a, b) => a.at - b.at);
  const past = mine.filter((b) => b.status !== "booked").slice(0, 4);
  return (
    <div>
      <p className="text-[0.75rem] font-semibold tracking-[0.18em] text-brass uppercase">{ws.settings.name}</p>
      <h1 className="mt-1 font-display text-[2rem] leading-tight md:text-[2.6rem]">Halo, {customer.name.split(" ")[0]}.</h1>
      <p className="mt-1.5 text-ink-2">Mau makan dengan cara apa hari ini?</p>
      <div className="mt-6 grid gap-3 md:grid-cols-3">
        {MODES.map((m) => (
          <button key={m.id} type="button" onClick={() => onPick(m.id)}
            className="group flex items-center gap-4 rounded-[22px] border border-line bg-card p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:border-[#c9a46a] hover:shadow-[0_18px_36px_-22px_rgba(122,31,58,.55)] md:flex-col md:items-start md:p-5">
            <span className={cx("grid size-12 shrink-0 place-items-center rounded-2xl transition group-hover:scale-105", m.tone)}><m.icon size={22} /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[1.0625rem] font-semibold">{m.title}</span>
              <span className="mt-0.5 block text-[0.875rem] text-ink-3">{m.desc}</span>
            </span>
            <ArrowRight size={18} className="shrink-0 text-ink-3 transition group-hover:translate-x-0.5 group-hover:text-forest md:hidden" />
          </button>
        ))}
      </div>

      <section className="mt-10" aria-labelledby="bk-h">
        <div className="mb-3 flex items-end justify-between gap-3">
          <h2 id="bk-h" className="font-sans text-[1.125rem] font-semibold">Booking saya</h2>
          {!!upcoming.length && <span className="text-[0.8125rem] text-ink-3">{upcoming.length} aktif</span>}
        </div>
        {!upcoming.length ? (
          <div className="flex flex-col items-start gap-3 rounded-2xl border border-dashed border-line-2 bg-card/60 px-5 py-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[0.9375rem] text-ink-2">Belum ada booking. Pesan meja untuk acara keluarga atau makan malam nanti.</p>
            <Button variant="secondary" icon={<CalendarCheck2 size={17} />} onClick={() => onPick("booking")}>Booking meja</Button>
          </div>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">{upcoming.map((b) => <li key={b.id}><BookingCard ws={ws} b={b} /></li>)}</ul>
        )}
        {!!past.length && (
          <details className="mt-4 rounded-2xl border border-line bg-card px-4 py-3">
            <summary className="cursor-pointer text-[0.9rem] font-semibold text-ink-2">Riwayat booking</summary>
            <ul className="mt-2 divide-y divide-line">
              {past.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 py-2.5 text-[0.875rem]">
                  <span><b className="font-mono text-[0.8125rem]">{b.no}</b> · {tableLabel(ws, b.tableId)} · {dayDate(b.at)} {hhmm(b.at)}</span>
                  <Badge tone={b.status === "seated" ? "good" : b.status === "cancelled" ? "neutral" : "bad"}>{b.status === "seated" ? "Datang" : b.status === "cancelled" ? "Dibatalkan" : "Tidak datang"}</Badge>
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>
    </div>
  );
}

function BookingCard({ ws, b }: { ws: WorkspaceState; b: Booking }) {
  const [cancel, setCancel] = useState(false);
  const now = Date.now();
  const canArrive = now >= b.at - BOOK_BEFORE_MIN * 60000;
  const count = b.lines.reduce((a, l) => a + l.qty, 0);
  const arrive = () => {
    const r = act({ type: "booking/arrive", bookingId: b.id, billId: uid("b"), orderId: uid("o") } as any, { asGuest: true });
    if (r.ok) toast({ tone: "good", title: `Selamat datang di ${tableLabel(ws, b.tableId)}`, body: count ? "Pesanan bookingmu sedang disiapkan dapur." : "Silakan pilih menu." });
  };
  return (
    <article className="relative overflow-hidden rounded-[22px] border border-line bg-card p-4 md:p-5">
      <span aria-hidden className="absolute inset-y-0 left-0 w-1.5 bg-[linear-gradient(180deg,#8b5cc8,#5b3590)]" />
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[0.8125rem] text-ink-3">{b.no}</p>
          <p className="font-display text-[1.45rem] leading-tight">{dayDate(b.at)}, {hhmm(b.at)}</p>
          <p className="mt-1 text-[0.9rem] text-ink-2">{tableLabel(ws, b.tableId)} · {b.party} orang</p>
        </div>
        <Badge tone={b.paid ? "good" : "brass"}>{b.paid ? `Lunas ${PAY_LABEL[b.paid.method]}` : count ? "Bayar di kasir" : "Tanpa pesanan"}</Badge>
      </div>
      {!!count && <p className="mt-2 text-[0.8125rem] text-ink-3">Pesanan di muka: {b.lines.map((l) => `${l.qty}× ${ws.menu.find((m) => m.id === l.menuId)?.name || "menu"}`).join(", ")}</p>}
      {b.note && <p className="mt-1 text-[0.8125rem] text-ink-3">Catatan: “{b.note}”</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        {canArrive ? <Button icon={<DoorOpen size={17} />} onClick={arrive}>Saya sudah sampai</Button>
          : <p className="flex items-center gap-1.5 rounded-full bg-paper-2 px-3 py-2 text-[0.8125rem] text-ink-2"><Clock size={14} />Check-in dibuka pukul {hhmm(b.at - BOOK_BEFORE_MIN * 60000)}</p>}
        {cancel ? (
          <span className="flex gap-2">
            <Button variant="danger" onClick={() => { if (act({ type: "booking/cancel", bookingId: b.id, reason: "" } as any, { asGuest: true }).ok) setCancel(false); }}>Ya, batalkan</Button>
            <Button variant="ghost" onClick={() => setCancel(false)}>Tidak</Button>
          </span>
        ) : <Button variant="ghost" onClick={() => setCancel(true)}>Batalkan</Button>}
      </div>
      {cancel && b.paid && <p className="mt-2 text-[0.8125rem] text-ink-2">Uang {money(b.paid.amount)} dikembalikan lewat {PAY_LABEL[b.paid.method]}.</p>}
    </article>
  );
}

/* ===== Alur: meja (& jam) → menu → bayar ===== */
type Step = "table" | "menu" | "pay";
const STEP_LABEL: Record<Mode, Record<Step, string>> = {
  dinein: { table: "Meja", menu: "Menu", pay: "Bayar" },
  booking: { table: "Jam & meja", menu: "Menu", pay: "Bayar" },
  takeaway: { table: "", menu: "Menu", pay: "Bayar" },
};

function Flow({ ws, mode, customer, onBack, onDone }: { ws: WorkspaceState; mode: Mode; customer: CustomerProfile; onBack: () => void; onDone: (m: Mode) => void }) {
  const [params] = useSearchParams();
  const setGuest = useWs((s) => s.setGuest);
  const steps: Step[] = mode === "takeaway" ? ["menu", "pay"] : ["table", "menu", "pay"];
  const [step, setStep] = useState<Step>(steps[0]);
  const [tableId, setTableId] = useState<string | null>(params.get("meja"));
  const [party, setParty] = useState(2);
  const [when, setWhen] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [lines, setLines] = useState<CartLine[]>([]);
  const [orderNote, setOrderNote] = useState("");
  const [booked, setBooked] = useState<Booking | null>(null);
  const idx = steps.indexOf(step);
  const back = () => (idx === 0 ? onBack() : setStep(steps[idx - 1]));
  const table = ws.tables.find((t) => t.id === tableId) || null;
  useEffect(() => { window.scrollTo({ top: 0, behavior: "smooth" }); }, [step]);

  const commit = (pay: Pay) => {
    const prepay = pay === "cash" ? undefined : pay;
    if (mode === "booking") {
      const bookingId = uid("bk");
      const r = act({ type: "booking/create", bookingId, tableId, when, party, note, lines, pay } as any, { asGuest: true });
      if (r.ok) setBooked(useWs.getState().ws?.bookings?.find((b) => b.id === bookingId) || null);
      return r.ok;
    }
    const billId = uid("b");
    const r1 = act({ type: "bill/open", billId, service: mode, tableId: mode === "dinein" ? tableId : null, guestName: customer.name, guests: mode === "dinein" ? party : 1 } as any, { asGuest: true });
    if (!r1.ok) return false;
    setGuest(billId);
    const r2 = act({ type: "order/place", orderId: uid("o"), billId, lines, note: orderNote, prepay } as any, { asGuest: true });
    return r2.ok;
  };

  if (booked) return <BookingDone ws={ws} b={booked} onClose={() => onDone("booking")} />;
  const M = MODES.find((m) => m.id === mode)!;
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-3">
        <button type="button" onClick={back} className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-card px-3.5 text-[0.875rem] font-semibold text-ink-2 transition hover:border-ink-3 hover:text-ink"><ArrowLeft size={16} />Kembali</button>
        <div className="flex min-w-0 items-center gap-2.5">
          <span className={cx("grid size-9 shrink-0 place-items-center rounded-xl", M.tone)}><M.icon size={17} /></span>
          <h1 className="truncate font-sans text-[1.25rem] font-semibold">{M.title}</h1>
        </div>
        <ol className="ml-auto flex items-center gap-1.5" aria-label="Langkah">
          {steps.map((s, i) => (
            <li key={s} className="flex items-center gap-1.5">
              {i > 0 && <span aria-hidden className={cx("h-px w-4 sm:w-7", i <= idx ? "bg-forest" : "bg-line-2")} />}
              <span aria-current={s === step ? "step" : undefined} className={cx("inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[0.8125rem] font-semibold whitespace-nowrap", s === step ? "bg-forest text-[#fff7ec]" : i < idx ? "bg-forest-soft text-forest" : "bg-paper-2 text-ink-3")}>
                <span className="grid size-5 place-items-center rounded-full bg-white/20 text-[0.72rem]">{i < idx ? <Check size={12} /> : i + 1}</span>
                <span className={cx(s !== step && "hidden sm:inline")}>{STEP_LABEL[mode][s]}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>

      {step === "table" && (
        <TableStep ws={ws} mode={mode} tableId={tableId} setTableId={setTableId} party={party} setParty={setParty} when={when} setWhen={setWhen} note={note} setNote={setNote}
          onNext={() => setStep("menu")} />
      )}
      {step === "menu" && (
        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[0.9375rem] text-ink-2">{mode === "booking" ? "Pesan menu sekalian supaya langsung dimasak saat kamu datang. Boleh dilewati." : "Pilih menu lalu lanjut ke pembayaran."}</p>
            {mode === "booking" && <Button variant="secondary" onClick={() => { setLines([]); setStep("pay"); }}>Lewati, pesan saat datang</Button>}
          </div>
          <MenuPicker ws={ws} guest initialCart={lines} initialNote={orderNote} submitLabel="Lanjut ke pembayaran" onSubmit={(l, n) => { setLines(l); setOrderNote(n); setStep("pay"); return false; }} />
        </div>
      )}
      {step === "pay" && (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <section className="rounded-[22px] border border-line bg-card p-5">
            <h2 className="font-sans text-[1.0625rem] font-semibold">Ringkasan</h2>
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[0.9rem]">
              <dt className="text-ink-3">Atas nama</dt><dd className="text-right font-medium">{customer.name}</dd>
              {mode !== "takeaway" && <><dt className="text-ink-3">Meja</dt><dd className="text-right font-medium">{table ? tableLabel(ws, table.id) : "-"}</dd></>}
              {mode !== "takeaway" && <><dt className="text-ink-3">Jumlah orang</dt><dd className="text-right font-medium">{party}</dd></>}
              {mode === "booking" && when && <><dt className="text-ink-3">Waktu</dt><dd className="text-right font-medium">{dayDate(when)}, {hhmm(when)}</dd></>}
              {note && <><dt className="text-ink-3">Catatan</dt><dd className="text-right font-medium">{note}</dd></>}
            </dl>
            {mode !== "booking" || lines.length ? (
              <button type="button" onClick={() => setStep("menu")} className="mt-4 text-[0.875rem] font-semibold text-forest hover:underline">Ubah pesanan</button>
            ) : null}
          </section>
          <PayChooser ws={ws} lines={lines} allowEmpty={mode === "booking"} cashLabel={mode === "booking" ? "Bayar di kasir saat datang" : mode === "takeaway" ? "Bayar di kasir saat ambil" : "Bayar di kasir setelah makan"}
            confirmEmpty="Konfirmasi booking" onPay={commit} />
        </div>
      )}
    </div>
  );
}

function BookingDone({ ws, b, onClose }: { ws: WorkspaceState; b: Booking; onClose: () => void }) {
  return (
    <div className="mx-auto max-w-lg pt-4 text-center">
      <span className="mx-auto grid size-16 place-items-center rounded-full bg-[#ece1f6] text-[#5b3590] anim-rise"><CalendarCheck2 size={30} /></span>
      <h1 className="mt-4 font-display text-[2rem] leading-tight">Booking berhasil</h1>
      <p className="mt-1 text-ink-2">Kode booking <b className="font-mono">{b.no}</b>. Tunjukkan ke pelayan saat datang, atau ketuk “Saya sudah sampai” di halaman ini.</p>
      <p className="mt-2 text-[0.875rem] text-ink-3">Meja ini ditahan khusus untukmu sejak 2 jam sebelum jam booking sampai 30 menit sesudahnya, dan tetap milikmu sampai kamu selesai makan. Lewat dari itu tanpa kabar, booking hangus{b.paid ? " dan uang di muka dikembalikan" : ""}.</p>
      <div className="mt-6 rounded-[22px] border border-line bg-card p-5 text-left">
        <p className="font-display text-[1.5rem] leading-tight">{dayDate(b.at)}, {hhmm(b.at)}</p>
        <p className="mt-1 text-ink-2">{tableLabel(ws, b.tableId)} · {b.party} orang</p>
        {b.paid ? <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-ok-soft px-3 py-1.5 text-[0.8125rem] font-semibold text-ok"><Check size={14} />Pesanan lunas {money(b.paid.amount)} via {PAY_LABEL[b.paid.method]}</p>
          : b.lines.length ? <p className="mt-3 text-[0.875rem] text-ink-2">Pesanan di muka dibayar di kasir saat datang.</p> : null}
        <p className="mt-3 text-[0.8125rem] text-ink-3">Meja ditahan sampai 30 menit setelah jam booking. Batalkan dari halaman ini bila rencana berubah.</p>
      </div>
      <Button size="lg" className="mt-6" onClick={onClose}>Selesai</Button>
    </div>
  );
}

/* ---------- Langkah meja (dan jam untuk booking) ---------- */
function slotsFor(ws: WorkspaceState, days = 14) {
  const now = Date.now();
  const out: { key: string; label: string; sub: string; slots: number[] }[] = [];
  for (let d = 0; d < days; d++) {
    const w = wib(now + d * 864e5);
    const name = DAYS[w.getUTCDay()];
    const h = ws.settings.hours.find((x) => x.day === name);
    const slots: number[] = [];
    if (h && !h.closed) {
      const [oh, om] = h.open.split(":").map(Number), [ch, cm] = h.close.split(":").map(Number);
      for (let m = oh * 60 + (om || 0); m <= ch * 60 + (cm || 0) - 60; m += 30) {
        const at = fromWib(w.getUTCFullYear(), w.getUTCMonth(), w.getUTCDate(), Math.floor(m / 60), m % 60);
        if (at > now + 15 * 60000) slots.push(at);
      }
    }
    out.push({ key: `${w.getUTCFullYear()}-${w.getUTCMonth()}-${w.getUTCDate()}`, label: d === 0 ? "Hari ini" : d === 1 ? "Besok" : name.slice(0, 3), sub: `${w.getUTCDate()} ${["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"][w.getUTCMonth()]}`, slots });
  }
  return out;
}

function TableStep({ ws, mode, tableId, setTableId, party, setParty, when, setWhen, note, setNote, onNext }: {
  ws: WorkspaceState; mode: Mode; tableId: string | null; setTableId: (v: string | null) => void; party: number; setParty: (n: number) => void;
  when: number | null; setWhen: (n: number) => void; note: string; setNote: (s: string) => void; onNext: () => void;
}) {
  const booking = mode === "booking";
  const days = useMemo(() => (booking ? slotsFor(ws) : []), [booking, ws.settings.hours]);
  const [dayKey, setDayKey] = useState(() => days.find((d) => d.slots.length)?.key || "");
  const day = days.find((d) => d.key === dayKey);
  useEffect(() => {
    if (!booking || !day || (when && day.slots.includes(when))) return;
    // jam bawaan: 19.00 bila ada, selain itu jam pertama yang tersedia
    setWhen(day.slots.find((t) => hhmm(t) === "19.00") || day.slots[0]);
  }, [dayKey]);

  const fits = (t: Table) => party <= t.seats + 2;
  const open = (t: Table) => fits(t) && (booking ? !!when && !bookingBlocked(ws, t.id, when) : tableState(ws, t) === "free");
  const floors = ws.floors.slice().sort((a, b) => a.level - b.level);
  const pre = ws.tables.find((t) => t.id === tableId);
  const [floorId, setFloorId] = useState(pre?.floorId || floors[0].id);
  const gl = useMemo(hasWebGL, []);
  const [view, setView] = useState<"2d" | "3d">(gl && !isMobile() ? "3d" : "2d");
  const pick = pre && open(pre) ? pre : null;
  const list = ws.tables.filter((t) => t.floorId === floorId);
  const reason = pre && !pick ? (!fits(pre) ? `Meja ${pre.code} hanya muat ${pre.seats} orang. Pilih meja yang lebih besar.` : booking ? (when && bookingBlocked(ws, pre.id, when)) || `Meja ${pre.code} sudah dipesan di sekitar jam itu. Ganti jam atau meja.` : `Meja ${pre.code} sedang dipakai. Pilih meja lain atau booking untuk nanti.`) : null;
  const choose = (t: Table) => setTableId(t.id);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(320px,1fr)]">
      <section className="min-w-0">
        {booking && (
          <div className="mb-5">
            <p className="mb-2 flex items-center gap-2 text-[0.9375rem] font-semibold"><CalendarDays size={17} className="text-brass" />Tanggal</p>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 no-scrollbar" role="radiogroup" aria-label="Tanggal">
              {days.map((d) => (
                <button key={d.key} type="button" role="radio" aria-checked={d.key === dayKey} disabled={!d.slots.length} onClick={() => setDayKey(d.key)}
                  className={cx("grid h-[62px] w-[68px] shrink-0 place-items-center content-center rounded-2xl border text-center transition", d.key === dayKey ? "border-forest bg-forest text-[#fff7ec] shadow-[0_8px_18px_-10px_rgba(122,31,58,.8)]" : "border-line bg-card hover:border-ink-3 disabled:opacity-40 disabled:hover:border-line")}>
                  <span className="text-[0.8125rem] font-semibold">{d.label}</span><span className={cx("text-[0.75rem]", d.key === dayKey ? "text-[#f3dcc1]" : "text-ink-3")}>{d.slots.length ? d.sub : "Tutup"}</span>
                </button>
              ))}
            </div>
            <p className="mt-4 mb-2 flex items-center gap-2 text-[0.9375rem] font-semibold"><Clock size={17} className="text-brass" />Jam datang</p>
            <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Jam datang">
              {(day?.slots || []).map((t) => (
                <button key={t} type="button" role="radio" aria-checked={t === when} onClick={() => setWhen(t)}
                  className={cx("h-9 rounded-full border px-3.5 text-[0.875rem] font-semibold num transition", t === when ? "border-forest bg-forest text-[#fff7ec]" : "border-line bg-card hover:border-ink-3")}>{hhmm(t)}</button>
              ))}
              {!day?.slots.length && <p className="text-[0.875rem] text-ink-3">Tidak ada jam tersisa hari ini. Pilih tanggal lain.</p>}
            </div>
          </div>
        )}
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {floors.length > 1 && <Segmented size="sm" label="Lantai" value={floorId} onChange={setFloorId} options={floors.map((f) => ({ value: f.id, label: `Lt ${f.level}`, count: ws.tables.filter((t) => t.floorId === f.id && open(t)).length }))} />}
          {gl && <Segmented size="sm" label="Tampilan denah" value={view} onChange={setView} options={[{ value: "2d", label: <span className="inline-flex items-center gap-1"><MapIcon size={14} />2D</span> }, { value: "3d", label: <span className="inline-flex items-center gap-1"><Box size={14} />3D</span> }]} />}
        </div>
        <div className={cx("relative overflow-hidden rounded-[22px] border border-line bg-card", view === "3d" ? "h-[340px] md:h-[440px]" : "")}>
          {view === "3d" ? (
            <Suspense fallback={<div className="grid h-full place-items-center text-ink-3">Menyiapkan ruang 3D…</div>}>
              <World ws={ws} viewer="guest" floorId={floorId} scene="inside" gentleWheel quality={isMobile() ? "low" : "high"} pickTable={pick?.id} openTable={open} onTable={(pt) => choose(pt.table)} />
            </Suspense>
          ) : <div className="aspect-[3/2] p-1"><Plan2D ws={ws} floorId={floorId} viewer="guest" pickTable={pick?.id} openTable={open} onTable={(pt) => choose(pt.table)} /></div>}
        </div>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[0.8125rem] text-ink-3">
          <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[#2f8a5a]" />Bisa dipilih</span>
          <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[#8b5cc8]" />Dipesan</span>
          <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[#9a9387]" />Terisi / terlalu kecil</span>
        </p>
        <div className="mt-4 flex flex-wrap gap-2" role="radiogroup" aria-label="Meja">
          {list.map((t) => {
            const ok = open(t);
            return (
              <button key={t.id} type="button" role="radio" aria-checked={pick?.id === t.id} disabled={!ok} onClick={() => choose(t)}
                className={cx("min-w-[78px] rounded-2xl border px-3 py-2 text-left transition", pick?.id === t.id ? "border-brass bg-brass-soft shadow-[0_8px_18px_-12px_rgba(168,122,53,.9)]" : ok ? "border-line-2 bg-card hover:-translate-y-px hover:border-ink-3" : "border-line bg-paper-2/60 text-ink-3")}>
                <span className="flex items-center gap-1 font-semibold num">{t.code}{!ok && <Lock size={12} className="text-ink-3" />}</span>
                <span className="text-[0.75rem] text-ink-3">{t.seats} kursi</span>
              </button>
            );
          })}
        </div>
      </section>

      <aside className="rounded-[22px] border border-line bg-card p-5 lg:sticky lg:top-24">
        <h2 className="font-sans text-[1.0625rem] font-semibold">{pick ? `Meja ${pick.code}` : "Pilih meja"}</h2>
        <p className="mt-0.5 text-[0.875rem] text-ink-3">{pick ? `${tableLabel(ws, pick.id)} · ${pick.seats} kursi` : booking ? "Pilih jam dulu, lalu meja hijau di denah atau daftar." : "Ketuk meja hijau di denah atau daftar."}</p>
        {reason && <p role="alert" className="mt-3 rounded-xl bg-warn-soft px-3 py-2 text-[0.875rem] text-warn">{reason}</p>}
        <div className="mt-4 grid gap-4">
          <Field label="Jumlah orang"><Stepper label="Jumlah orang" value={party} min={1} max={20} onChange={setParty} /></Field>
          {booking && <Field label="Catatan untuk rumah makan" hint="Opsional, misalnya ulang tahun atau kursi bayi."><Textarea rows={2} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} /></Field>}
          {booking && when && pick && <p className="flex items-center gap-2 rounded-xl bg-paper-2 px-3 py-2.5 text-[0.875rem]"><CalendarCheck2 size={16} className="shrink-0 text-forest" />{dayDate(when)}, {hhmm(when)} · {party} orang</p>}
          <Button size="lg" block disabled={!pick || (booking && !when)} onClick={onNext} icon={<UtensilsCrossed size={18} />}>Lanjut pilih menu</Button>
        </div>
      </aside>
    </div>
  );
}

/* ---------- Pilih cara bayar: QRIS / debit langsung lunas, tunai di kasir ---------- */
function PayChooser({ ws, lines, onPay, cashLabel, allowEmpty, confirmEmpty }: { ws: WorkspaceState; lines: CartLine[]; onPay: (p: Pay) => boolean; cashLabel: string; allowEmpty?: boolean; confirmEmpty?: string }) {
  const c = linesCharge(ws, lines);
  const [method, setMethod] = useState<Pay>("qris");
  const [sheet, setSheet] = useState(false);
  const empty = !lines.length;
  const OPTS: { id: Pay; title: string; desc: string; icon: typeof QrCode }[] = [
    { id: "qris", title: "QRIS", desc: "Scan dari aplikasi bank atau e-wallet. Langsung lunas.", icon: QrCode },
    { id: "debit", title: "Kartu debit", desc: "Bayar dengan kartu debit. Langsung lunas.", icon: CreditCard },
    { id: "cash", title: "Tunai di kasir", desc: cashLabel, icon: Banknote },
  ];
  return (
    <section className="rounded-[22px] border border-line bg-card p-5">
      {empty && allowEmpty ? (
        <>
          <h2 className="font-sans text-[1.0625rem] font-semibold">Tanpa pesanan di muka</h2>
          <p className="mt-1 text-[0.9rem] text-ink-2">Meja dipesan tanpa menu. Kamu bisa memesan dari HP setelah check-in.</p>
          <Button size="lg" block className="mt-5" icon={<CalendarCheck2 size={18} />} onClick={() => onPay("cash")}>{confirmEmpty}</Button>
        </>
      ) : (
        <>
          <h2 className="font-sans text-[1.0625rem] font-semibold">Pesanan</h2>
          <ul className="mt-3 divide-y divide-line">
            {lines.map((l) => { const m = ws.menu.find((x) => x.id === l.menuId); return (
              <li key={l.menuId} className="flex items-center gap-3 py-2.5">
                <FoodArt art={m?.art || "rice-plate"} photo={m?.photo} size={40} />
                <span className="min-w-0 flex-1"><span className="block truncate font-medium">{l.qty}× {m?.name}</span>{l.note && <span className="block truncate text-[0.8125rem] text-ink-3">“{l.note}”</span>}</span>
                <span className="font-medium num">{money((m?.price || 0) * l.qty)}</span>
              </li>); })}
          </ul>
          <dl className="mt-2 grid grid-cols-[1fr_auto] gap-y-1 border-t border-line pt-3 text-[0.9rem]">
            <dt className="text-ink-3">Subtotal</dt><dd className="text-right num">{money(c.subtotal)}</dd>
            {!!c.service && <><dt className="text-ink-3">Layanan {ws.settings.servicePct}%</dt><dd className="text-right num">{money(c.service)}</dd></>}
            {!!c.tax && <><dt className="text-ink-3">Pajak {ws.settings.taxPct}%</dt><dd className="text-right num">{money(c.tax)}</dd></>}
            <dt className="pt-1 font-semibold">Total</dt><dd className="pt-1 text-right font-display text-[1.35rem] leading-none num">{money(c.total)}</dd>
          </dl>
          <h3 className="mt-6 mb-2 font-sans text-[0.9375rem] font-semibold">Cara bayar</h3>
          <div className="grid gap-2" role="radiogroup" aria-label="Cara bayar">
            {OPTS.map((o) => (
              <button key={o.id} type="button" role="radio" aria-checked={method === o.id} onClick={() => setMethod(o.id)}
                className={cx("flex items-center gap-3 rounded-2xl border p-3 text-left transition", method === o.id ? "border-forest bg-forest-soft/60 shadow-[inset_0_0_0_1px_var(--color-forest)]" : "border-line hover:border-ink-3")}>
                <span className={cx("grid size-10 shrink-0 place-items-center rounded-xl", method === o.id ? "bg-forest text-[#fff7ec]" : "bg-paper-2 text-ink-2")}><o.icon size={19} /></span>
                <span className="min-w-0 flex-1"><span className="block font-semibold">{o.title}</span><span className="block text-[0.8125rem] text-ink-3">{o.desc}</span></span>
                <span className={cx("grid size-5 shrink-0 place-items-center rounded-full border-2", method === o.id ? "border-forest bg-forest" : "border-line-2")}>{method === o.id && <span className="size-1.5 rounded-full bg-white" />}</span>
              </button>
            ))}
          </div>
          <Button size="lg" block className="mt-5" icon={method === "cash" ? <Send size={18} /> : <Lock size={17} />}
            onClick={() => (method === "cash" ? onPay("cash") : setSheet(true))}>
            {method === "cash" ? "Kirim pesanan" : `Bayar ${money(c.total)}`}
          </Button>
        </>
      )}
      <PaySheet open={sheet} method={method === "debit" ? "debit" : "qris"} amount={c.total} ws={ws} onClose={() => setSheet(false)} onPaid={() => { setSheet(false); onPay(method); }} />
    </section>
  );
}

function PaySheet({ open, method, amount, ws, onClose, onPaid }: { open: boolean; method: "qris" | "debit"; amount: number; ws: WorkspaceState; onClose: () => void; onPaid: () => void }) {
  const [state, setState] = useState<"idle" | "busy" | "ok">("idle");
  const [bank, setBank] = useState("BCA");
  const ref = useMemo(() => uid("PAY").toUpperCase(), [open]);
  useEffect(() => { if (open) setState("idle"); }, [open]);
  const pay = () => {
    setState("busy");
    setTimeout(() => { setState("ok"); setTimeout(onPaid, 900); }, 1100);
  };
  return (
    <Modal open={open} onClose={state === "busy" ? () => {} : onClose} size="sm" title={method === "qris" ? "Bayar dengan QRIS" : "Bayar dengan kartu debit"} desc={ws.settings.name}>
      {state === "ok" ? (
        <div className="grid place-items-center py-8 text-center anim-rise">
          <span className="grid size-16 place-items-center rounded-full bg-ok-soft text-ok"><CheckCircle2 size={34} /></span>
          <p className="mt-3 font-display text-[1.5rem]">Pembayaran berhasil</p>
          <p className="text-ink-2 num">{money(amount)}</p>
        </div>
      ) : (
        <div className="grid gap-4">
          <div className="rounded-2xl bg-paper-2 px-4 py-3 text-center">
            <p className="text-[0.8125rem] text-ink-3">Total dibayar</p>
            <p className="font-display text-[1.9rem] leading-tight num">{money(amount)}</p>
          </div>
          {method === "qris" ? (
            <div className="grid place-items-center gap-2">
              <div className="rounded-2xl border border-line bg-white p-3"><QR text={`MAISONGRID|${ws.id}|${amount}|${ref}`} size={180} /></div>
              <p className="text-center text-[0.8125rem] text-ink-3">Scan dari aplikasi bank atau e-wallet mana pun.<br /><span className="font-mono">{ref}</span></p>
            </div>
          ) : (
            <div>
              <p className="mb-2 text-[0.875rem] font-semibold">Bank kartu debit</p>
              <div className="grid grid-cols-4 gap-2">{["BCA", "Mandiri", "BNI", "BRI"].map((b) => (
                <button key={b} type="button" onClick={() => setBank(b)} aria-pressed={bank === b} className={cx("h-11 rounded-xl border text-[0.875rem] font-semibold transition", bank === b ? "border-forest bg-forest text-[#fff7ec]" : "border-line hover:border-ink-3")}>{b}</button>
              ))}</div>
            </div>
          )}
          <Button size="lg" block loading={state === "busy"} onClick={pay} icon={<Lock size={17} />}>{method === "qris" ? "Saya sudah scan, bayar" : `Bayar dengan ${bank}`}</Button>
          <p className="text-center text-[0.75rem] text-ink-3">Simulasi pembayaran untuk demo. Tidak ada uang yang ditarik.</p>
        </div>
      )}
    </Modal>
  );
}

/* ===== Sedang berkunjung: menu, status pesanan, tanya AI, bayar / selesai ===== */
function Active({ ws, bill }: { ws: WorkspaceState; bill: Bill }) {
  const orders = ws.orders.filter((o) => o.billId === bill.id);
  const hasOrders = orders.length > 0;
  const [tab, setTab] = useState<"menu" | "status" | "tanya">(hasOrders ? "status" : "menu");
  const [add, setAdd] = useState<{ menuId: string; key: number } | null>(null);
  const [pending, setPending] = useState<{ lines: CartLine[]; note: string } | null>(null);
  const [confirmBill, setConfirmBill] = useState(false);
  const t = billTotals(ws, bill);
  const items = orders.filter((o) => o.status !== "rejected").flatMap((o) => o.items);
  const active = items.filter((i) => i.status !== "void" && i.status !== "served").length;
  const allDone = items.length > 0 && active === 0;
  const place = (pay: Pay) => {
    if (!pending) return false;
    const r = act({ type: "order/place", orderId: uid("o"), billId: bill.id, lines: pending.lines, note: pending.note, prepay: pay === "cash" ? undefined : pay } as any, { asGuest: true });
    if (r.ok) { setPending(null); setTab("status"); }
    return r.ok;
  };
  const cashLabel = bill.type === "takeaway" ? "Bayar di kasir saat ambil" : "Bayar di kasir setelah makan";
  return (
    <div>
      {bill.status === "requested" && (
        <div className="mb-4 rounded-2xl border border-brass/40 bg-brass-soft px-4 py-3">
          <p className="font-semibold">Tagihan sudah dikirim ke kasir</p>
          <p className="text-[0.9rem] text-ink-2">Silakan menuju kasir dan sebut nomor <b className="num">{bill.no}</b>. Sisa dibayar <b className="num">{money(t.due)}</b>, bisa tunai, QRIS, debit, atau transfer.</p>
        </div>
      )}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Segmented label="Bagian" value={tab} onChange={setTab} options={[{ value: "menu", label: "Pesan lagi" }, { value: "status", label: "Pesananku", count: active || undefined }, { value: "tanya", label: <span className="inline-flex items-center gap-1"><Sparkles size={14} />Tanya menu</span> }]} />
        {bill.bookingId && <Badge tone="info">Tamu booking</Badge>}
      </div>
      {tab === "menu" && (bill.status === "requested" ? <Empty title="Tagihan sedang diproses" desc="Pesanan baru tidak bisa ditambahkan setelah minta tagihan. Hubungi pelayan bila masih ingin memesan." />
        : <MenuPicker ws={ws} guest onSubmit={(l, n) => { setPending({ lines: l, note: n }); return true; }} submitLabel="Lanjut ke pembayaran" addRequest={add} />)}
      {tab === "status" && <Status ws={ws} bill={bill} onMenu={() => setTab("menu")} />}
      {tab === "tanya" && <Ask ws={ws} onAdd={(menuId) => { setAdd({ menuId, key: Date.now() }); setTab("menu"); toast({ tone: "good", title: "Masuk keranjang", body: ws.menu.find((m) => m.id === menuId)?.name }); }} />}

      <Modal open={!!pending} onClose={() => setPending(null)} title="Bayar pesanan" size="md">
        {pending && <PayChooser ws={ws} lines={pending.lines} cashLabel={cashLabel} onPay={place} />}
      </Modal>

      {bill.status === "open" && hasOrders && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-card/95 px-4 py-3 backdrop-blur pb-safe">
          <div className="mx-auto flex max-w-6xl items-center gap-3 md:px-2">
            <div className="min-w-0 flex-1">
              {t.due > 0 ? (
                <><p className="text-[0.75rem] text-ink-3">{t.paid ? `Lunas ${money(t.paid)} · sisa di kasir` : "Dibayar di kasir"}</p><p className="font-display text-[1.375rem] leading-tight num">{money(t.due)}</p></>
              ) : (
                <><p className="text-[0.75rem] text-ink-3">{t.refund ? `${money(t.refund)} dikembalikan saat selesai` : "Semua pesanan"}</p><p className="flex items-center gap-1.5 font-display text-[1.25rem] leading-tight text-ok"><CheckCircle2 size={18} />{t.total ? <>Lunas {money(Math.min(t.paid, t.total))}</> : "Semua dibatalkan"}</p></>
              )}
            </div>
            {t.due > 0 ? (
              confirmBill ? (
                <><Button variant="ghost" onClick={() => setConfirmBill(false)}>Batal</Button><Button variant="brass" onClick={() => { if (act({ type: "bill/request", billId: bill.id } as any, { asGuest: true }).ok) setConfirmBill(false); }}>Ya, minta tagihan</Button></>
              ) : <Button variant="secondary" icon={<Receipt size={17} />} onClick={() => setConfirmBill(true)}>Minta tagihan</Button>
            ) : allDone ? (
              <Button icon={<Check size={17} />} onClick={() => act({ type: "bill/leave", billId: bill.id } as any, { asGuest: true })}>Selesai makan</Button>
            ) : <span className="rounded-full bg-paper-2 px-3 py-2 text-[0.8125rem] font-semibold text-ink-2">{active} item disiapkan</span>}
          </div>
        </div>
      )}
    </div>
  );
}

const STEP_ICON = { queued: Clock, cooking: ChefHat, ready: UtensilsCrossed, served: CheckCircle2, void: X };
function Status({ ws, bill, onMenu }: { ws: WorkspaceState; bill: Bill; onMenu: () => void }) {
  const orders = ws.orders.filter((o) => o.billId === bill.id);
  const [cancel, setCancel] = useState<string | null>(null);
  if (!orders.length) return <Empty title="Belum ada pesanan" desc="Pilih menu lalu kirim ke dapur. Statusnya akan tampil di sini." action={<Button onClick={onMenu}>Lihat menu</Button>} />;
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <div className="grid content-start gap-3">
        {orders.map((o) => (
          <section key={o.id} className="card p-4">
            <div className="mb-3 flex items-center justify-between"><p className="font-semibold"><span className="font-mono text-[0.8125rem] text-ink-3">{o.no}</span> · dikirim {time(o.createdAt)}</p>
              {o.status === "pending" ? <Badge tone="warn">Menunggu dicek pelayan</Badge> : o.status === "rejected" ? <Badge tone="bad">Tidak bisa diproses</Badge> : <Badge tone="good">Diterima dapur</Badge>}</div>
            {o.status === "rejected" && <p className="mb-3 rounded-md bg-bad-soft px-3 py-2 text-[0.875rem] text-bad">Alasan: {o.rejectReason}</p>}
            <ul className="grid gap-3">
              {o.items.map((it) => {
                const m = ws.menu.find((x) => x.id === it.menuId);
                const steps = ["queued", "cooking", "ready", "served"] as const;
                const idx = it.status === "void" ? -1 : steps.indexOf(it.status as any);
                const Icon = STEP_ICON[it.status];
                return (
                  <li key={it.id} className="flex gap-3">
                    <FoodArt art={m?.art || "rice-plate"} photo={m?.photo} size={44} className={it.status === "void" ? "grayscale" : ""} />
                    <div className="min-w-0 flex-1">
                      <p className={cx("font-semibold", it.status === "void" && "text-ink-3 line-through")}>{it.qty}× {it.name}</p>
                      {it.note && <p className="text-[0.8125rem] text-ink-3">“{it.note}”</p>}
                      <p className={cx("mt-0.5 inline-flex items-center gap-1 text-[0.8125rem] font-semibold", it.status === "void" ? "text-bad" : it.status === "served" ? "text-ok" : it.status === "ready" ? "text-forest" : "text-warn")}><Icon size={14} />{ITEM_LABEL_GUEST[it.status]}{it.status === "void" && it.voidReason ? ` · ${it.voidReason}` : ""}</p>
                      {idx >= 0 && <div className="mt-1.5 flex gap-1" aria-hidden>{steps.map((s, k) => <span key={s} className={cx("h-1 flex-1 rounded-full", k <= idx ? "bg-forest" : "bg-line")} />)}</div>}
                    </div>
                    {it.status === "queued" && o.status !== "rejected" && (cancel === it.id
                      ? <div className="flex shrink-0 flex-col gap-1"><Button size="sm" variant="danger" onClick={() => { act({ type: "item/void", orderId: o.id, itemId: it.id, reason: "Dibatalkan tamu" } as any, { asGuest: true }); setCancel(null); }}>Batalkan</Button><Button size="sm" variant="ghost" onClick={() => setCancel(null)}>Tidak</Button></div>
                      : <button type="button" onClick={() => setCancel(it.id)} className="shrink-0 self-start text-[0.8125rem] font-semibold text-ink-3 underline-offset-2 hover:text-bad hover:underline">Batal</button>)}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      <aside className="card h-fit p-4"><h2 className="mb-3 font-sans text-[1rem] font-semibold tracking-normal">Rincian tagihan</h2><BillLines ws={ws} bill={bill} guest /></aside>
    </div>
  );
}

/* Asisten menu: AI membaca daftar menu yang tersedia saja (hemat token), menjawab singkat, dan menyarankan menu. */
function Ask({ ws, onAdd }: { ws: WorkspaceState; onAdd: (menuId: string) => void }) {
  const avail = useMemo(() => availabilityAll(ws), [ws]);
  const menu = ws.menu.filter((m) => m.active && (avail[m.id]?.portions ?? 0) > 0);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<{ q: string; a: GuestAssistOutput; src: string }[]>([]);
  const examples = ["Yang tidak pedas untuk anak", "Minuman segar di bawah 10 ribu", "Menu paling mengenyangkan", "Ada yang tanpa daging?"];
  const ask = async (text: string) => {
    const t = text.trim();
    if (t.length < 3) return;
    setBusy(true); setQ("");
    const r = await askAi<GuestAssistOutput>("guest-assist", { question: t.slice(0, 160), menu: menu.map((m) => ({ id: m.id, name: m.name, price: m.price, category: m.category, spicy: m.spicy, desc: m.desc.slice(0, 80) })) });
    setLog((l) => [...l, { q: t, a: r.data, src: r.source === "hemat" ? "Mode Hemat" : "AI" }]);
    setBusy(false);
  };
  return (
    <div className="mx-auto max-w-2xl">
      <div className="card p-4">
        <p className="flex items-center gap-2 font-semibold"><Sparkles size={17} className="text-brass" />Bingung mau pesan apa?</p>
        <p className="text-[0.875rem] text-ink-2">Ceritakan selera atau kebutuhanmu. Saran hanya dari menu yang sedang tersedia.</p>
        <div className="mt-3 flex flex-wrap gap-1.5">{examples.map((e) => <button key={e} type="button" disabled={busy} onClick={() => ask(e)} className="rounded-full border border-line-2 px-3 py-1 text-[0.8125rem] hover:border-ink-3">{e}</button>)}</div>
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); ask(q); }}>
          <label className="sr-only" htmlFor="tanya">Pertanyaan tentang menu</label>
          <Input id="tanya" value={q} onChange={(e) => setQ(e.target.value)} maxLength={160} placeholder="Contoh: yang berkuah dan hangat" className="flex-1" />
          <Button type="submit" loading={busy} icon={<Send size={16} />} aria-label="Kirim pertanyaan">Tanya</Button>
        </form>
      </div>
      <div className="mt-4 grid gap-4" aria-live="polite">
        {log.slice().reverse().map((x, i) => (
          <div key={log.length - i} className="grid gap-2">
            <p className="ml-auto max-w-[85%] rounded-lg rounded-br-sm bg-forest px-3 py-2 text-[0.9rem] text-white">{x.q}</p>
            <div className="max-w-[92%] rounded-lg rounded-bl-sm bg-card px-3 py-2.5 ring-1 ring-line">
              <p className="text-[0.9rem]">{x.a.reply}</p>
              <div className="mt-2 grid gap-2">
                {x.a.picks.map((id) => { const m = ws.menu.find((mm) => mm.id === id); if (!m) return null; return (
                  <div key={id} className="flex items-center gap-3 rounded-md border border-line p-2"><FoodArt art={m.art} photo={m.photo} size={40} /><div className="min-w-0 flex-1"><p className="truncate font-semibold">{m.name}</p><p className="text-[0.8125rem] text-ink-3 num">{money(m.price)}</p></div><Button size="sm" variant="secondary" onClick={() => onAdd(id)}>Tambah</Button></div>); })}
              </div>
              <p className="mt-1.5 text-[0.6875rem] text-ink-3">{x.src}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ===== Selesai ===== */
function Paid({ ws, bill, onNew }: { ws: WorkspaceState; bill: Bill; onNew: () => void }) {
  const p = bill.payment;
  return (
    <div className="mx-auto max-w-md pt-6 text-center">
      <span className="mx-auto grid size-16 place-items-center rounded-full bg-ok-soft text-ok anim-rise"><CheckCircle2 size={32} /></span>
      <h1 className="mt-4 font-display text-[2rem] leading-tight">Terima kasih, {(bill.guestName || "kak").split(" ")[0]}.</h1>
      {p && <p className="mt-1 text-ink-2">Lunas <b className="num">{money(p.total)}</b> via {PAY_LABEL[p.method]}, pukul {time(p.paidAt)}.</p>}
      <div className="mt-6 rounded-[22px] border border-line bg-card p-4 text-left"><BillLines ws={ws} bill={bill} guest discount={p?.discount || 0} /></div>
      <div className="mt-6 flex flex-col items-center gap-3">
        <Button size="lg" onClick={onNew}>Kembali ke beranda</Button>
        <Link to={`/s/${ws.settings.slug}-${ws.id}`} className="text-[0.875rem] font-semibold text-forest hover:underline">Lihat website {ws.settings.name}</Link>
      </div>
    </div>
  );
}
