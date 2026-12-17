import { memo, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { Ingredient, IngredientCategory } from "../domain/types";
import { MARKET } from "./City";
import { useCanvasTex, SANS, SERIF } from "./tex";
import { LM, X, Cy, S, Glow, GEO, Topiary, uvBox, ctex } from "./luxe";
import { Chibi, lookFor, type ChibiHandle } from "./chibi";
import type { CamPose } from "./layout";

/* Grand Pangan Market: supermarket dua lantai (lantai dasar + mezanin) dengan atrium, eskalator,
   lorong per kategori. Kamera bergerak setinggi mata: ke lorong, ke rak produk, dan ke kasir. */

export type MarketFocus = null | { kind: "product"; id: string } | { kind: "aisle"; cat: string } | { kind: "cashier" };

const ORDER: IngredientCategory[] = ["Protein", "Sayur & buah", "Bumbu & rempah", "Bahan pokok", "Minuman", "Kemasan"];
const TONES: Record<IngredientCategory, string[]> = {
  Protein: ["#d98c7c", "#e8b9a0", "#f0e6cf", "#c96a5a"], "Sayur & buah": ["#5f9a4a", "#d24a2f", "#e2b33c", "#8bbf5a", "#f08a3a"], "Bumbu & rempah": ["#c46a3a", "#8f2f26", "#e0c493", "#6a3a22"],
  "Bahan pokok": ["#f2efe5", "#e4c58a", "#d9b070", "#c9a46a"], Minuman: ["#3b2a20", "#5e8a3c", "#f4f2ec", "#b8323e"], Kemasan: ["#e8e1d4", "#b5a789", "#d6cfc2"],
  Lainnya: ["#7a5c9e", "#d9a6b8", "#5f8fa6", "#e0c493", "#9a6a4a"],
};
/** Kategori custom (bukan bawaan) masuk ke rak "Lainnya". */
export const OTHER_AISLE = "Lainnya";
export const aisleOf = (cat: string) => (ORDER.includes(cat) ? cat : OTHER_AISLE);
export const DECK = 5.4; // tinggi lantai mezanin
const AISLE_Z0 = -15, AISLE_LEN = 11;

export interface MarketLayout {
  aisles: Record<string, CamPose>;
  levelOf: Record<string, number>;
  cats: { cat: IngredientCategory; x: number; y: number; items: Ingredient[] }[];
  products: Record<string, { x: number; y: number; z: number; cam: CamPose; level: number }>;
  cashier: CamPose;
  entrance: CamPose;
}

/** Posisi semua lorong & produk (koordinat dunia). Dipakai kamera, label, dan model. */
export function marketLayout(ingredients: Ingredient[]): MarketLayout {
  const mx = MARKET.x, mz = MARKET.z;
  const present = [...ORDER, OTHER_AISLE].filter((c) => ingredients.some((i) => aisleOf(i.category) === c));
  const half = Math.ceil(present.length / 2);
  const cats = present.map((cat, k) => {
    const level = k < half ? 0 : 1;
    const idx = level ? k - half : k;
    return { cat, x: -18 + idx * 9, y: level * DECK, items: ingredients.filter((i) => aisleOf(i.category) === cat) };
  });
  const aisles: Record<string, CamPose> = {}, levelOf: Record<string, number> = {};
  const products: MarketLayout["products"] = {};
  for (const c of cats) {
    const lv = c.y > 0 ? 1 : 0;
    levelOf[c.cat] = lv;
    aisles[c.cat] = [mx + c.x + 3.4, c.y + 1.75, mz + (lv ? -3.0 : -1.2), mx + c.x + 0.3, c.y + 1.1, mz - 11];
    c.items.forEach((it, i) => {
      const z = AISLE_Z0 + ((i + 0.5) * AISLE_LEN) / c.items.length;
      products[it.id] = { x: mx + c.x + 1.0, y: c.y + (i % 2 ? 1.3 : 2.15), z: mz + z, level: lv, cam: [mx + c.x + 4.3, c.y + 1.85, mz + z + 2.9, mx + c.x + 0.8, c.y + 1.1, mz + z - 0.3] };
    });
  }
  return { aisles, levelOf, cats, products, cashier: [mx - 1.6, 2.3, mz + 16.2, mx - 6, 1.0, mz + 10.5], entrance: [mx + 6, 2.1, mz + 15.8, mx + 3, 2.4, mz - 6] };
}

export const MarketInside = memo(function MarketInside({ ingredients, cart, onPick, night, xmas, quality }: { ingredients: Ingredient[]; cart: Record<string, number>; onPick: (i: Ingredient) => void; night: boolean; xmas: boolean; quality: "low" | "high" }) {
  const lay = useMemo(() => marketLayout(ingredients), [ingredients]);
  const inCart = Object.values(cart).reduce((a, b) => a + b, 0);
  const floor = useMemo(() => new THREE.MeshStandardMaterial({ map: ctex("mkfloor2", 256, 256, (g, r) => {
    g.fillStyle = "#2b2326"; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { const lit = (x + y) % 2 === 0; g.fillStyle = lit ? "#e9dfcf" : "#3a2c30"; g.fillRect(x * 128 + 1, y * 128 + 1, 126, 126);
      g.strokeStyle = lit ? "rgba(150,130,110,.25)" : "rgba(255,255,255,.06)"; g.lineWidth = 1; for (let v = 0; v < 5; v++) { g.beginPath(); g.moveTo(x * 128 + r() * 128, y * 128); g.bezierCurveTo(x * 128 + r() * 128, y * 128 + 40, x * 128 + r() * 128, y * 128 + 90, x * 128 + r() * 128, y * 128 + 128); g.stroke(); } }
    g.strokeStyle = "rgba(196,150,80,.7)"; g.lineWidth = 2; g.strokeRect(0, 0, 256, 256);
  }), roughness: 0.12, metalness: 0.05 }), []);
  const wall = useMemo(() => new THREE.MeshStandardMaterial({ color: "#e6d6c2", roughness: 0.9 }), []);
  const hi = quality === "high";
  return (
    <group position={[MARKET.x, 0, MARKET.z]}>
      {/* lantai, dinding, plafon */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={floor}><planeGeometry args={[56, 36]} onUpdate={(g) => { const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 11, uv.getY(i) * 7); uv.needsUpdate = true; }} /></mesh>
      <mesh position={[0, 5.5, -18]} material={wall}><boxGeometry args={[56, 11, 0.3]} /></mesh>
      <mesh position={[-28, 5.5, 0]} material={wall}><boxGeometry args={[0.3, 11, 36]} /></mesh>
      <mesh position={[28, 5.5, 0]} material={wall}><boxGeometry args={[0.3, 11, 36]} /></mesh>
      <mesh position={[0, 11, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[56, 36]} /><meshStandardMaterial color="#3a2027" roughness={0.8} side={THREE.DoubleSide} /></mesh>
      {/* panel kayu bawah dinding */}
      {[[-27.8, 0, 0, 0.1, 36], [27.8, 0, 0, 0.1, 36], [0, 0, -17.8, 56, 0.1]].map(([x, , z, w, d], i) => <mesh key={i} geometry={uvBox(w, 2.2, d, 1.0)} material={LM.walnut} position={[x, 1.1, z]} />)}
      {/* depan: kaca & pintu */}
      <mesh position={[0, 5.5, 18]} material={LM.window}><planeGeometry args={[56, 11]} /></mesh>
      {Array.from({ length: 15 }).map((_, i) => <X key={i} p={[-28 + i * 4, 0, 18]} s={[0.14, 11, 0.14]} m={LM.blackEnamel} cast={false} />)}
      <X p={[0, 3.2, 18]} s={[56, 0.14, 0.16]} m={LM.blackEnamel} cast={false} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 16.5]} material={LM.blackEnamel}><planeGeometry args={[5, 2.4]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 30]}><planeGeometry args={[120, 24]} /><meshStandardMaterial color={xmas ? "#eef1f4" : night ? "#2a2630" : "#bdb4a8"} /></mesh>

      {/* mezanin */}
      <Deck />
      <Escalator x={21} />
      <Escalator x={24.2} down />
      <Signs cats={lay.cats} />
      {/* lampu gantung bulat di atrium */}
      {[-16, -6, 6, 16].map((x) => [3, 10].map((z) => <Globe key={x + ":" + z} p={[x, 7.6, z]} night={night} light={hi && z === 3 && Math.abs(x) === 6} />))}
      {/* panel lampu plafon di bawah mezanin */}
      {[-18, -9, 0, 9].map((x) => <X key={x} p={[x + 4.5, DECK - 0.14, -9]} s={[0.5, 0.04, 12]} m={glowPanel()} cast={false} />)}
      {[-18, -9, 0, 9].map((x) => <X key={"u" + x} p={[x + 4.5, 10.9, -9]} s={[0.5, 0.04, 12]} m={glowPanel()} cast={false} />)}
      {hi && <pointLight position={[0, 4.6, -9]} intensity={6} distance={22} decay={1.5} color="#fff4e0" />}
      {hi && <pointLight position={[0, DECK + 4.6, -9]} intensity={6} distance={22} decay={1.5} color="#fff4e0" />}

      {lay.cats.map((c) => <Aisle key={c.cat} cat={c.cat} x={c.x} y={c.y} items={c.items} cart={cart} onPick={onPick} />)}
      <Checkout items={inCart} xmas={xmas} />
      <FlowerStall p={[12, 0, 13]} />
      <PromoTable p={[-12, 0, 6]} tone={["#c8223e", "#e2b33c", "#5f9a4a", "#f08a3a"]} label="Segar dari kebun" />
      <PromoTable p={[-3, 0, 6.2]} tone={["#f2efe5", "#d9b070", "#7a5c9e", "#b8323e"]} label="Bumbu nusantara" />
      <BakeryStand p={[17.5, 0, 14.6]} r={Math.PI} />
      {[[-26.6, 16.6], [26.6, 16.6], [-26.6, -0.6], [-26.6, 7]].map(([x, z], i) => <Palm key={i} p={[x, 0, z]} />)}
      <Topiary p={[-4, 0, 16.6]} s={1.1} />
      <Topiary p={[4, 0, 16.6]} s={1.1} />
      {xmas && <group position={[-20, 0, 12]}><XmasBig /></group>}
      <Shoppers xmas={xmas} n={hi ? 4 : 2} />
    </group>
  );
});

let _gp: THREE.MeshBasicMaterial | null = null;
const glowPanel = () => (_gp ??= new THREE.MeshBasicMaterial({ color: "#fff6e4", toneMapped: false }));

function Deck() {
  const slab = useMemo(() => new THREE.MeshStandardMaterial({ color: "#efe7db", roughness: 0.5 }), []);
  return (
    <group>
      <mesh position={[0, DECK - 0.15, -10]} material={slab} receiveShadow castShadow><boxGeometry args={[56, 0.3, 16]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, DECK + 0.005, -10]}><planeGeometry args={[56, 16]} /><meshStandardMaterial color="#f3ede3" roughness={0.15} /></mesh>
      <X p={[0, DECK - 0.3, -2.02]} s={[56, 0.3, 0.06]} m={LM.gold} cast={false} />
      {/* pagar kaca berlis emas, celah untuk eskalator */}
      {[[-14.4, 27.2], [12.6, 3.8], [26.7, 2.6]].map(([cx, w]) => <group key={cx}>
        <mesh position={[cx, DECK + 0.55, -2.05]} material={LM.glass}><planeGeometry args={[w, 1.1]} /></mesh>
        <X p={[cx, DECK + 1.08, -2.05]} s={[w, 0.06, 0.1]} m={LM.gold} cast={false} />
      </group>)}
      {/* tiang dengan kepala emas */}
      {[-21, -7, 7].map((x) => <group key={x}><Cy p={[x, 0, -2.4]} r={0.32} h={DECK - 0.3} m={LM.marbleW} /><Cy p={[x, DECK - 0.6, -2.4]} r={0.42} h={0.3} m={LM.gold} r2={0.32} /></group>)}
    </group>
  );
}
function Escalator({ x, down }: { x: number; down?: boolean }) {
  const len = 10, z0 = 8, z1 = -2;
  const ang = Math.atan2(DECK, len);
  const hyp = Math.hypot(DECK, len);
  const steps = useMemo(() => new THREE.MeshStandardMaterial({ map: ctex("esc", 64, 64, (g) => { g.fillStyle = "#3a3a3e"; g.fillRect(0, 0, 64, 64); g.fillStyle = "#9a9ca2"; for (let i = 0; i < 8; i++) g.fillRect(0, i * 8, 64, 2); g.fillStyle = "#e0c060"; g.fillRect(0, 0, 64, 3); }), metalness: 0.6, roughness: 0.4 }), []);
  useFrame((_, dt) => { if (steps.map) steps.map.offset.y += (down ? -1 : 1) * dt * 0.25; });
  return (
    <group position={[x, 0, (z0 + z1) / 2]}>
      <group position={[0, DECK / 2, 0]} rotation={[-(ang), 0, 0]}>
        <mesh material={steps} position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1.1, hyp, 1, 1]} onUpdate={(g) => { const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), uv.getY(i) * 22); uv.needsUpdate = true; }} /></mesh>
        <mesh position={[0, -0.35, 0]} material={LM.steel}><boxGeometry args={[1.5, 0.6, hyp]} /></mesh>
        {[-0.7, 0.7].map((s) => <group key={s}>
          <mesh position={[s, 0.5, 0]} material={LM.glass}><boxGeometry args={[0.04, 0.9, hyp]} /></mesh>
          <mesh position={[s, 0.98, 0]} material={LM.blackEnamel}><boxGeometry args={[0.1, 0.07, hyp + 0.4]} /></mesh>
        </group>)}
      </group>
    </group>
  );
}
function Globe({ p, night, light }: { p: [number, number, number]; night: boolean; light?: boolean }) {
  return (
    <group position={p}>
      <mesh geometry={GEO.cyl8} material={LM.blackEnamel} position={[0, 1.7, 0]} scale={[0.015, 3.4, 0.015]} />
      <mesh geometry={GEO.torus} material={LM.gold} rotation={[Math.PI / 2, 0, 0]} scale={[0.75, 0.75, 0.75]} />
      <S p={[0, 0, 0]} r={0.42} m={globeMat()} />
      <Glow p={[0, 0, 0]} s={night ? 3.2 : 2.4} o={0.45} />
      {light && <pointLight intensity={8} distance={18} decay={1.5} color="#fff0d6" />}
    </group>
  );
}
let _gl: THREE.MeshBasicMaterial | null = null;
const globeMat = () => (_gl ??= new THREE.MeshBasicMaterial({ color: "#fff4dc", toneMapped: false }));

function Signs({ cats }: { cats: MarketLayout["cats"] }) {
  return <>{cats.map((c) => <AisleSign key={c.cat} cat={c.cat} x={c.x} y={c.y + (c.y ? 3.6 : 3.7)} />)}</>;
}
function AisleSign({ cat, x, y }: { cat: string; x: number; y: number }) {
  const tex = useCanvasTex(512, 128, (g) => {
    g.fillStyle = "#1d1418"; g.fillRect(0, 0, 512, 128);
    g.strokeStyle = "#d4a857"; g.lineWidth = 4; g.strokeRect(8, 8, 496, 112);
    g.fillStyle = "#f6e7bf"; g.font = `italic 600 52px ${SERIF}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(cat, 256, 66);
  }, [cat]);
  return (
    <group position={[x, y, -9.5]} rotation={[0, Math.PI / 2, 0]}>
      <mesh><planeGeometry args={[3.6, 0.9]} /><meshBasicMaterial map={tex} toneMapped={false} side={THREE.DoubleSide} /></mesh>
      {[-1.4, 1.4].map((dx) => <mesh key={dx} geometry={GEO.cyl8} material={LM.gold} position={[dx, 0.9, 0]} scale={[0.01, 0.9, 0.01]} />)}
    </group>
  );
}

/** Lorong: rak walnut dua sisi (atau lemari pendingin untuk protein, peti kayu untuk sayur & buah). */
function Aisle({ cat, x, y, items, cart, onPick }: { cat: IngredientCategory; x: number; y: number; items: Ingredient[]; cart: Record<string, number>; onPick: (i: Ingredient) => void }) {
  const tones = TONES[cat] || TONES[OTHER_AISLE];
  const kind = cat === "Protein" ? "chiller" : cat === "Sayur & buah" ? "crate" : "shelf";
  const inst = useRef<THREE.InstancedMesh>(null);
  const slots = useMemo(() => {
    const out: { x: number; y: number; z: number; s: [number, number, number]; c: string }[] = [];
    items.forEach((it, i) => {
      const zc = AISLE_Z0 + ((i + 0.5) * AISLE_LEN) / items.length;
      const span = AISLE_LEN / items.length - 0.3;
      const tone = tones[i % tones.length];
      const per = Math.max(2, Math.floor(span / 0.32));
      for (const side of [-1, 1]) {
        const levels = kind === "shelf" ? [0.5, 1.05, 1.6, 2.15] : kind === "crate" ? [0.62, 1.1] : [0.72];
        levels.forEach((ly, li) => {
          for (let k = 0; k < per; k++) {
            if ((k + li + i) % 7 === 6) continue;
            const z = zc - span / 2 + (k + 0.5) * (span / per);
            const big = kind === "crate" ? 0.13 : kind === "chiller" ? 0.12 : 0.13;
            out.push({ x: side * (kind === "shelf" ? 0.55 : 0.5), y: ly, z, s: kind === "shelf" ? [0.22, 0.3 + ((k + li) % 3) * 0.05, 0.2] : [big, big * (kind === "chiller" ? 0.5 : 1), big], c: (k + li) % 4 === 3 ? tones[(i + 1) % tones.length] : tone });
          }
        });
      }
    });
    return out;
  }, [items, kind, tones]);
  useLayoutEffect(() => {
    const m = inst.current; if (!m) return;
    const o = new THREE.Object3D(); const col = new THREE.Color();
    slots.forEach((s, i) => { o.position.set(s.x, s.y + s.s[1] / 2, s.z); o.scale.set(...s.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, col.set(s.c)); });
    m.count = slots.length; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [slots]);
  const geo = kind === "shelf" ? GEO.box : GEO.sph;
  return (
    <group position={[x, y, 0]}>
      {kind === "shelf" && <>
        <X p={[0, 0, AISLE_Z0 + AISLE_LEN / 2]} s={[0.3, 2.5, AISLE_LEN + 0.4]} m={LM.walnutDark} />
        {[0.48, 1.03, 1.58, 2.13].map((ly) => [-1, 1].map((sd) => <X key={ly + ":" + sd} p={[sd * 0.5, ly - 0.03, AISLE_Z0 + AISLE_LEN / 2]} s={[0.62, 0.035, AISLE_LEN + 0.3]} m={LM.walnut} cast={false} />))}
        {[-1, 1].map((sd) => <X key={sd} p={[sd * 0.5, 0, AISLE_Z0 + AISLE_LEN / 2]} s={[0.66, 0.4, AISLE_LEN + 0.4]} m={LM.walnutDark} />)}
        <X p={[0, 2.5, AISLE_Z0 + AISLE_LEN / 2]} s={[1.4, 0.06, AISLE_LEN + 0.5]} m={LM.gold} cast={false} />
      </>}
      {kind === "crate" && <>
        {[-1, 1].map((sd) => <group key={sd}>
          <X p={[sd * 0.5, 0, AISLE_Z0 + AISLE_LEN / 2]} s={[0.8, 0.55, AISLE_LEN]} m={LM.walnut} />
          <X p={[sd * 0.32, 0.55, AISLE_Z0 + AISLE_LEN / 2]} s={[0.5, 0.45, AISLE_LEN]} m={LM.walnutDark} />
        </group>)}
        <X p={[0, 0, AISLE_Z0 + AISLE_LEN / 2]} s={[0.2, 1.6, AISLE_LEN]} m={LM.walnutDark} />
      </>}
      {kind === "chiller" && <>
        {[-1, 1].map((sd) => <group key={sd}>
          <X p={[sd * 0.45, 0, AISLE_Z0 + AISLE_LEN / 2]} s={[0.9, 0.7, AISLE_LEN]} m={LM.blackEnamel} />
          <X p={[sd * 0.45, 0.7, AISLE_Z0 + AISLE_LEN / 2]} s={[0.86, 0.02, AISLE_LEN - 0.1]} m={chillMat()} cast={false} />
          <mesh position={[sd * 0.86, 0.95, AISLE_Z0 + AISLE_LEN / 2]} rotation={[0, 0, sd * 0.35]} material={LM.glass}><boxGeometry args={[0.02, 0.5, AISLE_LEN]} /></mesh>
        </group>)}
        <X p={[0, 0, AISLE_Z0 + AISLE_LEN / 2]} s={[0.12, 1.5, AISLE_LEN]} m={LM.steel} />
      </>}
      <instancedMesh ref={inst} args={[geo, undefined, Math.max(1, slots.length)]} castShadow receiveShadow><meshStandardMaterial roughness={0.55} /></instancedMesh>
      {/* area klik per produk */}
      {items.map((it, i) => {
        const zc = AISLE_Z0 + ((i + 0.5) * AISLE_LEN) / items.length;
        return (
          <mesh key={it.id} position={[0, 1.3, zc]} visible={false} onClick={(e) => { e.stopPropagation(); onPick(it); }}
            onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = "pointer"; }} onPointerOut={() => (document.body.style.cursor = "")}>
            <boxGeometry args={[1.6, 2.6, AISLE_LEN / items.length - 0.1]} />
          </mesh>
        );
      })}
      {/* tanda harga kuningan di tiap produk */}
      {items.map((it, i) => <X key={"p" + it.id} p={[0.86, 0.42, AISLE_Z0 + ((i + 0.5) * AISLE_LEN) / items.length]} s={[0.02, 0.1, 0.3]} m={cart[it.id] ? LM.gold : LM.brass} cast={false} />)}
    </group>
  );
}
let _ch: THREE.MeshBasicMaterial | null = null;
const chillMat = () => (_ch ??= new THREE.MeshBasicMaterial({ color: "#dff4ff", toneMapped: false }));

/** Kasir: tiga meja walnut-marmer berban berjalan; barang di keranjang tampil di atas ban. */
function Checkout({ items, xmas }: { items: number; xmas: boolean }) {
  const screen = useCanvasTex(256, 128, (g) => { g.fillStyle = "#1d1418"; g.fillRect(0, 0, 256, 128); g.fillStyle = "#f6e7bf"; g.font = `600 22px ${SANS}`; g.fillText("KASIR", 18, 38); g.font = `500 18px ${SANS}`; g.fillStyle = "#d4a857"; g.fillText(`${items} kemasan`, 18, 78); }, [items]);
  return (
    <group>
      {[-14, -6, 2].map((x, k) => (
        <group key={x} position={[x, 0, 11]}>
          <X p={[0, 0, 0]} s={[1.1, 0.9, 3.4]} m={LM.walnutDark} />
          <X p={[0, 0.9, 0]} s={[1.16, 0.05, 3.5]} m={LM.marbleN} />
          <X p={[-0.1, 0.93, 0.2]} s={[0.7, 0.02, 2.6]} m={LM.blackEnamel} cast={false} />
          <group position={[0.35, 0.95, -1.2]}><X p={[0, 0, 0]} s={[0.05, 0.3, 0.05]} m={LM.chrome} /><X p={[0, 0.3, 0]} s={[0.42, 0.28, 0.04]} m={LM.blackEnamel} />{k === 1 && <mesh position={[0, 0.44, 0.025]}><planeGeometry args={[0.38, 0.24]} /><meshBasicMaterial map={screen} toneMapped={false} /></mesh>}</group>
          {/* tiang nomor jalur: berdiri dari ujung meja, tidak melayang */}
          <X p={[0.42, 0.95, -1.55]} s={[0.05, 1.55, 0.05]} m={LM.gold} cast={false} />
          <LaneSign n={k + 1} p={[0.42, 2.72, -1.55]} />
          {k === 1 && Array.from({ length: Math.min(items, 9) }).map((_, i) => <X key={i} p={[-0.1 + ((i % 2) - 0.5) * 0.28, 0.95, 1.2 - Math.floor(i / 2) * 0.42]} s={[0.24, 0.18 + (i % 3) * 0.05, 0.28]} m={[LM.walnut, LM.linen, LM.marbleW][i % 3]} />)}
        </group>
      ))}
      <Chibi look={lookFor("cashier", 9, xmas)} p={[-5.15, 0, 10.6]} r={-Math.PI / 2} auto="idle" />
      <Chibi look={lookFor("cashier", 13, xmas)} p={[-13.15, 0, 10.6]} r={-Math.PI / 2} auto="idle" />
    </group>
  );
}

function LaneSign({ n, p }: { n: number; p: [number, number, number] }) {
  const tex = useCanvasTex(128, 128, (g) => {
    g.fillStyle = "#1d1418"; g.beginPath(); g.arc(64, 64, 62, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#d4a857"; g.lineWidth = 6; g.beginPath(); g.arc(64, 64, 54, 0, Math.PI * 2); g.stroke();
    g.fillStyle = "#f6e7bf"; g.font = `italic 600 64px ${SERIF}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(n), 64, 70);
  }, [n]);
  return (
    <group position={p}>
      <mesh rotation={[0, Math.PI / 2, 0]}><circleGeometry args={[0.24, 28]} /><meshBasicMaterial map={tex} toneMapped={false} side={THREE.DoubleSide} /></mesh>
      <mesh rotation={[0, Math.PI / 2, 0]} position={[0, 0, 0]}><torusGeometry args={[0.245, 0.02, 8, 28]} /><meshStandardMaterial color="#c09248" metalness={0.8} roughness={0.3} /></mesh>
    </group>
  );
}

/** Meja promosi bundar di area atrium: tumpukan produk + papan harga. */
function PromoTable({ p, tone, label }: { p: [number, number, number]; tone: string[]; label: string }) {
  const tex = useCanvasTex(256, 96, (g) => {
    g.fillStyle = "#fbf1e2"; g.fillRect(0, 0, 256, 96); g.strokeStyle = "#c09248"; g.lineWidth = 4; g.strokeRect(4, 4, 248, 88);
    g.fillStyle = "#7a1f3a"; g.font = `italic 600 30px ${SERIF}`; g.textAlign = "center"; g.fillText(label, 128, 44);
    g.fillStyle = "#6b5a4a"; g.font = `600 18px ${SANS}`; g.fillText("PILIHAN MINGGU INI", 128, 76);
  }, [label]);
  return (
    <group position={p}>
      <Cy p={[0, 0, 0]} r={1.05} h={0.75} m={LM.walnutDark} />
      <Cy p={[0, 0.75, 0]} r={1.12} h={0.05} m={LM.marbleW} />
      {Array.from({ length: 14 }).map((_, i) => { const a = i * 0.9, rr = i < 8 ? 0.75 : 0.38; return <X key={i} p={[Math.cos(a) * rr, 0.8 + (i < 8 ? 0 : 0.22), Math.sin(a) * rr]} s={[0.22, 0.22, 0.22]} m={flowerMat(tone[i % tone.length])} />; })}
      <X p={[0, 0.8, 0]} s={[0.04, 1.0, 0.04]} m={LM.gold} cast={false} />
      <mesh position={[0, 2.0, 0]}><planeGeometry args={[0.9, 0.34]} /><meshBasicMaterial map={tex} toneMapped={false} side={THREE.DoubleSide} /></mesh>
    </group>
  );
}

/** Rak roti dengan kanopi bergaris dan keranjang rotan. */
function BakeryStand({ p, r = 0 }: { p: [number, number, number]; r?: number }) {
  const awn = useMemo(() => new THREE.MeshStandardMaterial({ map: ctex("awn-mk", 128, 32, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#fbf1e2" : "#7a1f3a"; g.fillRect(i * 16, 0, 16, 32); } }), roughness: 0.8, side: THREE.DoubleSide }), []);
  return (
    <group position={p} rotation={[0, r, 0]}>
      <X p={[0, 0, 0]} s={[2.6, 0.9, 1.0]} m={LM.walnut} />
      {[0, 1].map((t) => <X key={t} p={[0, 0.9 + t * 0.45, -0.15 - t * 0.15]} s={[2.5, 0.04, 0.55]} m={LM.walnutDark} />)}
      {Array.from({ length: 10 }).map((_, i) => <S key={i} p={[-1.05 + (i % 5) * 0.52, i < 5 ? 1.0 : 1.45, i < 5 ? -0.1 : -0.3]} r={0.14} m={flowerMat(i % 3 ? "#d9a45a" : "#b9783a")} />)}
      {[-1.25, 1.25].map((x) => <X key={x} p={[x, 0.9, -0.45]} s={[0.05, 1.5, 0.05]} m={LM.gold} cast={false} />)}
      <mesh position={[0, 2.45, -0.15]} rotation={[-0.45, 0, 0]} material={awn}><planeGeometry args={[2.7, 0.75]} /></mesh>
    </group>
  );
}

/** Pot palem tinggi untuk sudut-sudut. */
function Palm({ p }: { p: [number, number, number] }) {
  const leaf = flowerMat("#3f7a4a");
  return (
    <group position={p}>
      <Cy p={[0, 0, 0]} r={0.36} h={0.7} m={LM.brass} r2={0.42} />
      <Cy p={[0, 0.7, 0]} r={0.06} h={1.5} m={LM.walnut} />
      {Array.from({ length: 7 }).map((_, i) => <group key={i} position={[0, 2.15, 0]} rotation={[0, (i / 7) * Math.PI * 2, 0]}><mesh material={leaf} position={[0.45, -0.05, 0]} rotation={[0, 0, -0.5]} scale={[0.9, 0.05, 0.22]}><sphereGeometry args={[0.5, 10, 6]} /></mesh></group>)}
    </group>
  );
}

function FlowerStall({ p }: { p: [number, number, number] }) {
  const cols = ["#c8223e", "#f2b6c6", "#f6e7bf", "#e86a8a", "#ffffff"];
  return (
    <group position={p}>
      <X p={[0, 0, 0]} s={[2.4, 0.8, 1.0]} m={LM.walnut} />
      {Array.from({ length: 6 }).map((_, i) => <group key={i} position={[-0.95 + i * 0.38, 0.8, 0]}>
        <Cy p={[0, 0, 0]} r={0.14} h={0.3} m={LM.brass} />
        {Array.from({ length: 5 }).map((__, k) => <S key={k} p={[Math.cos(k * 1.3) * 0.09, 0.42 + (k % 2) * 0.06, Math.sin(k * 1.3) * 0.09]} r={0.06} m={flowerMat(cols[(i + k) % cols.length])} />)}
      </group>)}
    </group>
  );
}
const _fm = new Map<string, THREE.MeshStandardMaterial>();
const flowerMat = (c: string) => { let m = _fm.get(c); if (!m) { m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }); _fm.set(c, m); } return m; };

function XmasBig() {
  const g = useMemo(() => new THREE.MeshStandardMaterial({ color: "#1f4a32", roughness: 0.85 }), []);
  return (
    <group>
      {[[0.4, 2, 1.8], [1.9, 1.7, 1.4], [3.2, 1.4, 1.0], [4.3, 1.1, 0.6]].map(([y, h, r], i) => <mesh key={i} material={g} position={[0, y + h / 2, 0]}><coneGeometry args={[r, h, 14]} /></mesh>)}
      {Array.from({ length: 26 }).map((_, i) => { const a = i * 2.3, y = 0.8 + (i % 13) * 0.33, rr = 1.6 - (y - 0.6) * 0.33; return <S key={i} p={[Math.cos(a) * rr, y, Math.sin(a) * rr]} r={0.09} m={i % 2 ? LM.gold : flowerMat("#c8223e")} />; })}
      <mesh position={[0, 5.6, 0]} material={LM.gold}><octahedronGeometry args={[0.3, 0]} /></mesh>
    </group>
  );
}

/** Pengunjung lain berjalan di lantai dasar. */
function Shoppers({ xmas, n }: { xmas: boolean; n: number }) {
  const routes: [number, number][][] = [[[-22, 4], [10, 4]], [[-4, -1], [-4, 9]], [[14, 2], [14, 9]], [[-10, 6], [6, 6]]];
  return <>{routes.slice(0, n).map((r, i) => <Stroll key={i} a={r[0]} b={r[1]} look={lookFor(i % 2 ? "dress" : "casual", 30 + i * 7, xmas)} speed={0.9 + i * 0.12} />)}</>;
}
export function Stroll({ a, b, look, speed = 1 }: { a: [number, number]; b: [number, number]; look: ReturnType<typeof lookFor>; speed?: number }) {
  const ref = useRef<ChibiHandle>(null);
  const t = useRef(Math.random());
  const dir = useRef(1);
  useFrame((_, dt) => {
    const g = ref.current?.group; if (!g) return;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    t.current += (dir.current * Math.min(dt, 0.05) * speed) / len;
    if (t.current > 1) { t.current = 1; dir.current = -1; } if (t.current < 0) { t.current = 0; dir.current = 1; }
    g.position.set(a[0] + (b[0] - a[0]) * t.current, 0, a[1] + (b[1] - a[1]) * t.current);
    const yaw = Math.atan2((b[0] - a[0]) * dir.current, (b[1] - a[1]) * dir.current);
    let dy = yaw - g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); g.rotation.y += dy * 0.15;
    ref.current!.setPose(1, t.current * len * 6);
  });
  return <Chibi ref={ref} look={look} p={[a[0], 0, a[1]]} auto="none" />;
}
