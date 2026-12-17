import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { B, Ball, Cyl, mat } from "./parts";

type V3 = [number, number, number];
export const PASTEL = { pink: "#f29bb5", rose: "#e5637f", peach: "#f7b98b", butter: "#f6d77a", mint: "#8fd3bf", teal: "#3fa7a0", sky: "#8ec5ef", lilac: "#b9a3e3", plum: "#7b3f73", gold: "#e3b04b", cream: "#fff5e6" };
const BULBS = ["#ff6f91", "#ffc75f", "#7ee0c3", "#8ec5ff", "#c3a6ff", "#ff9671"];

/** Salju turun: satu Points, ringan untuk HP. */
export function Snow({ count = 900, area = [60, 22, 50] as V3, center = [0, 0, 0] as V3 }) {
  const ref = useRef<THREE.Points>(null);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) { p[i * 3] = (Math.random() - 0.5) * area[0]; p[i * 3 + 1] = Math.random() * area[1]; p[i * 3 + 2] = (Math.random() - 0.5) * area[2]; }
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    return g;
  }, [count, area[0], area[1], area[2]]);
  useFrame(({ clock }, dt) => {
    const a = geo.attributes.position as THREE.BufferAttribute;
    const arr = a.array as Float32Array, d = Math.min(dt, 0.05), t = clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      arr[i * 3 + 1] -= d * (1.2 + (i % 5) * 0.25);
      arr[i * 3] += Math.sin(t * 0.8 + i) * d * 0.3;
      if (arr[i * 3 + 1] < 0) arr[i * 3 + 1] = area[1];
    }
    a.needsUpdate = true;
  });
  return <points ref={ref} geometry={geo} position={center} frustumCulled={false}><pointsMaterial color="#ffffff" size={0.16} sizeAttenuation transparent opacity={0.9} depthWrite={false} /></points>;
}

/** Lampu tali melengkung dengan bola-bola warna (instanced). */
export function StringLights({ a, b, n = 18, sag = 0.5, night }: { a: V3; b: V3; n?: number; sag?: number; night: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const pts = useMemo(() => Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * sag, a[2] + (b[2] - a[2]) * t] as V3; }), [a, b, n, sag]);
  useLayoutEffect(() => {
    const o = new THREE.Object3D(); const c = new THREE.Color();
    pts.forEach((p, i) => { o.position.set(...p); o.scale.setScalar(0.075); o.updateMatrix(); ref.current!.setMatrixAt(i, o.matrix); ref.current!.setColorAt(i, c.set(BULBS[i % BULBS.length])); });
    ref.current!.instanceMatrix.needsUpdate = true; ref.current!.instanceColor!.needsUpdate = true;
  }, [pts]);
  const wire = useMemo(() => new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(...p))), [pts]);
  return (
    <group>
      <line><primitive object={wire} attach="geometry" /><lineBasicMaterial color="#3b3340" /></line>
      <instancedMesh ref={ref} args={[undefined, undefined, n]}><sphereGeometry args={[1, 8, 6]} /><meshBasicMaterial toneMapped={false} color={night ? "#ffffff" : "#e6e6e6"} /></instancedMesh>
    </group>
  );
}

/** Bendera segitiga warna-warni. */
export function Bunting({ a, b, n = 14, sag = 0.35, xmas }: { a: V3; b: V3; n?: number; sag?: number; xmas?: boolean }) {
  const colors = xmas ? ["#c8323c", "#2f7d4f", "#f2c14e", "#ffffff"] : [PASTEL.rose, PASTEL.butter, PASTEL.teal, PASTEL.lilac, PASTEL.peach];
  const flags = useMemo(() => Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n; return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * sag, a[2] + (b[2] - a[2]) * t] as V3 }; }), [a, b, n, sag]);
  const rotY = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
  return (
    <group>
      {flags.map((f, i) => (
        <mesh key={i} position={f.p} rotation={[0, rotY, Math.PI]} material={mat(colors[i % colors.length], { rough: 0.9 })}>
          <coneGeometry args={[0.16, 0.34, 3, 1]} />
        </mesh>
      ))}
    </group>
  );
}

/** Karpet bundar bercincin (pastel). */
export function RingRug({ p, r = 3 }: { p: V3; r?: number }) {
  const rings = [PASTEL.pink, "#fbe9ef", PASTEL.mint, "#fbe9ef", PASTEL.butter, "#fff7ea"];
  return (
    <group position={p}>
      {rings.map((c, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006 + i * 0.0015, 0]} material={mat(c, { rough: 1 })}><circleGeometry args={[r * (1 - i * 0.15), 40]} /></mesh>)}
    </group>
  );
}

export function XmasTree({ p, s = 1, night }: { p: V3; s?: number; night: boolean }) {
  const orn = ["#e5394b", "#f2c14e", "#4fb3e8", "#f29bb5", "#ffffff"];
  return (
    <group position={p} scale={s}>
      <Cyl p={[0, 0, 0]} r={0.12} h={0.35} c="#6b4b33" />
      <Cyl p={[0, -0.02, 0]} r={0.32} h={0.28} c="#c8323c" />
      {[[0.35, 0.95, 0.85], [0.95, 0.8, 0.68], [1.5, 0.65, 0.5]].map(([y, h, r], i) => (
        <mesh key={i} position={[0, y + h / 2, 0]} material={mat(i % 2 ? "#2f7d4f" : "#246a42", { rough: 0.85 })} castShadow><coneGeometry args={[r, h, 9]} /></mesh>
      ))}
      {Array.from({ length: 16 }).map((_, i) => { const a = i * 2.4, y = 0.5 + (i % 8) * 0.18, rr = 0.75 - (y - 0.4) * 0.38; return <Ball key={i} p={[Math.cos(a) * rr, y, Math.sin(a) * rr]} r={0.055} c={orn[i % orn.length]} o={{ emissive: night ? orn[i % orn.length] : undefined, rough: 0.3 }} />; })}
      <mesh position={[0, 2.25, 0]} material={mat("#ffd54a", { emissive: "#ffcc33" })}><octahedronGeometry args={[0.14, 0]} /></mesh>
      <Gift p={[0.55, 0, 0.35]} c="#e5637f" />
      <Gift p={[-0.5, 0, 0.42]} c="#3fa7a0" s={0.8} />
      <Gift p={[0.1, 0, 0.62]} c="#f2c14e" s={0.7} />
    </group>
  );
}
export function Gift({ p, c, s = 1 }: { p: V3; c: string; s?: number }) {
  return (
    <group position={p} scale={s}>
      <B p={[0, 0, 0]} s={[0.32, 0.26, 0.32]} c={c} />
      <B p={[0, 0, 0]} s={[0.34, 0.27, 0.06]} c="#fff3d6" cast={false} />
      <B p={[0, 0, 0]} s={[0.06, 0.27, 0.34]} c="#fff3d6" cast={false} />
    </group>
  );
}
export function Wreath({ p, r = 0 }: { p: V3; r?: number }) {
  return (
    <group position={p} rotation={[0, r, 0]}>
      <mesh material={mat("#2f7d4f")}><torusGeometry args={[0.28, 0.08, 8, 20]} /></mesh>
      {[0, 1.6, 3.2, 4.7].map((a) => <Ball key={a} p={[Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0.06]} r={0.04} c="#e5394b" />)}
      <B p={[0, -0.32, 0.04]} s={[0.18, 0.12, 0.04]} c="#e5394b" cast={false} />
    </group>
  );
}

/** Jendela dinding: pemandangan siang (langit) atau malam (bulan & lampu kota). */
export function WallWindow({ p, r = 0, w = 1.4, h = 1.1, night, xmas }: { p: V3; r?: number; w?: number; h?: number; night: boolean; xmas: boolean }) {
  return (
    <group position={p} rotation={[0, r, 0]}>
      <B p={[0, -0.06, 0]} s={[w + 0.16, h + 0.12, 0.06]} c="#ffffff" cast={false} />
      <mesh position={[0, h / 2, 0.035]} material={mat(night ? "#1f2a5a" : "#a9dcf7", { emissive: night ? "#141c44" : "#7fc4ea" })}><planeGeometry args={[w, h]} /></mesh>
      {night ? <Ball p={[w * 0.28, h * 0.72, 0.05]} r={0.09} c="#fff6cf" o={{ emissive: "#fff2b0" }} /> : <Ball p={[w * 0.3, h * 0.75, 0.05]} r={0.1} c="#ffe27a" o={{ emissive: "#ffd34d" }} />}
      {[-0.35, -0.1, 0.18].map((x, i) => <B key={i} p={[x * w, 0, 0.04]} s={[0.18, 0.25 + i * 0.08, 0.01]} c={night ? "#f6d77a" : "#ffffff"} o={{ emissive: night ? "#f6c64a" : undefined }} cast={false} />)}
      {xmas && <B p={[0, 0, 0.04]} s={[w, 0.08, 0.01]} c="#ffffff" cast={false} />}
      <B p={[0, h / 2 - 0.02, 0.05]} s={[0.04, 0.04, 0.02]} c="#ffffff" cast={false} />
      <B p={[0, -0.02, 0.05]} s={[0.04, h, 0.02]} c="#ffffff" cast={false} />
      <B p={[0, h / 2 - 0.02, 0.05]} s={[w, 0.04, 0.02]} c="#ffffff" cast={false} />
      {/* kotak bunga */}
      <B p={[0, -0.2, 0.12]} s={[w * 0.9, 0.16, 0.2]} c={PASTEL.rose} />
      {[-0.4, -0.15, 0.1, 0.35].map((x, i) => <Ball key={x} p={[x * w, -0.0, 0.14]} r={0.07} c={[PASTEL.butter, PASTEL.pink, "#ffffff", PASTEL.lilac][i]} />)}
    </group>
  );
}

export function Clock({ p, r = 0 }: { p: V3; r?: number }) {
  return (
    <group position={p} rotation={[0, r, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={mat(PASTEL.plum)}><cylinderGeometry args={[0.32, 0.32, 0.05, 24]} /></mesh>
      <mesh position={[0, 0, 0.03]} material={mat("#fff8ee")}><circleGeometry args={[0.26, 24]} /></mesh>
      <B p={[0, 0, 0.04]} s={[0.025, 0.18, 0.01]} c="#2a2230" cast={false} />
      <B p={[0.06, -0.01, 0.045]} s={[0.13, 0.025, 0.01]} c="#2a2230" cast={false} />
    </group>
  );
}

export function Painting({ p, r = 0, w = 1, h = 0.75, a, b }: { p: V3; r?: number; w?: number; h?: number; a: string; b: string }) {
  return (
    <group position={p} rotation={[0, r, 0]}>
      <B p={[0, -h / 2 - 0.05, 0]} s={[w + 0.1, h + 0.1, 0.04]} c={PASTEL.gold} o={{ metal: 0.5, rough: 0.35 }} cast={false} />
      <mesh position={[0, 0, 0.025]} material={mat(a)}><planeGeometry args={[w, h]} /></mesh>
      <mesh position={[-w * 0.12, -h * 0.08, 0.03]} material={mat(b)}><circleGeometry args={[h * 0.28, 20]} /></mesh>
      <mesh position={[w * 0.18, -h * 0.22, 0.03]} rotation={[0, 0, 0.3]} material={mat("#ffffff")}><planeGeometry args={[w * 0.4, h * 0.12]} /></mesh>
    </group>
  );
}

/** Lampu gantung kerucut warna. */
export function ConeLamp({ p, c, night }: { p: V3; c: string; night: boolean }) {
  return (
    <group position={p}>
      <B p={[0, 0.35, 0]} s={[0.015, 0.9, 0.015]} c="#3b3340" cast={false} />
      <mesh position={[0, 0.2, 0]} material={mat(c, { rough: 0.5 })}><coneGeometry args={[0.32, 0.3, 18, 1, true]} /></mesh>
      <Ball p={[0, 0.08, 0]} r={0.08} c="#fff4d6" o={{ emissive: night ? "#ffd88a" : "#fff0c0" }} />
    </group>
  );
}

/** Lampu jalan instanced untuk kota. */
export function StreetLamps({ pts, night }: { pts: [number, number][]; night: boolean }) {
  const pole = useRef<THREE.InstancedMesh>(null);
  const bulb = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    pts.forEach(([x, z], i) => {
      o.position.set(x, 1.8, z); o.scale.set(0.09, 3.6, 0.09); o.updateMatrix(); pole.current!.setMatrixAt(i, o.matrix);
      o.position.set(x, 3.7, z); o.scale.setScalar(0.28); o.updateMatrix(); bulb.current!.setMatrixAt(i, o.matrix);
    });
    pole.current!.instanceMatrix.needsUpdate = bulb.current!.instanceMatrix.needsUpdate = true;
  }, [pts]);
  return (
    <group>
      <instancedMesh ref={pole} args={[undefined, mat("#3b3a4a"), pts.length]}><cylinderGeometry args={[1, 1, 1, 6]} /></instancedMesh>
      <instancedMesh ref={bulb} args={[undefined, mat("#fff2c4", { emissive: night ? "#ffd27a" : "#5a5030" }), pts.length]}><sphereGeometry args={[1, 10, 8]} /></instancedMesh>
    </group>
  );
}
