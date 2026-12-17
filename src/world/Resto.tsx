import { memo, useMemo } from "react";
import type { WorkspaceState } from "../domain/types";
import { availabilityAll, ingredientState, openBillOfTable, tableState } from "../domain/logic";
import { TABLE_TONE, type FloorPlan, type PlacedTable, type Room } from "./layout";
import { B, C, Chair, DiningSet, Desk, Fridge, G, Lift, Pendant, Plant, PrepCounter, Safe, SeatedWC, Shelf, Sink, Stall, Stove, Urinal, mat, Cyl, Ball } from "./parts";
import { useCanvasTex, SERIF, SANS } from "./tex";
import { Bunting, Clock, ConeLamp, Painting, PASTEL, RingRug, StringLights, WallWindow, Wreath, XmasTree } from "./decor";
import * as THREE from "three";
import { money } from "../lib/format";


export interface RestoProps {
  ws: WorkspaceState;
  plan: FloorPlan;
  viewer: string; // peran staf atau "guest"
  onTable?: (t: PlacedTable) => void;
  quality: "low" | "high";
  pickTable?: string | null; // meja yang dipilih tamu
  liftOpen?: boolean;
  night?: boolean;
  xmas?: boolean;
}

const CHAIRS = [PASTEL.rose, PASTEL.teal, PASTEL.butter, PASTEL.lilac, PASTEL.peach, "#7b3f73"];
const LAMPS = [PASTEL.pink, PASTEL.gold, PASTEL.mint, PASTEL.lilac];

/** Tekstur lantai: papan kayu, ubin catur, ubin pastel. */
function useFloorMats() {
  const plank = useCanvasTex(256, 256, (g) => {
    const cols = ["#d9a571", "#cf9862", "#e0b27f", "#c98f5a"];
    for (let i = 0; i < 8; i++) { g.fillStyle = cols[i % 4]; g.fillRect(0, i * 32, 256, 32); g.fillStyle = "rgba(90,50,20,.25)"; g.fillRect(0, i * 32, 256, 2); g.fillRect(((i * 97) % 200) + 20, i * 32, 2, 32); }
  }, []);
  const checker = useCanvasTex(128, 128, (g) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? "#ffffff" : "#bfe3dc"; g.fillRect(x * 32, y * 32, 32, 32); } }, []);
  const tileB = useCanvasTex(128, 128, (g) => { g.fillStyle = "#d6ecf7"; g.fillRect(0, 0, 128, 128); g.strokeStyle = "#ffffff"; g.lineWidth = 3; for (let i = 0; i <= 128; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.moveTo(0, i); g.lineTo(128, i); g.stroke(); } }, []);
  const tileP = useCanvasTex(128, 128, (g) => { g.fillStyle = "#fadbe5"; g.fillRect(0, 0, 128, 128); g.strokeStyle = "#ffffff"; g.lineWidth = 3; for (let i = 0; i <= 128; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.moveTo(0, i); g.lineTo(128, i); g.stroke(); } }, []);
  return useMemo(() => {
    const mk = (t: THREE.Texture, rough = 0.8) => { const m = new THREE.MeshStandardMaterial({ map: t, roughness: rough }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return m; };
    return { plank: mk(plank, 0.7), checker: mk(checker, 0.4), tileB: mk(tileB, 0.4), tileP: mk(tileP, 0.4) };
  }, [plank, checker, tileB, tileP]);
}

export const Resto = memo(function Resto({ ws, plan, viewer, onTable, quality, pickTable, liftOpen, night = false, xmas = false }: RestoProps) {
  const fm = useFloorMats();
  const guest = viewer === "guest";
  const ground = plan.level === 1;
  const live = useMemo(() => {
    const items = ws.orders.filter((o) => o.status === "confirmed").flatMap((o) => o.items);
    const worst = ws.ingredients.reduce<"ok" | "warn" | "bad">((w, i) => { const s = ingredientState(i); return s === "empty" || s === "below" ? "bad" : s === "low" && w === "ok" ? "warn" : w; }, "ok");
    const fill = Math.min(1, ws.ingredients.reduce((t, i) => t + Math.min(2, i.stock / Math.max(1, i.safeMin * 2)), 0) / Math.max(1, ws.ingredients.length));
    return { cooking: Math.min(3, items.filter((i) => i.status === "cooking").length), ready: items.filter((i) => i.status === "ready").length, worst, fill };
  }, [ws.orders, ws.ingredients]);
  const staffArea = (r: Room) => guest && r.staffOnly;

  return (
    <group>
      {/* lantai per ruang */}
      {plan.rooms.map((r) => {
        const w = r.x1 - r.x0, d = r.z1 - r.z0;
        const m = r.kind === "dining" || r.kind === "lounge" || r.kind === "hall" ? fm.plank : r.kind === "kitchen" ? fm.checker : r.kind === "wc-m" ? fm.tileB : r.kind === "wc-f" ? fm.tileP : mat(r.floor, { rough: 0.9 });
        return (
          <mesh key={r.id} rotation={[-Math.PI / 2, 0, 0]} position={[(r.x0 + r.x1) / 2, r.kind === "dining" ? 0 : 0.004, (r.z0 + r.z1) / 2]} receiveShadow material={m}>
            <planeGeometry args={[w, d]} onUpdate={(g) => { const uv = g.attributes.uv as THREE.BufferAttribute; const sx = m === fm.plank ? w / 3 : w / 1.6, sy = m === fm.plank ? d / 3 : d / 1.6; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy); uv.needsUpdate = true; }} />
          </mesh>
        );
      })}
      {/* dinding */}
      {plan.walls.map((w, i) => {
        const len = Math.hypot(w.x1 - w.x0, w.z1 - w.z0);
        const horiz = w.z0 === w.z1;
        const cx = (w.x0 + w.x1) / 2, cz = (w.z0 + w.z1) / 2;
        return (
          <group key={i}>
            <B p={[cx, 0, cz]} s={horiz ? [len, w.h, 0.12] : [0.12, w.h, len]} c={w.glass ? C.glass : w.h >= 3 ? "#f6e4ee" : "#fbeff3"} o={w.glass ? { opacity: 0.35, rough: 0.1 } : undefined} cast={!w.glass} />
            {!w.glass && len > 0.6 && <B p={[cx, 0, cz]} s={horiz ? [len, 0.95, 0.16] : [0.16, 0.95, len]} c="#c98aa6" cast={false} />}
            {!w.glass && len > 0.6 && <B p={[cx, 0.95, cz]} s={horiz ? [len, 0.05, 0.19] : [0.19, 0.05, len]} c={PASTEL.gold} o={{ metal: 0.5, rough: 0.35 }} cast={false} />}
          </group>
        );
      })}
      {/* list kayu di atas dinding luar belakang supaya bentuk ruang terbaca dari atas */}
      <B p={[0, 3, -8]} s={[24.2, 0.08, 0.2]} c={PASTEL.gold} cast={false} />
      <Decor ground={ground} night={night} xmas={xmas} quality={quality} guest={guest} />

      {ground ? <GroundRooms ws={ws} live={live} guest={guest} quality={quality} /> : <UpperRooms quality={quality} />}
      <Toilets />
      {plan.rooms.some((r) => r.kind === "lounge") && <RingRug p={[-8, 0.02, -5.5]} r={2.1} />}
      <Lift p={[4.75, 0, -5.5]} open={liftOpen} />
      <Sink p={ground ? [0.3, 0, -4.25] : [0.3, 0, -7.7]} />
      <Sink p={ground ? [-0.6, 0, -4.25] : [-0.6, 0, -7.7]} mirror={false} />

      {/* tutup ruang khusus staf saat dilihat tamu */}
      {plan.rooms.filter(staffArea).map((r) => (
        <group key={"cap" + r.id}>
          <B p={[(r.x0 + r.x1) / 2, 0, (r.z0 + r.z1) / 2]} s={[r.x1 - r.x0 - 0.05, 2.62, r.z1 - r.z0 - 0.05]} c="#5d5a52" cast={false} />

        </group>
      ))}

      {/* meja */}
      {plan.tables.map((pt) => {
        const st = tableState(ws, pt.table);
        const bill = openBillOfTable(ws, pt.table.id);
        const served = bill ? ws.orders.filter((o) => o.billId === bill.id).flatMap((o) => o.items).filter((i) => i.status === "served").length : pt.table.needsCleaning ? 2 : 0;
        const chosen = pickTable === pt.table.id;
        const canPick = !guest || st === "free" || chosen;
        return (
          <G key={pt.table.id} p={[pt.x, 0, pt.z]} onClick={onTable && canPick ? (e) => { e.stopPropagation(); onTable(pt); } : undefined}>
            <DiningSet seats={pt.seats} r={pt.r} tone={chosen ? "#c4974b" : guest ? (st === "free" ? "#cfe0c9" : "#cfc6b8") : TABLE_TONE[st]} dishes={guest && !chosen ? 0 : served} dirty={st === "dirty"} chair={CHAIRS[pt.table.code.charCodeAt(pt.table.code.length - 1) % CHAIRS.length]} />
            {quality === "high" && plan.tables.length <= 16 && <ConeLamp p={[0, 2.25, 0]} c={LAMPS[plan.tables.indexOf(pt) % LAMPS.length]} night={night} />}
          </G>
        );
      })}

      <Plant p={[11.3, 0, 7.3]} s={1.1} />
      <Plant p={[-11.3, 0, ground ? -1.9 : 7.3]} />
      {!ground && <Plant p={[-11.3, 0, -1.9]} />}
    </group>
  );
});

/** Hiasan: lampu tali, bendera, jendela, jam, lukisan, karpet, dan dekorasi Natal. */
function Decor({ ground, night, xmas, quality, guest }: { ground: boolean; night: boolean; xmas: boolean; quality: "low" | "high"; guest: boolean }) {
  const hi = quality === "high";
  return (
    <group>
      <StringLights a={[-11.8, 2.9, -2.2]} b={[11.8, 2.9, -2.2]} n={hi ? 30 : 16} sag={0.35} night={night} />
      <StringLights a={[-11.8, 2.9, 7.7]} b={[11.8, 2.9, 7.7]} n={hi ? 30 : 16} sag={0.35} night={night} />
      <Bunting a={[-11.85, 2.75, -2.2]} b={[-11.85, 2.75, 7.6]} n={12} xmas={xmas} />
      <Bunting a={[11.85, 2.75, -2.2]} b={[11.85, 2.75, 7.6]} n={12} xmas={xmas} />
      <WallWindow p={[11.9, 1.25, 0.6]} r={-Math.PI / 2} night={night} xmas={xmas} />
      <WallWindow p={[11.9, 1.25, 4.8]} r={-Math.PI / 2} night={night} xmas={xmas} />
      {!ground && <WallWindow p={[-11.9, 1.25, 2.5]} r={Math.PI / 2} night={night} xmas={xmas} />}
      <WallWindow p={[-11.9, 1.3, ground ? -0.9 : -5.5]} r={Math.PI / 2} w={1.1} night={night} xmas={xmas} />
      <Clock p={[7.5, 2.35, -2.42]} />
      <Painting p={[11.9, 2.35, 2.7]} r={-Math.PI / 2} a={PASTEL.peach} b={PASTEL.rose} w={1.1} h={0.6} />
      {ground && !guest && <Painting p={[1.6, 2.2, -7.9]} a={PASTEL.mint} b={PASTEL.lilac} w={0.9} h={0.6} />}
      {!ground && <Painting p={[-8, 2.2, -7.9]} a={PASTEL.sky} b={PASTEL.butter} w={1.4} h={0.7} />}
      {ground && <RingRug p={[-3.2, 0.01, 6.2]} r={1.25} />}
      {xmas && <XmasTree p={ground ? [3.4, 0, 6.9] : [-5, 0, -7.2]} s={hi ? 1 : 0.9} night={night} />}
      {xmas && <Wreath p={[0, 2.45, 7.93]} r={Math.PI} />}
      {xmas && <Wreath p={[-3.5, 2.2, -2.42]} />}
    </group>
  );
}

function GroundRooms({ ws, live, guest, quality }: { ws: WorkspaceState; live: { cooking: number; ready: number; worst: "ok" | "warn" | "bad"; fill: number }; guest: boolean; quality: "low" | "high" }) {
  return (
    <group>
      {!guest && (
        <>
          {/* dapur */}
          <Stove p={[-9.4, 0, -7.55]} cooking={live.cooking} />
          <PrepCounter p={[-6.4, 0, -7.6]} w={2} />
          <Sink p={[-4.7, 0, -7.65]} mirror={false} />
          <Fridge p={[-11.5, 0, -5.6]} r={Math.PI / 2} />
          <Fridge p={[-11.5, 0, -4.6]} r={Math.PI / 2} />
          <PrepCounter p={[-8.2, 0, -5.1]} w={2.4} />
          <B p={[-11.6, 0, -7.4]} s={[0.6, 1.2, 0.6]} c={PASTEL.teal} />
          <B p={[-8, 0.95, -7.9]} s={[7.8, 0.9, 0.04]} c="#bfe3dc" cast={false} />
          {/* gudang */}
          <Shelf p={[-2.25, 0, -7.6]} fill={live.fill} alert={live.worst === "ok" ? null : live.worst} />
          <Shelf p={[-3.6, 0, -6.1]} r={Math.PI / 2} fill={Math.max(0.2, live.fill - 0.15)} />
          <B p={[-1.2, 0, -5.2]} s={[0.6, 0.4, 0.5]} c="#b88c58" />
          <B p={[-1.2, 0.4, -5.2]} s={[0.5, 0.3, 0.4]} c="#c99a5b" />
          {/* kantor */}
          <Desk p={[1.1, 0, -7.1]} monitor laptop />
          <Safe p={[2.95, 0, -7.55]} />
          <TeamBoard ws={ws} />
          <MapFrame />
          <Plant p={[0.0, 0, -5.0]} s={0.6} />
        </>
      )}
      {/* konter saji (jendela dapur) */}
      <B p={[-7, 0, -2.5]} s={[3.2, 1.05, 0.55]} c={C.woodDark} />
      <B p={[-7, 1.05, -2.5]} s={[3.3, 0.05, 0.62]} c="#e4dccb" />
      {Array.from({ length: Math.min(live.ready, 6) }).map((_, i) => (
        <group key={i} position={[-8.3 + i * 0.5, 1.1, -2.45]}>
          <Cyl p={[0, 0, 0]} r={0.15} h={0.02} c={C.ceramic} />
          <Ball p={[0, 0.05, 0]} r={0.08} c={i % 2 ? "#d0692e" : "#e2b65a"} />
        </group>
      ))}
      {/* kasir */}
      <group>
        <B p={[-9, 0, 5.6]} s={[3.8, 1.02, 0.75]} c="#7b3f73" />
        <B p={[-9, 1.02, 5.6]} s={[3.9, 0.05, 0.85]} c={PASTEL.gold} o={{ metal: 0.45, rough: 0.35 }} />
        <B p={[-10, 1.07, 5.55]} s={[0.4, 0.12, 0.35]} c={C.ink} />
        <B p={[-10, 1.19, 5.45]} s={[0.36, 0.26, 0.03]} c="#26473b" o={{ emissive: "#26473b" }} />
        <B p={[-8.4, 1.07, 5.4]} s={[0.22, 0.32, 0.02]} c="#ffffff" />
        <B p={[-7.5, 1.07, 5.55]} s={[0.8, 0.35, 0.5]} c="#dfe9e6" o={{ opacity: 0.55, rough: 0.1 }} />
        <Chair p={[-9.6, 0, 6.5]} r={Math.PI} c={C.ink} />
        <B p={[-9, 0, 7.6]} s={[3.6, 2.0, 0.3]} c={C.woodDark} />
        {[0.5, 1.0, 1.5].map((y) => <B key={y} p={[-9, y, 7.42]} s={[3.4, 0.03, 0.08]} c={C.wood} />)}
      </group>
      <MenuBoard ws={ws} />
      {/* pintu masuk */}
      <B p={[0, 0.005, 7.2]} s={[2.0, 0.01, 1.0]} c="#6e4e3a" cast={false} />
      <B p={[-0.55, 0, 8]} s={[1.05, 2.3, 0.05]} c={C.glass} o={{ opacity: 0.4, rough: 0.1 }} cast={false} />
      <B p={[0.55, 0, 8]} s={[1.05, 2.3, 0.05]} c={C.glass} o={{ opacity: 0.4, rough: 0.1 }} cast={false} />
      <B p={[0, 2.3, 8]} s={[2.3, 0.12, 0.12]} c={C.ink} />
      {quality === "high" && <Plant p={[-1.6, 0, 7.4]} s={0.8} />}
      <Plant p={[1.6, 0, 7.4]} s={0.8} />
      {/* ruang tunggu */}
      <B p={[-11.4, 0, 0.6]} s={[0.7, 0.45, 2.4]} c={PASTEL.teal} />
      <B p={[-11.7, 0.45, 0.6]} s={[0.15, 0.5, 2.4]} c={PASTEL.teal} />
      {[0, 0.8].map((z) => <B key={z} p={[-11.35, 0.45, z + 0.2]} s={[0.35, 0.3, 0.15]} c={z ? PASTEL.pink : PASTEL.butter} />)}
    </group>
  );
}

function UpperRooms({ quality }: { quality: "low" | "high" }) {
  return (
    <group>
      <B p={[-8, 0, -7.4]} s={[4, 0.45, 0.9]} c={PASTEL.rose} />
      <B p={[-8, 0.45, -7.8]} s={[4, 0.5, 0.2]} c={PASTEL.rose} />
      {[-9.4, -8, -6.6].map((x, i) => <B key={x} p={[x, 0.45, -7.55]} s={[0.4, 0.35, 0.15]} c={[PASTEL.butter, PASTEL.mint, PASTEL.lilac][i]} />)}
      <B p={[-8, 0, -5.4]} s={[2, 0.4, 1]} c={C.woodLight} />
      <B p={[-11.3, 0, -5.4]} s={[0.9, 0.45, 2.2]} c={PASTEL.teal} />
      <B p={[-8, 0, -3.6]} s={[4, 0.45, 0.9]} c={PASTEL.lilac} />
      {quality === "high" && <Plant p={[-5, 0, -7.4]} s={0.8} />}
    </group>
  );
}

function Toilets() {
  return (
    <group>
      {/* pria: 3 urinoir menempel dinding kiri, 1 bilik WC, wastafel */}
      {[-7.4, -6.5, -5.6].map((z) => <Urinal key={z} p={[6.2, 0, z]} r={Math.PI / 2} />)}
      <Stall p={[8.15, 0, -7.25]} w={1.5} d={1.4} />
      <SeatedWC p={[8.15, 0, -7.55]} />
      <Sink p={[8.72, 0, -4.1]} r={-Math.PI / 2} />
      <B p={[6.05, 2.25, -3.2]} s={[0.02, 0.3, 0.5]} c="#2d5b86" cast={false} />
      {/* wanita: 2 bilik WC duduk, wastafel dengan cermin */}
      <Stall p={[9.9, 0, -7.25]} w={1.6} d={1.4} />
      <SeatedWC p={[9.9, 0, -7.55]} />
      <Stall p={[11.3, 0, -7.25]} w={1.3} d={1.4} />
      <SeatedWC p={[11.3, 0, -7.55]} />
      <Sink p={[9.28, 0, -4.4]} r={Math.PI / 2} />
      <Sink p={[9.28, 0, -3.6]} r={Math.PI / 2} mirror={false} />
      <B p={[11.95, 2.25, -3.2]} s={[0.02, 0.3, 0.5]} c="#a8433a" cast={false} />
    </group>
  );
}

function MenuBoard({ ws }: { ws: WorkspaceState }) {
  const avail = useMemo(() => availabilityAll(ws), [ws]);
  const list = ws.menu.filter((m) => m.active).slice(0, 12);
  const key = list.map((m) => m.name + m.price + (avail[m.id]?.portions > 0)).join();
  const tex = useCanvasTex(512, 640, (g) => {
    g.fillStyle = "#1d2b25"; g.fillRect(0, 0, 512, 640);
    g.strokeStyle = "#a8792e"; g.lineWidth = 6; g.strokeRect(14, 14, 484, 612);
    g.fillStyle = "#e9d6ad"; g.font = `600 42px ${SERIF}`; g.textAlign = "center"; g.fillText("Menu hari ini", 256, 76);
    g.font = `500 22px ${SANS}`; g.textAlign = "left";
    list.forEach((m, i) => {
      const y = 130 + i * 40;
      const out = (avail[m.id]?.portions ?? 0) <= 0;
      g.fillStyle = out ? "#7d7a70" : "#f5efe2"; g.fillText(m.name.slice(0, 24), 40, y);
      g.textAlign = "right"; g.fillText(out ? "HABIS" : money(m.price).replace("Rp ", ""), 472, y); g.textAlign = "left";
      if (out) { g.strokeStyle = "#c0543f"; g.lineWidth = 2; g.beginPath(); g.moveTo(36, y - 7); g.lineTo(300, y - 7); g.stroke(); }
    });
  }, [key]);
  return (
    <group position={[-11.93, 1.1, 2.6]} rotation={[0, Math.PI / 2, 0]}>
      <mesh material={mat(C.woodDark)} position={[0, 0.95, -0.02]}><boxGeometry args={[1.7, 2.1, 0.04]} /></mesh>
      <mesh position={[0, 0.95, 0.005]}><planeGeometry args={[1.56, 1.95]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
    </group>
  );
}

function TeamBoard({ ws }: { ws: WorkspaceState }) {
  const staff = ws.staff.filter((s) => s.active).slice(0, 7);
  const tex = useCanvasTex(320, 256, (g) => {
    g.fillStyle = "#f4efe4"; g.fillRect(0, 0, 320, 256);
    g.fillStyle = "#1f4a3a"; g.font = `600 26px ${SERIF}`; g.fillText("Tim hari ini", 18, 38);
    g.font = `500 17px ${SANS}`; g.fillStyle = "#30342f";
    staff.forEach((s, i) => g.fillText("• " + s.name.slice(0, 22), 18, 72 + i * 25));
  }, [staff.map((s) => s.name).join()]);
  return <mesh position={[3.43, 1.6, -5.9]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[1.2, 0.96]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>;
}
function MapFrame() {
  return (
    <group position={[-0.43, 1.7, -5.6]} rotation={[0, Math.PI / 2, 0]}>
      <mesh material={mat(C.woodDark)}><boxGeometry args={[1, 0.7, 0.03]} /></mesh>
      <mesh position={[0, 0, 0.02]} material={mat("#e9dfc9")}><planeGeometry args={[0.9, 0.6]} /></mesh>
      {[[-0.2, 0.1, 0.4, 0.3], [0.2, 0.1, 0.3, 0.3], [0, -0.15, 0.8, 0.2]].map(([x, y, w, h], i) => <mesh key={i} position={[x, y, 0.025]} material={mat(i === 2 ? "#c8b08a" : "#8ba595")}><planeGeometry args={[w, h]} /></mesh>)}
    </group>
  );
}
