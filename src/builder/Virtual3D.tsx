import { useEffect, useMemo, useRef, useState } from "react";
import { Footprints, Eye, Users, Armchair, X, Layers, CalendarCheck2, UtensilsCrossed, Clock } from "lucide-react";
import type { Table, WorkspaceState } from "../domain/types";
import type { PublicLive, PublicView } from "../domain/public";
import { World, type WalkMode } from "../world/World";
import { Joystick } from "../world/Joystick";
import { isMobile } from "../world/env";
import { cx } from "../lib/format";
import { tableState, upcomingOf } from "../domain/logic";
import { hhmm, dayDate } from "../domain/reducer";
import { storedCustomer } from "../store/ws";
import { CustomerAuthModal } from "../guest/CustomerAuth";

/** Rumah makan virtual 3D untuk website: meja terisi/kosong langsung dari kasir & pelayan, tamu bisa berjalan-jalan sebagai karakter cewek imut. */
export default function Virtual3D({ view, live: canPoll }: { view: PublicView; live?: boolean }) {
  const [live, setLive] = useState<PublicLive | undefined>(view.live);
  useEffect(() => setLive(view.live), [view.live]);
  // perbarui kondisi meja tiap 12 detik (website publik)
  useEffect(() => {
    if (!canPoll) return;
    const t = setInterval(async () => {
      try { const r = await fetch(`/api/site?id=${encodeURIComponent(view.id)}`); const j = await r.json(); if (j.view?.live) setLive(j.view.live); } catch { /* biarkan data terakhir */ }
    }, 12000);
    return () => clearInterval(t);
  }, [canPoll, view.id]);

  const floors = view.floors.slice().sort((a, b) => a.level - b.level);
  const [floorId, setFloorId] = useState(floors[0]?.id || "");
  const [walk, setWalk] = useState<WalkMode>("off");
  const [pick, setPick] = useState<Table | null>(null);
  const [inView, setInView] = useState(false);
  const joy = useRef({ x: 0, y: 0 });
  const box = useRef<HTMLDivElement>(null);
  const mobile = isMobile();

  // kanvas 3D baru dibuat saat bagian ini terlihat (hemat baterai & data)
  useEffect(() => {
    const el = box.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setInView(true); io.disconnect(); } }, { rootMargin: "200px" });
    io.observe(el); return () => io.disconnect();
  }, []);

  const ws = useMemo(() => ({
    v: 1, id: view.id, createdAt: 0, settings: view.settings, staff: [], floors: view.floors,
    tables: live?.tables || [], ingredients: [], menu: view.menu, bills: live?.bills || [], orders: live?.orders || [],
    moves: [], purchases: [], finance: [], notices: [], site: view.site, counters: { order: 0, bill: 0, purchase: 0 }, bookings: live?.bookings || [],
  }) as unknown as WorkspaceState, [view, live]);

  const tables = ws.tables.filter((t) => t.floorId === floorId);
  const free = tables.filter((t) => tableState(ws, t) === "free").length;
  const fl = floors.find((f) => f.id === floorId);

  return (
    <div ref={box} className="relative aspect-[4/5] overflow-hidden rounded-[28px] border border-[var(--s-line)] bg-[#1a0d12] shadow-[0_40px_90px_-50px_rgba(0,0,0,.7)] @2xl:aspect-[16/9]">
      {inView ? (
        <World ws={ws} viewer="guest" floorId={floorId} scene="inside" gentleWheel walk={walk} quality={mobile ? "low" : "high"} pickAny
          walkInput={joy} pickTable={pick?.id} tableFocus={walk === "off" ? pick?.id : null} onTable={(pt) => setPick(pt.table)} autoRotate={walk === "off" && !pick} />
      ) : <div className="absolute inset-0 grid place-items-center text-[0.875rem] text-white/60">Memuat ruang 3D…</div>}

      {/* atas: lantai & ringkasan */}
      <div className={cx("pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-start justify-between gap-2 transition-opacity", pick && "opacity-0 @2xl:opacity-100 [&>*]:pointer-events-none @2xl:[&>*]:pointer-events-auto")}>
        <div className="pointer-events-auto flex items-center gap-1 rounded-full bg-black/45 p-1 text-white backdrop-blur-md">
          <Layers size={14} className="ml-2 opacity-70" />
          {floors.map((f) => (
            <button key={f.id} type="button" onClick={() => { setFloorId(f.id); setPick(null); }} aria-pressed={f.id === floorId}
              className={cx("h-8 rounded-full px-3 text-[0.78rem] font-semibold transition-colors", f.id === floorId ? "bg-white text-[#2a1320]" : "hover:bg-white/15")}>{f.name}</button>
          ))}
        </div>
        <div className="pointer-events-auto flex items-center gap-2 rounded-full bg-black/45 px-3.5 py-2 text-[0.78rem] font-semibold text-white backdrop-blur-md">
          <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-[#5fd08a] opacity-70" /><span className="relative inline-flex size-2 rounded-full bg-[#5fd08a]" /></span>
          Langsung · {free} dari {tables.length} meja kosong{fl?.label ? ` · ${fl.label}` : ""}
        </div>
      </div>

      {/* kartu meja: di samping meja yang difokuskan kamera (layar lebar) atau di bawah (HP) */}
      {pick && (
        <TableCard key={pick.id} view={view} ws={ws} table={pick} floorName={fl?.name || ""} onClose={() => setPick(null)} />
      )}

      {/* bawah: mode jalan */}
      <div className={cx("absolute inset-x-3 bottom-3 flex flex-wrap items-end justify-between gap-2 transition-opacity", pick && "pointer-events-none opacity-0 @2xl:pointer-events-auto @2xl:opacity-100")}>
        {walk !== "off" && mobile ? <div className="pointer-events-auto"><Joystick out={joy} /></div> : <p className="max-w-[60%] rounded-2xl bg-black/45 px-3.5 py-2 text-[0.75rem] leading-snug text-white/85 backdrop-blur-md">{walk === "off" ? (pick ? "Seret untuk memutar. Ketuk × untuk kembali ke seluruh ruangan." : "Ketuk meja untuk melihat isinya dan booking. Coba juga jalan-jalan di dalam.") : mobile ? "" : "WASD / panah: berjalan · seret: menoleh · V: ganti kamera"}</p>}
        <button type="button" onClick={() => { setWalk(walk === "off" ? "tps" : "off"); setPick(null); }}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-[var(--s-accent)] [background-image:var(--s-grad)] px-5 text-[0.875rem] font-semibold text-[var(--s-accentInk)] shadow-lg transition-transform hover:-translate-y-0.5">
          {walk === "off" ? <><Footprints size={16} />Jalan-jalan</> : <><Eye size={16} />Lihat dari atas</>}
        </button>
      </div>
    </div>
  );
}

/** Kartu meja: info meja + tombol booking / duduk sekarang. Masuk akun pelanggan dulu bila belum. */
function TableCard({ view, ws, table, floorName, onClose }: { view: PublicView; ws: WorkspaceState; table: Table; floorName: string; onClose: () => void }) {
  const [auth, setAuth] = useState<null | "booking" | "dinein">(null);
  const st = tableState(ws, table);
  const bill = ws.bills.find((b) => b.tableId === table.id && !b.leftAt && b.status !== "void");
  const eating = bill ? ws.orders.filter((o) => o.billId === bill.id).some((o) => o.items.some((i) => i.status === "served")) : false;
  const next = upcomingOf(ws, table.id, Date.now())[0];
  const go = (mode: "booking" | "dinein") => {
    if (!storedCustomer(view.id)) { setAuth(mode); return; }
    location.href = `/tamu/${view.id}?mode=${mode}&meja=${table.id}`;
  };
  const status = st === "free" ? { t: "Kosong sekarang", c: "bg-[#dff0e4] text-[#24623a]" }
    : st === "reserved" ? { t: "Dipesan", c: "bg-[#ece1f6] text-[#5b3590]" }
    : st === "dirty" ? { t: "Sedang dirapikan", c: "bg-[#f5ead2] text-[#7a5410]" }
    : { t: "Terisi", c: "bg-[#f6e1e5] text-[#8a2440]" };
  return (
    <>
      <div className={cx("anim-rise absolute z-10 rounded-[22px] border border-[var(--s-line)] bg-[var(--s-surface)] p-4 text-[var(--s-ink)] shadow-[0_30px_60px_-24px_rgba(0,0,0,.65)]",
        "inset-x-2.5 bottom-2.5 p-3.5 @2xl:inset-x-auto @2xl:top-1/2 @2xl:right-[6%] @2xl:bottom-auto @2xl:w-[300px] @2xl:-translate-y-1/2 @2xl:p-5")}>
        <button type="button" onClick={onClose} aria-label="Tutup kartu meja" className="absolute top-3 right-3 grid size-8 place-items-center rounded-full transition hover:bg-[var(--s-soft)]"><X size={16} /></button>
        <p className="text-[0.68rem] font-semibold tracking-[0.18em] text-[var(--s-brass)] uppercase">{floorName}</p>
        <div className="mt-0.5 flex items-center gap-2.5 pr-8">
          <p className="font-display text-[1.6rem] leading-tight">Meja {table.code}</p>
          <span className={cx("rounded-full px-2.5 py-1 text-[0.72rem] font-semibold whitespace-nowrap", status.c)}>{status.t}</span>
        </div>
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-[0.875rem] @2xl:mt-3 @2xl:grid">
          <li className="flex items-center gap-2"><Armchair size={15} className="shrink-0 text-[var(--s-accent)]" />{table.seats} kursi</li>
          {bill && <li className="flex items-center gap-2"><Users size={15} className="shrink-0 text-[var(--s-accent)]" />{bill.guests} tamu · {eating ? "sedang makan" : "menunggu hidangan"}</li>}
          {next && <li className="flex items-center gap-2"><Clock size={15} className="shrink-0 text-[var(--s-accent)]" />Dipesan {dayDate(next.at)}, {hhmm(next.at)}</li>}
        </ul>
        <div className="mt-3 grid gap-2 @2xl:mt-4">
          <button type="button" onClick={() => go("booking")} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[var(--s-accent)] [background-image:var(--s-grad)] px-4 text-[0.9rem] font-semibold text-[var(--s-accentInk)] shadow-lg transition hover:-translate-y-0.5 hover:brightness-110">
            <CalendarCheck2 size={16} />Booking meja ini
          </button>
          {st === "free" && (
            <button type="button" onClick={() => go("dinein")} className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[var(--s-line)] px-4 text-[0.9rem] font-semibold transition hover:border-[var(--s-accent)] hover:text-[var(--s-accent)]">
              <UtensilsCrossed size={16} />Saya sudah di sini, pesan
            </button>
          )}
        </div>
        <p className="mt-3 hidden text-[0.75rem] leading-snug opacity-70 @2xl:block">Butuh akun pelanggan. Bayar di muka lewat QRIS atau debit, atau bayar di kasir.</p>
      </div>
      <CustomerAuthModal open={!!auth} onClose={() => setAuth(null)} wsId={view.id} restoName={view.settings.name}
        reason={`Masuk atau daftar dulu untuk ${auth === "booking" ? "booking" : "memesan di"} meja ${table.code}. Nama dan nomor HP-mu dipakai rumah makan untuk konfirmasi.`}
        onDone={() => { const m = auth!; setAuth(null); location.href = `/tamu/${view.id}?mode=${m}&meja=${table.id}`; }} />
    </>
  );
}
