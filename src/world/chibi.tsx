import { forwardRef, useImperativeHandle, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

/* Karakter chibi buatan sendiri (bukan tiruan karakter mana pun): kepala besar, mata berkilau, pipi merona.
   Satu komponen untuk pemain, staf, tamu, dan pejalan kaki; gerak jalan/duduk/idle diatur lewat ref
   tanpa render ulang React supaya ringan. */

export type Outfit = "maid" | "chef" | "waiter" | "cashier" | "owner" | "casual" | "dress" | "suit" | "girl";
export interface Look {
  outfit: Outfit;
  skin?: string;
  hair?: string;
  hairStyle?: "long" | "bob" | "short" | "bun" | "twin";
  top?: string; // warna utama pakaian
  bottom?: string;
  accent?: string;
  eyes?: string;
  hat?: "none" | "santa" | "toque" | "band" | "beret";
  /** wajah feminin: bulu mata lentik & poni lebih panjang */
  fem?: boolean;
}

const SKIN = ["#f8d9c4", "#efc3a2", "#d9a27c", "#b97f5a", "#f3cfb3"];
const HAIR = ["#4a2a1c", "#2b1d17", "#7a4a2a", "#1d1a1a", "#9a5b34", "#c9874a"];

const geo = {
  head: new THREE.SphereGeometry(1, 28, 20),
  ball: new THREE.SphereGeometry(1, 16, 12),
  cap: new THREE.CapsuleGeometry(1, 1, 6, 12),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 20),
  cone: new THREE.CylinderGeometry(0.55, 1, 1, 24, 1, true),
  strand: new THREE.ConeGeometry(1, 1, 10),
  torus: new THREE.TorusGeometry(1, 0.22, 8, 28),
  half: new THREE.SphereGeometry(1, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.62),
};
const mats = new Map<string, THREE.MeshStandardMaterial>();
function m(c: string, rough = 0.6, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  const k = c + rough + JSON.stringify(extra);
  let x = mats.get(k);
  if (!x) { x = new THREE.MeshStandardMaterial({ color: c, roughness: rough, ...extra }); mats.set(k, x); }
  return x;
}
const eyeMat = new THREE.MeshBasicMaterial({ color: "#2a1418" });
const shineMat = new THREE.MeshBasicMaterial({ color: "#ffffff" });
const blushMat = new THREE.MeshBasicMaterial({ color: "#ff9fb0", transparent: true, opacity: 0.55, depthWrite: false });

export function lookFor(kind: Outfit, seed = 0, xmas = false): Look {
  const r = (n: number) => Math.abs(Math.sin(seed * 12.9898 + n * 78.233)) % 1;
  const skin = SKIN[Math.floor(r(1) * SKIN.length)];
  const hair = HAIR[Math.floor(r(2) * HAIR.length)];
  const hat = xmas && r(7) > 0.45 ? "santa" : "none";
  switch (kind) {
    case "girl": return { outfit: "girl", fem: true, skin: "#fbe0cf", hair: "#c9874a", hairStyle: "twin", top: "#f4b6c8", bottom: "#fff6f8", accent: "#e2557a", eyes: "#6a3fa0", hat: xmas ? "santa" : "beret" };
    case "maid": return { outfit: "maid", skin: "#f9dccb", hair: "#5a2f22", hairStyle: "twin", top: "#22161c", bottom: "#22161c", accent: "#b3263f", eyes: "#7a1f3a", hat: xmas ? "santa" : "band" };
    case "chef": return { outfit: "chef", fem: true, skin, hair, hairStyle: seed % 2 ? "long" : "twin", top: "#fbfaf6", bottom: "#2a2a30", accent: "#b3263f", eyes: "#5a3a8a", hat: "toque" };
    case "waiter": return { outfit: "waiter", fem: true, skin, hair, hairStyle: seed % 2 ? "bun" : "twin", eyes: "#7a3a2a", top: "#fbfaf6", bottom: "#1d1418", accent: "#7a1f3a", hat };
    case "cashier": return { outfit: "cashier", fem: true, skin, hair: "#3a2418", hairStyle: "bob", top: "#7a1f3a", bottom: "#2a1219", accent: "#d9b46c", eyes: "#7a3a2a", hat };
    case "owner": return { outfit: "owner", fem: true, skin, hair: "#2b1d17", hairStyle: "long", eyes: "#7a1f3a", top: "#2a1219", bottom: "#2a1219", accent: "#d9b46c", hat };
    case "suit": return { outfit: "suit", skin, hair, hairStyle: "short", top: ["#2f3b5c", "#3a3a3a", "#5a3a2a"][Math.floor(r(4) * 3)], bottom: "#22232a", accent: "#d9b46c", hat };
    case "dress": return { outfit: "dress", fem: true, skin, hair, hairStyle: (["long", "bob", "twin", "bun"] as const)[Math.floor(r(5) * 4)], top: ["#e86a8a", "#f2b45a", "#6aa8e0", "#9a7ad8", "#5cbf9a", "#f08a5a"][Math.floor(r(4) * 6)], bottom: "#fff", accent: "#fff", hat };
    default: return { outfit: "casual", skin, hair, hairStyle: (["short", "bob", "long", "bun"] as const)[Math.floor(r(5) * 4)], top: ["#e86a8a", "#f2b45a", "#6aa8e0", "#9a7ad8", "#5cbf9a", "#f08a5a", "#e0e0e0"][Math.floor(r(4) * 7)], bottom: ["#3a4a6a", "#2a2a2a", "#7a5a3a", "#5a6a8a"][Math.floor(r(6) * 4)], accent: "#fff", hat };
  }
}

export interface ChibiHandle { group: THREE.Group | null; setPose: (walk: number, phase: number) => void }

type V3 = [number, number, number];
/** Mesh kecil berbentuk bola/kapsul dengan transform langsung. */
const P = ({ g, mt, p, s, r }: { g: THREE.BufferGeometry; mt: THREE.Material; p: V3; s: V3 | number; r?: V3 }) => (
  <mesh geometry={g} material={mt} position={p} scale={s as any} rotation={r} castShadow />
);

/**
 * Chibi: tinggi ±1,45 m. `walk` 0..1 mengatur ayunan tangan/kaki; `sit` membuat pose duduk.
 * Bila `auto`, karakter bergerak sendiri (idle bernapas / berjalan di tempat).
 */
export const Chibi = forwardRef<ChibiHandle, { look: Look; p?: V3; r?: number; s?: number; sit?: boolean; auto?: "idle" | "walk" | "wave" | "cook" | "eat" | "none"; wave?: boolean }>(
  function Chibi({ look, p = [0, 0, 0], r = 0, s = 1, sit, auto = "idle" }, ref) {
    const root = useRef<THREE.Group>(null);
    const body = useRef<THREE.Group>(null);
    const head = useRef<THREE.Group>(null);
    const la = useRef<THREE.Group>(null), ra = useRef<THREE.Group>(null), ll = useRef<THREE.Group>(null), rl = useRef<THREE.Group>(null);
    const pose = useRef({ walk: 0, phase: 0 });
    const seed = useMemo(() => Math.random() * 10, []);
    useImperativeHandle(ref, () => ({ group: root.current, setPose: (walk, phase) => { pose.current.walk = walk; pose.current.phase = phase; } }), []);
    useFrame(({ clock }) => {
      const t = clock.elapsedTime + seed;
      let walk = pose.current.walk, ph = pose.current.phase;
      if (auto === "walk") { walk = 1; ph = t * 7; }
      const sw = Math.sin(ph) * 0.75 * walk;
      if (la.current) la.current.rotation.x = sit ? -0.5 : auto === "wave" ? 0 : sw;
      if (ra.current) { ra.current.rotation.x = auto === "eat" ? -1.25 - Math.max(0, Math.sin(t * 1.6)) * 0.95 : sit ? -0.5 : auto === "cook" ? -1.0 + Math.sin(t * 6) * 0.25 : -sw; ra.current.rotation.z = auto === "wave" ? 2.5 + Math.sin(t * 6) * 0.35 : 0; }
      if (ll.current) ll.current.rotation.x = sit ? -1.45 : -sw;
      if (rl.current) rl.current.rotation.x = sit ? -1.45 : sw;
      if (body.current) body.current.position.y = sit ? -0.28 : walk ? Math.abs(Math.sin(ph)) * 0.05 : Math.sin(t * 2) * 0.008;
      if (head.current && auto === "eat") { head.current.rotation.x = Math.max(0, Math.sin(t * 1.6)) * 0.12; head.current.rotation.y = 0; head.current.rotation.z = 0; }
      else if (head.current) { head.current.rotation.z = walk ? Math.sin(ph) * 0.05 : Math.sin(t * 0.9) * 0.04; head.current.rotation.y = walk ? 0 : Math.sin(t * 0.37) * 0.25; }
    });
    const L = look;
    const skin = m(L.skin || SKIN[0], 0.55);
    const hair = m(L.hair || HAIR[0], 0.45);
    const top = m(L.top || "#fff", L.outfit === "maid" || L.outfit === "owner" || L.outfit === "suit" ? 0.5 : 0.7);
    const bottom = m(L.bottom || "#333", 0.6);
    const accent = m(L.accent || "#b3263f", 0.45);
    const white = m("#fbfaf6", 0.7);
    const shoe = m("#1d1418", 0.35);
    const iris = m(L.eyes || "#3a2418", 0.25);
    const skirt = L.outfit === "maid" || L.outfit === "dress" || L.outfit === "girl" || L.outfit === "cashier";
    const hs = L.hairStyle || "short";
    return (
      <group ref={root} position={p} rotation={[0, r, 0]} scale={s}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}><circleGeometry args={[0.32, 20]} /><meshBasicMaterial color="#000" transparent opacity={0.22} depthWrite={false} /></mesh>
        <group ref={body}>
          {/* kaki */}
          {[[-0.085, ll], [0.085, rl]].map(([x, rf], i) => (
            <group key={i} ref={rf as any} position={[x as number, 0.42, 0]}>
              <P g={geo.cap} mt={L.outfit === "maid" ? white : bottom} p={[0, -0.18, 0]} s={[0.062, 0.14, 0.062]} />
              <P g={geo.ball} mt={shoe} p={[0, -0.38, 0.035]} s={[0.075, 0.055, 0.105]} />
            </group>
          ))}
          {/* badan */}
          <P g={geo.cyl} mt={top} p={[0, 0.62, 0]} s={[0.15, 0.3, 0.12]} />
          {skirt ? (
            <>
              <mesh geometry={geo.cone} material={L.outfit === "maid" ? top : top} position={[0, 0.44, 0]} scale={[0.27, 0.24, 0.24]} castShadow />
              <mesh geometry={geo.torus} material={white} position={[0, 0.325, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.27, 0.24, 0.12]} />
            </>
          ) : <P g={geo.cyl} mt={bottom} p={[0, 0.47, 0]} s={[0.155, 0.12, 0.125]} />}
          {/* celemek / jas / seragam */}
          {(L.outfit === "maid" || L.outfit === "waiter" || L.outfit === "chef") && <P g={geo.ball} mt={L.outfit === "waiter" ? m("#1d1418", 0.5) : white} p={[0, 0.5, 0.11]} s={[0.12, 0.2, 0.03]} />}
          {L.outfit === "maid" && <P g={geo.ball} mt={white} p={[0, 0.66, 0.115]} s={[0.1, 0.09, 0.02]} />}
          {(L.outfit === "owner" || L.outfit === "suit") && <><P g={geo.ball} mt={white} p={[0, 0.7, 0.105]} s={[0.05, 0.1, 0.02]} /><P g={geo.ball} mt={accent} p={[0, 0.69, 0.12]} s={[0.02, 0.06, 0.012]} /></>}
          {L.outfit === "chef" && [0.6, 0.68].map((y) => [-0.045, 0.045].map((x) => <P key={x + "" + y} g={geo.ball} mt={m("#2a1219")} p={[x, y, 0.123]} s={0.014} />))}
          {/* pita leher */}
          {L.outfit === "girl" && <><P g={geo.ball} mt={white} p={[0, 0.7, 0.11]} s={[0.11, 0.06, 0.02]} />{[0.5, 0.58].map((y) => <P key={y} g={geo.ball} mt={accent} p={[0, y, 0.125]} s={0.016} />)}</>}
          {(L.outfit === "maid" || L.outfit === "waiter" || L.outfit === "cashier" || L.outfit === "girl") && <>
            <P g={geo.ball} mt={accent} p={[-0.035, 0.765, 0.105]} s={[0.04, 0.025, 0.02]} />
            <P g={geo.ball} mt={accent} p={[0.035, 0.765, 0.105]} s={[0.04, 0.025, 0.02]} />
            <P g={geo.ball} mt={accent} p={[0, 0.765, 0.11]} s={0.018} />
          </>}
          {/* lengan */}
          {[[-0.19, la, 1], [0.19, ra, -1]].map(([x, rf, sd], i) => (
            <group key={i} ref={rf as any} position={[x as number, 0.74, 0]}>
              <P g={geo.cap} mt={top} p={[0, -0.1, 0]} s={[0.052, 0.09, 0.052]} r={[0, 0, (sd as number) * 0.12]} />
              {L.outfit === "maid" && <P g={geo.ball} mt={white} p={[0, -0.2, 0]} s={[0.06, 0.03, 0.06]} />}
              <P g={geo.ball} mt={skin} p={[(sd as number) * -0.012, -0.24, 0]} s={0.05} />
            </group>
          ))}
          {/* kepala */}
          <group ref={head} position={[0, 1.02, 0]}>
            <P g={geo.head} mt={skin} p={[0, 0, 0]} s={[0.3, 0.28, 0.27]} />
            {/* mata besar berkilau, kelopak atas tegas ala anime */}
            {[-0.105, 0.105].map((x) => (
              <group key={x} position={[x, -0.025, 0.245]} rotation={[0, x * 1.6, 0]}>
                <mesh geometry={geo.ball} material={eyeMat} scale={[0.052, 0.066, 0.02]} />
                <mesh geometry={geo.ball} material={eyeMat} position={[0, 0.063, 0.004]} rotation={[0, 0, x > 0 ? 0.1 : -0.1]} scale={[0.06, 0.0095, 0.014]} />
                {L.fem && <mesh geometry={geo.ball} material={eyeMat} position={[x > 0 ? 0.058 : -0.058, 0.062, 0.002]} rotation={[0, 0, x > 0 ? 0.6 : -0.6]} scale={[0.022, 0.008, 0.01]} />}
                <mesh geometry={geo.ball} material={iris} position={[0, -0.012, 0.008]} scale={[0.04, 0.05, 0.016]} />
                <mesh geometry={geo.ball} material={shineMat} position={[0.016, 0.025, 0.02]} scale={0.016} />
                <mesh geometry={geo.ball} material={shineMat} position={[-0.014, -0.025, 0.02]} scale={0.008} />
              </group>
            ))}
            {[-0.17, 0.17].map((x) => <mesh key={x} geometry={geo.ball} material={blushMat} position={[x, -0.085, 0.215]} scale={[0.045, 0.024, 0.01]} />)}
            <mesh geometry={geo.ball} material={m("#c9566a", 0.5)} position={[0, -0.1, 0.262]} scale={[0.022, 0.012, 0.01]} />
            {/* rambut: tempurung digeser ke belakang agar dahi & mata terbuka, poni helai runcing berakhir di atas alis */}
            <mesh geometry={geo.head} material={hair} position={[0, 0.045, -0.045]} scale={[0.318, 0.3, 0.29]} castShadow />
            {(L.fem ? [-0.62, -0.36, -0.12, 0.1, 0.34, 0.6] : [-0.5, -0.22, 0.05, 0.3, 0.55]).map((a, i) => {
              const len = (L.fem ? 0.15 : 0.12) - Math.abs(a) * 0.03 + (i % 2 ? 0.012 : 0);
              const y = 0.2 - len / 2;
              return <group key={a} position={[Math.sin(a) * 0.262, y, Math.cos(a) * 0.238]} rotation={[0, a, 0]}>
                <mesh geometry={geo.strand} material={hair} rotation={[Math.PI - 0.32, 0, i % 2 ? 0.12 : -0.12]} scale={[0.065, len, 0.035]} castShadow />
              </group>;
            })}
            {[-1, 1].map((k) => <mesh key={k} geometry={geo.strand} material={hair} position={[k * 0.25, L.fem ? -0.02 : 0.04, 0.1]} rotation={[Math.PI, 0, -k * 0.12]} scale={[0.05, L.fem ? 0.26 : 0.15, 0.045]} castShadow />)}
            {hs !== "short" && <P g={geo.ball} mt={hair} p={[0, -0.08, -0.13]} s={[0.29, hs === "bob" ? 0.22 : 0.3, 0.2]} />}
            {hs === "long" && <P g={geo.cap} mt={hair} p={[0, -0.36, -0.17]} s={[0.22, 0.22, 0.09]} />}
            {hs === "twin" && [-0.27, 0.27].map((x) => (
              <group key={x}>
                <P g={geo.ball} mt={accent} p={[x * 0.92, 0.06, -0.05]} s={0.045} />
                <P g={geo.cap} mt={hair} p={[x * 1.05, -0.32, -0.08]} s={[0.075, 0.28, 0.075]} r={[0.1, 0, x > 0 ? -0.08 : 0.08]} />
              </group>
            ))}
            {hs === "bun" && <P g={geo.ball} mt={hair} p={[0, 0.25, -0.17]} s={0.11} />}
            {/* topi / bando */}
            {L.hat === "band" && <mesh geometry={geo.torus} material={white} position={[0, 0.17, 0.02]} rotation={[1.2, 0, 0]} scale={[0.27, 0.27, 0.5]} />}
            {L.hat === "band" && [-0.08, 0, 0.08].map((x) => <P key={x} g={geo.ball} mt={white} p={[x, 0.26, 0.09]} s={[0.05, 0.04, 0.02]} />)}
            {L.hat === "toque" && <><P g={geo.cyl} mt={white} p={[0, 0.3, 0]} s={[0.2, 0.18, 0.2]} /><P g={geo.ball} mt={white} p={[0, 0.44, 0]} s={[0.25, 0.14, 0.25]} /></>}
            {L.hat === "beret" && <P g={geo.ball} mt={accent} p={[0.04, 0.24, 0]} s={[0.26, 0.07, 0.25]} />}
            {L.hat === "santa" && (
              <group position={[0, 0.2, 0]} rotation={[-0.15, 0, -0.2]}>
                <mesh geometry={geo.torus} material={white} rotation={[Math.PI / 2, 0, 0]} scale={[0.26, 0.26, 0.4]} />
                <mesh position={[0, 0.17, 0]} material={m("#c8202f", 0.6)}><coneGeometry args={[0.24, 0.42, 18]} /></mesh>
                <P g={geo.ball} mt={white} p={[0, 0.4, 0]} s={0.06} />
              </group>
            )}
          </group>
        </group>
      </group>
    );
  },
);
