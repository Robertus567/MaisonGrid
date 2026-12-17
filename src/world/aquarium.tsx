import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { LM, X, Glow } from "./luxe";

type V3 = [number, number, number];
const FISH = ["#ff7a2a", "#ffd23a", "#3aa0ff", "#ff4f8a", "#7ae0c8", "#ffffff"];

/** Akuarium air laut berkabinet walnut: ikan berenang, gelembung naik, karang & lampu biru. Lebar 2,2 m. */
export function Aquarium({ p, r = 0, night = false }: { p: V3; r?: number; night?: boolean }) {
  const W = 2.2, D = 0.55, H0 = 0.85, HT = 1.05;
  const water = useMemo(() => new THREE.MeshStandardMaterial({ color: "#3fa3c9", transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0.1, depthWrite: false }), []);
  const glass = useMemo(() => new THREE.MeshStandardMaterial({ color: "#e8f6ff", transparent: true, opacity: 0.12, roughness: 0, depthWrite: false }), []);
  const back = useMemo(() => new THREE.MeshBasicMaterial({ color: night ? "#0d3a5a" : "#1e6f96", toneMapped: false }), [night]);
  const sand = useMemo(() => new THREE.MeshStandardMaterial({ color: "#e8d2a2", roughness: 1 }), []);
  const fishMats = useMemo(() => FISH.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, emissive: c, emissiveIntensity: 0.15 })), []);
  const coral = useMemo(() => ["#ff6f61", "#c44dff", "#ffb347", "#ff8fb1"].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 })), []);
  const bubble = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.5 }), []);
  const fish = useMemo(() => Array.from({ length: 9 }, (_, i) => ({ m: fishMats[i % FISH.length], y: 0.15 + ((i * 37) % 70) / 100, z: -D / 2 + 0.12 + ((i * 13) % 30) / 100, sp: 0.25 + ((i * 7) % 5) / 12, ph: i * 1.7, s: 0.05 + (i % 3) * 0.015 })), [fishMats]);
  const fishRefs = useRef<(THREE.Group | null)[]>([]);
  const bubRefs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    fish.forEach((f, i) => {
      const g = fishRefs.current[i]; if (!g) return;
      const u = Math.sin(t * f.sp + f.ph);
      g.position.set(u * (W / 2 - 0.2), f.y + Math.sin(t * 1.3 + f.ph) * 0.04, f.z);
      g.rotation.y = Math.cos(t * f.sp + f.ph) >= 0 ? 0 : Math.PI;
      g.children[1].rotation.y = Math.sin(t * 10 + i) * 0.5;
    });
    bubRefs.current.forEach((b, i) => {
      if (!b) return;
      const k = (t * 0.35 + i / 8) % 1;
      b.position.set(-0.8 + (i % 2) * 1.5 + Math.sin(t * 3 + i) * 0.02, 0.05 + k * (HT - 0.1), -0.1);
      b.scale.setScalar(0.012 + k * 0.012);
    });
  });
  return (
    <group position={p} rotation={[0, r, 0]}>
      {/* kabinet */}
      <X p={[0, 0, 0]} s={[W + 0.1, H0, D + 0.1]} m={LM.walnutDark} />
      {[-0.55, 0.55].map((x) => <X key={x} p={[x, 0.12, D / 2 + 0.05]} s={[1.0, 0.6, 0.02]} m={LM.walnut} cast={false} />)}
      <X p={[0, H0 - 0.04, 0]} s={[W + 0.14, 0.05, D + 0.14]} m={LM.gold} cast={false} />
      <group position={[0, H0, 0]}>
        {/* latar biru, pasir, karang */}
        <mesh position={[0, HT / 2, -D / 2 + 0.01]} material={back}><planeGeometry args={[W, HT]} /></mesh>
        <X p={[0, 0, 0]} s={[W - 0.02, 0.08, D - 0.02]} m={sand} cast={false} />
        {[[-0.75, 0.2, 0], [-0.45, 0.13, 1], [0.35, 0.24, 2], [0.7, 0.15, 3], [0.05, 0.11, 0]].map(([x, h, c], i) => (
          <group key={i} position={[x, 0.08, -0.08 + (i % 2) * 0.08]}>
            <mesh material={coral[c]} scale={[0.05, h, 0.05]} position={[0, h / 2, 0]}><cylinderGeometry args={[0.6, 1, 1, 6]} /></mesh>
            <mesh material={coral[c]} scale={0.06} position={[0.04, h, 0]}><sphereGeometry args={[1, 8, 6]} /></mesh>
            <mesh material={coral[c]} scale={[0.03, h * 0.6, 0.03]} position={[-0.05, h * 0.35, 0]} rotation={[0, 0, 0.5]}><cylinderGeometry args={[0.6, 1, 1, 6]} /></mesh>
          </group>
        ))}
        {fish.map((f, i) => (
          <group key={i} ref={(el) => { fishRefs.current[i] = el; }}>
            <mesh material={f.m} scale={[f.s * 1.6, f.s, f.s * 0.6]}><sphereGeometry args={[1, 10, 8]} /></mesh>
            <mesh material={f.m} position={[-f.s * 1.6, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={[f.s * 0.8, f.s * 0.8, f.s * 0.3]}><coneGeometry args={[1, 1, 3]} /></mesh>
          </group>
        ))}
        {Array.from({ length: 8 }).map((_, i) => <mesh key={i} ref={(el) => { bubRefs.current[i] = el; }} material={bubble}><sphereGeometry args={[1, 6, 4]} /></mesh>)}
        {/* air & kaca */}
        <mesh position={[0, (HT - 0.08) / 2 + 0.04, 0]} material={water}><boxGeometry args={[W - 0.04, HT - 0.08, D - 0.04]} /></mesh>
        <mesh position={[0, HT / 2, 0]} material={glass}><boxGeometry args={[W, HT, D]} /></mesh>
        {/* bingkai kuningan */}
        {[-1, 1].map((k) => <X key={k} p={[k * W / 2, 0, D / 2]} s={[0.04, HT, 0.04]} m={LM.brass} cast={false} />)}
        <X p={[0, HT, 0]} s={[W + 0.1, 0.12, D + 0.1]} m={LM.walnutDark} />
        <X p={[0, HT - 0.01, D / 2 + 0.05]} s={[W + 0.12, 0.03, 0.02]} m={LM.gold} cast={false} />
        <Glow p={[0, HT - 0.1, 0]} s={1.6} o={night ? 0.55 : 0.3} color="#7fd6ff" />
      </group>
    </group>
  );
}
