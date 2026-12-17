import { useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

/* Material dipakai bersama (satu warna = satu material) supaya draw call & memori kecil di HP. */
const cache = new Map<string, THREE.MeshStandardMaterial>();
export function mat(color: string, o: { rough?: number; metal?: number; emissive?: string; opacity?: number } = {}) {
  const k = `${color}|${o.rough ?? 0.82}|${o.metal ?? 0}|${o.emissive ?? ""}|${o.opacity ?? 1}`;
  let m = cache.get(k);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.82, metalness: o.metal ?? 0, emissive: o.emissive ? new THREE.Color(o.emissive) : undefined, emissiveIntensity: o.emissive ? 0.9 : 0, transparent: (o.opacity ?? 1) < 1, opacity: o.opacity ?? 1 });
    cache.set(k, m);
  }
  return m;
}
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 20);
const sphGeo = new THREE.SphereGeometry(1, 16, 12);

export const C = {
  wood: "#8a5a36", woodLight: "#b9875a", woodDark: "#5b3a22", steel: "#b9bfc2", steelDark: "#6f7679", white: "#f4f1ea", ceramic: "#fbfaf6",
  forest: "#1f4a3a", brass: "#a8792e", chili: "#b0392a", ink: "#25282a", cream: "#efe3cc", tile: "#dfe4e3", glass: "#bcd6d6", green: "#4f7a4a",
};

type V3 = [number, number, number];
/** Kotak dengan posisi dasar di lantai (y = alas). */
export function B({ p, s, c, o, r, onClick, cast = true }: { p: V3; s: V3; c: string; o?: Parameters<typeof mat>[1]; r?: number; onClick?: (e: any) => void; cast?: boolean }) {
  return <mesh geometry={boxGeo} material={mat(c, o)} position={[p[0], p[1] + s[1] / 2, p[2]]} scale={s} rotation={r ? [0, r, 0] : undefined} castShadow={cast} receiveShadow onClick={onClick} />;
}
export function Cyl({ p, r, h, c, o, r2 }: { p: V3; r: number; h: number; c: string; o?: Parameters<typeof mat>[1]; r2?: number }) {
  return <mesh geometry={r2 !== undefined ? undefined : cylGeo} material={mat(c, o)} position={[p[0], p[1] + h / 2, p[2]]} scale={r2 !== undefined ? 1 : [r, h, r]} castShadow>{r2 !== undefined && <cylinderGeometry args={[r2, r, h, 20]} />}</mesh>;
}
export function Ball({ p, r, c, o }: { p: V3; r: number; c: string; o?: Parameters<typeof mat>[1] }) {
  return <mesh geometry={sphGeo} material={mat(c, o)} position={p} scale={r} castShadow />;
}
export function G({ p = [0, 0, 0], r = 0, children, onClick, onOver, onOut, name }: { p?: V3; r?: number; children: ReactNode; onClick?: (e: any) => void; onOver?: () => void; onOut?: () => void; name?: string }) {
  return <group position={p} rotation={[0, r, 0]} name={name} onClick={onClick} onPointerOver={onOver ? (e) => { e.stopPropagation(); onOver(); document.body.style.cursor = "pointer"; } : undefined} onPointerOut={onOut ? () => { onOut(); document.body.style.cursor = ""; } : undefined}>{children}</group>;
}

/* ===== Perabot ruang makan ===== */
export function Chair({ p, r = 0, c = C.wood }: { p: V3; r?: number; c?: string }) {
  return (
    <G p={p} r={r}>
      <B p={[0, 0.42, 0]} s={[0.42, 0.05, 0.42]} c={c} />
      <B p={[0, 0.47, -0.19]} s={[0.42, 0.45, 0.04]} c={c} />
      {[[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].map(([x, z], i) => <B key={i} p={[x, 0, z]} s={[0.04, 0.42, 0.04]} c={C.woodDark} cast={false} />)}
    </G>
  );
}

export function DiningSet({ seats, r, tone, dishes = 0, dirty, chair }: { seats: number; r: number; tone: string; dishes?: number; dirty?: boolean; chair?: string }) {
  const long = seats > 4;
  const w = long ? r * 2.6 : r * 1.7, d = r * 1.6;
  const chairs = useMemo(() => {
    const out: { p: V3; r: number }[] = [];
    const side = long ? Math.ceil(seats / 2) : Math.min(2, Math.ceil(seats / 2));
    const per = seats <= 2 ? 1 : side;
    for (let i = 0; i < per; i++) {
      const x = per === 1 ? 0 : -w / 2 + (w / per) * (i + 0.5);
      out.push({ p: [x, 0, -d / 2 - 0.28], r: 0 });
      if (out.length < seats) out.push({ p: [x, 0, d / 2 + 0.28], r: Math.PI });
    }
    return out.slice(0, seats);
  }, [seats, w, d, long]);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} material={mat(tone, { rough: 1 })}><planeGeometry args={[w + 1.2, d + 1.3]} /></mesh>
      <B p={[0, 0.74, 0]} s={[w, 0.05, d]} c={C.woodLight} />
      <B p={[0, 0, 0]} s={[0.08, 0.74, 0.08]} c={C.woodDark} />
      <B p={[0, 0, 0]} s={[w * 0.5, 0.03, d * 0.5]} c={C.woodDark} cast={false} />
      {chairs.map((c, i) => <Chair key={i} p={c.p} r={c.r} c={chair} />)}
      <B p={[0, 0.79, 0]} s={[w * 0.3, 0.006, d + 0.02]} c="#fff6ea" cast={false} />
      {Array.from({ length: Math.min(dishes, 4) }).map((_, i) => (
        <group key={i} position={[(i % 2 ? 0.22 : -0.22) * (w / 1.2), 0.79, (i < 2 ? -0.15 : 0.15)]}>
          <Cyl p={[0, 0, 0]} r={0.13} h={0.02} c={C.ceramic} />
          <Ball p={[0, 0.04, 0]} r={dirty ? 0.03 : 0.07} c={dirty ? "#c9b89b" : i % 2 ? "#c4642f" : "#e6c15a"} />
        </group>
      ))}
      <Cyl p={[w / 2 - 0.15, 0.77, 0]} r={0.035} h={0.12} c={C.chili} />
    </group>
  );
}

export function Plant({ p, s = 1 }: { p: V3; s?: number }) {
  return (
    <G p={p}>
      <Cyl p={[0, 0, 0]} r={0.22 * s} h={0.45 * s} c="#7b5b43" r2={0.26 * s} />
      <Ball p={[0, 0.8 * s, 0]} r={0.42 * s} c={C.green} />
      <Ball p={[0.18 * s, 1.1 * s, 0.05]} r={0.28 * s} c="#5c8a54" />
    </G>
  );
}

export function Pendant({ p }: { p: V3 }) {
  return (
    <G p={p}>
      <mesh position={[0, 0.5, 0]} material={mat(C.ink)}><cylinderGeometry args={[0.006, 0.006, 1, 4]} /></mesh>
      <mesh position={[0, 0, 0]} material={mat(C.brass, { metal: 0.6, rough: 0.4 })}><coneGeometry args={[0.22, 0.2, 18, 1, true]} /></mesh>
      <Ball p={[0, -0.06, 0]} r={0.07} c="#fff1c9" o={{ emissive: "#ffd98a" }} />
    </G>
  );
}

/* ===== Dapur ===== */
export function Steam({ p }: { p: V3 }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!g.current) return;
    g.current.children.forEach((c, i) => {
      const t = (clock.elapsedTime * 0.6 + i / 3) % 1;
      c.position.y = t * 0.6;
      c.scale.setScalar(0.05 + t * 0.09);
      ((c as THREE.Mesh).material as THREE.MeshStandardMaterial).opacity = 0.5 * (1 - t);
    });
  });
  return <group ref={g} position={p}>{[0, 1, 2].map((i) => <mesh key={i} geometry={sphGeo}><meshStandardMaterial color="#ffffff" transparent opacity={0.4} depthWrite={false} /></mesh>)}</group>;
}

export function Stove({ p, cooking }: { p: V3; cooking: number }) {
  return (
    <G p={p}>
      <B p={[0, 0, 0]} s={[2.4, 0.86, 0.75]} c={C.steelDark} o={{ metal: 0.5, rough: 0.5 }} />
      <B p={[0, 0.86, 0]} s={[2.4, 0.04, 0.75]} c={C.ink} />
      {[-0.8, 0, 0.8].map((x, i) => (
        <group key={i}>
          <Cyl p={[x, 0.9, 0]} r={0.16} h={0.02} c={i < cooking ? "#e2672c" : "#3a3a3a"} o={i < cooking ? { emissive: "#ff6a1f" } : undefined} />
          {i === 0 ? <Cyl p={[x, 0.93, 0]} r={0.3} h={0.1} c="#3b3b3b" o={{ metal: 0.6, rough: 0.35 }} r2={0.22} /> : <Cyl p={[x, 0.93, 0]} r={0.2} h={0.26} c={C.steel} o={{ metal: 0.7, rough: 0.3 }} />}
          {i < cooking && <Steam p={[x, 1.25, 0]} />}
        </group>
      ))}
      <B p={[0, 1.9, -0.05]} s={[2.6, 0.5, 0.9]} c={C.steel} o={{ metal: 0.6, rough: 0.4 }} />
    </G>
  );
}
export function PrepCounter({ p, w = 2, r = 0 }: { p: V3; w?: number; r?: number }) {
  return (
    <G p={p} r={r}>
      <B p={[0, 0, 0]} s={[w, 0.88, 0.7]} c={C.steel} o={{ metal: 0.55, rough: 0.45 }} />
      <B p={[-w / 4, 0.9, 0]} s={[0.5, 0.03, 0.35]} c="#e9e3d2" />
      <Ball p={[w / 4, 0.96, 0]} r={0.08} c="#d2462f" />
      <Ball p={[w / 4 + 0.15, 0.95, 0.05]} r={0.06} c="#6c9a3d" />
    </G>
  );
}
export function Fridge({ p, r = 0 }: { p: V3; r?: number }) {
  return (
    <G p={p} r={r}>
      <B p={[0, 0, 0]} s={[0.9, 2, 0.75]} c="#dfe3e4" o={{ metal: 0.3, rough: 0.4 }} />
      <B p={[0, 1.02, 0.38]} s={[0.88, 0.02, 0.01]} c={C.steelDark} />
      <B p={[0.35, 1.3, 0.39]} s={[0.04, 0.5, 0.03]} c={C.steelDark} />
    </G>
  );
}
export function Sink({ p, r = 0, mirror = true }: { p: V3; r?: number; mirror?: boolean }) {
  return (
    <G p={p} r={r}>
      <B p={[0, 0, 0]} s={[0.7, 0.8, 0.5]} c={C.woodDark} />
      <B p={[0, 0.8, 0]} s={[0.72, 0.05, 0.52]} c="#e8e4dc" />
      <mesh position={[0, 0.86, 0.02]} material={mat(C.ceramic, { rough: 0.25 })} scale={[0.24, 0.05, 0.17]} geometry={sphGeo} />
      <B p={[0, 0.85, -0.2]} s={[0.04, 0.22, 0.04]} c={C.steel} o={{ metal: 0.8, rough: 0.2 }} />
      <B p={[0, 1.05, -0.12]} s={[0.04, 0.03, 0.16]} c={C.steel} o={{ metal: 0.8, rough: 0.2 }} />
      {mirror && <B p={[0, 1.25, -0.24]} s={[0.6, 0.7, 0.02]} c="#cfe2e6" o={{ metal: 0.9, rough: 0.05 }} />}
    </G>
  );
}

/* ===== Toilet ===== */
export function SeatedWC({ p, r = 0 }: { p: V3; r?: number }) {
  return (
    <G p={p} r={r}>
      <B p={[0, 0, -0.25]} s={[0.42, 0.8, 0.2]} c={C.ceramic} o={{ rough: 0.25 }} />
      <Cyl p={[0, 0, 0.02]} r={0.17} h={0.38} c={C.ceramic} o={{ rough: 0.25 }} r2={0.2} />
      <mesh position={[0, 0.41, 0.04]} rotation={[-Math.PI / 2, 0, 0]} material={mat("#efece4")}><ringGeometry args={[0.1, 0.21, 20]} /></mesh>
    </G>
  );
}
export function Urinal({ p, r = 0 }: { p: V3; r?: number }) {
  return (
    <G p={p} r={r}>
      <B p={[0, 0.45, 0]} s={[0.4, 0.6, 0.3]} c={C.ceramic} o={{ rough: 0.25 }} />
      <B p={[0, 0.55, 0.08]} s={[0.3, 0.38, 0.16]} c="#e5e9ea" />
      <B p={[0, 1.05, -0.12]} s={[0.05, 0.12, 0.05]} c={C.steel} o={{ metal: 0.8 }} />
    </G>
  );
}
export function Stall({ p, r = 0, w = 1.1, d = 1.4 }: { p: V3; r?: number; w?: number; d?: number }) {
  return (
    <G p={p} r={r}>
      <B p={[-w / 2, 0.1, 0]} s={[0.04, 1.9, d]} c="#9aa4a8" />
      <B p={[w / 2, 0.1, 0]} s={[0.04, 1.9, d]} c="#9aa4a8" />
      <B p={[0.15, 0.1, d / 2]} s={[w - 0.4, 1.9, 0.04]} c="#a9b2b5" />
    </G>
  );
}

/* ===== Gudang & kantor ===== */
export function Shelf({ p, r = 0, fill, alert }: { p: V3; r?: number; fill: number; alert?: "warn" | "bad" | null }) {
  const boxes = Math.round(fill * 12);
  const tones = ["#c99a5b", "#a6683d", "#d6b77d", "#8c6a4a", "#e1cfa6"];
  return (
    <G p={p} r={r}>
      {[0, 0.6, 1.2, 1.8].map((y) => <B key={y} p={[0, y + 0.05, 0]} s={[1.6, 0.04, 0.5]} c={C.steelDark} o={{ metal: 0.4 }} />)}
      {[-0.78, 0.78].map((x) => <B key={x} p={[x, 0, 0]} s={[0.04, 1.9, 0.5]} c={C.steelDark} o={{ metal: 0.4 }} />)}
      {Array.from({ length: boxes }).map((_, i) => <B key={i} p={[-0.55 + (i % 4) * 0.37, 0.1 + Math.floor(i / 4) * 0.6, 0]} s={[0.3, 0.28 + (i % 3) * 0.06, 0.36]} c={tones[i % tones.length]} />)}
      {alert && <B p={[0, 1.95, 0.26]} s={[1.6, 0.06, 0.02]} c={alert === "bad" ? "#c23b28" : "#d89a2b"} o={{ emissive: alert === "bad" ? "#c23b28" : "#d89a2b" }} cast={false} />}
    </G>
  );
}
export function Desk({ p, r = 0, laptop, monitor }: { p: V3; r?: number; laptop?: boolean; monitor?: boolean }) {
  return (
    <G p={p} r={r}>
      <B p={[0, 0.72, 0]} s={[1.4, 0.05, 0.7]} c={C.woodLight} />
      {[[-0.65, -0.3], [0.65, -0.3], [-0.65, 0.3], [0.65, 0.3]].map(([x, z], i) => <B key={i} p={[x, 0, z]} s={[0.05, 0.72, 0.05]} c={C.woodDark} cast={false} />)}
      {monitor && <><B p={[0, 0.77, -0.2]} s={[0.06, 0.25, 0.06]} c={C.ink} /><B p={[0, 1.0, -0.2]} s={[0.7, 0.42, 0.03]} c={C.ink} /><B p={[0, 1.03, -0.18]} s={[0.64, 0.36, 0.01]} c="#2f6b57" o={{ emissive: "#2f6b57" }} cast={false} /></>}
      {laptop && <group position={[0.35, 0.77, 0.1]}><B p={[0, 0, 0]} s={[0.4, 0.02, 0.28]} c="#9aa0a3" /><mesh position={[0, 0.13, -0.14]} rotation={[-0.25, 0, 0]} material={mat("#c47a2c", { emissive: "#c47a2c" })} scale={[0.38, 0.25, 0.01]} geometry={boxGeo} /></group>}
      <Chair p={[0, 0, 0.7]} r={Math.PI} c={C.ink} />
    </G>
  );
}
export function Safe({ p, r = 0 }: { p: V3; r?: number }) {
  return (
    <G p={p} r={r}>
      <B p={[0, 0, 0]} s={[0.6, 0.75, 0.55]} c="#3f4a48" o={{ metal: 0.6, rough: 0.4 }} />
      <Cyl p={[0, 0.4, 0.28]} r={0.08} h={0.02} c={C.brass} o={{ metal: 0.8, rough: 0.3 }} />
    </G>
  );
}

/* ===== Lift ===== */
export function Lift({ p, open }: { p: V3; open?: boolean }) {
  const o = open ? 0.42 : 0;
  return (
    <G p={p}>
      <B p={[0, 0, -1.25]} s={[2.4, 2.6, 0.06]} c="#9a9488" cast={false} />
      <B p={[-0.33 - o, 0, 0]} s={[0.64, 2.2, 0.06]} c="#c6c9c8" o={{ metal: 0.85, rough: 0.25 }} />
      <B p={[0.33 + o, 0, 0]} s={[0.64, 2.2, 0.06]} c="#c6c9c8" o={{ metal: 0.85, rough: 0.25 }} />
      <B p={[0, 2.2, 0]} s={[1.5, 0.3, 0.08]} c={C.ink} />
      <B p={[0.95, 1.1, 0.04]} s={[0.12, 0.3, 0.02]} c={C.ink} />
      <Ball p={[0.95, 1.2, 0.06]} r={0.025} c="#fff" o={{ emissive: "#9fe0c0" }} />
    </G>
  );
}
