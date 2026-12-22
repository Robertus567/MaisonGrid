import { createPortal } from "react-dom";
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, Footprints, ArrowUpDown, X, ArrowLeft, ArrowRight, Plane, Camera, User, Lock, ShoppingBasket, Info, Briefcase } from "lucide-react";
import { useMood } from "../../world/mood";
import { useWs, useMe } from "../../store/ws";
import { can, canShop as canShopRole, ROLE_LABEL } from "../../domain/roles";
import type { Area } from "../../domain/roles";
import { NAV, TONE } from "../nav";
import { TableSheet } from "../parts/TableSheet";
import { useBadges, IconTile, useSide } from "../Shell";
import { Plan2D } from "../../world/Plan2D";
import { useCart } from "../parts/shop";
import { toast } from "../../store/toast";
import { cx } from "../../lib/format";
import { play } from "../../lib/sfx";
import type { Scene, Near, WalkMode, Trip } from "../../world/World";
import { planFor, type PlacedTable, type Spot } from "../../world/layout";
import type { MarketFocus } from "../../world/MarketInside";
import type { Table } from "../../domain/types";
import { hasWebGL, isMobile } from "../../world/env";
import { Joystick } from "../../world/Joystick";
import { MarketHud } from "../../world/MarketHud";
import { useMedia } from "../useNow";

const World = lazy(() => import("../../world/World").then((m) => ({ default: m.World })));

/** Keterangan benda yang bukan halaman fitur. */
const EXTRA: Record<string, { eyebrow: string; text: string }> = {
  toilet: { eyebrow: "Fasilitas tamu", text: "Toilet berpintu dengan sekat privasi di balik pintu, bilik WC tertutup, dan wastafel marmer bercermin yang menempel di dinding." },
  wastafel: { eyebrow: "Fasilitas tamu", text: "Wastafel marmer berkeran kuningan untuk cuci tangan sebelum dan sesudah makan." },
  lift: { eyebrow: "Antar lantai", text: "Lift art-deco menghubungkan semua lantai. Pilih lantai tujuan di bawah." },
  kantor: { eyebrow: "Ruang keuangan", text: "Brankas & buku kas, layar ringkasan, komputer website, papan tim, dan lemari pengaturan. Pilih bendanya:" },
  lounge: { eyebrow: "Fasilitas tamu", text: "Ruang keluarga di lantai 2: sofa beludru, kursi hijau, dan perapian marmer untuk rombongan keluarga yang ingin lebih tenang." },
  akuarium: { eyebrow: "Dekorasi", text: "Akuarium air laut dengan karang dan ikan hias, tempat favorit tamu menunggu meja." },
  exit: { eyebrow: "Pintu depan", text: "Keluar ke jalan. Dari sini kamu bisa terbang ke Grand Pangan Market untuk belanja bahan." },
};
const GROUP_EYEBROW: Record<string, string> = { ops: "Operasional", usaha: "Usaha", lain: "Pengelolaan", ruang: "Ringkasan" };

/** Ruang 3D. `panel`: halaman fitur sedang terbuka di atasnya (kendali disembunyikan, mode jalan dijeda). */
export default function Room({ panel = false }: { panel?: boolean }) {
  const ws = useWs((s) => s.ws)!;
  const me = useMe()!;
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const badges = useBadges();
  const mobile = useMemo(isMobile, []);
  const gl = useMemo(hasWebGL, []);
  // sebagian peramban HP (atau mode "situs desktop") melaporkan pointer: fine, jadi cek juga kemampuan sentuh
  const coarseMq = useMedia("(any-pointer: coarse)");
  const coarse = coarseMq || (typeof navigator !== "undefined" && navigator.maxTouchPoints > 0) || (typeof window !== "undefined" && "ontouchstart" in window);
  const { night } = useMood();
  const floors = useMemo(() => ws.floors.slice().sort((a, b) => a.level - b.level), [ws.floors]);
  const [floorId, setFloorId] = useState(floors[0].id);
  const [walk, setWalk] = useState<WalkMode>("off");
  const [scene, setScene] = useState<Scene>("inside");
  const [trip, setTrip] = useState<Trip | null>(null);
  const [flash, setFlash] = useState(false);
  const [lift, setLift] = useState(false);
  const [table, setTable] = useState<Table | null>(null);
  const [near, setNear] = useState<Near>(null);
  const [mFocus, setMFocus] = useState<MarketFocus>(null);
  const joy = useRef({ x: 0, y: 0 });
  const cart = useCart((s) => s.lines);
  const addCart = useCart((s) => s.add);
  const floor = ws.floors.find((f) => f.id === floorId) || floors[0];
  const canShop = canShopRole(me.role);
  const plan = useMemo(() => planFor(floor, ws.tables.filter((t) => t.floorId === floor.id)), [floor, ws.tables]);
  const ground = useMemo(() => planFor(floors[0], ws.tables.filter((t) => t.floorId === floors[0].id)), [floors, ws.tables]);

  // ?fokus=<area|id benda>: kamera terbang ke benda fitur
  const loc = useLocation();
  const sideOpen = useSide((s) => s.open);
  // halaman fitur terbuka sebagai panel: kamera menghadap benda fiturnya di belakang panel (kecuali sedang berjalan)
  const routeArea = panel ? NAV.find((n) => n.to !== "/app" && (loc.pathname === n.to || loc.pathname.startsWith(n.to + "/")))?.area : undefined;
  // bagian kantor (keuangan, ringkasan, tim, website, pengaturan) menghadap meja kantor di 3D
  const OFFICE = ["keuangan", "ringkasan", "tim", "website", "pengaturan"];
  const fokus = params.get("fokus") || (panel && walk === "off" && routeArea ? (OFFICE.includes(routeArea) ? "kantor" : routeArea) : null);
  const focus: Spot | null = useMemo(() => {
    if (!fokus || scene !== "inside") return null;
    return plan.spots.find((s) => s.id === fokus) || plan.spots.find((s) => s.area === fokus) || null;
  }, [fokus, plan, scene]);
  useEffect(() => {
    if (!fokus || focus) return;
    // fitur hanya ada di lantai dasar → pindah lantai
    if (ground.spots.some((s) => s.id === fokus || s.area === fokus) && floor.id !== floors[0].id) { setFloorId(floors[0].id); return; }
    // benda yang hanya ada di lantai atas (mis. ruang keluarga) → pindah ke lantai pertama yang memilikinya
    const up = floors.find((f) => f.id !== floor.id && f.level > 1 && planFor(f, ws.tables.filter((t) => t.floorId === f.id)).spots.some((s) => s.id === fokus));
    if (up) { setFloorId(up.id); return; }
    if ((fokus === "notifikasi" || fokus === "ruang") && params.has("fokus")) clearFocus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fokus, focus]);
  useEffect(() => { if (focus && !panel) { setWalk("off"); play("whoosh"); } }, [focus?.id]);
  const setFocus = (id: string) => { params.set("fokus", id); setParams(params); };
  const clearFocus = useCallback(() => { params.delete("fokus"); setParams(params); }, [params, setParams]);

  useEffect(() => { if (!ws.floors.some((f) => f.id === floorId)) setFloorId(floors[0].id); }, [ws.floors]);
  // dari halaman Belanja: ?ke=supermarket langsung berangkat
  useEffect(() => {
    if (params.get("ke") === "supermarket" && gl) { params.delete("ke"); setParams(params, { replace: true }); go("market"); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.get("ke")]);

  /* transisi layar putih → terbang → layar putih → tiba */
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const go = (to: "market" | "inside") => {
    setLift(false); setWalk("off"); setNear(null); clearFocusSilently();
    play("whoosh"); setFlash(true);
    later(() => { setScene("trip"); setTrip({ to, key: Date.now() }); setFlash(false); }, 480);
  };
  const arrive = (to: "market" | "inside") => {
    setFlash(true);
    later(() => { setTrip(null); setScene(to); setMFocus(null); setFlash(false); play("open"); }, 480);
  };
  const clearFocusSilently = () => { if (params.has("fokus")) { params.delete("fokus"); setParams(params, { replace: true }); } };

  const openSpot = (s: Spot) => {
    // meja kantor berlabel "Keuangan": langsung buka halaman Keuangan, tanpa pilihan lain
    const area = s.area === "kantor" ? "keuangan" : s.area;
    const item = NAV.find((n) => n.area === area && n.to !== "/app");
    const allowed = !!item && can(me.role, item.area);
    // saat mode jalan, buka panel langsung dan tetap berjalan setelah panel ditutup
    if (allowed && (s.area === "kantor" || walk !== "off")) { play("open"); nav(item!.to); return; }
    setFocus(s.id);
  };
  const openTable = (pt: PlacedTable) => {
    if (can(me.role, "meja")) setTable(pt.table);
    else toast({ tone: "info", title: `Meja ${pt.table.code}`, body: "Pengelolaan meja dilakukan pelayan atau kasir." });
  };
  const useNear = () => { if (!near) return; near.kind === "spot" ? openSpot(near.spot) : openTable(near.table); };

  // papan ketik: V ganti kamera, E buka benda terdekat, Esc keluar fokus/mode jalan
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (panel || (e.target as HTMLElement)?.closest?.("input,textarea,select,[role=dialog]")) return;
      if (walk !== "off" && (e.key === "v" || e.key === "V")) { setWalk((w) => (w === "tps" ? "fps" : "tps")); play("tap"); }
      if (walk !== "off" && (e.key === "e" || e.key === "E")) useNear();
      if (e.key === "Escape") { if (focus) clearFocus(); else if (walk !== "off") setWalk("off"); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  const busy = scene === "trip" || flash;
  const bg = night ? "radial-gradient(120% 90% at 50% 8%, #3a1a2a 0%, #1c0d16 55%, #0b0609 100%)" : "radial-gradient(120% 95% at 50% 10%, #fffaf2 0%, #efdfca 55%, #cdb090 100%)";

  return (
    <div className="relative h-[calc(100dvh-64px)] overflow-hidden lg:h-dvh" style={{ background: scene === "inside" && walk === "off" ? bg : "#120a10" }}>
      {gl ? (
        <Suspense fallback={<Loading night={night} />}>
          <World className="!absolute inset-0" ws={ws} viewer={me.role} floorId={floor.id} scene={scene} walk={walk} quality={mobile ? "low" : "high"}
            focus={focus} trip={trip} onTripDone={arrive}
            onSpot={openSpot} onTable={openTable} onNear={setNear} paused={panel} badges={{ ...badges, belanja: undefined }} walkInput={joy}
            cart={cart} marketFocus={mFocus} labels={!focus && !panel}
            onPickProduct={(i) => { addCart(i.id); setMFocus({ kind: "product", id: i.id }); toast({ tone: "good", title: `${i.name} masuk keranjang`, body: `+1 ${i.pack.label}` }); }} liftOpen={lift || focus?.area === "lift"} />
        </Suspense>
      ) : (
        <div className="absolute inset-0 overflow-auto p-3 pt-20 pb-24 md:p-8 md:pt-24">
          <div className="mx-auto aspect-[3/2] max-w-5xl min-w-[560px] rounded-2xl bg-card p-2 shadow-sm ring-1 ring-line">
            <Plan2D ws={ws} floorId={floor.id} viewer={me.role} onSpot={(s) => { const n = NAV.find((x) => x.area === s.area); if (n && can(me.role, n.area)) nav(n.to); }} onTable={openTable} badges={badges} />
          </div>
        </div>
      )}

      {/* judul sudut pandang */}
      {scene === "inside" && !panel && (
        <div className={cx("pointer-events-none absolute top-3 z-40 hidden max-w-[min(420px,calc(100%-560px))] items-center gap-3 rounded-full border border-[#d4a857]/35 bg-[#1c0e15]/80 py-1.5 pr-5 pl-1.5 text-[#fbf1e2] shadow-[0_14px_40px_-18px_rgba(0,0,0,.8)] backdrop-blur-xl anim-rise md:flex", "left-4")}>
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,#f6e7bf,#c09248)] font-display text-[1.1rem] font-semibold text-[#2a180c] italic">{(ws.settings.name.trim()[0] || "M").toUpperCase()}</span>
          <span className="min-w-0">
            <span className="block truncate font-display text-[1.12rem] leading-tight italic">{ws.settings.name}</span>
            <span className="block truncate text-[0.68rem] font-semibold tracking-[0.16em] text-[#d4a857] uppercase">{ROLE_LABEL[me.role]} · Lt {floor.level} {floor.label || floor.name}</span>
          </span>
        </div>
      )}

      {/* lift (desktop) */}
      {scene === "inside" && !focus && !panel && walk === "off" && floors.length > 1 && (
        <div className="absolute top-24 right-4 z-10 hidden flex-col items-center gap-1 rounded-full border border-[#d4a857]/40 bg-[linear-gradient(180deg,#2a1320,#160b11)] p-1.5 shadow-[0_14px_40px_-16px_rgba(0,0,0,.7)] md:flex" aria-label="Pilih lantai">
          <ArrowUpDown size={14} className="my-1 text-[#d4a857]" />
          {floors.slice().reverse().map((f) => (
            <button key={f.id} type="button" onClick={() => { setFloorId(f.id); play("tap"); }} aria-current={f.id === floor.id ? "true" : undefined} title={f.label || f.name}
              className={cx("grid size-9 place-items-center rounded-full text-[0.8125rem] font-semibold transition-all num", f.id === floor.id ? "bg-[linear-gradient(135deg,#f6e7bf,#c09248)] text-[#2a180c] shadow" : "text-[#fbf1e2]/75 hover:bg-white/10")}>{f.level}</button>
          ))}
        </div>
      )}

      {/* kartu fokus (ala kamera ke benda) */}
      {scene === "inside" && focus && !panel && <FocusCard key={focus.id} spot={focus} role={me.role} badges={badges} night={night}
        onBack={clearFocus} onOpen={(to) => nav(to)} onPick={setFocus} onShop={canShop ? () => go("market") : undefined}
        floors={floors} floorId={floor.id} onFloor={(id) => { setFloorId(id); clearFocus(); }} />}

      {/* mode jalan */}
      {scene === "inside" && walk !== "off" && !panel && (
        <>
          {coarse && <div className="absolute bottom-24 left-4 z-10"><Joystick out={joy} /></div>}
          <p className="pointer-events-none absolute inset-x-0 bottom-[92px] z-10 mx-auto w-max max-w-[calc(100%-24px)] rounded-full bg-[#160b11]/80 px-4 py-2 text-center text-[0.75rem] text-[#fbf1e2]/90 backdrop-blur max-sm:hidden">
            {coarse ? "Joystick: berjalan · Geser layar: menoleh · Ketuk benda: buka fitur" : <>WASD atau panah: berjalan · Seret mouse: menoleh · <b className="text-[#f6e7bf]">V</b> ganti kamera · <b className="text-[#f6e7bf]">E</b> / klik benda: buka fitur · Shift: lari</>}
          </p>
          {near && (
            <div className="absolute right-4 bottom-24 z-10 flex max-w-[280px] items-center gap-3 rounded-2xl border border-[#d4a857]/40 bg-[linear-gradient(135deg,#2a1320,#160b11)] px-3.5 py-3 text-[#fbf1e2] shadow-2xl anim-rise">
              <div className="min-w-0"><p className="truncate font-semibold">{near.kind === "spot" ? near.spot.label : `Meja ${near.table.table.code}`}</p><p className="truncate text-[0.75rem] text-[#fbf1e2]/65">{near.kind === "spot" ? near.spot.desc : `${near.table.seats} kursi`}</p></div>
              <button type="button" onClick={useNear} className="h-10 shrink-0 rounded-full bg-brass px-4 font-semibold text-[#2a180c] btn-shine">Buka{!coarse && <kbd className="ml-1.5 rounded bg-black/15 px-1 text-[0.6875rem]">E</kbd>}</button>
            </div>
          )}
        </>
      )}

      {/* bilah alat bawah */}
      {scene === "inside" && !busy && !focus && !panel && (
        <div className="absolute inset-x-0 bottom-4 z-10 flex justify-center px-3">
          <div role="toolbar" aria-label="Kendali kamera" className="flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-[#d4a857]/35 bg-[linear-gradient(135deg,#2a1320f2,#160b11f2)] p-1.5 text-[#fbf1e2] shadow-[0_18px_50px_-18px_rgba(0,0,0,.8)] backdrop-blur no-scrollbar">
            <Tool on={walk === "off" && !focus} onClick={() => { setWalk("off"); clearFocus(); }} icon={<Eye size={16} />} compact={walk !== "off"}><span className="max-[379px]:hidden">Lihat semua</span><span className="min-[380px]:hidden">Semua</span></Tool>
            <Tool on={walk !== "off"} onClick={() => { clearFocusSilently(); setWalk(walk === "off" ? "tps" : "off"); play("open"); }} icon={<Footprints size={16} />}><span className="max-[379px]:hidden">Mode jalan</span><span className="min-[380px]:hidden">Jalan</span></Tool>
            {walk !== "off" && <>
              <span className="mx-0.5 h-6 w-px bg-white/15" />
              <Tool on={walk === "tps"} onClick={() => setWalk("tps")} icon={<User size={16} />} compact>Orang ketiga</Tool>
              <Tool on={walk === "fps"} onClick={() => setWalk("fps")} icon={<Camera size={16} />} compact>Orang pertama</Tool>
            </>}
            {floors.length > 1 && <Tool on={false} onClick={() => setLift(true)} icon={<ArrowUpDown size={16} />} className="md:hidden">Lt {floor.level}</Tool>}
            {canShop && <><span className="mx-0.5 h-6 w-px bg-white/15 max-sm:mx-0" /><Tool on={false} onClick={() => go("market")} icon={<Plane size={16} />} compact>Supermarket</Tool></>}
          </div>
        </div>
      )}

      {/* perjalanan */}
      {scene === "trip" && trip && (
        <div className="absolute inset-x-0 top-20 z-20 flex flex-col items-center gap-3 text-center anim-rise">
          <p className="rounded-full border border-white/25 bg-[#160b11]/55 px-5 py-2 font-display text-[1.25rem] italic text-white backdrop-blur">{trip.to === "market" ? "Menuju Grand Pangan Market…" : `Pulang ke ${ws.settings.name}…`}</p>
        </div>
      )}
      {(scene === "trip" || flash) && (
        <button type="button" onClick={() => { const to = trip?.to ?? (scene === "market" ? "inside" : "market"); timers.current.forEach(clearTimeout); arrive(to); }}
          className="absolute right-5 bottom-6 z-[60] inline-flex h-10 items-center gap-1.5 rounded-full bg-white/90 px-4 text-[0.875rem] font-semibold text-[#2a1219] shadow-lg hover:bg-white">Lewati<ArrowRight size={15} /></button>
      )}
      {scene === "market" && !busy && <MarketHud ws={ws} canBuy={canShopRole(me.role)} onBack={() => go("inside")}
        focus={mFocus} onFocus={setMFocus} />}

      {/* layar putih transisi */}
      <div aria-hidden className={cx("pointer-events-none absolute inset-0 z-50 bg-white transition-opacity duration-[450ms] ease-out", flash ? "opacity-100" : "opacity-0")} />

      {/* panel lift (HP) */}
      {lift && createPortal(
        <div className="fixed inset-0 z-[97] grid place-items-end bg-[#160b11]/40 p-3 pb-[calc(env(safe-area-inset-bottom)+12px)] backdrop-blur-sm anim-fade md:place-items-center" onClick={() => setLift(false)}>
          <div role="dialog" aria-modal="true" aria-label="Lift: pilih lantai" className="w-full max-w-xs overflow-hidden rounded-3xl bg-card shadow-2xl anim-rise" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-line px-5 py-4"><p className="font-display text-[1.2rem] italic">Lift · pilih lantai</p><button type="button" onClick={() => setLift(false)} aria-label="Tutup" className="grid size-9 place-items-center rounded-full hover:bg-paper"><X size={17} /></button></div>
            <FloorList floors={floors} current={floor.id} onPick={(id) => { setFloorId(id); setLift(false); play("tap"); }} />
          </div>
        </div>, document.body)}
      <TableSheet ws={ws} table={table} onClose={() => setTable(null)} />
    </div>
  );
}

function Loading({ night }: { night: boolean }) {
  return <div className={cx("grid h-full place-items-center font-display text-[1.25rem] italic", night ? "text-[#fbf1e2]/80" : "text-ink-2")}><span className="anim-pulse">Menata ruang…</span></div>;
}

/** Kartu fokus fitur: judul, keterangan, angka penting, tombol Kembali & Buka. */
function FocusCard({ spot, role, badges, night, onBack, onOpen, onPick, onShop, floors, floorId, onFloor }: {
  spot: Spot; role: string; badges: Partial<Record<string, number>>; night: boolean; onBack: () => void; onOpen: (to: string) => void; onPick: (id: string) => void; onShop?: () => void;
  floors: { id: string; level: number; name: string; label?: string }[]; floorId: string; onFloor: (id: string) => void;
}) {
  const item = NAV.find((n) => n.area === spot.area);
  const extra = EXTRA[spot.id] || EXTRA[spot.area];
  const allowed = item ? can(role as any, item.area) : true;
  const openRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { const t = setTimeout(() => openRef.current?.focus({ preventScroll: true }), 700); return () => clearTimeout(t); }, []);
  const b = item ? badges[item.area] : undefined;
  const tone = item ? TONE[item.area as Area] : null;
  return (
    <section aria-label={`Fokus: ${spot.label}`} className="absolute bottom-4 left-4 z-20 w-[min(400px,calc(100%-32px))] overflow-hidden rounded-3xl border border-[#d4a857]/40 bg-[linear-gradient(150deg,#2a1320f5,#160b11f7)] text-[#fbf1e2] shadow-[0_30px_80px_-30px_rgba(0,0,0,.9)] backdrop-blur-xl anim-rise max-md:bottom-3 max-md:left-3 max-md:w-[calc(100%-24px)]">
      <div className="h-1 w-full bg-[linear-gradient(90deg,#f6e7bf,#c09248,#7a1f3a)]" />
      <div className="p-5">
        <div className="flex items-start gap-3">
          {item && <span className="mt-0.5 shrink-0"><IconTile area={item.area} icon={item.icon} active size={44} /></span>}
          {!item && <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[linear-gradient(135deg,#f6e7bf,#c09248)] text-[#2a180c]">{spot.area === "lift" ? <ArrowUpDown size={20} /> : spot.area === "exit" ? <Plane size={20} /> : spot.area === "kantor" ? <Briefcase size={20} /> : <Info size={20} />}</span>}
          <div className="min-w-0 flex-1">
            <p className="text-[0.68rem] font-semibold tracking-[0.22em] text-[#d4a857] uppercase">{item ? GROUP_EYEBROW[item.group] : extra?.eyebrow} · {spot.label}</p>
            <h2 className="mt-0.5 font-display text-[1.6rem] leading-tight italic">{item?.label || spot.label}</h2>
          </div>
          {!!b && <span className="shrink-0 rounded-full px-2.5 py-1 text-[0.75rem] font-bold text-white" style={{ background: tone?.[2] }}>{b} baru</span>}
        </div>
        <p className="mt-3 text-[0.9rem] leading-relaxed text-[#fbf1e2]/78">{item?.hint || extra?.text || spot.desc}</p>
        {item && !allowed && <p className="mt-3 flex items-start gap-2 rounded-xl bg-white/6 px-3 py-2 text-[0.8125rem] text-[#fbf1e2]/75"><Lock size={14} className="mt-0.5 shrink-0 text-[#d4a857]" />Bagian ini tidak dipakai peran {ROLE_LABEL[role as keyof typeof ROLE_LABEL]?.toLowerCase()}. Ganti pengguna untuk membukanya.</p>}
        {spot.area === "kantor" && (
          <div className="mt-3 grid grid-cols-2 gap-1.5">
            {NAV.filter((n) => ["ringkasan", "keuangan", "website", "tim", "pengaturan"].includes(n.area) && can(role as any, n.area)).map((n) => (
              <button key={n.area} type="button" onClick={() => onPick(n.area)} className="flex items-center gap-2 rounded-2xl border border-white/12 px-2.5 py-2 text-left text-[0.8125rem] font-semibold transition-colors hover:border-[#d4a857]/60 hover:bg-white/8">
                <IconTile area={n.area} icon={n.icon} size={28} />{n.short || n.label}
              </button>
            ))}
          </div>
        )}
        {spot.area === "lift" && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {floors.map((f) => <button key={f.id} type="button" onClick={() => onFloor(f.id)} aria-current={f.id === floorId ? "true" : undefined}
              className={cx("h-9 rounded-full px-3.5 text-[0.8125rem] font-semibold transition-colors", f.id === floorId ? "bg-[linear-gradient(135deg,#f6e7bf,#c09248)] text-[#2a180c]" : "border border-white/20 hover:bg-white/10")}>{`Lt ${f.level}${f.label ? ` · ${f.label}` : ""}`}</button>)}
          </div>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button type="button" onClick={onBack} className="inline-flex h-11 items-center gap-2 rounded-full border border-white/20 px-4 text-[0.875rem] font-semibold transition-colors hover:bg-white/10"><ArrowLeft size={16} />Kembali</button>
          {item && allowed && <button ref={openRef} type="button" onClick={() => onOpen(item.to)} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-brass px-5 text-[0.9rem] font-semibold text-[#2a180c] ring-gold btn-shine">Buka {item.short || item.label}<ArrowRight size={16} /></button>}
          {(spot.id === "belanja" || spot.area === "exit") && onShop && <button type="button" onClick={onShop} className="inline-flex h-11 items-center gap-2 rounded-full border border-[#d4a857]/50 px-4 text-[0.875rem] font-semibold text-[#f6e7bf] hover:bg-white/10"><ShoppingBasket size={16} />Ke supermarket</button>}
        </div>
        <p className="mt-3 text-[0.72rem] text-[#fbf1e2]/45">Seret untuk memutar kamera · Esc untuk kembali{night ? "" : ""}</p>
      </div>
    </section>
  );
}

function FloorList({ floors, current, onPick }: { floors: { id: string; level: number; name: string; label?: string }[]; current: string; onPick: (id: string) => void }) {
  const ws = useWs((s) => s.ws)!;
  return (
    <ul className="max-h-[60vh] overflow-y-auto p-2 scroll-thin">
      {floors.slice().reverse().map((f) => {
        const ts = ws.tables.filter((t) => t.floorId === f.id);
        const busy = ts.filter((t) => ws.bills.some((b) => b.tableId === t.id && (b.status === "open" || b.status === "requested"))).length;
        return (
          <li key={f.id}>
            <button type="button" onClick={() => onPick(f.id)} aria-current={f.id === current ? "true" : undefined}
              className={cx("flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition-colors hover:bg-paper", f.id === current && "bg-forest-soft")}>
              <span className={cx("grid size-9 shrink-0 place-items-center rounded-full text-[0.875rem] font-bold num", f.id === current ? "bg-forest text-white" : "border border-line-2")}>{f.level}</span>
              <span className="min-w-0"><span className="block truncate text-[0.9rem] font-semibold">{f.label || f.name}</span><span className="text-[0.75rem] text-ink-3">{busy}/{ts.length} meja terisi</span></span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function Tool({ on, onClick, icon, children, disabled, className, compact }: { on: boolean; onClick: () => void; icon: React.ReactNode; children: React.ReactNode; disabled?: boolean; className?: string; compact?: boolean }) {
  return <button type="button" onClick={onClick} disabled={disabled} aria-pressed={on} title={typeof children === "string" ? children : undefined}
    className={cx("inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[0.8125rem] font-semibold whitespace-nowrap transition-all disabled:opacity-40 max-sm:gap-1 max-sm:px-2.5", compact && "max-sm:px-2.5", on ? "bg-[linear-gradient(135deg,#f6e7bf,#c09248)] text-[#2a180c] shadow-[0_6px_18px_-8px_rgba(212,168,87,.8)]" : "text-[#fbf1e2]/80 hover:bg-white/10 hover:text-white", className)}>
    {icon}<span className={compact ? "max-sm:sr-only" : undefined}>{children}</span></button>;
}
