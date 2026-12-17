import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Box, Map as MapIcon, Footprints, Eye, Building2, Plane, ArrowUpDown, X, Sun, Moon, TreePine } from "lucide-react";
import { useMood } from "../../world/mood";
import { useWs, useMe } from "../../store/ws";
import { can, ROLE_LABEL } from "../../domain/roles";
import { NAV } from "../nav";
import { TableSheet } from "../parts/TableSheet";
import { useBadges } from "../Shell";
import { Plan2D } from "../../world/Plan2D";
import { useCart } from "../parts/shop";
import { toast } from "../../store/toast";
import { cx } from "../../lib/format";
import type { Scene, Near } from "../../world/World";
import type { PlacedTable, Spot } from "../../world/layout";
import type { Table } from "../../domain/types";
import { hasWebGL, isMobile } from "../../world/env";
import { Joystick } from "../../world/Joystick";
import { MarketHud } from "../../world/MarketHud";
import { useMedia } from "../useNow";

const World = lazy(() => import("../../world/World").then((m) => ({ default: m.World })));

const INFO: Record<string, string> = {
  toilet: "Toilet terpisah untuk pria (urinoir + bilik) dan wanita (bilik WC duduk), masing-masing dengan wastafel.",
  wastafel: "Wastafel umum untuk cuci tangan sebelum dan sesudah makan.",
};

export default function Room() {
  const ws = useWs((s) => s.ws)!;
  const me = useMe()!;
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const badges = useBadges();
  const mobile = useMemo(isMobile, []);
  const gl = useMemo(hasWebGL, []);
  const coarse = useMedia("(pointer: coarse)");
  const [view, setView] = useState<"3d" | "2d">(gl ? "3d" : "2d");
  const [walk, setWalk] = useState(false);
  const [scene, setScene] = useState<Scene>("inside");
  const [flight, setFlight] = useState<null | { to: Scene; key: number }>(null);
  const floors = ws.floors.slice().sort((a, b) => a.level - b.level);
  const [floorId, setFloorId] = useState(floors[0].id);
  const [lift, setLift] = useState(false);
  const [table, setTable] = useState<Table | null>(null);
  const [near, setNear] = useState<Near>(null);
  const [chooser, setChooser] = useState<Spot | null>(null);
  const joy = useRef({ x: 0, y: 0 });
  const cart = useCart((s) => s.lines);
  const addCart = useCart((s) => s.add);
  const floor = ws.floors.find((f) => f.id === floorId) || floors[0];
  const canShop = can(me.role, "belanja");

  useEffect(() => { if (!ws.floors.some((f) => f.id === floorId)) setFloorId(floors[0].id); }, [ws.floors]);
  // dari halaman Belanja: ?ke=supermarket langsung terbang
  useEffect(() => {
    if (params.get("ke") === "supermarket" && gl) { setView("3d"); setWalk(false); fly("market"); params.delete("ke"); setParams(params, { replace: true }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fly = (to: Scene) => { setLift(false); setWalk(false); setFlight({ to, key: Date.now() }); };
  const openSpot = (s: Spot) => {
    if (s.area === "lift") return setLift(true);
    if (s.area === "exit") {
      if (canShop) return fly("market");
      setScene("city"); return;
    }
    if (INFO[s.area]) return toast({ tone: "info", title: s.label, body: INFO[s.area] });
    if (s.options) {
      const ok = s.options.filter((a) => can(me.role, a));
      if (ok.length > 1) return setChooser(s);
      if (ok.length === 1) return nav(NAV.find((n) => n.area === ok[0])!.to);
    }
    const item = NAV.find((n) => n.area === s.area);
    if (!item) return;
    if (!can(me.role, item.area)) return toast({ tone: "info", title: `${s.label} untuk peran lain`, body: `Bagian ini dipakai ${item.area === "dapur" ? "koki" : "pemilik"}. Peranmu sekarang ${ROLE_LABEL[me.role].toLowerCase()}.` });
    nav(item.to);
  };
  const openTable = (pt: PlacedTable) => {
    if (can(me.role, "meja")) setTable(pt.table);
    else toast({ tone: "info", title: `Meja ${pt.table.code}`, body: "Pengelolaan meja dilakukan pelayan atau kasir." });
  };
  const useNear = () => { if (!near) return; near.kind === "spot" ? openSpot(near.spot) : openTable(near.table); };
  useEffect(() => {
    if (!walk) return;
    const k = (e: KeyboardEvent) => { if ((e.key === "e" || e.key === "E" || e.key === "Enter") && !(e.target as HTMLElement)?.closest?.("input,textarea,button,select")) useNear(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  const roleHint: Record<string, string> = {
    owner: "Semua bagian terlihat dari sini: dapur, gudang, kantor, kasir, dan meja.",
    deputy: "Dapur, gudang, kantor, kasir, dan meja dalam satu pandangan.",
    cashier: "Meja kasir, papan menu, dan semua meja tamu.",
    chef: "Kompor, konter saji, gudang bahan, dan papan menu.",
    waiter: "Semua meja tamu, konter saji, dan kasir.",
  };
  const pageH = "h-[calc(100dvh-56px-64px)] lg:h-[calc(100dvh-56px)]";

  return (
    <div className={cx("relative overflow-hidden bg-[#dfe6e2]", pageH)}>
      {view === "3d" ? (
        <Suspense fallback={<div className="grid h-full place-items-center text-ink-3">Menyiapkan ruang 3D…</div>}>
          <World className="!absolute inset-0" ws={ws} viewer={me.role} floorId={floor.id} scene={scene} walk={walk} quality={mobile ? "low" : "high"}
            flight={flight} onFlightDone={(to) => { setFlight(null); setScene(to === "market" ? "market" : "inside"); }}
            onSpot={openSpot} onTable={openTable} onNear={setNear} badges={{ ...badges, belanja: undefined }} walkInput={joy}
            cart={cart} onPickProduct={(i) => { addCart(i.id); toast({ tone: "good", title: `${i.name} masuk keranjang`, body: `+1 ${i.pack.label}` }); }} liftOpen={lift} />
        </Suspense>
      ) : (
        <div className="absolute inset-0 overflow-auto p-3 pt-16 pb-24 md:p-8 md:pt-20">
          <div className="mx-auto aspect-[3/2] max-h-full max-w-5xl min-w-[560px] rounded-lg bg-card p-2 shadow-sm ring-1 ring-line">
            <Plan2D ws={ws} floorId={floor.id} viewer={me.role} onSpot={openSpot} onTable={openTable} badges={badges} />
          </div>
        </div>
      )}

      {/* keterangan sudut pandang */}
      {scene === "inside" && !flight && (
        <div className="pointer-events-none absolute top-3 left-3 z-10 max-w-[min(420px,calc(100%-24px))] rounded-lg bg-card/92 px-4 py-3 shadow-sm ring-1 ring-line backdrop-blur">
          <p className="text-[0.75rem] font-semibold tracking-[0.12em] text-brass uppercase">Sudut pandang {ROLE_LABEL[me.role].toLowerCase()} · {floor.name}</p>
          <p className="mt-0.5 hidden text-[0.875rem] text-ink-2 sm:block">{walk ? (coarse ? "Geser joystick untuk berjalan. Dekati benda lalu ketuk tombolnya." : "Jalan dengan W A S D atau panah. Dekati benda lalu tekan E.") : (floor.level === 1 ? roleHint[me.role] : `Lantai ini berisi meja tamu, ruang keluarga, toilet pria & wanita, wastafel, dan lift.`) + " Klik benda untuk membukanya."}</p>
        </div>
      )}

      {/* lift / pilih lantai */}
      {scene === "inside" && !flight && floors.length > 1 && (
        <div className="absolute top-3 right-3 z-10 hidden w-56 overflow-hidden rounded-lg bg-card/95 shadow-sm ring-1 ring-line md:block">
          <p className="flex items-center gap-1.5 border-b border-line px-3 py-2 text-[0.75rem] font-semibold tracking-wide text-ink-3 uppercase"><ArrowUpDown size={13} />Lift</p>
          <FloorList floors={floors} current={floor.id} onPick={(id) => setFloorId(id)} />
        </div>
      )}

      {/* bilah alat */}
      {!flight && scene !== "market" && (
        <div className="absolute inset-x-0 bottom-3 z-10 flex justify-center px-3">
          <div className="flex max-w-full items-center gap-1 overflow-x-auto rounded-xl bg-card/95 p-1 shadow-lg ring-1 ring-line backdrop-blur no-scrollbar">
            <Tool on={view === "3d"} onClick={() => setView("3d")} icon={<Box size={16} />} disabled={!gl} compact>3D</Tool>
            <Tool on={view === "2d"} onClick={() => { setView("2d"); setWalk(false); setScene("inside"); }} icon={<MapIcon size={16} />} compact>Denah</Tool>
            <span className="mx-1 h-6 w-px bg-line" />
            {view === "3d" && scene === "inside" && <Tool on={!walk} onClick={() => setWalk(false)} icon={<Eye size={16} />}>Lihat</Tool>}
            {view === "3d" && scene === "inside" && <Tool on={walk} onClick={() => setWalk(true)} icon={<Footprints size={16} />}>Jalan</Tool>}
            {floors.length > 1 && scene === "inside" && <Tool on={false} onClick={() => setLift(true)} icon={<ArrowUpDown size={16} />} className="md:hidden">Lt {floor.level}</Tool>}
            {view === "3d" && <Tool on={scene === "city"} onClick={() => { setWalk(false); setScene(scene === "city" ? "inside" : "city"); }} icon={<Building2 size={16} />} compact>{scene === "city" ? "Masuk" : "Gedung"}</Tool>}
            {view === "3d" && canShop && <Tool on={false} onClick={() => fly("market")} icon={<Plane size={16} />} compact>Supermarket</Tool>}
            {view === "3d" && <><span className="mx-1 h-6 w-px bg-line" /><MoodTools /></>}
          </div>
        </div>
      )}

      {/* mode jalan: joystick & tombol aksi */}
      {walk && view === "3d" && scene === "inside" && !flight && (
        <>
          {coarse && <div className="absolute bottom-20 left-4 z-10"><Joystick out={joy} /></div>}
          {near && (
            <div className="absolute right-3 bottom-20 z-10 flex max-w-[260px] items-center gap-3 rounded-lg bg-forest-ink/95 px-3 py-2.5 text-white shadow-lg">
              <div className="min-w-0"><p className="truncate font-semibold">{near.kind === "spot" ? near.spot.label : `Meja ${near.table.table.code}`}</p><p className="truncate text-[0.75rem] text-white/70">{near.kind === "spot" ? near.spot.desc : `${near.table.seats} kursi`}</p></div>
              <button type="button" onClick={useNear} className="h-10 shrink-0 rounded-md bg-brass px-3 font-semibold text-[#2a180c] hover:brightness-105">Buka{!coarse && <span className="ml-1.5 rounded bg-white/20 px-1 text-[0.6875rem]">E</span>}</button>
            </div>
          )}
        </>
      )}

      {/* penerbangan */}
      {flight && (
        <div className="absolute inset-x-0 top-6 z-20 flex flex-col items-center gap-2 text-center">
          <p className="rounded-full bg-ink/70 px-4 py-2 font-display text-[1.125rem] text-white backdrop-blur">{flight.to === "market" ? "Terbang ke Grand Pangan Market…" : `Pulang ke ${ws.settings.name}…`}</p>
          <button type="button" onClick={() => { setScene(flight.to === "market" ? "market" : "inside"); setFlight(null); }} className="rounded-full bg-white/85 px-3 py-1 text-[0.8125rem] font-semibold text-ink hover:bg-white">Lewati</button>
        </div>
      )}
      {scene === "market" && !flight && <MarketHud ws={ws} canBuy={can(me.role, "belanja") && (me.role === "owner" || me.role === "deputy")} onBack={() => fly("inside")} />}
      {scene === "city" && !flight && (
        <div className="pointer-events-none absolute top-3 left-3 z-10 max-w-sm rounded-lg bg-card/92 px-4 py-3 shadow-sm ring-1 ring-line">
          <p className="text-[0.75rem] font-semibold tracking-[0.12em] text-brass uppercase">Tampak luar</p>
          <p className="text-[0.875rem] text-ink-2">Gedung {ws.floors.length} lantai{ws.floors.length > 5 ? " (5 lantai ditampilkan)" : ""} di tengah kota. Supermarket ada di ujung jalan.</p>
        </div>
      )}

      {/* panel lift (HP & saat klik lift) */}
      {lift && (
        <div className="fixed inset-0 z-50 grid place-items-end bg-ink/30 p-3 md:place-items-center" onClick={() => setLift(false)}>
          <div role="dialog" aria-modal="true" aria-label="Lift: pilih lantai" className="w-full max-w-xs overflow-hidden rounded-xl bg-card shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-line px-4 py-3"><p className="font-semibold">Lift · pilih lantai</p><button type="button" onClick={() => setLift(false)} aria-label="Tutup" className="grid size-8 place-items-center rounded-md hover:bg-paper"><X size={17} /></button></div>
            <FloorList floors={floors} current={floor.id} onPick={(id) => { setFloorId(id); setLift(false); }} big />
          </div>
        </div>
      )}
      {chooser && (
        <div className="fixed inset-0 z-50 grid place-items-end bg-ink/30 p-3 md:place-items-center" onClick={() => setChooser(null)}>
          <div role="dialog" aria-modal="true" aria-label={chooser.label} className="w-full max-w-xs overflow-hidden rounded-xl bg-card shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-line px-4 py-3"><div><p className="font-semibold">{chooser.label}</p><p className="text-[0.8125rem] text-ink-3">Mau membuka apa?</p></div><button type="button" onClick={() => setChooser(null)} aria-label="Tutup" className="grid size-8 place-items-center rounded-md hover:bg-paper"><X size={17} /></button></div>
            <ul className="p-1.5">
              {chooser.options!.filter((a) => can(me.role, a)).map((a, i) => { const n = NAV.find((x) => x.area === a)!; return (
                <li key={a}><button type="button" autoFocus={i === 0} onClick={() => nav(n.to)} className="flex w-full items-start gap-3 rounded-md px-3 py-2.5 text-left hover:bg-paper focus-visible:bg-paper">
                  <n.icon size={18} className="mt-0.5 shrink-0 text-forest" /><span><span className="block font-semibold">{n.label}</span><span className="block text-[0.8125rem] text-ink-3">{n.hint}</span></span>
                  {!!badges[a] && <span className="ml-auto rounded-full bg-chili px-1.5 text-[11px] leading-[18px] font-bold text-white">{badges[a]}</span>}
                </button></li>); })}
            </ul>
          </div>
        </div>
      )}
      <TableSheet ws={ws} table={table} onClose={() => setTable(null)} />
    </div>
  );
}

function FloorList({ floors, current, onPick, big }: { floors: { id: string; level: number; name: string; label?: string }[]; current: string; onPick: (id: string) => void; big?: boolean }) {
  const ws = useWs((s) => s.ws)!;
  return (
    <ul className={cx("overflow-y-auto scroll-thin", big ? "max-h-[60vh]" : "max-h-72")}>
      {floors.slice().reverse().map((f) => {
        const ts = ws.tables.filter((t) => t.floorId === f.id);
        const busy = ts.filter((t) => ws.bills.some((b) => b.tableId === t.id && (b.status === "open" || b.status === "requested"))).length;
        return (
          <li key={f.id}>
            <button type="button" onClick={() => onPick(f.id)} aria-current={f.id === current ? "true" : undefined}
              className={cx("flex w-full items-center gap-3 px-3 text-left hover:bg-paper", big ? "py-3" : "py-2", f.id === current && "bg-forest-soft")}>
              <span className={cx("grid size-8 shrink-0 place-items-center rounded-full border text-[0.8125rem] font-bold num", f.id === current ? "border-forest bg-forest text-white" : "border-line-2")}>{f.level}</span>
              <span className="min-w-0"><span className="block truncate text-[0.875rem] font-semibold">{f.label || f.name}</span><span className="text-[0.75rem] text-ink-3">{busy}/{ts.length} meja terisi</span></span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Suasana: siang/malam dan dekorasi Natal (disimpan di perangkat). */
export function MoodTools() {
  const { night, xmas, set } = useMood();
  return (
    <>
      <Tool on={night} onClick={() => set({ night: !night })} icon={night ? <Moon size={16} /> : <Sun size={16} />} compact>{night ? "Malam" : "Siang"}</Tool>
      <Tool on={xmas} onClick={() => set({ xmas: !xmas })} icon={<TreePine size={16} />} compact>Natal</Tool>
    </>
  );
}

function Tool({ on, onClick, icon, children, disabled, className, compact }: { on: boolean; onClick: () => void; icon: React.ReactNode; children: React.ReactNode; disabled?: boolean; className?: string; compact?: boolean }) {
  return <button type="button" onClick={onClick} disabled={disabled} aria-pressed={on} title={typeof children === "string" ? children : undefined} className={cx("inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg px-3 text-[0.875rem] font-semibold whitespace-nowrap transition-colors disabled:opacity-40", compact && "max-sm:px-2.5", on ? "bg-forest text-white" : "text-ink-2 hover:bg-paper-2", className)}>{icon}<span className={compact ? "max-sm:sr-only" : undefined}>{children}</span></button>;
}
