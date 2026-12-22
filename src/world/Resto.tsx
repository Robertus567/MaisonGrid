import { memo, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { WorkspaceState } from "../domain/types";
import { availabilityAll, ingredientState, openBillOfTable, tableState } from "../domain/logic";
import { BACK, BK, STOREY, lockedFor, type FloorPlan, type PlacedTable, type Room, type Wall } from "./layout";
import { SeatedWC, Urinal } from "./parts";
import { Aquarium } from "./aquarium";
import { useCanvasTex, SERIF, SANS } from "./tex";
import { XmasTree, Wreath } from "./decor";
import { Chibi, lookFor, type ChibiHandle } from "./chibi";
import {
  LM, TEX, GEO, X, Cy, S, Glow, Candle, Chandelier, Sconce, LuxeTable, Banquette, WineWall, GildedMirror, OilPainting, Drape, Topiary, Cloche,
  VelvetChair, chairSpots, ctex, uvBox,
} from "./luxe";
import { money } from "../lib/format";

export interface RestoProps {
  ws: WorkspaceState;
  plan: FloorPlan;
  viewer: string; // peran staf atau "guest"
  onTable?: (t: PlacedTable) => void;
  quality: "low" | "high";
  pickTable?: string | null;
  liftOpen?: boolean;
  night?: boolean;
  xmas?: boolean;
  /** mode jalan: dinding setinggi plafon, jendela tinggi, plafon tampil */
  tall?: boolean;
  openTable?: (t: import("../domain/types").Table) => boolean;
  pickAny?: boolean;
}

const RING = { free: "#d6b56f", reserved: "#b48ae6", occupied: "#e0587a", requested: "#ffb43a", paid: "#7b9be8", dirty: "#9a8d84" } as const;

/* ---------- bahan lantai & dinding ---------- */
function floorMat(kind: Room["kind"]) {
  switch (kind) {
    case "kitchen": case "storage": return { m: bistroMat(), unit: 0.9 };
    case "wc-m": return { m: LM.marbleG, unit: 1.6 };
    case "wc-f": return { m: LM.marbleR, unit: 1.6 };
    case "lift": return { m: LM.marbleN, unit: 1.6 };
    default: return { m: parquetMat(), unit: 2.2 };
  }
}
let _pq: THREE.MeshStandardMaterial | null = null, _bs: THREE.MeshStandardMaterial | null = null, _dm: THREE.MeshStandardMaterial | null = null, _ws: THREE.MeshStandardMaterial | null = null, _ce: THREE.MeshStandardMaterial | null = null, _sub: THREE.MeshStandardMaterial | null = null;
const parquetMat = () => (_pq ??= new THREE.MeshStandardMaterial({ map: TEX.parquet, roughness: 0.32, metalness: 0.05 }));
const bistroMat = () => (_bs ??= new THREE.MeshStandardMaterial({ map: TEX.bistro, roughness: 0.22 }));
const damaskMat = () => (_dm ??= new THREE.MeshStandardMaterial({ map: TEX.damask, roughness: 0.78 }));
const wainMat = () => (_ws ??= new THREE.MeshStandardMaterial({ map: TEX.wainscot, roughness: 0.45 }));
const ceilMat = () => (_ce ??= new THREE.MeshStandardMaterial({ map: TEX.ceiling, roughness: 0.6, side: THREE.DoubleSide }));
const subwayMat = () => (_sub ??= new THREE.MeshStandardMaterial({ roughness: 0.18, map: ctex("subway", 256, 256, (g) => {
  g.fillStyle = "#cfc6ba"; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { g.fillStyle = (x + y) % 5 ? "#f6f1ea" : "#efe7dc"; g.fillRect(x * 64 + (y % 2 ? 32 : 0) + 2, y * 32 + 2, 60, 28); }
}) }));

function FloorPlane({ r, y = 0 }: { r: Room; y?: number }) {
  const { m, unit } = floorMat(r.kind);
  const w = r.x1 - r.x0, d = r.z1 - r.z0;
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(w, d);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w + r.x0) / unit, (uv.getY(i) * d - r.z1) / unit);
    return g;
  }, [w, d, unit, r.x0, r.z1]);
  return <mesh geometry={geo} material={m!} rotation={[-Math.PI / 2, 0, 0]} position={[(r.x0 + r.x1) / 2, y, (r.z0 + r.z1) / 2]} receiveShadow />;
}

/** Dinding beludru damask + panel walnut berlis emas + list mahkota emas. */
function WallPiece({ w, tall }: { w: Wall; tall: boolean }) {
  const len = Math.hypot(w.x1 - w.x0, w.z1 - w.z0);
  const horiz = w.z0 === w.z1;
  const cx = (w.x0 + w.x1) / 2, cz = (w.z0 + w.z1) / 2;
  const h = tall ? STOREY : w.h;
  const t = 0.14;
  const mats = useMemo(() => { const d = damaskMat(); return [d, d, LM.gold, d, d, d]; }, []);
  if (len < 0.05) return null;
  const sz = (a: number, b: number, c: number) => (horiz ? [a, b, c] : [c, b, a]) as [number, number, number];
  const [gx, gy, gz] = sz(len, h, t);
  return (
    <group position={[cx, 0, cz]}>
      <mesh geometry={uvBox(gx, gy, gz, 1.3)} material={mats} position={[0, h / 2, 0]} castShadow receiveShadow />
      {/* panel walnut setinggi 1 m */}
      <mesh geometry={uvBox(...sz(len, 1.0, t + 0.05), 1.0)} material={wainMat()} position={[0, 0.5, 0]} receiveShadow />
      <X p={[0, 1.0, 0]} s={sz(len, 0.05, t + 0.09)} m={LM.gold} cast={false} />
      <X p={[0, 0, 0]} s={sz(len, 0.1, t + 0.08)} m={LM.walnutDark} cast={false} />
      {h > 2.5 && <X p={[0, h - 0.14, 0]} s={sz(len, 0.14, t + 0.1)} m={LM.gold} cast={false} />}
    </group>
  );
}

/** Kusen kaca: ambang 0,95 m, kaca sampai 2,25 m, ambang atas sampai plafon dinding. */
function WindowPiece({ w, tall, hatch }: { w: Wall; tall: boolean; hatch?: boolean }) {
  const len = Math.hypot(w.x1 - w.x0, w.z1 - w.z0);
  const horiz = w.z0 === w.z1;
  const h = tall ? STOREY : w.h, t = 0.14;
  const sill = hatch ? 1.0 : 0.95, top = 2.25;
  const sz = (a: number, b: number, c: number) => (horiz ? [a, b, c] : [c, b, a]) as [number, number, number];
  const n = hatch ? 0 : Math.max(1, Math.round(len / 0.9));
  return (
    <group position={[(w.x0 + w.x1) / 2, 0, (w.z0 + w.z1) / 2]}>
      <mesh geometry={uvBox(...sz(len, sill, t + 0.05), 1.0)} material={wainMat()} position={[0, sill / 2, 0]} receiveShadow />
      <X p={[0, sill, 0]} s={sz(len + 0.04, 0.05, t + 0.16)} m={LM.gold} cast={false} />
      <mesh geometry={uvBox(...sz(len, h - top, t), 1.3)} material={damaskMat()} position={[0, top + (h - top) / 2, 0]} />
      <X p={[0, top - 0.06, 0]} s={sz(len, 0.08, t + 0.04)} m={LM.blackEnamel} cast={false} />
      {!hatch && <>
        <mesh material={LM.window} position={[0, (sill + top) / 2, 0]} rotation={[0, horiz ? 0 : Math.PI / 2, 0]}><planeGeometry args={[len, top - sill]} /></mesh>
        {Array.from({ length: n + 1 }).map((_, i) => <X key={i} p={horiz ? [-len / 2 + (len / n) * i, sill, 0] : [0, sill, -len / 2 + (len / n) * i]} s={sz(0.05, top - sill, 0.07)} m={LM.blackEnamel} cast={false} />)}
        <X p={[0, (sill + top) / 2, 0]} s={sz(len, 0.035, 0.06)} m={LM.blackEnamel} cast={false} />
      </>}
      {[-1, 1].map((k) => <X key={k} p={horiz ? [k * len / 2, sill, 0] : [0, sill, k * len / 2]} s={sz(0.08, top - sill, t + 0.06)} m={LM.walnutDark} cast={false} />)}
    </group>
  );
}

/** Pintu panel walnut berkaca: terbuka 100° bila boleh masuk, tertutup bila terkunci untuk peran ini. */
function DoorPiece({ w, tall, closed }: { w: Wall; tall: boolean; closed: boolean }) {
  const len = Math.hypot(w.x1 - w.x0, w.z1 - w.z0);
  const horiz = w.z0 === w.z1;
  const h = tall ? STOREY : w.h, t = 0.14, top = 2.2;
  const sz = (a: number, b: number, c: number) => (horiz ? [a, b, c] : [c, b, a]) as [number, number, number];
  const ref = useRef<THREE.Group>(null);
  const sw = w.swing ?? 1;
  useFrame((_, dt) => {
    const g = ref.current; if (!g) return;
    const want = closed ? 0 : sw * 1.75;
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, want, 6, dt);
  });
  // engsel di ujung awal (swing 1) atau ujung akhir (swing -1)
  const hinge = sw === 1 ? -len / 2 : len / 2;
  const leaf = len - 0.06;
  return (
    <group position={[(w.x0 + w.x1) / 2, 0, (w.z0 + w.z1) / 2]} rotation={[0, horiz ? 0 : -Math.PI / 2, 0]}>
      <mesh geometry={uvBox(len, h - top, t, 1.3)} material={damaskMat()} position={[0, top + (h - top) / 2, 0]} />
      <X p={[0, top, 0]} s={[len + 0.16, 0.1, t + 0.08]} m={LM.gold} cast={false} />
      {[-1, 1].map((k) => <X key={k} p={[k * (len / 2 + 0.04), 0, 0]} s={[0.08, top, t + 0.08]} m={LM.walnutDark} cast={false} />)}
      <group ref={ref} position={[hinge, 0, 0]}>
        <group position={[sw * leaf / 2, 0, 0]}>
          <X p={[0, 0.02, 0]} s={[leaf, top - 0.04, 0.05]} m={LM.walnut} />
          <X p={[0, 0.25, 0.03]} s={[leaf - 0.2, 0.7, 0.01]} m={LM.walnutDark} cast={false} />
          <mesh material={LM.window} position={[0, 1.55, 0.03]}><planeGeometry args={[leaf - 0.26, 0.8]} /></mesh>
          <X p={[sw * (leaf / 2 - 0.1), 1.0, 0.05]} s={[0.04, 0.16, 0.04]} m={LM.gold} cast={false} />
          <X p={[sw * (leaf / 2 - 0.1), 1.0, -0.05]} s={[0.04, 0.16, 0.04]} m={LM.gold} cast={false} />
        </group>
      </group>
    </group>
  );
}

/** Dinding depan kaca: rendah saat dilihat dari atas, jendela tinggi berbingkai saat mode jalan. */
function GlassFront({ w, tall }: { w: Wall; tall: boolean }) {
  const len = Math.abs(w.x1 - w.x0);
  const cx = (w.x0 + w.x1) / 2;
  const top = tall ? STOREY - 0.25 : 1.05;
  const n = Math.max(1, Math.round(len / 1.3));
  return (
    <group position={[cx, 0, w.z0]}>
      <mesh geometry={uvBox(len, 0.75, 0.2, 1.0)} material={wainMat()} position={[0, 0.375, 0]} />
      <X p={[0, 0.75, 0]} s={[len, 0.06, 0.28]} m={LM.gold} cast={false} />
      <mesh material={LM.window} position={[0, 0.78 + (top - 0.78) / 2, 0]}><planeGeometry args={[len, top - 0.78]} /></mesh>
      {Array.from({ length: n + 1 }).map((_, i) => <X key={i} p={[-len / 2 + (len / n) * i, 0.78, 0]} s={[0.07, top - 0.78, 0.09]} m={LM.blackEnamel} cast={false} />)}
      {tall && <>
        <X p={[0, top, 0]} s={[len, 0.12, 0.16]} m={LM.blackEnamel} cast={false} />
        <X p={[0, 2.35, 0]} s={[len, 0.04, 0.06]} m={LM.gold} cast={false} />
        <X p={[0, STOREY - 0.25, 0]} s={[len, 0.25, 0.22]} m={damaskMat()} cast={false} />
      </>}
    </group>
  );
}

/** Dinding samping kanan bagian ruang makan: berjendela saat mode jalan. */
function SideWindows({ z0, z1, tall, x }: { z0: number; z1: number; tall: boolean; x: number }) {
  const len = z1 - z0;
  const n = Math.max(1, Math.floor(len / 2.4));
  const seg = len / n;
  return (
    <group position={[x, 0, 0]}>
      {Array.from({ length: n }).map((_, i) => {
        const zc = z0 + seg * (i + 0.5);
        return (
          <group key={i} position={[0, 0, zc]}>
            {/* tiang antar jendela */}
            <mesh geometry={uvBox(0.14, STOREY, seg - 1.5, 1.3)} material={damaskMat()} position={[0, STOREY / 2, -seg / 2 + (seg - 1.5) / 4]} />
            <mesh geometry={uvBox(0.14, STOREY, seg - 1.5, 1.3)} material={damaskMat()} position={[0, STOREY / 2, seg / 2 - (seg - 1.5) / 4]} />
            <mesh geometry={uvBox(0.14, 1.3, 1.5, 1.3)} material={damaskMat()} position={[0, 0.65, 0]} />
            <mesh geometry={uvBox(0.14, 0.5, 1.5, 1.3)} material={damaskMat()} position={[0, STOREY - 0.25, 0]} />
            <mesh material={LM.window} position={[0, 1.3 + (STOREY - 0.5 - 1.3) / 2, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[1.5, STOREY - 1.8]} /></mesh>
            <X p={[0, 1.3, 0]} s={[0.3, 0.05, 1.6]} m={LM.gold} cast={false} />
            <X p={[0, 1.3, 0]} s={[0.06, STOREY - 1.8, 0.05]} m={LM.blackEnamel} cast={false} />
            <X p={[0, 2.2, 0]} s={[0.06, 0.05, 1.5]} m={LM.blackEnamel} cast={false} />
            {tall && <><Drape p={[-0.1, 0, -0.82]} r={-Math.PI / 2} h={STOREY - 0.3} side={-1} /><Drape p={[-0.1, 0, 0.82]} r={-Math.PI / 2} h={STOREY - 0.3} side={1} /></>}
          </group>
        );
      })}
      <X p={[0, STOREY - 0.14, (z0 + z1) / 2]} s={[0.24, 0.14, len]} m={LM.gold} cast={false} />
      <mesh geometry={uvBox(0.19, 1.0, len, 1.0)} material={wainMat()} position={[0, 0.5, (z0 + z1) / 2]} />
    </group>
  );
}

export const Resto = memo(function Resto({ ws, plan, viewer, onTable, quality, pickTable, liftOpen, night = false, xmas = false, tall = false, openTable, pickAny }: RestoProps) {
  const guest = viewer === "guest";
  const locked = useMemo(() => lockedFor(plan, viewer), [plan, viewer]);
  const ground = plan.level === 1;
  const hi = quality === "high";
  const HH = plan.H;
  const live = useMemo(() => {
    const items = ws.orders.filter((o) => o.status === "confirmed").flatMap((o) => o.items);
    const worst = ws.ingredients.reduce<"ok" | "warn" | "bad">((w, i) => { const s = ingredientState(i); return s === "empty" || s === "below" ? "bad" : s === "low" && w === "ok" ? "warn" : w; }, "ok");
    const fill = Math.min(1, ws.ingredients.reduce((t, i) => t + Math.min(2, i.stock / Math.max(1, i.safeMin * 2)), 0) / Math.max(1, ws.ingredients.length));
    return { cooking: Math.min(3, items.filter((i) => i.status === "cooking").length), queued: items.filter((i) => i.status === "queued" || i.status === "cooking").length, ready: items.filter((i) => i.status === "ready").length, worst, fill };
  }, [ws.orders, ws.ingredients]);

  // dinding: sisi kanan ruang makan diganti jendela, depan kaca
  const sideZ0 = -1.7;
  const walls = plan.walls.filter((w) => !(w.outer && w.x0 === plan.W && w.x1 === plan.W));
  const chand = useMemo(() => {
    const d = plan.dining, pts: [number, number][] = [];
    const nx = Math.max(2, Math.round((d.x1 - d.x0) / 5.6)), nz = Math.max(1, Math.round((d.z1 - d.z0) / 5));
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) pts.push([d.x0 + ((d.x1 - d.x0) / nx) * (i + 0.5), d.z0 + ((d.z1 - d.z0) / nz) * (k + 0.5)]);
    return pts;
  }, [plan.dining]);
  const lights = hi ? 4 : 0;

  return (
    <group>
      {plan.rooms.filter((r) => r.kind !== "dining").map((r) => <FloorPlane key={r.id} r={r} y={0.004} />)}
      <FloorPlane r={{ ...plan.rooms.find((r) => r.kind === "dining")!, z0: BACK }} />
      {/* karpet ruang makan: bordeaux berbingkai emas */}
      <Rug x0={plan.dining.x0 + 0.2} x1={plan.dining.x1 - 0.2} z0={plan.dining.z0 - 0.2} z1={plan.dining.z1 + 0.3} />

      {walls.map((w, i) => w.glass ? <GlassFront key={i} w={w} tall={tall} />
        : w.kind === "win" || w.kind === "hatch" ? <WindowPiece key={i} w={w} tall={tall && !!w.outer} hatch={w.kind === "hatch"} />
        : w.kind === "door" ? <DoorPiece key={i} w={w} tall={false} closed={locked.has(w.room || "")} />
        : <WallPiece key={i} w={w} tall={tall} />)}
      {/* dinding kanan: bagian belakang solid, ruang makan berjendela */}
      <WallPiece w={{ x0: plan.W, z0: BK, x1: plan.W, z1: sideZ0, h: 3.4 }} tall={tall} />
      <SideWindows z0={sideZ0} z1={HH} tall={tall} x={plan.W} />
      {ground && <mesh geometry={uvBox(6.8, 1.15, 0.05, 0.5)} material={subwayMat()} position={[-8.5, 1.55, BK + 0.1]} />}

      {/* plafon kayu berkasetin (hanya mode jalan) */}
      {tall && <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, STOREY, (HH + BK) / 2]} material={ceilMat()}>
        <planeGeometry args={[plan.W * 2, HH - BK]} onUpdate={(g) => { const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * plan.W * 2 / 2.4, uv.getY(i) * (HH - BK) / 2.4); uv.needsUpdate = true; }} />
      </mesh>}

      {/* lampu gantung */}
      {chand.map(([x, z], i) => <Chandelier key={i} p={[x, 2.55, z]} s={0.78} night={night} light={i < lights} />)}
      {/* lampu dinding */}
      {[0.8, 4.2, 7.6].filter((z) => z < HH - 0.5).map((z) => <Sconce key={"l" + z} p={[-11.92, 2.2, z]} r={Math.PI / 2} night={night} />)}
      {[ground ? -10.8 : -8.4, 8.6].map((x) => <Sconce key={"b" + x} p={[x, 2.25, BACK + 0.08]} night={night} />)}

      {ground ? <GroundRooms ws={ws} live={live} guest={guest} hi={hi} night={night} HH={HH} /> : <UpperRooms night={night} hi={hi} />}
      <Toilets />
      <WineWall p={[9.35, 0, -2.25]} w={2.9} h={2.5} night={night} />
      <Banquette p={[11.62, 0, (sideZ0 + HH - 0.5) / 2]} len={HH - 0.5 - sideZ0} r={-Math.PI / 2} />
      <LiftDoors p={[5.25, 0, -5.5]} open={liftOpen} />
      <Vanity p={ground ? [-1.0, 0, -5.18] : [-3.0, 0, BK + 0.32]} />
      <Aquarium p={ground ? [-11.62, 0, -0.9] : [1.0, 0, BK + 0.42]} r={ground ? Math.PI / 2 : 0} night={night} />

      {/* meja & tamu */}
      {plan.tables.map((pt) => {
        const st = tableState(ws, pt.table);
        const bill = openBillOfTable(ws, pt.table.id);
        const served = bill ? ws.orders.filter((o) => o.billId === bill.id).flatMap((o) => o.items).filter((i) => i.status === "served").length : pt.table.needsCleaning ? pt.seats : 0;
        const chosen = pickTable === pt.table.id;
        const open = openTable ? openTable(pt.table) : st === "free";
        const canPick = !guest || pickAny || open || chosen;
        const ring = chosen ? "#f2cf7a" : guest ? (open ? "#7fd0a4" : st === "reserved" ? "#b48ae6" : "#6b5d62") : RING[st];
        return (
          <group key={pt.table.id} position={[pt.x, 0, pt.z]} onClick={onTable && canPick ? (e) => { e.stopPropagation(); onTable(pt); } : undefined}
            onPointerOver={onTable && canPick ? (e) => { e.stopPropagation(); document.body.style.cursor = "pointer"; } : undefined} onPointerOut={() => (document.body.style.cursor = "")}>
            <LuxeTable seats={pt.seats} r={pt.r} ring={ring} dishes={guest && !chosen ? 0 : served} dirty={st === "dirty"} night={night} pulse={st === "requested" && !guest || chosen} quality={quality} />
          </group>
        );
      })}
      <SeatedGuests ws={ws} plan={plan} xmas={xmas} max={hi ? 14 : 6} />
      <Staff ws={ws} plan={plan} guest={guest} xmas={xmas} />

      <Topiary p={[11.4, 0, HH - 0.45]} />
      {ground && <><Topiary p={[-1.7, 0, HH - 0.5]} s={0.9} /><Topiary p={[1.7, 0, HH - 0.5]} s={0.9} /></>}
      {!ground && <Topiary p={[-11.4, 0, HH - 0.45]} />}
      <Xmas on={xmas} ground={ground} night={night} HH={HH} hi={hi} tall={!!tall} />
    </group>
  );
});

/** Karpet besar bordeaux dengan bingkai emas & motif medali. */
function Rug({ x0, x1, z0, z1 }: { x0: number; x1: number; z0: number; z1: number }) {
  const w = x1 - x0, d = z1 - z0;
  const tex = useCanvasTex(512, Math.round(512 * (d / w)), (g) => {
    const W = 512, H = Math.round(512 * (d / w));
    g.fillStyle = "#3a0e1c"; g.fillRect(0, 0, W, H);
    g.strokeStyle = "#b8904c"; g.lineWidth = 6; g.strokeRect(10, 10, W - 20, H - 20);
    g.strokeStyle = "rgba(184,144,76,.6)"; g.lineWidth = 2; g.strokeRect(22, 22, W - 44, H - 44);
    g.fillStyle = "#4f1426"; g.fillRect(30, 30, W - 60, H - 60);
    g.strokeStyle = "rgba(214,170,100,.18)"; g.lineWidth = 1.5;
    for (let x = 60; x < W - 40; x += 48) for (let y = 60; y < H - 40; y += 48) { g.beginPath(); g.moveTo(x, y - 10); g.lineTo(x + 10, y); g.lineTo(x, y + 10); g.lineTo(x - 10, y); g.closePath(); g.stroke(); }
  }, [w.toFixed(1), d.toFixed(1)]);
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(x0 + x1) / 2, 0.008, (z0 + z1) / 2]} receiveShadow><planeGeometry args={[w, d]} /><meshStandardMaterial map={tex} roughness={0.95} /></mesh>;
}

/* ===== lantai dasar: dapur, konter saji, gudang, kantor, kasir, papan menu, pintu ===== */
type Live = { cooking: number; queued: number; ready: number; worst: "ok" | "warn" | "bad"; fill: number };
function GroundRooms({ ws, live, hi, night, HH }: { ws: WorkspaceState; live: Live; guest: boolean; hi: boolean; night: boolean; HH: number }) {
  return (
    <group>
      {/* dapur (8 × 8,5 m) */}
      <PianoRange p={[-9.4, 0, BK + 0.45]} cooking={live.cooking} />
      <SteelCounter p={[-7.15, 0, BK + 0.4]} w={1.6} />
      <SteelCounter p={[-5.75, 0, BK + 0.4]} w={1.0} sink />
      <Island p={[-8.4, 0, -7.6]} />
      <TallFridge p={[-11.55, 0, -7.4]} r={Math.PI / 2} />
      <TallFridge p={[-11.55, 0, -6.4]} r={Math.PI / 2} />
      <SteelCounter p={[-11.6, 0, -4.4]} w={1.8} />
      <Pendant p={[-9.4, 2.6, -9.2]} night={night} />
      <Pendant p={[-6.8, 2.6, -9.2]} night={night} />
      <Pendant p={[-8.4, 2.6, -6.2]} night={night} />
      {hi && <pointLight position={[-8.2, 2.6, -7.6]} color="#ffe2b8" intensity={5} distance={8} decay={1.6} />}
      {/* persediaan (gudang) */}
      <PantryShelf p={[-3.0, 0, BK + 0.35]} fill={live.fill} alert={live.worst === "ok" ? null : live.worst} />
      <PantryShelf p={[-4.65, 0, -8.6]} r={Math.PI / 2} fill={Math.max(0.2, live.fill - 0.15)} />
      <PantryShelf p={[-1.35, 0, -8.9]} r={-Math.PI / 2} fill={Math.max(0.15, live.fill - 0.3)} />
      <Trolley p={[-2.0, 0, -7.1]} r={-0.5} />
      {/* kantor keuangan */}
      <OfficeRug />
      <SummaryTv ws={ws} />
      <ExecDesk p={[0.55, 0, -10.15]} ws={ws} night={night} />
      <Strongbox p={[3.4, 0, -10.5]} />
      <TeamBoard ws={ws} />
      <Cabinet p={[-0.72, 0, -8.0]} r={Math.PI / 2} />
      <Topiary p={[3.45, 0, -6.1]} s={0.75} />
      <OilPainting p={[-0.92, 1.95, -10.0]} r={Math.PI / 2} w={0.8} h={0.6} kind={2} />
      <Pass p={[-8, 0, -2.5]} ready={live.ready} tickets={Math.min(8, live.queued)} night={night} />
      <Kasir />
      <MenuBoard ws={ws} />
      <Entrance HH={HH} night={night} />
      <OilPainting p={[-11.93, 2.0, 5.6]} r={Math.PI / 2} w={1.3} h={0.9} kind={0} />
    </group>
  );
}

function PianoRange({ p, cooking }: { p: [number, number, number]; cooking: number }) {
  return (
    <group position={p}>
      <X p={[0, 0, 0]} s={[2.6, 0.88, 0.78]} m={LM.bordeauxEnamel} />
      <X p={[0, 0.88, 0]} s={[2.62, 0.04, 0.8]} m={LM.blackEnamel} />
      {[-0.9, -0.3, 0.3, 0.9].map((x) => <X key={x} p={[x, 0.15, 0.4]} s={[0.5, 0.5, 0.02]} m={LM.blackEnamel} cast={false} />)}
      <mesh geometry={GEO.cyl8} material={LM.brass} position={[0, 0.72, 0.45]} rotation={[0, 0, Math.PI / 2]} scale={[0.02, 2.5, 0.02]} />
      {[-1, -0.6, -0.2, 0.2, 0.6, 1].map((x) => <Cy key={x} p={[x, 0.78, 0.4]} r={0.03} h={0.04} m={LM.brass} />)}
      {[-0.85, 0, 0.85].map((x, i) => (
        <group key={i}>
          <Cy p={[x, 0.9, 0]} r={0.17} h={0.015} m={i < cooking ? flameMat() : LM.blackEnamel} />
          {i === 0 ? <Cy p={[x, 0.92, 0]} r={0.28} h={0.08} m={LM.copper} r2={0.22} /> : <Cy p={[x, 0.92, 0]} r={0.2} h={0.24} m={LM.copper} />}
          {i > 0 && <mesh geometry={GEO.cyl8} material={LM.brass} position={[x + 0.24, 1.08, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.012, 0.1, 0.012]} />}
          {i < cooking && <Steam p={[x, 1.2, 0]} />}
          {i < cooking && <Glow p={[x, 0.95, 0]} s={0.6} o={0.6} color="#ff8a3a" />}
        </group>
      ))}
      <X p={[0, 2.0, -0.08]} s={[2.8, 0.55, 0.9]} m={LM.blackEnamel} />
      <X p={[0, 2.0, 0.38]} s={[2.82, 0.06, 0.02]} m={LM.gold} cast={false} />
      <X p={[0, 2.55, -0.2]} s={[1.2, 0.85, 0.5]} m={LM.blackEnamel} />
    </group>
  );
}
let _fl: THREE.MeshBasicMaterial | null = null;
const flameMat = () => (_fl ??= new THREE.MeshBasicMaterial({ color: "#ff7a2a", toneMapped: false }));
function Steam({ p }: { p: [number, number, number] }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    g.current?.children.forEach((c, i) => {
      const t = (clock.elapsedTime * 0.5 + i / 4) % 1;
      c.position.set(Math.sin(t * 6 + i) * 0.05, t * 0.8, 0);
      c.scale.setScalar(0.06 + t * 0.14);
      ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.35 * (1 - t);
    });
  });
  return <group ref={g} position={p}>{[0, 1, 2, 3].map((i) => <mesh key={i} geometry={GEO.sph}><meshBasicMaterial color="#ffffff" transparent opacity={0.3} depthWrite={false} /></mesh>)}</group>;
}
function Island({ p }: { p: [number, number, number] }) {
  const herbs = useMemo(() => new THREE.MeshStandardMaterial({ color: "#4f7a3a", roughness: 0.9 }), []);
  return (
    <group position={p}>
      <X p={[0, 0, 0]} s={[2.5, 0.88, 0.85]} m={LM.walnutDark} />
      <X p={[0, 0.88, 0]} s={[2.6, 0.05, 0.95]} m={LM.marbleW} />
      <X p={[-0.6, 0.93, 0]} s={[0.55, 0.03, 0.35]} m={LM.walnut} />
      <S p={[-0.5, 0.98, 0.05]} r={0.05} m={memoMat("tomato", "#c8321e")} />
      <S p={[-0.7, 0.97, -0.05]} r={0.04} m={memoMat("lime", "#6c9a3d")} />
      {[0.3, 0.5, 0.7].map((x) => <group key={x}><Cy p={[x, 0.93, 0]} r={0.06} h={0.1} m={LM.porcelain} /><S p={[x, 1.07, 0]} r={0.07} m={herbs} /></group>)}
      {/* rak panci tembaga tergantung */}
      <X p={[0, 2.35, 0]} s={[2.2, 0.04, 0.5]} m={LM.blackEnamel} cast={false} />
      {[-0.9, 0.9].map((x) => <mesh key={x} geometry={GEO.cyl8} material={LM.blackEnamel} position={[x, 2.9, 0]} scale={[0.012, 1.1, 0.012]} />)}
      {[-0.8, -0.45, -0.1, 0.25, 0.6, 0.9].map((x, i) => <group key={x} position={[x, 2.1 - (i % 2) * 0.1, (i % 2 ? 0.12 : -0.12)]}><mesh geometry={GEO.cloche} material={LM.copper} rotation={[Math.PI, 0, 0]} scale={[0.13 - (i % 3) * 0.02, 0.1, 0.13 - (i % 3) * 0.02]} /><mesh geometry={GEO.cyl8} material={LM.copper} position={[0, 0.12, 0]} scale={[0.008, 0.25, 0.008]} /></group>)}
    </group>
  );
}
const _mm = new Map<string, THREE.MeshStandardMaterial>();
function memoMat(k: string, c: string, rough = 0.5) { let m = _mm.get(k); if (!m) { m = new THREE.MeshStandardMaterial({ color: c, roughness: rough }); _mm.set(k, m); } return m; }

function SteelCounter({ p, w, sink }: { p: [number, number, number]; w: number; sink?: boolean }) {
  return (
    <group position={p}>
      <X p={[0, 0, 0]} s={[w, 0.88, 0.7]} m={LM.steel} />
      <X p={[0, 0.88, 0]} s={[w + 0.02, 0.04, 0.72]} m={LM.marbleW} />
      {sink && <><X p={[0, 0.85, 0.02]} s={[w * 0.6, 0.08, 0.42]} m={LM.chrome} cast={false} /><mesh geometry={GEO.torus} material={LM.brass} position={[0, 1.1, -0.22]} scale={[0.1, 0.12, 0.3]} /></>}
      {!sink && <><X p={[-w / 4, 0.92, 0]} s={[0.5, 0.03, 0.34]} m={LM.walnut} /><Cy p={[w / 4, 0.92, 0]} r={0.12} h={0.06} m={LM.porcelain} /></>}
    </group>
  );
}
function TallFridge({ p, r }: { p: [number, number, number]; r: number }) {
  return (
    <group position={p} rotation={[0, r, 0]}>
      <X p={[0, 0, 0]} s={[0.92, 2.1, 0.75]} m={LM.steel} />
      <X p={[0, 1.2, 0.38]} s={[0.9, 0.015, 0.01]} m={LM.blackEnamel} cast={false} />
      <X p={[0.36, 0.5, 0.39]} s={[0.035, 0.6, 0.035]} m={LM.brass} />
      <X p={[0.36, 1.4, 0.39]} s={[0.035, 0.5, 0.035]} m={LM.brass} />
    </group>
  );
}
function Pendant({ p, night }: { p: [number, number, number]; night: boolean }) {
  return (
    <group position={p}>
      <mesh geometry={GEO.cyl8} material={LM.blackEnamel} position={[0, 0.4, 0]} scale={[0.008, 0.8, 0.008]} />
      <mesh material={LM.brass}><coneGeometry args={[0.24, 0.22, 24, 1, true]} /></mesh>
      <mesh geometry={GEO.sph} material={LM.bulb} position={[0, -0.08, 0]} scale={0.06} />
      <Glow p={[0, -0.12, 0]} s={night ? 1.2 : 0.8} o={0.7} />
    </group>
  );
}

/** Konter saji: marmer di atas walnut, lampu penghangat kuningan, tudung saji emas untuk makanan siap. */
function Pass({ p, ready, tickets, night }: { p: [number, number, number]; ready: number; tickets: number; night: boolean }) {
  return (
    <group position={p}>
      <X p={[0, 0, 0]} s={[3.2, 1.05, 0.6]} m={LM.walnutDark} />
      {[-1.2, -0.4, 0.4, 1.2].map((x) => <X key={x} p={[x, 0.15, 0.31]} s={[0.66, 0.75, 0.02]} m={LM.walnut} cast={false} />)}
      <X p={[0, 1.05, 0]} s={[3.35, 0.06, 0.72]} m={LM.marbleW} />
      <X p={[0, 1.04, 0.36]} s={[3.36, 0.03, 0.02]} m={LM.gold} cast={false} />
      {[-1, 0, 1].map((x) => <group key={x} position={[x, 2.05, 0]}><mesh geometry={GEO.cyl8} material={LM.brass} position={[0, 0.5, 0]} scale={[0.01, 1, 0.01]} /><mesh material={LM.brass}><cylinderGeometry args={[0.05, 0.18, 0.2, 20, 1, true]} /></mesh><Glow p={[0, -0.15, 0]} s={night ? 0.9 : 0.6} o={0.8} color="#ffb070" /></group>)}
      {Array.from({ length: Math.min(ready, 6) }).map((_, i) => <Cloche key={i} p={[-1.25 + i * 0.5, 1.11, 0]} />)}
      {/* rel tiket pesanan */}
      <X p={[0, 1.55, -0.28]} s={[3, 0.04, 0.04]} m={LM.chrome} cast={false} />
      {Array.from({ length: tickets }).map((_, i) => <X key={i} p={[-1.3 + i * 0.36, 1.35, -0.25]} s={[0.16, 0.22, 0.005]} m={LM.linen} cast={false} />)}
    </group>
  );
}

function PantryShelf({ p, r = 0, fill, alert }: { p: [number, number, number]; r?: number; fill: number; alert?: "warn" | "bad" | null }) {
  const n = Math.round(fill * 12);
  const sack = memoMat("sack", "#cdb48a", 0.95);
  const jar = LM.glass;
  const crate = LM.walnut;
  return (
    <group position={p} rotation={[0, r, 0]}>
      {[0, 0.65, 1.3, 1.95].map((y) => <X key={y} p={[0, y + 0.06, 0]} s={[1.7, 0.04, 0.5]} m={LM.walnutDark} />)}
      {[-0.83, 0.83].map((x) => <X key={x} p={[x, 0, 0]} s={[0.05, 2.1, 0.5]} m={LM.walnutDark} />)}
      <X p={[0, 2.1, 0]} s={[1.75, 0.05, 0.54]} m={LM.gold} cast={false} />
      {Array.from({ length: n }).map((_, i) => {
        const x = -0.6 + (i % 4) * 0.4, y = 0.1 + Math.floor(i / 4) * 0.65;
        return i % 3 === 0 ? <group key={i}><S p={[x, y + 0.17, 0]} r={0.15} s={[0.95, 1.2, 0.8]} m={sack} /><Cy p={[x, y + 0.33, 0]} r={0.045} h={0.07} m={sack} /><mesh geometry={GEO.torus} material={LM.brass} position={[x, y + 0.34, 0]} rotation={[Math.PI / 2, 0, 0]} scale={0.05} /></group>
          : i % 3 === 1 ? <group key={i}><Cy p={[x - 0.08, y, 0]} r={0.07} h={0.24} m={jar} /><Cy p={[x - 0.08, y, 0]} r={0.06} h={0.16} m={memoMat("spice" + (i % 4), ["#c4642f", "#e6c15a", "#8a3b22", "#5f8a3a"][i % 4])} /><Cy p={[x + 0.1, y, 0]} r={0.07} h={0.24} m={jar} /><Cy p={[x - 0.08, y + 0.24, 0]} r={0.072} h={0.03} m={LM.brass} /></group>
          : <X key={i} p={[x, y, 0]} s={[0.34, 0.26, 0.38]} m={crate} />;
      })}
      {alert && <><X p={[0, 2.16, 0.26]} s={[1.6, 0.05, 0.02]} m={alertMat(alert)} cast={false} /><Glow p={[0, 2.2, 0.3]} s={1.2} o={0.6} color={alert === "bad" ? "#ff4040" : "#ffb030"} /></>}
    </group>
  );
}
const alertMat = (a: "warn" | "bad") => memoBasic("al" + a, a === "bad" ? "#ff3b3b" : "#ffb02e");
const _mb = new Map<string, THREE.MeshBasicMaterial>();
function memoBasic(k: string, c: string) { let m = _mb.get(k); if (!m) { m = new THREE.MeshBasicMaterial({ color: c, toneMapped: false }); _mb.set(k, m); } return m; }

/** Troli belanja kuningan berisi kantong kertas & baguette. */
function Trolley({ p, r = 0 }: { p: [number, number, number]; r?: number }) {
  const paper = memoMat("paper", "#c9a473", 0.9);
  return (
    <group position={p} rotation={[0, r, 0]}>
      {[[-0.22, -0.32], [0.22, -0.32], [-0.22, 0.32], [0.22, 0.32]].map(([x, z], i) => <S key={i} p={[x, 0.07, z]} r={0.07} m={LM.blackEnamel} />)}
      <X p={[0, 0.12, 0]} s={[0.5, 0.03, 0.75]} m={LM.brass} />
      {[[-0.25, 0], [0.25, 0]].map(([x]) => <X key={x} p={[x, 0.12, 0]} s={[0.025, 0.65, 0.75]} m={LM.brass} cast={false} />)}
      <X p={[0, 0.12, -0.37]} s={[0.5, 0.65, 0.025]} m={LM.brass} cast={false} />
      <X p={[0, 0.12, 0.37]} s={[0.5, 0.65, 0.025]} m={LM.brass} cast={false} />
      <mesh geometry={GEO.cyl8} material={LM.blackEnamel} position={[0, 0.98, 0.45]} rotation={[0, 0, Math.PI / 2]} scale={[0.025, 0.55, 0.025]} />
      <X p={[-0.1, 0.15, -0.1]} s={[0.26, 0.55, 0.2]} m={paper} />
      <X p={[0.12, 0.15, 0.15]} s={[0.22, 0.45, 0.18]} m={paper} />
      <mesh geometry={GEO.cyl8} material={memoMat("bread", "#d8a35a", 0.8)} position={[-0.12, 0.85, -0.08]} rotation={[0.3, 0, 0.15]} scale={[0.035, 0.5, 0.035]} />
      <S p={[0.12, 0.66, 0.15]} r={0.07} m={memoMat("apple", "#b8232e")} />
      <S p={[0.05, 0.64, 0.2]} r={0.06} m={memoMat("lime", "#6c9a3d")} />
    </group>
  );
}

function OfficeRug() {
  const tex = useCanvasTex(256, 256, (g) => {
    g.fillStyle = "#1d2a3a"; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "#b8904c"; g.lineWidth = 8; g.strokeRect(10, 10, 236, 236);
    g.fillStyle = "#6a1a2c"; g.fillRect(28, 28, 200, 200);
    g.fillStyle = "#b8904c"; g.beginPath(); g.moveTo(128, 60); g.lineTo(196, 128); g.lineTo(128, 196); g.lineTo(60, 128); g.closePath(); g.fill();
    g.fillStyle = "#1d2a3a"; g.beginPath(); g.moveTo(128, 82); g.lineTo(174, 128); g.lineTo(128, 174); g.lineTo(82, 128); g.closePath(); g.fill();
  }, []);
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1.5, 0.012, -8.2]}><planeGeometry args={[3.4, 3.0]} /><meshStandardMaterial map={tex} roughness={0.95} /></mesh>;
}

function SummaryTv({ ws }: { ws: WorkspaceState }) {
  const day = new Date(); day.setHours(0, 0, 0, 0);
  const t0 = day.getTime();
  const sales = ws.finance.filter((f) => f.type === "in" && f.at >= t0).reduce((a, f) => a + f.amount, 0);
  const outs = ws.finance.filter((f) => f.type === "out" && f.at >= t0).reduce((a, f) => a + f.amount, 0);
  const orders = ws.orders.filter((o) => o.createdAt >= t0).length;
  const busy = ws.tables.filter((t) => ws.bills.some((b) => b.tableId === t.id && (b.status === "open" || b.status === "requested"))).length;
  const tex = useCanvasTex(640, 360, (g) => {
    const gr = g.createLinearGradient(0, 0, 640, 360); gr.addColorStop(0, "#22111a"); gr.addColorStop(1, "#4a1a2c");
    g.fillStyle = gr; g.fillRect(0, 0, 640, 360);
    g.fillStyle = "#d9b46c"; g.font = `600 20px ${SANS}`; g.fillText("RINGKASAN HARI INI", 36, 52);
    g.fillStyle = "#fbf1e2"; g.font = `italic 600 54px ${SERIF}`; g.fillText(money(sales), 36, 124);
    g.font = `500 20px ${SANS}`; g.fillStyle = "rgba(251,241,226,.7)"; g.fillText("pemasukan", 36, 154);
    const box = (x: number, label: string, v: string) => { g.fillStyle = "rgba(255,255,255,.07)"; g.fillRect(x, 196, 176, 124); g.fillStyle = "#fbf1e2"; g.font = `600 40px ${SANS}`; g.fillText(v, x + 18, 262); g.fillStyle = "rgba(251,241,226,.65)"; g.font = `500 18px ${SANS}`; g.fillText(label, x + 18, 296); };
    box(36, "pesanan", String(orders)); box(232, "meja terisi", `${busy}/${ws.tables.length}`); box(428, "pengeluaran", money(outs).replace("Rp ", "Rp"));
  }, [sales, outs, orders, busy, ws.tables.length]);
  return (
    <group position={[1.5, 1.6, BK + 0.12]}>
      <X p={[0, -0.5, 0]} s={[1.72, 1.0, 0.05]} m={LM.blackEnamel} cast={false} />
      <mesh position={[0, 0, 0.03]}><planeGeometry args={[1.62, 0.91]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
      <X p={[0, -0.55, 0.0]} s={[1.76, 0.03, 0.08]} m={LM.gold} cast={false} />
    </group>
  );
}

function ExecDesk({ p, ws, night }: { p: [number, number, number]; ws: WorkspaceState; night: boolean }) {
  const name = ws.settings.name;
  const tex = useCanvasTex(400, 250, (g) => {
    g.fillStyle = "#fbf6ef"; g.fillRect(0, 0, 400, 250);
    g.fillStyle = "#4a0f24"; g.fillRect(0, 0, 400, 26);
    g.fillStyle = "#d9b46c"; g.font = `600 12px ${SANS}`; g.fillText("WEBSITE · PRATINJAU", 12, 18);
    const gr = g.createLinearGradient(0, 26, 400, 140); gr.addColorStop(0, "#7a1f3a"); gr.addColorStop(1, "#a6354f");
    g.fillStyle = gr; g.fillRect(0, 26, 400, 110);
    g.fillStyle = "#fbf1e2"; g.font = `italic 600 30px ${SERIF}`; g.fillText(name.slice(0, 20), 18, 86);
    g.font = `500 13px ${SANS}`; g.fillText("Pesan meja · Lihat menu", 18, 112);
    for (let i = 0; i < 3; i++) { g.fillStyle = "#efe3d2"; g.fillRect(14 + i * 128, 150, 116, 84); g.fillStyle = ["#c4642f", "#e6c15a", "#8a3b22"][i]; g.beginPath(); g.arc(72 + i * 128, 186, 22, 0, 7); g.fill(); }
  }, [name]);
  return (
    <group position={p}>
      <X p={[0, 0, 0]} s={[1.6, 0.74, 0.75]} m={LM.walnutDark} />
      <X p={[0, 0.74, 0]} s={[1.66, 0.04, 0.8]} m={LM.leather} />
      <X p={[0, 0.735, 0]} s={[1.7, 0.02, 0.84]} m={LM.gold} cast={false} />
      {/* monitor menampilkan website */}
      <group position={[-0.15, 0.78, -0.2]}>
        <Cy p={[0, 0, 0]} r={0.09} h={0.015} m={LM.chrome} />
        <X p={[0, 0, 0]} s={[0.04, 0.22, 0.04]} m={LM.chrome} />
        <X p={[0, 0.2, 0]} s={[0.74, 0.47, 0.03]} m={LM.blackEnamel} />
        <mesh position={[0, 0.435, 0.017]}><planeGeometry args={[0.7, 0.43]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
      </group>
      {/* lampu bankir hijau */}
      <group position={[0.6, 0.78, -0.18]}>
        <Cy p={[0, 0, 0]} r={0.08} h={0.02} m={LM.brass} />
        <X p={[0, 0, 0]} s={[0.02, 0.3, 0.02]} m={LM.brass} />
        <mesh position={[0, 0.32, 0.05]} rotation={[0, 0, Math.PI / 2]} material={memoMat("bankers", "#1d5a3c", 0.25)}><cylinderGeometry args={[0.07, 0.07, 0.34, 20, 1, false, 0, Math.PI]} /></mesh>
        <Glow p={[0, 0.25, 0.08]} s={night ? 0.8 : 0.5} o={0.7} color="#fff0c0" />
      </group>
      <X p={[0.25, 0.78, 0.12]} s={[0.3, 0.02, 0.22]} m={LM.linen} cast={false} />
      <ChesterChair p={[-0.1, 0, 0.75]} r={Math.PI} />
    </group>
  );
}
function ChesterChair({ p, r }: { p: [number, number, number]; r: number }) {
  return (
    <group position={p} rotation={[0, r, 0]}>
      <Cy p={[0, 0, 0]} r={0.25} h={0.04} m={LM.blackEnamel} />
      <Cy p={[0, 0.04, 0]} r={0.03} h={0.38} m={LM.chrome} />
      <X p={[0, 0.42, 0]} s={[0.56, 0.12, 0.52]} m={LM.leather} />
      <X p={[0, 0.5, -0.24]} s={[0.56, 0.62, 0.1]} m={LM.leather} />
      {[-0.27, 0.27].map((x) => <X key={x} p={[x, 0.5, 0]} s={[0.07, 0.22, 0.48]} m={LM.leather} />)}
    </group>
  );
}
function Strongbox({ p }: { p: [number, number, number] }) {
  const g = memoMat("safe", "#1f3a30", 0.35);
  return (
    <group position={p}>
      <X p={[0, 0, 0]} s={[0.7, 0.95, 0.6]} m={g} />
      <X p={[0, 0.06, 0.3]} s={[0.62, 0.83, 0.02]} m={memoMat("safe2", "#183027", 0.3)} cast={false} />
      <mesh geometry={GEO.cyl} material={LM.gold} position={[0, 0.55, 0.33]} rotation={[Math.PI / 2, 0, 0]} scale={[0.09, 0.03, 0.09]} />
      <X p={[0.2, 0.35, 0.32]} s={[0.04, 0.16, 0.04]} m={LM.gold} cast={false} />
      {/* buku kas di atasnya */}
      <X p={[0, 0.95, 0]} s={[0.42, 0.06, 0.3]} m={memoMat("ledger", "#5a1a2a", 0.6)} />
      <X p={[0, 1.01, 0]} s={[0.4, 0.005, 0.28]} m={LM.gold} cast={false} />
    </group>
  );
}
function TeamBoard({ ws }: { ws: WorkspaceState }) {
  const staff = ws.staff.filter((s) => s.active).slice(0, 8);
  const tex = useCanvasTex(360, 280, (g) => {
    g.fillStyle = "#b48a5c"; g.fillRect(0, 0, 360, 280);
    for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(60,30,10,${Math.random() * 0.25})`; g.fillRect(Math.random() * 360, Math.random() * 280, 2, 2); }
    g.fillStyle = "#fbf6ef"; g.fillRect(16, 14, 160, 34);
    g.fillStyle = "#4a0f24"; g.font = `italic 600 22px ${SERIF}`; g.fillText("L'équipe", 26, 39);
    staff.forEach((s, i) => {
      const x = 18 + (i % 4) * 84, y = 64 + Math.floor(i / 4) * 104;
      g.save(); g.translate(x + 38, y + 44); g.rotate(((i * 37) % 9 - 4) * 0.02);
      g.fillStyle = "#fbf6ef"; g.fillRect(-38, -44, 76, 92);
      g.fillStyle = ["#7a1f3a", "#1f4a3c", "#94692a", "#2d4a6a"][i % 4]; g.fillRect(-32, -38, 64, 54);
      g.fillStyle = "#f3d2bc"; g.beginPath(); g.arc(0, -14, 14, 0, 7); g.fill();
      g.fillStyle = "#22111a"; g.font = `600 12px ${SANS}`; g.textAlign = "center"; g.fillText(s.name.split(" ")[0].slice(0, 10), 0, 34);
      g.fillStyle = "#c0354c"; g.beginPath(); g.arc(0, -42, 4, 0, 7); g.fill();
      g.restore();
    });
  }, [staff.map((s) => s.name).join()]);
  return (
    <group position={[3.9, 1.65, -8.4]} rotation={[0, -Math.PI / 2, 0]}>
      <X p={[0, -0.55, -0.02]} s={[1.38, 1.1, 0.04]} m={LM.gold} cast={false} />
      <mesh position={[0, 0, 0.005]}><planeGeometry args={[1.3, 1.01]} /><meshStandardMaterial map={tex} roughness={0.9} /></mesh>
    </group>
  );
}
function Cabinet({ p, r }: { p: [number, number, number]; r: number }) {
  return (
    <group position={p} rotation={[0, r, 0]}>
      <X p={[0, 0, 0]} s={[1.0, 1.4, 0.5]} m={LM.walnutDark} />
      {[0.25, 0.6, 0.95, 1.25].map((y) => <group key={y}><X p={[0, y - 0.15, 0.255]} s={[0.92, 0.3, 0.01]} m={LM.walnut} cast={false} /><X p={[0, y - 0.02, 0.27]} s={[0.18, 0.03, 0.03]} m={LM.brass} cast={false} /></group>)}
      <X p={[0, 1.4, 0]} s={[1.04, 0.04, 0.54]} m={LM.gold} cast={false} />
      {/* jam meja & globe */}
      <S p={[0.3, 1.6, 0]} r={0.14} m={memoMat("globe", "#2d4a6a", 0.4)} />
      <mesh geometry={GEO.torus} material={LM.brass} position={[0.3, 1.6, 0]} scale={[0.16, 0.16, 0.4]} />
      <Cy p={[0.3, 1.42, 0]} r={0.06} h={0.04} m={LM.brass} />
      <group position={[-0.25, 1.44, 0]}><X p={[0, 0, 0]} s={[0.22, 0.28, 0.1]} m={LM.walnut} /><mesh position={[0, 0.16, 0.052]} material={LM.porcelain}><circleGeometry args={[0.08, 24]} /></mesh></group>
    </group>
  );
}

/** Kasir: konter marmer dengan mesin kasir kuningan antik & etalase kue. */
function Kasir() {
  const reg = useCanvasTex(128, 64, (g) => { g.fillStyle = "#0c1a12"; g.fillRect(0, 0, 128, 64); g.fillStyle = "#7affb4"; g.font = `600 28px ${SANS}`; g.fillText("Rp ✓", 14, 42); }, []);
  return (
    <group>
      <group position={[-9, 0, 5.6]}>
        <X p={[0, 0, 0]} s={[3.8, 1.04, 0.72]} m={LM.walnutDark} />
        {[-1.4, -0.47, 0.47, 1.4].map((x) => <X key={x} p={[x, 0.12, -0.37]} s={[0.84, 0.78, 0.02]} m={LM.walnut} cast={false} />)}
        <X p={[0, 1.04, 0]} s={[3.95, 0.06, 0.85]} m={LM.marbleN} />
        <X p={[0, 1.03, -0.43]} s={[3.96, 0.03, 0.02]} m={LM.gold} cast={false} />
        {/* mesin kasir antik */}
        <group position={[-0.8, 1.1, 0.05]} rotation={[0, Math.PI, 0]}>
          <X p={[0, 0, 0]} s={[0.5, 0.18, 0.42]} m={LM.gold} />
          <mesh position={[0, 0.26, 0.05]} rotation={[-0.6, 0, 0]} material={LM.gold}><boxGeometry args={[0.46, 0.2, 0.2]} /></mesh>
          {Array.from({ length: 12 }).map((_, i) => <Cy key={i} p={[-0.16 + (i % 4) * 0.105, 0.22 + Math.floor(i / 4) * 0.05, 0.16 - Math.floor(i / 4) * 0.04]} r={0.022} h={0.02} m={LM.porcelain} />)}
          <X p={[0, 0.36, -0.1]} s={[0.34, 0.16, 0.12]} m={LM.gold} />
          <mesh position={[0, 0.45, -0.035]}><planeGeometry args={[0.28, 0.1]} /><meshBasicMaterial map={reg} toneMapped={false} /></mesh>
        </group>
        {/* terminal kartu */}
        <group position={[0.15, 1.1, -0.15]}><X p={[0, 0, 0]} s={[0.1, 0.03, 0.18]} m={LM.blackEnamel} /><X p={[0, 0.03, -0.03]} s={[0.08, 0.005, 0.08]} m={memoBasic("pos", "#3a6aa0")} cast={false} /></group>
        {/* etalase kue */}
        <group position={[1.15, 1.1, 0]}>
          <Cy p={[0, 0, 0]} r={0.32} h={0.04} m={LM.marbleW} />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => { const a = i * 0.9; return <Cy key={i} p={[Math.cos(a) * (i ? 0.18 : 0), 0.04, Math.sin(a) * (i ? 0.18 : 0)]} r={0.05} h={0.045} m={memoMat("mac" + (i % 4), ["#f2b6c6", "#cde3b0", "#f0d58a", "#c9b2e6"][i % 4], 0.6)} />; })}
          <mesh geometry={GEO.cloche} material={LM.glass} position={[0, 0.04, 0]} scale={[0.3, 0.32, 0.3]} />
          <S p={[0, 0.38, 0]} r={0.03} m={LM.gold} />
        </group>
      </group>
      {/* rak minuman di belakang kasir */}
      <group position={[-9, 0, 7.75]}>
        <X p={[0, 0, 0]} s={[3.8, 0.9, 0.42]} m={LM.walnutDark} />
        <X p={[0, 0.9, 0]} s={[3.9, 0.04, 0.46]} m={LM.marbleN} />
        <X p={[0, 1.3, 0.1]} s={[3.6, 1.2, 0.04]} m={LM.walnutDark} cast={false} />
        {[1.35, 1.85].map((y) => <X key={y} p={[0, y, 0.0]} s={[3.6, 0.03, 0.22]} m={LM.gold} cast={false} />)}
        {Array.from({ length: 18 }).map((_, i) => <Cy key={i} p={[-1.6 + (i % 9) * 0.4, i < 9 ? 1.38 : 1.88, -0.02]} r={0.04} h={0.3 - (i % 3) * 0.04} m={i % 3 === 0 ? LM.bottleG : i % 3 === 1 ? LM.wine : memoMat("amber", "#a0581c", 0.1)} />)}
      </group>
    </group>
  );
}

function MenuBoard({ ws }: { ws: WorkspaceState }) {
  const avail = useMemo(() => availabilityAll(ws), [ws]);
  const list = ws.menu.filter((m) => m.active).slice(0, 11);
  const key = list.map((m) => m.name + m.price + (avail[m.id]?.portions > 0)).join();
  const tex = useCanvasTex(560, 720, (g) => {
    g.fillStyle = "#17201c"; g.fillRect(0, 0, 560, 720);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.03})`; g.fillRect(Math.random() * 560, Math.random() * 720, 3, 3); }
    g.strokeStyle = "rgba(233,214,173,.55)"; g.lineWidth = 2; g.strokeRect(24, 24, 512, 672);
    g.fillStyle = "#e9d6ad"; g.font = `italic 600 50px ${SERIF}`; g.textAlign = "center"; g.fillText("La Carte", 280, 96);
    g.font = `500 18px ${SANS}`; g.fillStyle = "rgba(233,214,173,.75)"; g.fillText("— menu hari ini —", 280, 126);
    g.textAlign = "left";
    list.forEach((m, i) => {
      const y = 182 + i * 46;
      const out = (avail[m.id]?.portions ?? 0) <= 0;
      g.font = `500 24px ${SANS}`;
      g.fillStyle = out ? "#7d7a70" : "#f5efe2"; g.fillText(m.name.slice(0, 22), 50, y);
      g.textAlign = "right"; g.fillStyle = out ? "#c0543f" : "#e9d6ad"; g.fillText(out ? "HABIS" : money(m.price).replace("Rp ", ""), 510, y); g.textAlign = "left";
      g.strokeStyle = "rgba(233,214,173,.18)"; g.setLineDash([2, 6]); g.beginPath(); g.moveTo(50, y + 14); g.lineTo(510, y + 14); g.stroke(); g.setLineDash([]);
      if (out) { g.strokeStyle = "#c0543f"; g.lineWidth = 2; g.beginPath(); g.moveTo(46, y - 8); g.lineTo(330, y - 8); g.stroke(); }
    });
  }, [key]);
  return (
    <group position={[-11.92, 1.0, 2.6]} rotation={[0, Math.PI / 2, 0]}>
      <X p={[0, 0.0, -0.02]} s={[1.72, 2.12, 0.05]} m={LM.gold} cast={false} />
      <mesh position={[0, 1.06, 0.015]}><planeGeometry args={[1.56, 2.0]} /><meshStandardMaterial map={tex} roughness={0.95} /></mesh>
      <S p={[0, 2.2, 0.02]} r={0.07} m={LM.gold} />
      <X p={[0, -0.05, 0.05]} s={[1.6, 0.05, 0.12]} m={LM.walnutDark} cast={false} />
    </group>
  );
}

function Entrance({ HH, night }: { HH: number; night: boolean }) {
  return (
    <group position={[0, 0, HH]}>
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * 0.55, 0, 0]}>
          <X p={[0, 0, 0]} s={[1.05, 2.5, 0.06]} m={LM.window} cast={false} />
          <X p={[0, 0, 0]} s={[1.05, 0.12, 0.08]} m={LM.gold} cast={false} />
          <X p={[sx * 0.5, 0, 0]} s={[0.05, 2.5, 0.08]} m={LM.gold} cast={false} />
          <X p={[-sx * 0.42, 0.9, -0.08]} s={[0.03, 0.5, 0.03]} m={LM.gold} cast={false} />
        </group>
      ))}
      <X p={[0, 2.5, 0]} s={[2.3, 0.2, 0.14]} m={LM.gold} cast={false} />
      <mesh position={[0, 2.78, 0]} material={LM.gold}><circleGeometry args={[1.15, 32, 0, Math.PI]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -0.7]} material={memoMat("mat", "#1c1416", 0.95)}><planeGeometry args={[2.0, 1.0]} /></mesh>
      {/* meja penerima tamu (maître d') */}
      <group position={[2.6, 0, -1.2]}>
        <X p={[0, 0, 0]} s={[0.6, 1.1, 0.45]} m={LM.walnutDark} />
        <X p={[0, 1.1, 0]} s={[0.66, 0.04, 0.5]} m={LM.marbleN} />
        <X p={[0, 1.14, 0]} s={[0.3, 0.02, 0.22]} m={LM.leather} cast={false} />
        <Candle p={[0.2, 1.14, -0.1]} night={night} />
      </group>
    </group>
  );
}

/** Lift art-deco kuningan dengan penunjuk lantai setengah lingkaran. */
function LiftDoors({ p, open }: { p: [number, number, number]; open?: boolean }) {
  const o = open ? 0.42 : 0;
  return (
    <group position={p}>
      <X p={[0, 0, -1.25]} s={[2.4, 2.8, 0.06]} m={LM.marbleN} cast={false} />
      <X p={[-0.33 - o, 0, 0]} s={[0.64, 2.3, 0.05]} m={LM.brass} />
      <X p={[0.33 + o, 0, 0]} s={[0.64, 2.3, 0.05]} m={LM.brass} />
      {[-1, 1].map((s) => <X key={s} p={[s * (0.33 + o), 0.6, 0.03]} s={[0.4, 1.1, 0.01]} m={LM.gold} cast={false} />)}
      <X p={[0, 2.3, 0]} s={[1.7, 0.08, 0.1]} m={LM.gold} cast={false} />
      {[-0.82, 0.82].map((x) => <X key={x} p={[x, 0, 0]} s={[0.1, 2.38, 0.1]} m={LM.gold} cast={false} />)}
      <mesh position={[0, 2.5, 0.04]} material={LM.gold}><circleGeometry args={[0.26, 24, 0, Math.PI]} /></mesh>
      <mesh position={[0, 2.5, 0.05]} material={LM.blackEnamel}><circleGeometry args={[0.2, 24, 0, Math.PI]} /></mesh>
      <X p={[0.05, 2.5, 0.06]} s={[0.012, 0.17, 0.005]} m={LM.gold} cast={false} />
      <X p={[0.95, 1.05, 0.04]} s={[0.1, 0.26, 0.02]} m={LM.gold} cast={false} />
      <S p={[0.95, 1.2, 0.06]} r={0.025} m={memoBasic("liftbtn", "#ffd98a")} />
    </group>
  );
}

/** Wastafel marmer dua keran kuningan dengan cermin bundar. */
function Vanity({ p }: { p: [number, number, number] }) {
  return (
    <group position={p}>
      <X p={[0, 0, 0]} s={[1.7, 0.82, 0.5]} m={LM.walnutDark} />
      <X p={[0, 0.82, 0]} s={[1.75, 0.06, 0.54]} m={LM.marbleW} />
      {[-0.42, 0.42].map((x) => <group key={x} position={[x, 0, 0]}>
        <mesh geometry={GEO.sph} material={LM.porcelain} position={[0, 0.88, 0.04]} scale={[0.2, 0.05, 0.15]} />
        <X p={[0, 0.88, -0.18]} s={[0.035, 0.22, 0.035]} m={LM.gold} />
        <X p={[0, 1.08, -0.1]} s={[0.03, 0.03, 0.16]} m={LM.gold} />
        <group position={[0, 1.6, -0.23]}><mesh material={LM.gold}><circleGeometry args={[0.33, 32]} /></mesh><mesh position={[0, 0, 0.01]} material={LM.chrome}><circleGeometry args={[0.29, 32]} /></mesh></group>
      </group>)}
    </group>
  );
}

/** Toilet pria & wanita: pintu dari ruang makan, sekat privasi di balik pintu, perlengkapan menempel dinding. */
function Toilets() {
  return (
    <group>
      {/* pria: urinoir bersekat di dinding kiri, bilik di belakang, wastafel & cermin menempel dinding kanan */}
      {[-6.6, -7.4, -8.2].map((z) => <Urinal key={z} p={[6.72, 0, z]} r={Math.PI / 2} />)}
      {[-6.2, -7.0, -7.8, -8.6].map((z) => <X key={z} p={[6.85, 0.35, z]} s={[0.5, 1.2, 0.04]} m={LM.marbleN} cast={false} />)}
      <Stall p={[8.42, 0, BK + 0.8]} w={1.66} d={1.6} />
      <SeatedWC p={[8.42, 0, BK + 0.42]} />
      <group position={[8.93, 0, -5.4]} rotation={[0, -Math.PI / 2, 0]}><Vanity p={[0, 0, 0]} /></group>
      <Sign p={[7.15, 2.45, BACK + 0.09]} kind="m" />
      {/* wanita: dua bilik, meja rias menempel dinding kanan */}
      <Stall p={[9.97, 0, BK + 0.8]} w={1.38} d={1.6} />
      <SeatedWC p={[9.97, 0, BK + 0.42]} />
      <Stall p={[11.33, 0, BK + 0.8]} w={1.3} d={1.6} />
      <SeatedWC p={[11.33, 0, BK + 0.42]} />
      <group position={[11.63, 0, -6.6]} rotation={[0, -Math.PI / 2, 0]}><Vanity p={[0, 0, 0]} /></group>
      <Topiary p={[9.7, 0, -4.6]} s={0.6} />
      <Sign p={[11.4, 2.45, BACK + 0.09]} kind="f" />
    </group>
  );
}
function Sign({ p, kind }: { p: [number, number, number]; kind: "m" | "f" }) {
  const tex = useCanvasTex(160, 80, (g) => {
    g.fillStyle = kind === "m" ? "#22324a" : "#5a1a2c"; g.fillRect(0, 0, 160, 80);
    g.strokeStyle = "#d9b46c"; g.lineWidth = 4; g.strokeRect(4, 4, 152, 72);
    g.fillStyle = "#f6e7bf"; g.font = `italic 600 30px ${SERIF}`; g.textAlign = "center"; g.fillText(kind === "m" ? "Messieurs" : "Mesdames", 80, 51);
  }, [kind]);
  return <mesh position={p}><planeGeometry args={[0.72, 0.36]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>;
}
function Stall({ p, w, d }: { p: [number, number, number]; w: number; d: number }) {
  return (
    <group position={p}>
      <X p={[-w / 2 + 0.02, 0.08, 0]} s={[0.05, 2.05, d]} m={LM.walnutDark} />
      <X p={[w / 2 - 0.02, 0.08, 0]} s={[0.05, 2.05, d]} m={LM.walnutDark} />
      <X p={[0, 0.08, d / 2]} s={[w - 0.04, 2.05, 0.05]} m={LM.walnut} />
      <X p={[0, 2.13, 0]} s={[w, 0.05, d]} m={LM.gold} cast={false} />
      <X p={[w / 2 - 0.25, 1.0, d / 2 + 0.03]} s={[0.04, 0.12, 0.03]} m={LM.gold} cast={false} />
    </group>
  );
}

/** Lantai atas: lounge keluarga dengan perapian marmer & sofa beludru hijau. */
function UpperRooms({ night, hi }: { night: boolean; hi: boolean }) {
  return (
    <group>
      <group position={[-8.5, 0, BK + 0.25]}>
        <X p={[0, 0, 0]} s={[2.2, 1.3, 0.4]} m={LM.marbleW} />
        <X p={[0, 0, 0.12]} s={[1.2, 0.85, 0.2]} m={LM.blackEnamel} />
        <X p={[0, 1.3, 0.02]} s={[2.4, 0.08, 0.5]} m={LM.marbleW} />
        <Glow p={[0, 0.35, 0.3]} s={1.4} o={0.85} color="#ff8a3a" />
        {[-0.2, 0, 0.2].map((x) => <mesh key={x} geometry={GEO.cone} material={flameMat()} position={[x, 0.3, 0.2]} scale={[0.08, 0.3, 0.08]} />)}
        {hi && <pointLight position={[0, 0.5, 0.6]} color="#ff9a4a" intensity={night ? 4 : 2} distance={5} decay={1.6} />}
        <GildedMirror p={[0, 2.35, -0.17]} w={1.0} h={0.9} />
        {[-0.8, 0.8].map((x) => <Candle key={x} p={[x, 1.38, 0.1]} night={night} />)}
      </group>
      <Banquette p={[-8.5, 0, -6.9]} len={3} r={Math.PI} />
      {[-10.3, -6.7].map((x, i) => <VelvetChair key={x} p={[x, 0, -8.8]} r={i ? -Math.PI / 2 : Math.PI / 2} green />)}
      <group position={[-8.5, 0, -8.8]}><Cy p={[0, 0, 0]} r={0.06} h={0.4} m={LM.brass} /><Cy p={[0, 0.4, 0]} r={0.5} h={0.04} m={LM.marbleN} /><Cloche p={[0, 0.44, 0]} s={0.8} /></group>
      <OilPainting p={[-11.93, 1.9, -8.4]} r={Math.PI / 2} w={1.2} h={0.85} kind={1} />
      <OilPainting p={[-5.08, 1.9, -8.4]} r={-Math.PI / 2} w={1.1} h={0.8} kind={2} />
      <Topiary p={[-11.3, 0, -3.2]} s={0.85} />
      {/* lorong: kursi tunggu & tanaman */}
      <Banquette p={[-4.6, 0, -7.6]} len={2.4} r={Math.PI / 2} />
      <Topiary p={[3.4, 0, -10.4]} s={0.9} />
      <OilPainting p={[3.88, 1.9, -8.2]} r={-Math.PI / 2} w={1.0} h={0.75} kind={0} />
    </group>
  );
}

/** Tamu di meja: jumlahnya sama persis dengan jumlah tamu di tagihan, makan bila pesanan sudah diantar,
    dan setelah lunas + ditandai pulang mereka berjalan ke pintu (lantai 1) atau ke lift (lantai atas) lalu menghilang. */
function SeatedGuests({ ws, plan, xmas, max }: { ws: WorkspaceState; plan: FloorPlan; xmas: boolean; max: number }) {
  const { seated, leaving } = useMemo(() => {
    const seated: { key: string; p: [number, number, number]; r: number; seed: number; dress: boolean; eat: boolean; extra: boolean }[] = [];
    const leaving: { key: string; from: [number, number]; seed: number; dress: boolean; delay: number }[] = [];
    const now = Date.now();
    for (const pt of plan.tables) {
      const spots = guestSpots(pt);
      const bill = openBillOfTable(ws, pt.table.id);
      if (bill) {
        const items = ws.orders.filter((o) => o.billId === bill.id && o.status !== "rejected").flatMap((o) => o.items);
        const eat = items.some((i) => i.status === "served");
        const n = Math.max(1, bill.guests || 1);
        for (let k = 0; k < n && seated.length < max; k++) {
          const c = spots[k % spots.length];
          const seed = bill.no.charCodeAt(bill.no.length - 1) + k * 7;
          seated.push({ key: bill.id + k, p: [pt.x + c.p[0], 0.3, pt.z + c.p[2]], r: c.r, seed, dress: (seed + k) % 2 === 0, eat, extra: k >= pt.seats });
        }
        continue;
      }
      // tamu yang baru saja pulang (≤ 40 detik): animasi berjalan keluar
      const gone = ws.bills.filter((b) => b.tableId === pt.table.id && b.leftAt && now - b.leftAt < 40000 && !WALKED.has(b.id));
      for (const b of gone) for (let k = 0; k < Math.max(1, b.guests || 1); k++) {
        const c = spots[k % spots.length];
        const seed = b.no.charCodeAt(b.no.length - 1) + k * 7;
        leaving.push({ key: b.id + ":" + k, from: [pt.x + c.p[0] * 1.25, pt.z + c.p[2] * 1.25], seed, dress: (seed + k) % 2 === 0, delay: k * 0.55 });
      }
    }
    return { seated, leaving };
  }, [ws.bills, ws.orders, plan.tables, max]);
  const exit = plan.level === 1 ? [[0, plan.H - 0.9], [0, plan.H + 0.6]] : [[5.25, -1.4], [5.25, -5.0]];
  return (
    <>
      {seated.map((g) => (
        <group key={g.key}>
          {g.extra && <VelvetChair p={[g.p[0], 0, g.p[2]]} r={g.r} />}
          <Chibi look={lookFor(g.dress ? "dress" : "suit", g.seed, xmas)} p={g.p} r={g.r} sit auto={g.eat ? "eat" : "idle"} />
        </group>
      ))}
      {leaving.map((g) => <Leaver key={g.key} id={g.key.split(":")[0]} from={g.from} via={exit as [number, number][]} look={lookFor(g.dress ? "dress" : "suit", g.seed, xmas)} delay={g.delay} />)}
    </>
  );
}
/** Posisi duduk: kursi meja, lalu kursi tambahan di sudut bila tamu melebihi jumlah kursi. */
function guestSpots(pt: PlacedTable) {
  const { out } = chairSpots(pt.seats, pt.r);
  const base = out.map((c) => ({ p: [c.p[0] * 0.98, 0, c.p[2] * 0.98] as [number, number, number], r: c.r }));
  const d = pt.r + 0.42;
  const extra = [[-1, -1], [1, 1], [1, -1], [-1, 1]].map(([sx, sz]) => ({ p: [sx * d * 0.78, 0, sz * d * 0.78] as [number, number, number], r: Math.atan2(-sx, -sz) }));
  return [...base, ...extra];
}
const WALKED = new Set<string>();
function Leaver({ id, from, via, look, delay }: { id: string; from: [number, number]; via: [number, number][]; look: ReturnType<typeof lookFor>; delay: number }) {
  const ref = useRef<ChibiHandle>(null);
  const st = useRef({ i: 0, x: from[0], z: from[1], t: -delay, ph: 0, done: false });
  const path = useMemo(() => { const lane = from[1] + 1.35; return [[from[0], lane] as [number, number], [via[0][0], lane] as [number, number], ...via]; }, [from, via]);
  useFrame((_, dt) => {
    const g = ref.current?.group; const s = st.current; if (!g || s.done) return;
    const d = Math.min(dt, 0.05); s.t += d;
    if (s.t < 0) { g.visible = false; return; }
    g.visible = true;
    const [tx, tz] = path[Math.min(s.i, path.length - 1)];
    const dx = tx - s.x, dz = tz - s.z, len = Math.hypot(dx, dz);
    if (len < 0.08) {
      s.i++;
      if (s.i >= path.length) { s.done = true; g.visible = false; WALKED.add(id); }
      return;
    }
    const sp = Math.min(len, 1.35 * d);
    s.x += (dx / len) * sp; s.z += (dz / len) * sp; s.ph += d * 8;
    g.position.set(s.x, 0, s.z);
    g.rotation.y = Math.atan2(dx, dz);
    // memudar di ujung jalan (pintu/lift)
    const last = s.i === path.length - 1 && len < 0.9;
    g.scale.setScalar(last ? Math.max(0.05, len / 0.9) : 1);
    ref.current!.setPose(1, s.ph);
  });
  return <Chibi ref={ref} look={look} p={[from[0], 0, from[1]]} auto="none" />;
}

/** Staf: koki memasak, pelayan berkeliling, kasir & pemilik di posnya. */
function Staff({ ws, plan, guest, xmas }: { ws: WorkspaceState; plan: FloorPlan; guest: boolean; xmas: boolean }) {
  const ground = plan.level === 1;
  const path = useMemo<[number, number][]>(() => {
    if (!ground) return [[-3, -1.55], [9.5, -1.55], [9.5, -1.0], [-3, -1.0]];
    return [[-5.2, -1.55], [9.5, -1.55], [9.5, -1.0], [-5.2, -1.0]];
  }, [ground, plan.H]);
  return (
    <group>
      {ground && <Chibi look={lookFor("chef", 3, xmas)} p={[-9.4, 0, -9.75]} r={Math.PI} auto="cook" />}
      {ground && <Chibi look={lookFor("chef", 8, xmas)} p={[-8.4, 0, -6.75]} r={Math.PI} auto="cook" />}
      {ground && <Chibi look={lookFor("cashier", 5, xmas)} p={[-9.4, 0, 6.45]} r={Math.PI} auto="idle" />}
      {ground && !guest && ws.staff.some((s) => s.role === "owner") && <Chibi look={lookFor("owner", 2, xmas)} p={[0.45, 0.3, -9.38]} r={Math.PI} sit auto="idle" />}
      <Patrol path={path} look={lookFor("waiter", 4, xmas)} />
    </group>
  );
}
function Patrol({ path, look }: { path: [number, number][]; look: ReturnType<typeof lookFor> }) {
  const ref = useRef<ChibiHandle>(null);
  const st = useRef({ i: 0, t: 0, x: path[0][0], z: path[0][1], pause: 0 });
  useFrame((_, dt) => {
    const g = ref.current?.group; if (!g) return;
    const d = Math.min(dt, 0.05), s = st.current;
    const [tx, tz] = path[(s.i + 1) % path.length];
    const dx = tx - s.x, dz = tz - s.z, len = Math.hypot(dx, dz);
    if (s.pause > 0) { s.pause -= d; ref.current!.setPose(0, 0); return; }
    if (len < 0.05) { s.i = (s.i + 1) % path.length; if (s.i % 2 === 1) s.pause = 1.6; return; }
    const sp = Math.min(len, 1.25 * d);
    s.x += (dx / len) * sp; s.z += (dz / len) * sp; s.t += d;
    g.position.set(s.x, 0, s.z);
    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, Math.atan2(dx, dz), 0.2);
    ref.current!.setPose(1, s.t * 8);
  });
  return (
    <group>
      <Chibi ref={ref} look={look} p={[path[0][0], 0, path[0][1]]} auto="none" />
    </group>
  );
}

function Xmas({ on, ground, night, HH, hi, tall }: { on: boolean; ground: boolean; night: boolean; HH: number; hi: boolean; tall: boolean }) {
  if (!on) return null;
  return (
    <group>
      <XmasTree p={ground ? [3.6, 0, HH - 1.3] : [-5, 0, -7.2]} s={hi ? 1.15 : 1} night={night} />
      <Wreath p={[0, 2.25, HH - 0.08]} r={Math.PI} />
      {/* di atas pintu gudang, kiri wastafel (dinding z = -5.5 hanya ada di lantai dasar) */}
      {ground && <Wreath p={[-4.25, 2.53, -5.5 + 0.13]} />}
      {/* garland emas-hijau di atas jendela */}
      <mesh position={[0, tall ? 2.95 : 1.12, HH - 0.12]} rotation={[0, 0, Math.PI / 2]} material={memoMat("garland", "#245a3a", 0.9)}><cylinderGeometry args={[0.08, 0.08, 23, 8]} /></mesh>
      {Array.from({ length: 22 }).map((_, i) => <S key={i} p={[-11 + i * 1.05, 2.92, HH - 0.2]} r={0.05} m={i % 2 ? LM.gold : memoMat("ornR", "#b3202e", 0.3)} />)}
    </group>
  );
}
