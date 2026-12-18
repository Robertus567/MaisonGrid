import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { LangToggle } from "../ui/lang";
import { Bell, Box, Map as MapIcon, Sparkles, Send, Clock, CheckCircle2, ChefHat, UtensilsCrossed, Receipt, X, MapPin, Armchair, ShoppingBag } from "lucide-react";
import { useWs, act } from "../store/ws";
import type { Bill, Table, WorkspaceState } from "../domain/types";
import { availabilityAll, billTotals, ITEM_LABEL_GUEST, tableLabel, tableState } from "../domain/logic";
import { PAY_LABEL } from "../domain/reducer";
import type { GuestAssistOutput } from "../domain/ai-shared";
import { askAi } from "../lib/ai";
import { Badge, Button, Field, Input, Segmented, Stepper, Empty } from "../ui/kit";
import { LogoMark } from "../ui/Logo";
import { FoodArt } from "../ui/FoodArt";
import { MenuPicker, BillLines } from "../app/parts/order";
import { NoticePanel, useMyNotices, useNoticeToasts } from "../app/notices";
import { Plan2D } from "../world/Plan2D";
import { hasWebGL, isMobile } from "../world/env";
import { cx, money, time, uid } from "../lib/format";
import { toast } from "../store/toast";
import { Loading, Centered } from "../app/Shell";

const World = lazy(() => import("../world/World").then((m) => ({ default: m.World })));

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

function GuestApp({ ws }: { ws: WorkspaceState }) {
  const guestBill = useWs((s) => s.guestBill);
  const setGuest = useWs((s) => s.setGuest);
  const bill = ws.bills.find((b) => b.id === guestBill) || null;
  const viewer = { billId: bill?.id, reader: "guest:" + (bill?.id || "none") };
  const { unread } = useMyNotices(viewer);
  useNoticeToasts(viewer, "/tamu");
  const [bell, setBell] = useState(false);
  useEffect(() => { document.title = `${ws.settings.name} · Pesan dari meja`; }, [ws.settings.name]);
  return (
    <div className="min-h-dvh bg-paper">
      <header className="sticky top-0 z-30 border-b border-line bg-paper/92 backdrop-blur-md pt-safe">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-4">
          <span className="grid size-9 place-items-center rounded-md bg-forest font-display text-[1.05rem] font-semibold text-white">{ws.settings.logoText || ws.settings.name[0]}</span>
          <div className="min-w-0 flex-1"><p className="truncate font-display text-[1.05rem] font-semibold leading-tight">{ws.settings.name}</p><p className="truncate text-[0.75rem] text-ink-3">{bill && bill.status !== "paid" && bill.status !== "void" ? `${bill.type === "takeaway" ? "Bawa pulang" : tableLabel(ws, bill.tableId)} · ${bill.no}` : ws.settings.tagline}</p></div>
          <LangToggle />
          {bill && (
            <div className="relative">
              <button data-bell type="button" onClick={() => setBell(!bell)} aria-label={`Kabar pesanan${unread ? `, ${unread} baru` : ""}`} className="relative grid size-10 place-items-center rounded-md text-ink-2 hover:bg-paper-2">
                <Bell size={20} />{!!unread && <span className="absolute top-1 right-1 min-w-[18px] rounded-full bg-chili px-1 text-center text-[11px] leading-[18px] font-bold text-white">{unread}</span>}
              </button>
              <NoticePanel open={bell} onClose={() => setBell(false)} viewer={viewer} asGuest />
            </div>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 pt-4 pb-32">
        {!bill || bill.status === "void" ? <Welcome ws={ws} onStart={(b) => setGuest(b)} voided={!!bill} />
          : bill.status === "paid" ? <Paid ws={ws} bill={bill} onNew={() => setGuest(null)} />
          : <Active ws={ws} bill={bill} />}
      </main>
      <footer className="pb-safe text-center text-[0.75rem] text-ink-3"><p className="pb-6">Dikelola dengan <Link to="/" className="inline-flex items-center gap-1 font-semibold text-forest"><LogoMark size={14} />MaisonGrid</Link></p></footer>
    </div>
  );
}

/* ===== 1. Datang: pilih meja & mulai ===== */
function Welcome({ ws, onStart, voided }: { ws: WorkspaceState; onStart: (billId: string) => void; voided: boolean }) {
  const [params] = useSearchParams();
  const pre = ws.tables.find((t) => t.id === params.get("meja"));
  const floors = ws.floors.slice().sort((a, b) => a.level - b.level);
  const [floorId, setFloorId] = useState(pre?.floorId || floors[0].id);
  const [pick, setPick] = useState<Table | null>(pre && tableState(ws, pre) === "free" ? pre : null);
  const [service, setService] = useState<"dinein" | "takeaway">("dinein");
  const gl = useMemo(hasWebGL, []);
  const [view, setView] = useState<"2d" | "3d">(gl && !isMobile() ? "3d" : "2d");
  const [name, setName] = useState("");
  const [guests, setGuests] = useState(2);
  const [err, setErr] = useState<Record<string, string>>({});
  const free = ws.tables.filter((t) => t.floorId === floorId && tableState(ws, t) === "free");
  const today = ws.settings.hours[(new Date().getDay() + 6) % 7];
  const start = () => {
    const e: Record<string, string> = {};
    if (name.trim().length < 2) e.name = "Tulis nama panggilanmu supaya pelayan bisa memanggil.";
    if (service === "dinein" && !pick) e.table = "Pilih meja yang kosong dulu.";
    if (service === "dinein" && pick && guests > pick.seats + 2) e.guests = `Meja ${pick.code} hanya muat ${pick.seats} orang.`;
    setErr(e);
    if (Object.keys(e).length) return;
    const billId = uid("b");
    const r = act({ type: "bill/open", billId, service, tableId: service === "dinein" ? pick!.id : null, guestName: name.trim(), guests } as any, { asGuest: true });
    if (r.ok) { onStart(billId); toast({ tone: "good", title: service === "dinein" ? `Selamat datang di meja ${pick!.code}` : "Pesanan bawa pulang dimulai", body: "Silakan pilih menu." }); }
    else setErr({ table: r.error });
  };
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <section>
        {voided && <p className="mb-4 rounded-md bg-warn-soft px-4 py-3 text-[0.9rem] text-warn">Kunjungan sebelumnya dibatalkan oleh staf. Silakan mulai lagi.</p>}
        <p className="text-[0.75rem] font-semibold tracking-[0.14em] text-brass uppercase">Pesan dari meja</p>
        <h1 className="mt-1 text-[1.9rem] leading-tight md:text-[2.4rem]">Selamat datang.</h1>
        <p className="mt-2 max-w-[52ch] text-ink-2">Pilih meja yang kosong, lalu pesan langsung dari HP. Pesananmu masuk ke dapur tanpa menunggu pelayan mencatat.</p>
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[0.8125rem] text-ink-3"><span className="inline-flex items-center gap-1"><Clock size={14} />{today?.closed ? "Hari ini tutup" : `Hari ini ${today?.open}–${today?.close}`}</span><span className="inline-flex items-center gap-1"><MapPin size={14} />{ws.settings.address}, {ws.settings.city}</span></p>

        <div className="mt-5 mb-3 flex flex-wrap items-center gap-2">
          <Segmented label="Cara makan" value={service} onChange={setService} options={[{ value: "dinein", label: "Makan di sini" }, { value: "takeaway", label: "Bawa pulang" }]} />
        </div>
        {service === "dinein" && (
          <>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              {floors.length > 1 && <Segmented size="sm" label="Lantai" value={floorId} onChange={(v) => { setFloorId(v); }} options={floors.map((f) => ({ value: f.id, label: `Lt ${f.level}`, count: ws.tables.filter((t) => t.floorId === f.id && tableState(ws, t) === "free").length }))} />}
              {gl && <Segmented size="sm" label="Tampilan denah" value={view} onChange={setView} options={[{ value: "2d", label: <span className="inline-flex items-center gap-1"><MapIcon size={14} />Denah</span> }, { value: "3d", label: <span className="inline-flex items-center gap-1"><Box size={14} />3D</span> }]} />}
            </div>
            <div className={cx("relative overflow-hidden rounded-lg border border-line bg-card", view === "3d" ? "h-[360px] md:h-[440px]" : "")}>
              {view === "3d" ? (
                <Suspense fallback={<div className="grid h-full place-items-center text-ink-3">Menyiapkan ruang 3D…</div>}>
                  <World ws={ws} viewer="guest" floorId={floorId} scene="inside" quality={isMobile() ? "low" : "high"} pickTable={pick?.id} onTable={(pt) => { setPick(pt.table); setErr({}); }} />
                </Suspense>
              ) : <div className="aspect-[3/2] p-1"><Plan2D ws={ws} floorId={floorId} viewer="guest" pickTable={pick?.id} onTable={(pt) => { setPick(pt.table); setErr({}); }} /></div>}
            </div>
            <p className="mt-2 text-[0.8125rem] text-ink-3">Hijau = kosong. Ruang dapur, gudang, dan kantor khusus staf. Toilet pria & wanita, wastafel{floors.length > 1 ? ", ruang keluarga di lantai atas," : ""} dan lift terbuka untuk tamu.</p>
            <div className="mt-3">
              <p className="mb-1.5 text-[0.875rem] font-semibold">Meja kosong di lantai ini</p>
              {free.length ? (
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Meja kosong">
                  {free.map((t) => <button key={t.id} type="button" role="radio" aria-checked={pick?.id === t.id} onClick={() => { setPick(t); setErr({}); }} className={cx("rounded-md border px-3 py-2 text-left", pick?.id === t.id ? "border-brass bg-brass-soft" : "border-line-2 bg-card hover:border-ink-3")}><span className="block font-semibold num">{t.code}</span><span className="text-[0.75rem] text-ink-3">{t.seats} kursi</span></button>)}
                </div>
              ) : <p className="text-[0.875rem] text-ink-3">Semua meja di lantai ini sedang terisi.{floors.length > 1 ? " Coba lantai lain." : " Silakan tunggu sebentar atau pilih bawa pulang."}</p>}
            </div>
          </>
        )}
      </section>
      <section className="lg:pt-10">
        <div className="card p-5 lg:sticky lg:top-20">
          <h2 className="font-sans text-[1.0625rem] font-semibold tracking-normal">{service === "dinein" ? (pick ? `Meja ${pick.code}` : "Belum memilih meja") : "Bawa pulang"}</h2>
          <p className="mb-4 text-[0.875rem] text-ink-3">{service === "dinein" ? (pick ? `${tableLabel(ws, pick.id)} · ${pick.seats} kursi` : "Ketuk meja hijau di denah atau daftar.") : "Pesan sekarang, ambil di kasir saat sudah siap."}</p>
          {err.table && <p role="alert" className="mb-3 rounded-md bg-bad-soft px-3 py-2 text-[0.875rem] text-bad">{err.table}</p>}
          <div className="grid gap-4">
            <Field label="Nama panggilan" required error={err.name}><Input value={name} onChange={(e) => { setName(e.target.value); setErr({ ...err, name: "" }); }} maxLength={24} placeholder="Contoh: Dewi" autoComplete="given-name" invalid={!!err.name} /></Field>
            {service === "dinein" && <Field label="Jumlah orang" error={err.guests}><Stepper label="Jumlah orang" value={guests} min={1} max={20} onChange={(v) => { setGuests(v); setErr({ ...err, guests: "" }); }} /></Field>}
            <Button size="lg" block onClick={start} icon={service === "dinein" ? <Armchair size={18} /> : <ShoppingBag size={18} />}>{service === "dinein" ? "Duduk & lihat menu" : "Lihat menu"}</Button>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ===== 2. Sedang berkunjung: menu, status pesanan, tanya AI, minta tagihan ===== */
function Active({ ws, bill }: { ws: WorkspaceState; bill: Bill }) {
  const orders = ws.orders.filter((o) => o.billId === bill.id);
  const hasOrders = orders.length > 0;
  const [tab, setTab] = useState<"menu" | "status" | "tanya">(hasOrders ? "status" : "menu");
  const [add, setAdd] = useState<{ menuId: string; key: number } | null>(null);
  const [confirmBill, setConfirmBill] = useState(false);
  const t = billTotals(ws, bill);
  const active = orders.filter((o) => o.status !== "rejected").flatMap((o) => o.items).filter((i) => i.status !== "void" && i.status !== "served").length;
  const place = (lines: { menuId: string; qty: number; note: string }[], note: string) => {
    const r = act({ type: "order/place", orderId: uid("o"), billId: bill.id, lines, note } as any, { asGuest: true });
    if (r.ok) setTab("status"); // kabar "pesanan diterima" datang dari notifikasi tamu
    return r.ok;
  };
  return (
    <div>
      {bill.status === "requested" && (
        <div className="mb-4 rounded-lg border border-brass/40 bg-brass-soft px-4 py-3">
          <p className="font-semibold">Tagihan sudah dikirim ke kasir</p>
          <p className="text-[0.9rem] text-ink-2">Silakan menuju kasir dan sebut nomor <b className="num">{bill.no}</b>. Total <b className="num">{money(t.total)}</b>. Bisa bayar tunai, QRIS, debit, atau transfer.</p>
        </div>
      )}
      <div className="mb-4"><Segmented label="Bagian" value={tab} onChange={setTab} options={[{ value: "menu", label: "Menu" }, { value: "status", label: "Pesananku", count: active || undefined }, { value: "tanya", label: <span className="inline-flex items-center gap-1"><Sparkles size={14} />Tanya</span> }]} /></div>
      {tab === "menu" && (bill.status === "requested" ? <Empty title="Tagihan sedang diproses" desc="Pesanan baru tidak bisa ditambahkan setelah minta tagihan. Hubungi pelayan bila masih ingin memesan." /> : <MenuPicker ws={ws} guest onSubmit={place} submitLabel="Kirim ke dapur" addRequest={add} />)}
      {tab === "status" && <Status ws={ws} bill={bill} onMenu={() => setTab("menu")} />}
      {tab === "tanya" && <Ask ws={ws} onAdd={(menuId) => { setAdd({ menuId, key: Date.now() }); setTab("menu"); toast({ tone: "good", title: "Masuk keranjang", body: ws.menu.find((m) => m.id === menuId)?.name }); }} />}
      {bill.status === "open" && hasOrders && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-card/95 px-4 py-3 backdrop-blur pb-safe">
          <div className="mx-auto flex max-w-5xl items-center gap-3">
            <div className="min-w-0 flex-1"><p className="text-[0.75rem] text-ink-3">Total sementara</p><p className="font-display text-[1.375rem] leading-tight num">{money(t.total)}</p></div>
            {confirmBill ? (
              <><Button variant="ghost" onClick={() => setConfirmBill(false)}>Batal</Button><Button variant="brass" onClick={() => { if (act({ type: "bill/request", billId: bill.id } as any, { asGuest: true }).ok) setConfirmBill(false); }}>Ya, minta tagihan</Button></>
            ) : <Button variant="secondary" icon={<Receipt size={17} />} onClick={() => setConfirmBill(true)}>Minta tagihan</Button>}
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

/* ===== 3. Lunas ===== */
function Paid({ ws, bill, onNew }: { ws: WorkspaceState; bill: Bill; onNew: () => void }) {
  const p = bill.payment!;
  return (
    <div className="mx-auto max-w-md pt-6 text-center">
      <span className="mx-auto grid size-14 place-items-center rounded-full bg-ok-soft text-ok"><CheckCircle2 size={28} /></span>
      <h1 className="mt-4 text-[1.9rem]">Terima kasih, {bill.guestName || "kak"}.</h1>
      <p className="mt-1 text-ink-2">Pembayaran {PAY_LABEL[p.method]} sebesar <b className="num">{money(p.total)}</b> sudah kami terima pukul {time(p.paidAt)}.</p>
      <div className="card mt-6 p-4 text-left"><BillLines ws={ws} bill={bill} guest discount={p.discount} /></div>
      <div className="mt-6 flex flex-col gap-2"><Button size="lg" onClick={onNew}>Mulai kunjungan baru</Button><Link to={`/s/${ws.settings.slug}-${ws.id}`} className="text-[0.875rem] font-semibold text-forest hover:underline">Lihat website {ws.settings.name}</Link></div>
    </div>
  );
}
