import { useEffect, useMemo, useRef, useState } from "react";
import { Footprints, Eye, Users, Armchair, X, Layers } from "lucide-react";
import type { Table, WorkspaceState } from "../domain/types";
import type { PublicLive, PublicView } from "../domain/public";
import { World, type WalkMode } from "../world/World";
import { Joystick } from "../world/Joystick";
import { isMobile } from "../world/env";
import { cx } from "../lib/format";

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
    moves: [], purchases: [], finance: [], notices: [], site: view.site, counters: { order: 0, bill: 0, purchase: 0 },
  }) as unknown as WorkspaceState, [view, live]);

  const tables = ws.tables.filter((t) => t.floorId === floorId);
  const busyOf = (t: Table) => ws.bills.find((b) => b.tableId === t.id && !b.leftAt && b.status !== "void");
  const free = tables.filter((t) => !busyOf(t) && !t.needsCleaning).length;
  const pickBill = pick ? busyOf(pick) : null;
  const eating = pickBill ? ws.orders.filter((o) => o.billId === pickBill.id).some((o) => o.items.some((i) => i.status === "served")) : false;
  const fl = floors.find((f) => f.id === floorId);

  return (
    <div ref={box} className="relative aspect-[4/5] overflow-hidden rounded-[28px] border border-[var(--s-line)] bg-[#1a0d12] shadow-[0_40px_90px_-50px_rgba(0,0,0,.7)] @2xl:aspect-[16/9]">
      {inView ? (
        <World ws={ws} viewer="guest" floorId={floorId} scene="inside" walk={walk} quality={mobile ? "low" : "high"} pickAny
          walkInput={joy} pickTable={pick?.id} onTable={(pt) => setPick(pt.table)} autoRotate={walk === "off" && !pick} />
      ) : <div className="absolute inset-0 grid place-items-center text-[0.875rem] text-white/60">Memuat ruang 3D…</div>}

      {/* atas: lantai & ringkasan */}
      <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-start justify-between gap-2">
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

      {/* info meja */}
      {pick && (
        <div className="absolute top-16 left-3 w-[min(260px,calc(100%-24px))] rounded-2xl bg-[var(--s-surface)] p-4 text-[var(--s-ink)] shadow-2xl anim-rise">
          <button type="button" onClick={() => setPick(null)} aria-label="Tutup info meja" className="absolute top-2.5 right-2.5 grid size-7 place-items-center rounded-full hover:bg-[var(--s-soft)]"><X size={15} /></button>
          <p className="text-[0.68rem] font-semibold tracking-[0.18em] text-[var(--s-brass)] uppercase">{fl?.name}</p>
          <p className="font-display text-[1.5rem] leading-tight">Meja {pick.code}</p>
          <p className="mt-2 flex items-center gap-2 text-[0.875rem]"><Armchair size={15} className="text-[var(--s-accent)]" />{pick.seats} kursi</p>
          <p className="mt-1 flex items-center gap-2 text-[0.875rem]"><Users size={15} className="text-[var(--s-accent)]" />
            {pickBill ? `${pickBill.guests} tamu · ${pickBill.status === "paid" ? "sudah selesai" : eating ? "sedang makan" : "menunggu hidangan"}` : pick.needsCleaning ? "Sedang dibersihkan" : "Kosong, siap ditempati"}
          </p>
          <span className={cx("mt-3 inline-block rounded-full px-2.5 py-1 text-[0.72rem] font-semibold", pickBill ? "bg-[#f6e1e5] text-[#8a2440]" : pick.needsCleaning ? "bg-[#f5ead2] text-[#7a5410]" : "bg-[#dff0e4] text-[#24623a]")}>{pickBill ? "Terisi" : pick.needsCleaning ? "Dibersihkan" : "Tersedia"}</span>
        </div>
      )}

      {/* bawah: mode jalan */}
      <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-end justify-between gap-2">
        {walk !== "off" && mobile ? <div className="pointer-events-auto"><Joystick out={joy} /></div> : <p className="max-w-[60%] rounded-2xl bg-black/45 px-3.5 py-2 text-[0.75rem] leading-snug text-white/85 backdrop-blur-md">{walk === "off" ? "Ketuk meja untuk melihat isinya. Coba jalan-jalan di dalam rumah makan." : mobile ? "" : "WASD / panah: berjalan · seret: menoleh · V: ganti kamera"}</p>}
        <button type="button" onClick={() => { setWalk(walk === "off" ? "tps" : "off"); setPick(null); }}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-[var(--s-accent)] [background-image:var(--s-grad)] px-5 text-[0.875rem] font-semibold text-[var(--s-accentInk)] shadow-lg transition-transform hover:-translate-y-0.5">
          {walk === "off" ? <><Footprints size={16} />Jalan-jalan</> : <><Eye size={16} />Lihat dari atas</>}
        </button>
      </div>
    </div>
  );
}
