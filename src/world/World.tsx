import { Suspense, useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, PerformanceMonitor } from "@react-three/drei";
import type { WorkspaceState, Ingredient } from "../domain/types";
import { planFor, focusBox, colliders, STOREY, W, H, TABLE_DOT, type FloorPlan, type PlacedTable, type Spot, type Box2 } from "./layout";
import { Resto } from "./Resto";
import { City, Building, MARKET } from "./City";
import { MarketInside } from "./MarketInside";
import { useMood } from "./mood";
import { Snow } from "./decor";
import { B, Ball, mat } from "./parts";
import { LabelLayer, Projector, type Anchor, type Registry } from "./labels";
import { openBillOfTable, tableState, TABLE_STATE_LABEL, ingredientState } from "../domain/logic";


export type Scene = "inside" | "city" | "market";
export type Near = { kind: "spot"; spot: Spot } | { kind: "table"; table: PlacedTable } | null;

export interface WorldProps {
  ws: WorkspaceState;
  viewer: string;
  floorId: string;
  scene: Scene;
  walk: boolean;
  quality: "low" | "high";
  flight: null | { to: Scene; key: number };
  onFlightDone?: (to: Scene) => void;
  onSpot?: (s: Spot) => void;
  onTable?: (t: PlacedTable) => void;
  onNear?: (n: Near) => void;
  badges?: Partial<Record<string, number>>;
  pickTable?: string | null;
  walkInput?: MutableRefObject<{ x: number; y: number }>;
  cart?: Record<string, number>;
  onPickProduct?: (i: Ingredient) => void;
  autoRotate?: boolean;
  labels?: boolean;
  liftOpen?: boolean;
  className?: string;
}

const baseOf = (level: number) => Math.min(level - 1, 4);

export function World(p: WorldProps) {
  const reg = useRef<Registry>(new Map());
  const anchors = useAnchors(p);
  return (
    <div className={p.className} style={{ position: "absolute", inset: 0 }}>
      <WorldCanvas {...p} reg={reg} ver={anchors.length + ":" + (anchors[0]?.id || "")} />
      <LabelLayer anchors={anchors} reg={reg} hidden={p.walk || !!p.flight || p.labels === false} />
    </div>
  );
}

function Sky({ night, xmas }: { night: boolean; xmas: boolean }) {
  const bg = night ? "#232a55" : xmas ? "#dfeaf3" : "#cfe8f6";
  return (
    <>
      <color attach="background" args={[bg]} />
      <fog attach="fog" args={[bg, 90, 330]} />
      <hemisphereLight args={night ? ["#b9b4ff", "#4a3a5a", 1.05] : ["#fff8ec", "#c9b6a8", 1.15]} />
      {night && <ambientLight color="#ffd9a8" intensity={0.55} />}
    </>
  );
}

function WorldCanvas(p: WorldProps & { reg: React.MutableRefObject<Registry>; ver: string }) {
  const mood = useMood();
  const [dpr, setDpr] = useState<number>(p.quality === "high" ? Math.min(window.devicePixelRatio, 1.75) : Math.min(window.devicePixelRatio, 1.35));
  const animated = p.scene !== "inside" || p.walk || !!p.flight || p.autoRotate || p.quality === "high";
  return (
    <Canvas dpr={dpr} shadows={p.quality === "high"} frameloop={animated ? "always" : "demand"}
      camera={{ fov: 40, near: 0.3, far: 900, position: [0, 30, 30] }} gl={{ antialias: p.quality === "high", powerPreference: "high-performance" }}
      onPointerMissed={() => (document.body.style.cursor = "")}>
      <PerformanceMonitor onDecline={() => setDpr((d) => Math.max(0.8, d - 0.25))} onIncline={() => setDpr((d) => Math.min(p.quality === "high" ? 1.75 : 1.35, d + 0.15))} />
      <Sky night={mood.night} xmas={mood.xmas} />
      <directionalLight position={mood.night ? [-20, 30, 18] : [18, 34, 22]} color={mood.night ? "#c9c4ff" : "#fff4e0"} intensity={mood.night ? 0.75 : 1.5} castShadow={p.quality === "high"} shadow-mapSize={[1024, 1024]} shadow-camera-left={-20} shadow-camera-right={20} shadow-camera-top={16} shadow-camera-bottom={-16} shadow-bias={-0.0004} />
      <Suspense fallback={null}><Stage {...p} /></Suspense>
      <Projector reg={p.reg} ver={p.ver} />
    </Canvas>
  );
}

function Stage(p: WorldProps) {
  const { night, xmas } = useMood();
  const floor = p.ws.floors.find((f) => f.id === p.floorId) || p.ws.floors[0];
  const plan = useMemo(() => planFor(floor, p.ws.tables.filter((t) => t.floorId === floor.id)), [floor, p.ws.tables]);
  const y0 = baseOf(floor.level) * STOREY;
  const flying = !!p.flight;
  const showInside = p.scene === "inside" && !flying;
  const showMarketInside = p.scene === "market" && !flying;
  return (
    <group>
      {(p.quality === "high" || p.scene !== "inside" || flying) && <City floors={p.ws.floors.length} name={p.ws.settings.name} quality={p.quality} marketShell={!showMarketInside} night={night} xmas={xmas} />}
      {p.scene === "inside" && p.quality === "low" && !flying && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} material={mat(xmas ? "#eef2f6" : night ? "#5b5a78" : "#cfe3c4")}><planeGeometry args={[80, 60]} /></mesh>}
      {(flying || p.scene === "city") && <Building floors={p.ws.floors.length} name={p.ws.settings.name} night={night} xmas={xmas} />}
      {showInside && y0 > 0 && <Building floors={baseOf(floor.level)} name={p.ws.settings.name} base night={night} xmas={xmas} />}
      {showInside && (
        <group position={[0, y0, 0]}>
          <Resto ws={p.ws} plan={plan} viewer={p.viewer} onTable={p.onTable} quality={p.quality} pickTable={p.pickTable} liftOpen={p.liftOpen} night={night} xmas={xmas} />
          {p.walk && <Walker plan={plan} viewer={p.viewer} y0={y0} input={p.walkInput} onNear={p.onNear} />}
        </group>
      )}
      {showMarketInside && <MarketInside ingredients={p.ws.ingredients} cart={p.cart || {}} onPick={(i) => p.onPickProduct?.(i)} />}
      {xmas && !showMarketInside && <Snow count={p.quality === "high" ? 1400 : 600} area={p.scene === "inside" && !flying ? [70, 24, 60] : [240, 60, 240]} center={p.scene === "inside" && !flying ? [0, y0, 6] : [20, 0, -20]} />}
      {xmas && showMarketInside && <Snow count={500} area={[90, 30, 60]} center={[MARKET.x, 0, MARKET.z + 30]} />}
      <Rig {...p} plan={plan} y0={y0} />
    </group>
  );
}

/* ===== Kamera: bingkai per peran, orbit, ikuti avatar, dan penerbangan ala kamera udara ===== */
function fitPose(box: Box2, y0: number, aspect: number, fov: number) {
  const portrait = aspect < 0.95;
  const cx = (box.x0 + box.x1) / 2, cz = (box.z0 + box.z1) / 2;
  const wide = portrait ? box.z1 - box.z0 : box.x1 - box.x0; // lebar di layar
  const deep = portrait ? box.x1 - box.x0 : box.z1 - box.z0; // kedalaman di layar
  const elev = THREE.MathUtils.degToRad(portrait ? 62 : 54);
  const t = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  const needV = (deep * Math.sin(elev) + 2.6 * Math.cos(elev)) / (2 * t);
  const needH = wide / (2 * t * aspect);
  const dist = Math.max(needV, needH) * (portrait ? 1.28 : 1.14) + 2.5;
  const dir = portrait ? new THREE.Vector3(Math.cos(elev), Math.sin(elev), 0) : new THREE.Vector3(0, Math.sin(elev), Math.cos(elev));
  const target = new THREE.Vector3(cx + (portrait ? 0.8 : 0), y0 + 0.6, cz + (portrait ? 0 : 0.9));
  return { pos: target.clone().add(dir.multiplyScalar(dist)), target };
}

function Rig(p: WorldProps & { plan: FloorPlan; y0: number }) {
  const { camera, size } = useThree();
  const controls = useRef<any>(null);
  const anim = useRef<{ from: THREE.Vector3; to: THREE.Vector3; ft: THREE.Vector3; tt: THREE.Vector3; t: number; d: number } | null>(null);
  const fly = useRef<{ curve: THREE.CatmullRomCurve3; look: THREE.CatmullRomCurve3; t: number; d: number; to: Scene } | null>(null);
  const cam = camera as THREE.PerspectiveCamera;

  const goal = () => {
    if (p.scene === "market") return { pos: new THREE.Vector3(MARKET.x, 13, MARKET.z + 33), target: new THREE.Vector3(MARKET.x, 0.5, MARKET.z - 3) };
    if (p.scene === "city") return { pos: new THREE.Vector3(30, 30, 58), target: new THREE.Vector3(2, 4, 2) };
    return fitPose(focusBox(p.plan, p.viewer), p.y0, size.width / Math.max(1, size.height), cam.fov);
  };

  // pindah sudut pandang saat peran, lantai, adegan, atau ukuran layar berubah
  useEffect(() => {
    if (p.walk || fly.current) return;
    const g = goal();
    const tgt = controls.current?.target ?? new THREE.Vector3();
    anim.current = { from: cam.position.clone(), to: g.pos, ft: tgt.clone(), tt: g.target, t: 0, d: 0.9 };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.viewer, p.floorId, p.scene, p.walk, size.width, size.height, p.plan]);

  // mulai terbang
  useEffect(() => {
    if (!p.flight) return;
    const start = cam.position.clone();
    const home = new THREE.Vector3(0, 6, 30), mk = new THREE.Vector3(MARKET.x, 9, MARKET.z + 40);
    const mid = new THREE.Vector3(MARKET.x * 0.5, 95, MARKET.z * 0.5 + 30);
    const toMarket = p.flight.to === "market";
    const pts = toMarket
      ? [start, new THREE.Vector3(start.x * 0.4, Math.max(start.y, 30) + 25, start.z + 10), mid, new THREE.Vector3(MARKET.x, 40, MARKET.z + 75), mk, new THREE.Vector3(MARKET.x, 13, MARKET.z + 33)]
      : [start, new THREE.Vector3(MARKET.x, 40, MARKET.z + 60), mid, new THREE.Vector3(10, 45, 70), home, goalFor(p, size, cam).pos];
    const looks = toMarket
      ? [controls.current?.target?.clone() ?? new THREE.Vector3(), new THREE.Vector3(10, 0, -10), new THREE.Vector3(MARKET.x, 0, MARKET.z), new THREE.Vector3(MARKET.x, 6, MARKET.z), new THREE.Vector3(MARKET.x, 5, MARKET.z), new THREE.Vector3(MARKET.x, 0.5, MARKET.z - 3)]
      : [new THREE.Vector3(MARKET.x, 2, MARKET.z), new THREE.Vector3(MARKET.x * 0.6, 0, MARKET.z * 0.6), new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 4, 0), new THREE.Vector3(0, 3, 0), goalFor(p, size, cam).target];
    fly.current = { curve: new THREE.CatmullRomCurve3(pts), look: new THREE.CatmullRomCurve3(looks), t: 0, d: 4.2, to: p.flight.to };
    anim.current = null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.flight?.key]);

  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05);
    if (fly.current) {
      const f = fly.current;
      f.t = Math.min(1, f.t + d / f.d);
      const e = f.t * f.t * (3 - 2 * f.t);
      cam.position.copy(f.curve.getPoint(e));
      const lk = f.look.getPoint(Math.min(1, e + 0.02));
      cam.lookAt(lk);
      cam.fov = 40 + Math.sin(f.t * Math.PI) * 14; cam.updateProjectionMatrix();
      controls.current?.target.copy(lk);
      if (f.t >= 1) { fly.current = null; cam.fov = 40; cam.updateProjectionMatrix(); p.onFlightDone?.(f.to); }
      return;
    }
    if (anim.current) {
      const a = anim.current;
      a.t = Math.min(1, a.t + d / a.d);
      const e = 1 - Math.pow(1 - a.t, 3);
      cam.position.lerpVectors(a.from, a.to, e);
      const t = new THREE.Vector3().lerpVectors(a.ft, a.tt, e);
      if (controls.current) { controls.current.target.copy(t); controls.current.update(); } else cam.lookAt(t);
      if (a.t >= 1) anim.current = null;
    } else if (p.autoRotate && controls.current) controls.current.update();
  });

  if (p.walk) return null;
  return <OrbitControls ref={controls} makeDefault enableDamping dampingFactor={0.12} autoRotate={p.autoRotate} autoRotateSpeed={0.35}
    minDistance={6} maxDistance={p.scene === "inside" ? 70 : p.scene === "market" ? 48 : 160} maxPolarAngle={Math.PI * 0.46} minPolarAngle={0.15} enabled={!p.flight} />;
}
function goalFor(p: WorldProps & { plan: FloorPlan; y0: number }, size: { width: number; height: number }, cam: THREE.PerspectiveCamera) {
  return fitPose(focusBox(p.plan, p.viewer), p.y0, size.width / Math.max(1, size.height), cam.fov);
}

/* ===== Mode jalan ===== */
const ROLE_COLOR: Record<string, string> = { owner: "#1f4a3a", deputy: "#2b5f4b", cashier: "#2d5b86", chef: "#f4f1ea", waiter: "#a8792e", guest: "#b0392a" };

function Walker({ plan, viewer, y0, input, onNear }: { plan: FloorPlan; viewer: string; y0: number; input?: MutableRefObject<{ x: number; y: number }>; onNear?: (n: Near) => void }) {
  const me = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const { camera } = useThree();
  const keys = useRef<Record<string, boolean>>({});
  const near = useRef<string>("");
  const walls = useMemo(() => colliders(plan).concat(viewer === "guest" ? plan.rooms.filter((r) => r.staffOnly).map((r) => ({ x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1 })) : []), [plan, viewer]);
  const start = useMemo(() => (plan.level === 1 ? new THREE.Vector3(0, 0, 6.6) : new THREE.Vector3(4.75, 0, -4.4)), [plan.level]);
  const pos = useRef(start.clone());
  const vel = useRef(new THREE.Vector3());
  useEffect(() => { pos.current.copy(start); }, [start]);
  useEffect(() => {
    const dn = (e: KeyboardEvent) => { if ((e.target as HTMLElement)?.closest?.("input,textarea,select")) return; keys.current[e.key.toLowerCase()] = true; if (e.key.startsWith("Arrow")) e.preventDefault(); };
    const up = (e: KeyboardEvent) => { keys.current[e.key.toLowerCase()] = false; };
    window.addEventListener("keydown", dn); window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", dn); window.removeEventListener("keyup", up); onNear?.(null); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const hit = (x: number, z: number) => {
    const r = 0.28;
    if (x < -W + r || x > W - r || z < -H + r || z > H - 0.3) return true;
    return walls.some((b) => x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1);
  };
  useFrame(({ clock }, dt) => {
    const d = Math.min(dt, 0.05);
    const k = keys.current;
    let ix = (k["d"] || k["arrowright"] ? 1 : 0) - (k["a"] || k["arrowleft"] ? 1 : 0);
    let iz = (k["s"] || k["arrowdown"] ? 1 : 0) - (k["w"] || k["arrowup"] ? 1 : 0);
    if (input?.current && (input.current.x || input.current.y)) { ix = input.current.x; iz = input.current.y; }
    const len = Math.hypot(ix, iz);
    const speed = k["shift"] ? 5.2 : 3.4;
    const want = len > 0.05 ? new THREE.Vector3(ix / Math.max(1, len), 0, iz / Math.max(1, len)).multiplyScalar(speed) : new THREE.Vector3();
    vel.current.lerp(want, 1 - Math.exp(-d * 12));
    const nx = pos.current.x + vel.current.x * d, nz = pos.current.z + vel.current.z * d;
    if (!hit(nx, pos.current.z)) pos.current.x = nx;
    if (!hit(pos.current.x, nz)) pos.current.z = nz;
    const moving = vel.current.lengthSq() > 0.2;
    if (me.current) {
      me.current.position.set(pos.current.x, 0, pos.current.z);
      if (moving) me.current.rotation.y = THREE.MathUtils.lerp(me.current.rotation.y, Math.atan2(vel.current.x, vel.current.z), 0.25);
    }
    if (body.current) body.current.position.y = moving ? Math.abs(Math.sin(clock.elapsedTime * 9)) * 0.06 : 0;
    // kamera ikut dari depan-atas (sudut tetap supaya tidak pusing)
    const cp = new THREE.Vector3(pos.current.x, y0 + 9, pos.current.z + 5.6);
    camera.position.lerp(cp, 1 - Math.exp(-d * 5));
    camera.lookAt(pos.current.x, y0 + 0.6, pos.current.z - 1.2);
    // benda terdekat
    let best: Near = null, bd = 1.9;
    for (const s of plan.spots) { if (viewer === "guest" && s.staffOnly) continue; const dd = Math.hypot(s.x - pos.current.x, s.z - pos.current.z); if (dd < bd) { bd = dd; best = { kind: "spot", spot: s }; } }
    for (const t of plan.tables) { const dd = Math.hypot(t.x - pos.current.x, t.z - pos.current.z) - t.r; if (dd < Math.min(bd, 1.1)) { bd = dd; best = { kind: "table", table: t }; } }
    const id = best ? (best.kind === "spot" ? best.spot.id : best.table.table.id) : "";
    if (id !== near.current) { near.current = id; onNear?.(best); }
  });
  const c = ROLE_COLOR[viewer] || ROLE_COLOR.owner;
  return (
    <group ref={me}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} material={mat("#000000", { opacity: 0.18 })}><circleGeometry args={[0.38, 20]} /></mesh>
      <group ref={body}>
        <mesh position={[0, 0.85, 0]} material={mat(c)} castShadow><capsuleGeometry args={[0.24, 0.7, 4, 10]} /></mesh>
        {viewer === "chef" && <B p={[0, 0.5, 0.2]} s={[0.36, 0.6, 0.06]} c="#ffffff" />}
        {viewer === "waiter" && <B p={[0, 0.4, 0.2]} s={[0.38, 0.45, 0.06]} c="#1b1e1a" />}
        <Ball p={[0, 1.55, 0]} r={0.2} c="#c69a74" />
        {viewer === "chef" && <mesh position={[0, 1.8, 0]} material={mat("#ffffff")}><cylinderGeometry args={[0.18, 0.15, 0.24, 14]} /></mesh>}
        <Ball p={[0.08, 1.58, 0.18]} r={0.03} c="#1b1e1a" />
        <Ball p={[-0.08, 1.58, 0.18]} r={0.03} c="#1b1e1a" />
      </group>
    </group>
  );
}

/* ===== Label: titik fitur, meja, ruang khusus staf, harga di rak supermarket ===== */
function useAnchors(p: WorldProps): Anchor[] {
  const floor = p.ws.floors.find((f) => f.id === p.floorId) || p.ws.floors[0];
  const plan = useMemo(() => planFor(floor, p.ws.tables.filter((t) => t.floorId === floor.id)), [floor, p.ws.tables]);
  const y0 = baseOf(floor.level) * STOREY;
  const guest = p.viewer === "guest";
  if (p.scene === "market") {
    return p.ws.ingredients.map((it, i, all) => {
      const cats = ["Protein", "Sayur & buah", "Bumbu & rempah", "Bahan pokok", "Minuman", "Kemasan"].filter((c) => all.some((x) => x.category === c));
      const k = cats.indexOf(it.category);
      const items = all.filter((x) => x.category === it.category);
      const j = items.indexOf(it);
      const ax = MARKET.x - 20 + k * (40 / Math.max(1, cats.length - 1)) + 0.95;
      const az = MARKET.z - 2 + (items.length === 1 ? 0 : -7.5 + (j * 15) / Math.max(1, items.length - 1));
      const s = ingredientState(it);
      const n = p.cart?.[it.id];
      return { id: "m" + it.id, x: ax, y: 2.75, z: az, node: (
        <button type="button" onClick={() => p.onPickProduct?.(it)} className="w-max rounded-md border border-black/10 bg-white/95 px-2 py-1 text-left text-[12px] leading-tight text-ink shadow-md transition-transform hover:scale-105 focus-visible:scale-105">
          <span className="block font-semibold">{it.name}{n ? <span className="ml-1.5 rounded-full bg-forest px-1.5 text-[10px] text-white">{n}</span> : null}</span>
          <span className="block text-[11px] text-ink-2">{it.pack.label} · Rp {it.pack.price.toLocaleString("id-ID")}</span>
          {s !== "ok" && <span className="block text-[10px] font-semibold text-bad">Stok rumah makan {s === "low" ? "menipis" : s === "empty" ? "habis" : "di bawah aman"}</span>}
        </button>) };
    });
  }
  if (p.scene !== "inside") return [];
  const out: Anchor[] = [];
  if (guest) plan.rooms.filter((r) => r.staffOnly).forEach((r) => out.push({ id: "cap" + r.id, x: (r.x0 + r.x1) / 2, y: y0 + 2.9, z: (r.z0 + r.z1) / 2, node: <span className="pointer-events-none block rounded-full bg-ink/80 px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap text-white/90">{r.name} · khusus staf</span> }));
  plan.tables.forEach((pt) => {
    const st = tableState(p.ws, pt.table);
    const chosen = p.pickTable === pt.table.id;
    const canPick = !!p.onTable && (!guest || st === "free" || chosen);
    const dot = chosen ? "#a8792e" : guest ? (st === "free" ? "#2f6b3f" : "#9a9387") : TABLE_DOT[st];
    const bill = !guest ? openBillOfTable(p.ws, pt.table.id) : null;
    out.push({ id: "t" + pt.table.id, x: pt.x, y: y0 + 1.35, z: pt.z, z2: 2, node: (
      <button type="button" onClick={() => canPick && p.onTable?.(pt)} disabled={!canPick}
        aria-label={`Meja ${pt.table.code}, ${pt.seats} kursi, ${guest ? (st === "free" ? "kosong" : "terisi") : TABLE_STATE_LABEL[st]}`}
        className={"flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap shadow-sm transition-transform hover:scale-110 disabled:cursor-default disabled:hover:scale-100 " + (chosen ? "border-brass bg-brass text-white" : "border-black/10 bg-white/95 text-ink")}>
        <span className="size-2 rounded-full" style={{ background: chosen ? "#fff" : dot }} />{pt.table.code}{bill?.guestName ? <span className="font-normal text-ink-3">· {bill.guestName.split(" ")[0]}</span> : null}
      </button>) });
  });
  plan.spots.filter((s) => !(guest && s.staffOnly)).forEach((s) => {
    const b = p.badges?.[s.area];
    out.push({ id: "s" + s.id, x: s.x, y: y0 + s.y + 0.4, z: s.z, z2: 3, node: (
      <button type="button" onClick={() => p.onSpot?.(s)} disabled={!p.onSpot} title={s.desc}
        className="flex items-center gap-1.5 rounded-full bg-forest-ink/92 py-1 pr-2.5 pl-2 text-[12px] font-semibold whitespace-nowrap text-white shadow-md ring-1 ring-white/15 transition-transform hover:scale-105 focus-visible:scale-105 disabled:cursor-default">
        <span className="size-1.5 rounded-full bg-brass-2" />{s.label}
        {!!b && <span className="grid min-w-[18px] place-items-center rounded-full bg-chili px-1 text-[10px] leading-[18px]">{b}</span>}
      </button>) });
  });
  return out;
}
