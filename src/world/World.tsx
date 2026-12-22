import { Suspense, useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, PerformanceMonitor } from "@react-three/drei";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { WorkspaceState, Ingredient } from "../domain/types";
import { planFor, focusBox, colliders, spotAllowed, lockedFor, BACK, STOREY, W as HALF_W, H as BACK_H, TABLE_DOT, type FloorPlan, type PlacedTable, type Spot, type Box2, type CamPose } from "./layout";
import { Resto } from "./Resto";
import { City, Building, MARKET } from "./City";
import { MarketInside, marketLayout, type MarketFocus } from "./MarketInside";
import { useMood } from "./mood";
import { Snow } from "./decor";
import { ParisBackdrop, SkyDome } from "./paris";
import { Chibi, lookFor, type ChibiHandle } from "./chibi";
import { LabelLayer, Projector, type Anchor, type Registry } from "./labels";
import { openBillOfTable, tableState, TABLE_STATE_LABEL, ingredientState } from "../domain/logic";
import type { Area } from "../domain/roles";
import { TONE } from "../app/nav";
import { ArrowUpDown, Bath, Briefcase, DoorOpen, Droplets, Fish, Package, ChefHat, ClipboardList, Wallet, UtensilsCrossed, Sofa, type LucideIcon } from "lucide-react";

const SPOT_ICON: Record<string, LucideIcon> = { dapur: ChefHat, pesanan: ClipboardList, persediaan: Package, kantor: Briefcase, kasir: Wallet, menu: UtensilsCrossed, lift: ArrowUpDown, toilet: Bath, wastafel: Droplets, exit: DoorOpen, akuarium: Fish, lounge: Sofa };
const SPOT_TONE: Record<string, [string, string]> = { kantor: ["#4d6fd0", "#263f86"], lift: ["#d6a956", "#8c6420"], toilet: ["#6b8fb3", "#3d5f82"], wastafel: ["#6aa9b8", "#3d7685"], exit: ["#8a7b70", "#4f433c"], akuarium: ["#3fa3c9", "#1f6f96"] };

export type Scene = "inside" | "trip" | "market";
export type WalkMode = "off" | "tps" | "fps";
export type Near = { kind: "spot"; spot: Spot } | { kind: "table"; table: PlacedTable } | null;
export type Trip = { to: "market" | "inside"; key: number };

export interface WorldProps {
  ws: WorkspaceState;
  viewer: string;
  floorId: string;
  scene?: Scene;
  walk?: WalkMode;
  quality: "low" | "high";
  /** fitur yang sedang difokuskan kamera */
  focus?: Spot | null;
  trip?: Trip | null;
  onTripDone?: (to: Trip["to"]) => void;
  onSpot?: (s: Spot) => void;
  onTable?: (t: PlacedTable) => void;
  onNear?: (n: Near) => void;
  badges?: Partial<Record<string, number>>;
  pickTable?: string | null;
  walkInput?: MutableRefObject<{ x: number; y: number }>;
  cart?: Record<string, number>;
  onPickProduct?: (i: Ingredient) => void;
  marketFocus?: MarketFocus;
  autoRotate?: boolean;
  /** denah di dalam halaman yang digulir: roda mouse hanya memperbesar dengan Ctrl/⌘ atau setelah denah diklik */
  gentleWheel?: boolean;
  /** tamu boleh mengetuk meja terisi juga (widget website: hanya melihat info) */
  pickAny?: boolean;
  /** kamera mendekat ke meja ini (widget website: kartu booking tampil di samping meja) */
  tableFocus?: string | null;
  /** meja yang boleh dipilih tamu (bawaan: yang kosong sekarang) */
  openTable?: (t: import("../domain/types").Table) => boolean;
  labels?: boolean;
  liftOpen?: boolean;
  /** jeda kendali mode jalan (panel fitur terbuka) */
  paused?: boolean;
  className?: string;
}

export function World(p: WorldProps) {
  const reg = useRef<Registry>(new Map());
  const anchors = useAnchors(p);
  return (
    <div className={p.className} style={{ position: "absolute", inset: 0 }}>
      <WorldCanvas {...p} reg={reg} ver={anchors.length + ":" + (anchors[0]?.id || "") + (p.scene || "")} />
      <LabelLayer anchors={anchors} reg={reg} hidden={!!p.trip || p.scene === "trip" || p.labels === false} />
    </div>
  );
}

function WorldCanvas(p: WorldProps & { reg: MutableRefObject<Registry>; ver: string }) {
  const [dpr, setDpr] = useState<number>(p.quality === "high" ? Math.min(window.devicePixelRatio, 1.75) : Math.min(window.devicePixelRatio, 1.3));
  const scene = p.scene ?? "inside";
  const walking = (p.walk ?? "off") !== "off";
  const fade = scene === "market" ? 16 : walking ? 9 : undefined;
  return (
    <Canvas dpr={dpr} shadows={p.quality === "high"} frameloop="always"
      camera={{ fov: 40, near: 0.1, far: 1800, position: [0, 30, 30] }}
      gl={{ antialias: p.quality === "high", powerPreference: "high-performance", alpha: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.08 }}
      onPointerMissed={() => (document.body.style.cursor = "")}>
      <PerformanceMonitor onDecline={() => setDpr((d) => Math.max(0.75, d - 0.25))} onIncline={() => setDpr((d) => Math.min(p.quality === "high" ? 1.75 : 1.3, d + 0.15))} />
      <Env />
      <Suspense fallback={null}><Stage {...p} /></Suspense>
      <Projector reg={p.reg} ver={p.ver} fade={fade} />
    </Canvas>
  );
}

/** Peta lingkungan ruang (pantulan emas & marmer) tanpa berkas luar. */
function Env() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    return () => { env.dispose(); pm.dispose(); scene.environment = null; };
  }, [gl, scene]);
  return null;
}

/** Latar & kabut per adegan. Ruang dalam (bukan mode jalan) transparan: latar gradasi dari CSS. */
function Atmos({ kind, night, xmas }: { kind: "diorama" | "walk" | "city" | "market"; night: boolean; xmas: boolean }) {
  const { scene } = useThree();
  useEffect(() => {
    (scene as any).environmentIntensity = kind === "diorama" ? 0.55 : kind === "walk" ? 0.45 : kind === "market" ? 0.42 : 0.7;
    if (kind === "diorama") { scene.background = null; scene.fog = null; return; }
    const col = new THREE.Color(kind === "market" ? "#2a1a20" : night ? "#3a2240" : xmas ? "#eef0f2" : "#f3dcc6");
    scene.background = kind === "market" ? col : null;
    scene.fog = kind === "city" ? new THREE.Fog(col, 160, 520) : kind === "walk" ? null : null;
  }, [kind, night, xmas, scene]);
  return null;
}

function Stage(p: WorldProps) {
  const { night, xmas } = useMood();
  const scene = p.scene ?? "inside";
  const walk = p.walk ?? "off";
  const floor = p.ws.floors.find((f) => f.id === p.floorId) || p.ws.floors[0];
  const plan = useMemo(() => planFor(floor, p.ws.tables.filter((t) => t.floorId === floor.id)), [floor, p.ws.tables]);
  const hi = p.quality === "high";
  const tall = walk !== "off";
  const kind = scene === "trip" ? "city" : scene === "market" ? "market" : tall ? "walk" : "diorama";
  return (
    <group>
      <Atmos kind={kind} night={night} xmas={xmas} />
      {scene === "inside" && (
        <>
          <hemisphereLight args={["#ffe9d2", "#3a1822", tall ? 0.55 : 0.75]} />
          <ambientLight color="#ffd9b0" intensity={tall ? 0.18 : 0.25} />
          <directionalLight position={[8, 18, 14]} color="#fff0dc" intensity={tall ? 0.5 : 1.15} castShadow={hi} shadow-mapSize={[1536, 1536]} shadow-camera-left={-16} shadow-camera-right={16} shadow-camera-top={plan.H + 2} shadow-camera-bottom={-10} shadow-bias={-0.0004} />
          <Resto ws={p.ws} plan={plan} viewer={p.viewer} onTable={p.onTable} quality={p.quality} pickTable={p.pickTable} openTable={p.openTable} pickAny={p.pickAny} liftOpen={p.liftOpen} night={night} xmas={xmas} tall={tall} />
          {!tall && <Plinth plan={plan} night={night} />}
          {tall && <ParisBackdrop night={night} xmas={xmas} depth={plan.H + BACK_H} />}
          {tall && xmas && <Snow count={hi ? 900 : 400} area={[60, 16, 18]} center={[0, 0, plan.H + 9]} />}
          <SpotHits plan={plan} viewer={p.viewer} onSpot={p.onSpot} />
          {tall && <Walker plan={plan} viewer={p.viewer} mode={walk} input={p.walkInput} onNear={p.onNear} xmas={xmas} paused={p.paused} />}
        </>
      )}
      {scene === "trip" && (
        <>
          <SkyDome night={night} xmas={xmas} />
          <hemisphereLight args={night ? ["#9fa0ff", "#2a1d2a", 0.7] : ["#fff6ea", "#a89a8c", 1.1]} />
          <directionalLight position={night ? [-30, 40, 20] : [40, 60, 30]} color={night ? "#b8b4ff" : "#fff2dc"} intensity={night ? 0.6 : 1.6} />
          <City floors={p.ws.floors.length} name={p.ws.settings.name} quality={p.quality} night={night} xmas={xmas} />
          <Building floors={p.ws.floors.length} name={p.ws.settings.name} night={night} xmas={xmas} />
          {xmas && <Snow count={hi ? 1600 : 700} area={[260, 70, 260]} center={[40, 0, -40]} />}
        </>
      )}
      {scene === "market" && (
        <>
          <hemisphereLight args={["#ffffff", "#d8cfc2", 1.0]} />
          <directionalLight position={[MARKET.x + 10, 30, MARKET.z + 20]} intensity={0.6} />
          <MarketInside ingredients={p.ws.ingredients} cart={p.cart || {}} onPick={(i) => p.onPickProduct?.(i)} night={night} xmas={xmas} quality={p.quality} />
        </>
      )}
      <Rig {...p} plan={plan} />
    </group>
  );
}

/** Bayangan lembut di bawah diorama (gradasi memudar, bukan lingkaran berbatas tegas). */
let _shadow: THREE.CanvasTexture | null = null;
function softShadow() {
  if (_shadow) return _shadow;
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d")!; const r = g.createRadialGradient(64, 64, 8, 64, 64, 64);
  r.addColorStop(0, "rgba(0,0,0,0.9)"); r.addColorStop(0.55, "rgba(0,0,0,0.35)"); r.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return (_shadow = new THREE.CanvasTexture(c));
}

/** Alas diorama: lempeng batu gelap berlis emas di bawah gedung. */
function Plinth({ plan, night }: { plan: FloorPlan; night: boolean }) {
  const w = plan.W * 2 + 1.4, d = plan.H + BACK_H + 1.4;
  return (
    <group position={[0, 0, (plan.H - BACK_H) / 2]}>
      <mesh position={[0, -0.42, 0]} receiveShadow><boxGeometry args={[w, 0.7, d]} /><meshStandardMaterial color={night ? "#1a0d14" : "#2a1620"} roughness={0.4} metalness={0.2} /></mesh>
      <mesh position={[0, -0.045, 0]}><boxGeometry args={[w + 0.08, 0.05, d + 0.08]} /><meshStandardMaterial color="#d4a857" metalness={1} roughness={0.3} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.72, 0]}><planeGeometry args={[w * 1.5, d * 1.6]} /><meshBasicMaterial map={softShadow()} transparent opacity={night ? 0.55 : 0.32} depthWrite={false} /></mesh>
    </group>
  );
}

/** Area klik tak terlihat di tiap benda fitur + cincin emas saat disorot. */
function SpotHits({ plan, viewer, onSpot }: { plan: FloorPlan; viewer: string; onSpot?: (s: Spot) => void }) {
  const [hover, setHover] = useState<string | null>(null);
  const ring = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => { if (ring.current) { const s = 1 + Math.sin(clock.elapsedTime * 5) * 0.06; ring.current.scale.set(s, s, s); } });
  if (!onSpot) return null;
  const list = plan.spots.filter((s) => spotAllowed(s, viewer) && s.area !== "meja" && s.area !== "kantor");
  const h = list.find((s) => s.id === hover);
  return (
    <group>
      {list.map((s) => (
        <mesh key={s.id} position={[s.x, Math.max(0.8, s.y / 2), s.z]} visible={false}
          onClick={(e) => { e.stopPropagation(); onSpot(s); }}
          onPointerOver={(e) => { e.stopPropagation(); setHover(s.id); document.body.style.cursor = "pointer"; }}
          onPointerOut={() => { setHover(null); document.body.style.cursor = ""; }}>
          <boxGeometry args={[1.25, Math.max(1.6, s.y), 1.25]} />
        </mesh>
      ))}
      {h && <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[h.x, 0.03, h.z]}><ringGeometry args={[0.62, 0.72, 48]} /><meshBasicMaterial color="#f2cf7a" transparent opacity={0.9} toneMapped={false} depthWrite={false} /></mesh>}
    </group>
  );
}

/* ===== Kamera ===== */
function fitPose(box: Box2, aspect: number, fov: number) {
  const portrait = aspect < 0.95;
  const cx = (box.x0 + box.x1) / 2, cz = (box.z0 + box.z1) / 2;
  const wide = portrait ? box.z1 - box.z0 : box.x1 - box.x0;
  const deep = portrait ? box.x1 - box.x0 : box.z1 - box.z0;
  const elev = THREE.MathUtils.degToRad(portrait ? 60 : 50);
  const t = Math.tan(THREE.MathUtils.degToRad(fov / 2));
  const needV = (deep * Math.sin(elev) + 2.6 * Math.cos(elev)) / (2 * t);
  const needH = wide / (2 * t * aspect);
  let dist = Math.max(needV, needH) * (portrait ? 1.05 : 1.1) + 2.5;
  const dir = portrait ? new THREE.Vector3(Math.cos(elev), Math.sin(elev), Math.cos(elev) * 0.22).normalize() : new THREE.Vector3(0.12, Math.sin(elev), Math.cos(elev)).normalize();
  const target = new THREE.Vector3(cx, 0.4, cz + 0.4);
  if (portrait) {
    // HP: mundurkan kamera sampai semua sudut gedung (lantai & atas dinding) masuk layar dengan sisa tepi,
    // karena sisi yang dekat kamera tampak lebih lebar daripada perkiraan rumus di atas
    const cam = new THREE.PerspectiveCamera(fov, aspect, 0.1, 500);
    const pts: THREE.Vector3[] = [];
    for (const x of [box.x0, box.x1]) for (const z of [box.z0, box.z1]) for (const y of [0, 2.6]) pts.push(new THREE.Vector3(x, y, z));
    const v = new THREE.Vector3();
    for (let i = 0; i < 60; i++) {
      cam.position.copy(target).addScaledVector(dir, dist); cam.lookAt(target); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
      // geser ke tengah layar dulu (gedung miring membuat satu sisi lebih lebar), baru cek muat
      let lo = Infinity, hi = -Infinity, lo2 = Infinity, hi2 = -Infinity;
      for (const p of pts) { v.copy(p).project(cam); lo = Math.min(lo, v.x); hi = Math.max(hi, v.x); lo2 = Math.min(lo2, v.y); hi2 = Math.max(hi2, v.y); }
      const halfH = dist * Math.tan(THREE.MathUtils.degToRad(fov / 2)), halfW = halfH * aspect;
      const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
      target.addScaledVector(right, ((lo + hi) / 2) * halfW).addScaledVector(up, ((lo2 + hi2) / 2) * halfH * 0.5);
      if (hi - lo <= 1.72 && hi2 - lo2 <= 1.48) break;
      dist *= 1.04;
    }
  }
  return { pos: target.clone().add(dir.multiplyScalar(dist)), target };
}
const poseOf = (c: CamPose, aspect = 1.6) => {
  const target = new THREE.Vector3(c[3], c[4], c[5]);
  const pos = new THREE.Vector3(c[0], c[1], c[2]);
  // layar potret (HP): mundurkan kamera agar objek tidak terpotong
  if (aspect < 0.95) pos.sub(target).multiplyScalar(1 + Math.min(0.6, (0.95 - aspect) * 1.1)).add(target);
  return { pos, target };
};

/** Jalur terbang di atas atap: naik dari jalan depan rumah makan, melintas tinggi, turun di atas jalan menuju supermarket. */
function tripPath(to: "market" | "inside") {
  const R = [new THREE.Vector3(0, 12, 42), new THREE.Vector3(4, 22, 40), new THREE.Vector3(18, 48, 10), new THREE.Vector3(48, 58, -34), new THREE.Vector3(66, 32, -60), new THREE.Vector3(80, 9, -63), new THREE.Vector3(MARKET.x, 4.2, MARKET.z + 46)];
  const L = [new THREE.Vector3(0, 3.6, 8), new THREE.Vector3(0, 4, 8), new THREE.Vector3(40, 0, -40), new THREE.Vector3(MARKET.x, 0, MARKET.z), new THREE.Vector3(MARKET.x, 4, MARKET.z + 10), new THREE.Vector3(MARKET.x, 6, MARKET.z + 18), new THREE.Vector3(MARKET.x, 6, MARKET.z + 18)];
  if (to === "inside") {
    R.reverse();
    const B = [[MARKET.x - 30, 5, -62], [55, 4, -60], [30, 0, -20], [6, 2, 6], [0, 3.6, 8], [0, 3.6, 8], [0, 3.6, 8]];
    return { pos: new THREE.CatmullRomCurve3(R, false, "centripetal"), look: new THREE.CatmullRomCurve3(B.map(([x, y, z]) => new THREE.Vector3(x, y, z)), false, "centripetal") };
  }
  return { pos: new THREE.CatmullRomCurve3(R, false, "centripetal"), look: new THREE.CatmullRomCurve3(L, false, "centripetal") };
}

function Rig(p: WorldProps & { plan: FloorPlan }) {
  const { camera, size, gl } = useThree();
  const controls = useRef<any>(null);
  // roda mouse di denah yang tertanam: halaman tetap bisa digulir; zoom hanya dengan Ctrl/⌘ + scroll atau setelah denah diklik
  useEffect(() => {
    if (!p.gentleWheel) return;
    const el = gl.domElement, host = el.parentElement || el;
    let armed = false;
    const onWheel = (e: WheelEvent) => { if (controls.current) controls.current.enableZoom = armed || e.ctrlKey || e.metaKey; };
    const arm = () => { armed = true; };
    const disarm = () => { armed = false; };
    host.addEventListener("wheel", onWheel, { capture: true, passive: true });
    el.addEventListener("pointerdown", arm);
    host.addEventListener("pointerleave", disarm);
    return () => { host.removeEventListener("wheel", onWheel, { capture: true } as any); el.removeEventListener("pointerdown", arm); host.removeEventListener("pointerleave", disarm); };
  }, [p.gentleWheel, gl]);
  const cam = camera as THREE.PerspectiveCamera;
  const anim = useRef<{ curve: THREE.QuadraticBezierCurve3; ft: THREE.Vector3; tt: THREE.Vector3; t0: number; d: number } | null>(null);
  const fly = useRef<{ pos: THREE.CatmullRomCurve3; look: THREE.CatmullRomCurve3; t0: number; d: number; to: Trip["to"] } | null>(null);
  const [busy, setBusy] = useState(false);
  const scene = p.scene ?? "inside";
  const walk = p.walk ?? "off";
  const mk = useMemo(() => marketLayout(p.ws.ingredients), [p.ws.ingredients]);
  const focusKey = p.focus ? p.focus.id : p.tableFocus ? "t:" + p.tableFocus : "";
  const mfKey = p.marketFocus ? JSON.stringify(p.marketFocus) : "";

  const goal = () => {
    const asp = size.width / Math.max(1, size.height);
    const pose = (c: CamPose) => { const r = poseOf(c, asp); if (scene === "market") r.pos.z = Math.min(r.pos.z, MARKET.z + 17.2); return r; };
    if (scene === "market") {
      const f = p.marketFocus;
      if (f?.kind === "product" && mk.products[f.id]) return pose(mk.products[f.id].cam);
      if (f?.kind === "aisle" && mk.aisles[f.cat]) return pose(mk.aisles[f.cat]);
      if (f?.kind === "cashier") return pose(mk.cashier);
      return pose(mk.entrance);
    }
    if (p.focus) return pose(p.focus.cam);
    const ft = p.tableFocus ? p.plan.tables.find((t) => t.table.id === p.tableFocus) : null;
    if (ft) return pose([ft.x + 0.4, 4.9, ft.z + 6.2, ft.x, 0.6, ft.z]);
    return fitPose(focusBox(p.plan, p.viewer), size.width / Math.max(1, size.height), cam.fov);
  };

  useEffect(() => {
    if (walk !== "off" || scene === "trip" || fly.current) return;
    const g = goal();
    const from = cam.position.clone();
    const ft = controls.current?.target?.clone() ?? g.target.clone();
    const dist = from.distanceTo(g.pos);
    const mid = from.clone().lerp(g.pos, 0.5);
    mid.y += Math.min(4, dist * 0.18);
    const instant = scene === "market" && !p.marketFocus && dist > 40;
    if (instant) { cam.position.copy(g.pos); controls.current?.target.copy(g.target); controls.current?.update(); return; }
    anim.current = { curve: new THREE.QuadraticBezierCurve3(from, mid, g.pos), ft, tt: g.target, t0: performance.now(), d: THREE.MathUtils.clamp(dist / 14, 0.9, 1.9) };
    setBusy(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.viewer, p.floorId, scene, walk, size.width, size.height, p.plan, focusKey, mfKey]);

  useEffect(() => {
    if (!p.trip) return;
    const c = tripPath(p.trip.to);
    fly.current = { ...c, t0: performance.now(), d: 6.2, to: p.trip.to };
    cam.position.copy(c.pos.getPoint(0)); cam.lookAt(c.look.getPoint(0));
    anim.current = null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.trip?.key]);

  // saat fokus: lensa lebih lebar & komposisi digeser ke kanan (kartu fitur ada di kiri bawah)
  const wantFov = walk === "tps" ? 58 : walk === "fps" ? 66 : p.focus ? 50 : scene === "market" ? 52 : 40;
  useEffect(() => {
    if (p.focus && size.width >= 768) cam.setViewOffset(size.width, size.height, -size.width * 0.13, size.height * 0.03, size.width, size.height);
    // fokus meja: meja digeser ke kiri (layar lebar) atau ke atas (HP) agar kartu booking punya tempat di sampingnya
    else if (p.tableFocus) cam.setViewOffset(size.width, size.height, size.width >= 640 ? size.width * 0.2 : 0, size.width >= 640 ? 0 : size.height * 0.24, size.width, size.height);
    else cam.clearViewOffset();
    cam.updateProjectionMatrix();
    return () => { cam.clearViewOffset(); cam.updateProjectionMatrix(); };
  }, [focusKey, size.width, size.height, cam]);
  useFrame(() => {
    const now = performance.now();
    if (!fly.current && Math.abs(cam.fov - wantFov) > 0.05) { cam.fov += (wantFov - cam.fov) * 0.08; cam.updateProjectionMatrix(); }
    if (fly.current) {
      const f = fly.current;
      const t = Math.min(1, (now - f.t0) / (f.d * 1000));
      const e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      cam.position.copy(f.pos.getPoint(e));
      cam.lookAt(f.look.getPoint(Math.min(1, e + 0.015)));
      cam.fov = 40 + Math.sin(t * Math.PI) * 16; cam.updateProjectionMatrix();
      if (t >= 1) { fly.current = null; cam.fov = 40; cam.updateProjectionMatrix(); p.onTripDone?.(f.to); }
      return;
    }
    if (anim.current) {
      const a = anim.current;
      const k = Math.min(1, (now - a.t0) / (a.d * 1000));
      const e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
      cam.position.copy(a.curve.getPoint(e));
      const t = new THREE.Vector3().lerpVectors(a.ft, a.tt, e);
      if (controls.current) { controls.current.target.copy(t); controls.current.update(); } else cam.lookAt(t);
      if (k >= 1) { anim.current = null; setBusy(false); }
    }
  });

  if (walk !== "off" || scene === "trip") return null;
  const focus = !!p.focus || !!p.tableFocus || (scene === "market");
  return <OrbitControls ref={controls} makeDefault enableDamping dampingFactor={0.1} autoRotate={p.autoRotate && !busy} autoRotateSpeed={0.35} enabled={!busy} enablePan={!focus}
    minDistance={focus ? 1.2 : 6} maxDistance={focus ? (scene === "market" ? 14 : 9) : 120} maxPolarAngle={focus ? Math.PI * 0.52 : Math.PI * 0.45} minPolarAngle={focus ? 0.35 : 0.15} />;
}

/* ===== Mode jalan: orang ketiga (TPS) & orang pertama (FPS) dengan karakter maid ===== */
function Walker({ plan, viewer, mode, input, onNear, xmas, paused }: { plan: FloorPlan; viewer: string; mode: WalkMode; input?: MutableRefObject<{ x: number; y: number }>; onNear?: (n: Near) => void; xmas: boolean; paused?: boolean }) {
  const pausedRef = useRef(!!paused); pausedRef.current = !!paused;
  const me = useRef<ChibiHandle>(null);
  const { camera, gl } = useThree();
  const keys = useRef<Record<string, boolean>>({});
  const near = useRef<string>("");
  const walls = useMemo(() => colliders(plan, lockedFor(plan, viewer)), [plan, viewer]);
  const camWalls = useMemo(() => walls.filter((b) => b.x1 - b.x0 < 0.5 || b.z1 - b.z0 < 0.5), [walls]);
  const start = useMemo(() => (plan.level === 1 ? new THREE.Vector3(0, 0, Math.max(1.5, plan.H - 3.2)) : new THREE.Vector3(5.25, 0, -3.6)), [plan.level, plan.H]);
  const pos = useRef(start.clone());
  const vel = useRef(new THREE.Vector3());
  const yaw = useRef(plan.level === 1 ? 0 : Math.PI);
  const pitch = useRef(-0.18);
  const phase = useRef(0);
  const facing = useRef(yaw.current + Math.PI);
  useEffect(() => { pos.current.copy(start); yaw.current = plan.level === 1 ? 0 : Math.PI; }, [start, plan.level]);
  useEffect(() => {
    const dn = (e: KeyboardEvent) => { if (pausedRef.current || (e.target as HTMLElement)?.closest?.("input,textarea,select")) return; keys.current[e.key.toLowerCase()] = true; if (e.key.startsWith("Arrow") || e.key === " ") e.preventDefault(); };
    const up = (e: KeyboardEvent) => { keys.current[e.key.toLowerCase()] = false; };
    const el = gl.domElement;
    let drag: { x: number; y: number; id: number } | null = null;
    const pd = (e: PointerEvent) => { if (pausedRef.current) return; drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; };
    const pm = (e: PointerEvent) => {
      if (!drag || drag.id !== e.pointerId) return;
      const k = e.pointerType === "touch" ? 0.0065 : 0.0045;
      yaw.current -= (e.clientX - drag.x) * k;
      pitch.current = THREE.MathUtils.clamp(pitch.current - (e.clientY - drag.y) * k, -0.75, 0.55);
      drag.x = e.clientX; drag.y = e.clientY;
    };
    const pu = () => { drag = null; };
    window.addEventListener("keydown", dn); window.addEventListener("keyup", up);
    el.addEventListener("pointerdown", pd); window.addEventListener("pointermove", pm); window.addEventListener("pointerup", pu); window.addEventListener("pointercancel", pu);
    el.style.touchAction = "none";
    return () => {
      window.removeEventListener("keydown", dn); window.removeEventListener("keyup", up);
      el.removeEventListener("pointerdown", pd); window.removeEventListener("pointermove", pm); window.removeEventListener("pointerup", pu); window.removeEventListener("pointercancel", pu);
      el.style.touchAction = ""; onNear?.(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl]);
  const hit = (x: number, z: number, list: Box2[] = walls, r = 0.26) => {
    if (x < -HALF_W + r || x > HALF_W - r || z < -BACK_H + r || z > plan.H - 0.3) return true;
    return list.some((b) => x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1);
  };
  const tmp = useMemo(() => ({ t: new THREE.Vector3(), c: new THREE.Vector3(), dir: new THREE.Vector3() }), []);
  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05);
    if (pausedRef.current) { keys.current = {}; }
    const k = keys.current;
    let ix = (k["d"] || k["arrowright"] ? 1 : 0) - (k["a"] || k["arrowleft"] ? 1 : 0);
    let iz = (k["w"] || k["arrowup"] ? 1 : 0) - (k["s"] || k["arrowdown"] ? 1 : 0);
    if (input?.current && (input.current.x || input.current.y)) { ix = input.current.x; iz = -input.current.y; }
    const len = Math.hypot(ix, iz);
    const sy = Math.sin(yaw.current), cy = Math.cos(yaw.current);
    // maju = arah pandang kamera
    const fx = -sy, fz = -cy, rx = cy, rz = -sy;
    const speed = k["shift"] ? 4.4 : 2.7;
    const want = len > 0.05 ? new THREE.Vector3((fx * iz + rx * ix) / Math.max(1, len), 0, (fz * iz + rz * ix) / Math.max(1, len)).multiplyScalar(speed) : new THREE.Vector3();
    vel.current.lerp(want, 1 - Math.exp(-d * 10));
    const nx = pos.current.x + vel.current.x * d, nz = pos.current.z + vel.current.z * d;
    if (!hit(nx, pos.current.z)) pos.current.x = nx;
    if (!hit(pos.current.x, nz)) pos.current.z = nz;
    const sp = vel.current.length();
    const moving = sp > 0.25;
    phase.current += d * sp * 3.2;
    if (moving) facing.current = Math.atan2(vel.current.x, vel.current.z);
    const g = me.current?.group;
    if (g) {
      g.position.set(pos.current.x, 0, pos.current.z);
      let dy = facing.current - g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      g.rotation.y += dy * Math.min(1, d * 12);
      g.visible = mode === "tps";
      me.current!.setPose(Math.min(1, sp / 2.2), phase.current);
    }
    const cp = Math.cos(pitch.current);
    tmp.dir.set(-sy * cp, Math.sin(pitch.current), -cy * cp);
    if (mode === "fps") {
      tmp.c.set(pos.current.x, 1.32 + (moving ? Math.abs(Math.sin(phase.current)) * 0.03 : 0), pos.current.z);
      camera.position.lerp(tmp.c, 1 - Math.exp(-d * 20));
      tmp.t.copy(camera.position).add(tmp.dir);
      camera.lookAt(tmp.t);
    } else {
      tmp.t.set(pos.current.x, 1.0, pos.current.z);
      let dist = 3.3;
      // tabrakan kamera dengan dinding: tarik mendekat bila terhalang
      for (let s = 0.3; s <= dist; s += 0.1) { const x = tmp.t.x - tmp.dir.x * s, z = tmp.t.z - tmp.dir.z * s; if (hit(x, z, camWalls, 0.12)) { dist = Math.max(0.35, s - 0.15); break; } }
      tmp.c.copy(tmp.t).addScaledVector(tmp.dir, -dist);
      // makin dekat (terhalang dinding) makin tinggi, supaya kepala tidak memenuhi layar
      tmp.c.y = THREE.MathUtils.clamp(tmp.c.y + 0.55 + Math.max(0, 2.2 - dist) * 0.45, 0.4, STOREY - 0.25);
      camera.position.lerp(tmp.c, 1 - Math.exp(-d * 14));
      camera.lookAt(tmp.t.x + tmp.dir.x * 0.6, tmp.t.y + 0.1, tmp.t.z + tmp.dir.z * 0.6);
    }
    let best: Near = null, bd = 1.9;
    for (const s of plan.spots) { if (!spotAllowed(s, viewer) || s.area === "meja") continue; const dd = Math.hypot(s.x - pos.current.x, s.z - pos.current.z); if (dd < bd) { bd = dd; best = { kind: "spot", spot: s }; } }
    for (const t of plan.tables) { const dd = Math.hypot(t.x - pos.current.x, t.z - pos.current.z) - t.r - 0.6; if (dd < Math.min(bd, 0.9)) { bd = dd; best = { kind: "table", table: t }; } }
    const id = best ? (best.kind === "spot" ? best.spot.id : best.table.table.id) : "";
    if (id !== near.current) { near.current = id; onNear?.(best); }
  });
  const look = useMemo(() => {
    // tiap peran punya karakternya sendiri; tamu memakai avatar gadis berbaret
    const k = viewer === "guest" ? "girl" : viewer === "chef" ? "chef" : viewer === "waiter" ? "waiter" : viewer === "cashier" ? "cashier" : "owner";
    return lookFor(k, k === "chef" ? 1 : 2, xmas);
  }, [xmas, viewer]);
  return <Chibi ref={me} look={look} p={[start.x, 0, start.z]} s={1.08} auto="none" />;
}

/* ===== Label: fitur, meja, ruang staf, harga rak supermarket ===== */
function useAnchors(p: WorldProps): Anchor[] {
  const floor = p.ws.floors.find((f) => f.id === p.floorId) || p.ws.floors[0];
  const plan = useMemo(() => planFor(floor, p.ws.tables.filter((t) => t.floorId === floor.id)), [floor, p.ws.tables]);
  const mk = useMemo(() => marketLayout(p.ws.ingredients), [p.ws.ingredients]);
  const guest = p.viewer === "guest";
  const scene = p.scene ?? "inside";
  if (scene === "market") {
    // saat fokus ke rak/lorong: hanya label di lorong itu (dan dekat produk yang dipilih) agar tidak bertumpuk
    const f = p.marketFocus;
    const fp = f?.kind === "product" ? mk.products[f.id] : null;
    const aisleX = fp ? fp.x : f?.kind === "aisle" ? mk.aisles[f.cat]?.[0] - 2.4 : null;
    const keep = (a: { x: number; y: number; z: number }) => aisleX == null ? true : Math.abs(a.x - aisleX) < 1 && Math.abs(a.y - (fp ? fp.y : a.y)) < 4 && (!fp || Math.abs(a.z - fp.z) < 3.2);
    return p.ws.ingredients.filter((it) => mk.products[it.id] && keep(mk.products[it.id])).map((it) => {
      const a = mk.products[it.id];
      const s = ingredientState(it);
      const n = p.cart?.[it.id];
      return { id: "m" + it.id, x: a.x, y: a.y, z: a.z, node: (
        <button type="button" onClick={() => p.onPickProduct?.(it)} className="group w-max rounded-lg border border-[#d9c6b0] bg-[#fffcf7]/95 px-2.5 py-1.5 text-left text-[12px] leading-tight text-ink shadow-[0_6px_18px_-8px_rgba(34,17,26,.5)] transition-transform hover:scale-105 focus-visible:scale-105">
          <span className="flex items-center gap-1.5 font-semibold">{it.name}{n ? <span className="rounded-full bg-forest px-1.5 text-[10px] text-white">{n}</span> : null}</span>
          <span className="block text-[11px] text-ink-2">{it.pack.label} · <b className="text-forest">Rp {it.pack.price.toLocaleString("id-ID")}</b></span>
          {s !== "ok" && <span className="mt-0.5 block text-[10px] font-semibold text-chili">Stok {s === "low" ? "menipis" : s === "empty" ? "habis" : "di bawah aman"}</span>}
        </button>) };
    });
  }
  if (scene !== "inside" || p.focus) return [];
  if (p.tableFocus) {
    // hanya penanda meja yang dipilih, label lain disembunyikan agar tidak bertabrakan dengan kartu booking
    const pt = plan.tables.find((t) => t.table.id === p.tableFocus);
    return pt ? [{ id: "tf" + pt.table.id, x: pt.x, y: 1.5, z: pt.z, z2: 5, node: (
      <span className="pointer-events-none flex items-center gap-1.5 rounded-full border border-[#c09248] bg-brass px-2.5 py-1 text-[12px] font-bold whitespace-nowrap text-[#2a180c] shadow-[0_8px_20px_-8px_rgba(0,0,0,.6)]">
        <span className="size-2 rounded-full bg-[#2a180c]" />{pt.table.code}</span>) }] : [];
  }
  const out: Anchor[] = [];
  // ruang berpintu tertutup untuk peran ini: papan nama kecil saja (tidak bisa diklik)
  const locked = lockedFor(plan, p.viewer);
  plan.rooms.filter((r) => locked.has(r.id)).forEach((r) => out.push({ id: "cap" + r.id, x: (r.x0 + r.x1) / 2, y: 3.0, z: (r.z0 + r.z1) / 2, z2: 0, node: <span className="pointer-events-none flex items-center gap-1 rounded-full bg-[#22111a]/80 px-2 py-0.5 text-[10.5px] font-semibold whitespace-nowrap text-[#f6e7bf]/90 backdrop-blur-sm">🔒 {r.name}</span> }));
  plan.tables.forEach((pt) => {
    const st = tableState(p.ws, pt.table);
    const chosen = p.pickTable === pt.table.id;
    const open = p.openTable ? p.openTable(pt.table) : st === "free";
    const canPick = !!p.onTable && (!guest || p.pickAny || open || chosen);
    const dot = chosen ? "#d4a857" : guest ? (open ? "#2f8a5a" : st === "reserved" ? "#8b5cc8" : "#9a9387") : TABLE_DOT[st];
    const bill = !guest ? openBillOfTable(p.ws, pt.table.id) : null;
    out.push({ id: "t" + pt.table.id, x: pt.x, y: 1.45, z: pt.z, z2: 3, node: (
      <button type="button" onClick={() => canPick && p.onTable?.(pt)} disabled={!canPick}
        aria-label={`Meja ${pt.table.code}, ${pt.seats} kursi, ${guest ? (open ? "bisa dipilih" : st === "reserved" ? "dipesan" : "terisi") : TABLE_STATE_LABEL[st]}`}
        className={"flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap shadow-sm transition-transform hover:scale-110 disabled:cursor-default disabled:hover:scale-100 " + (chosen ? "border-[#c09248] bg-brass text-[#2a180c]" : "border-white/15 bg-[#22111a]/85 text-[#fbf1e2]")}>
        <span className="size-2 rounded-full" style={{ background: chosen ? "#2a180c" : dot }} />{pt.table.code}{bill?.guestName ? <span className="lbl-guest font-normal text-[#fbf1e2]/65">· {bill.guestName.split(" ")[0]}</span> : null}
      </button>) });
  });
  plan.spots.filter((s) => spotAllowed(s, p.viewer) && s.area !== "meja" && !s.sub).forEach((s) => {
    const b = p.badges?.[s.area === "kantor" ? "keuangan" : s.area];
    const I = SPOT_ICON[s.id === "lounge" ? "lounge" : s.area] || Briefcase;
    const tone = SPOT_TONE[s.area] || (TONE[s.area as Area] ? [TONE[s.area as Area][1], TONE[s.area as Area][1]] : ["#a6354f", "#5e1429"]);
    const main = !["lift", "toilet", "wastafel", "exit", "akuarium"].includes(s.area);
    out.push({ id: "s" + s.id, x: s.x, y: s.y + 0.45, z: s.z, z2: main ? 3 : 2, node: (
      <button type="button" onClick={() => p.onSpot?.(s)} disabled={!p.onSpot} title={s.desc} aria-label={`${s.label}: ${s.desc}`}
        className={"flex items-center gap-1.5 rounded-full border border-white/15 bg-[#1c0e15]/88 py-[3px] pr-2.5 pl-[3px] font-medium whitespace-nowrap text-[#fbf1e2] shadow-[0_8px_20px_-10px_rgba(0,0,0,.7)] backdrop-blur-md transition-transform hover:scale-105 focus-visible:scale-105 disabled:cursor-default " + (main ? "text-[12px]" : "lbl-sec text-[11px] opacity-90")}>
        <span className="grid size-[20px] place-items-center rounded-full text-white" style={{ background: `linear-gradient(135deg,${tone[0]},${tone[1]})` }}><I size={11} strokeWidth={2.4} /></span><span className={main ? "" : "lbl-sec-text"}>{s.label}</span>
        {!!b && <span className="grid min-w-[18px] place-items-center rounded-full bg-chili px-1 text-[10px] leading-[18px] font-bold text-white">{b}</span>}
      </button>) });
  });
  return out;
}

export { BACK };
