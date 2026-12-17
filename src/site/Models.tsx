import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { hasWebGL, isMobile } from "../world/env";

/* Model 3D kecil untuk halaman profil. Semuanya dibangun dari bentuk dasar (tanpa file model)
   supaya ringan; kanvas hanya berjalan saat terlihat di layar. */

export type ModelKind = "dish" | "register" | "cart" | "phone" | "pot" | "bistro" | "ledger" | "globe" | "bell" | "box";

const GOLD = "#d9b46c", BORD = "#7a1f3a", CREAM = "#fbf1e2", NOIR = "#2a1219";

function Float({ children, speed = 1, amp = 0.08, spin = 0.25 }: { children: ReactNode; speed?: number; amp?: number; spin?: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock, pointer }) => {
    const t = clock.elapsedTime * speed;
    if (!g.current) return;
    g.current.position.y = Math.sin(t) * amp;
    g.current.rotation.y = t * spin * 0.6 + pointer.x * 0.35;
    g.current.rotation.x = -pointer.y * 0.12;
  });
  return <group ref={g}>{children}</group>;
}
const M = ({ c, r = 0.5, m = 0, e }: { c: string; r?: number; m?: number; e?: string }) => <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e || "#000"} emissiveIntensity={e ? 0.6 : 0} />;

function Dish() {
  const lid = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (lid.current) lid.current.position.y = 0.12 + (Math.sin(clock.elapsedTime * 1.3) * 0.5 + 0.5) * 0.6; });
  return (
    <group position={[0, -0.7, 0]} scale={0.85}>
      <mesh position={[0, 0.02, 0]}><cylinderGeometry args={[1.25, 1.05, 0.1, 48]} /><M c="#fffaf2" r={0.25} /></mesh>
      <mesh position={[0, 0.08, 0]} rotation-x={Math.PI / 2}><torusGeometry args={[1.12, 0.03, 8, 64]} /><M c={GOLD} r={0.25} m={0.8} /></mesh>
      <mesh position={[-0.25, 0.12, 0.05]} scale={[1, 0.7, 1]}><sphereGeometry args={[0.48, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><M c="#fbfaf6" r={0.8} /></mesh>
      {[[0.45, 0.25, 0.2], [0.62, 0.22, -0.15], [0.3, 0.24, -0.35], [0.55, 0.32, 0.02]].map((p, i) => <mesh key={i} position={p as any} rotation={[i, i * 2, 0]}><boxGeometry args={[0.22, 0.17, 0.2]} /><M c="#5a2a14" r={0.7} /></mesh>)}
      <mesh position={[-0.15, 0.17, 0.62]}><sphereGeometry args={[0.1, 16, 12]} /><M c="#c8202f" r={0.3} /></mesh>
      <mesh position={[-0.65, 0.12, 0.45]} rotation={[0.2, 0.6, 0]} scale={[1, 0.25, 0.5]}><sphereGeometry args={[0.22, 16, 10]} /><M c="#3f8a3a" r={0.5} /></mesh>
      <group ref={lid}>
        <mesh><sphereGeometry args={[1.05, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} /><M c={GOLD} r={0.18} m={0.95} /></mesh>
        <mesh position={[0, 1.1, 0]}><sphereGeometry args={[0.12, 20, 14]} /><M c={GOLD} r={0.15} m={1} /></mesh>
      </group>
    </group>
  );
}
function Register() {
  const drawer = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => { if (drawer.current) drawer.current.position.z = 0.55 + (Math.sin(clock.elapsedTime * 1.4) * 0.5 + 0.5) * 0.35; });
  return (
    <group position={[0, -0.5, 0]} rotation-y={-0.4}>
      <mesh position={[0, 0.25, 0]}><boxGeometry args={[1.8, 0.5, 1.1]} /><M c={BORD} r={0.35} /></mesh>
      <mesh ref={drawer} position={[0, 0.12, 0.55]}><boxGeometry args={[1.5, 0.2, 0.3]} /><M c={GOLD} r={0.2} m={0.8} /></mesh>
      <mesh position={[0, 0.62, -0.05]} rotation-x={-0.35}><boxGeometry args={[1.6, 0.28, 0.85]} /><M c={NOIR} r={0.5} /></mesh>
      {Array.from({ length: 12 }, (_, i) => <mesh key={i} position={[-0.55 + (i % 4) * 0.37, 0.8 - Math.floor(i / 4) * 0.08, -0.15 + Math.floor(i / 4) * 0.2]} rotation-x={-0.35}><boxGeometry args={[0.26, 0.06, 0.14]} /><M c={i === 11 ? "#d94a5f" : CREAM} r={0.4} /></mesh>)}
      <mesh position={[0, 1.25, -0.4]}><boxGeometry args={[1.1, 0.62, 0.08]} /><M c={NOIR} r={0.3} /></mesh>
      <mesh position={[0, 1.25, -0.355]}><planeGeometry args={[0.98, 0.5]} /><M c="#2d6b5a" e="#4fd1a6" /></mesh>
      <mesh position={[0, 0.85, -0.4]}><cylinderGeometry args={[0.05, 0.05, 0.4]} /><M c={GOLD} m={0.8} r={0.2} /></mesh>
      <mesh position={[0.7, 0.75, 0.35]} rotation={[-0.5, 0, 0.1]}><boxGeometry args={[0.3, 0.02, 0.6]} /><M c="#fff" r={0.9} /></mesh>
    </group>
  );
}
function Cart() {
  const items = useMemo(() => [["#e2483d", 0.18], ["#f2b33d", 0.16], ["#4f9a46", 0.2], ["#f6e7c8", 0.15], ["#8c4bb0", 0.14], ["#ff8a3d", 0.17]] as const, []);
  return (
    <group position={[0, -0.45, 0]} rotation-y={-0.5}>
      <mesh position={[0, 0.55, 0]}><boxGeometry args={[1.7, 0.75, 1.05]} /><meshStandardMaterial color={BORD} roughness={0.4} transparent opacity={0.92} /></mesh>
      <mesh position={[0, 0.94, 0]}><boxGeometry args={[1.78, 0.06, 1.12]} /><M c={GOLD} m={0.8} r={0.25} /></mesh>
      {items.map(([c, r], i) => <mesh key={i} position={[-0.55 + (i % 3) * 0.55, 1.05 + Math.floor(i / 3) * 0.12, -0.2 + Math.floor(i / 3) * 0.35]}><sphereGeometry args={[r * 1.4, 18, 14]} /><M c={c} r={0.45} /></mesh>)}
      <mesh position={[0.25, 1.15, -0.25]}><boxGeometry args={[0.35, 0.5, 0.22]} /><M c="#f7f1e4" r={0.6} /></mesh>
      <mesh position={[1.0, 1.05, 0]} rotation-z={0.5}><cylinderGeometry args={[0.04, 0.04, 1.1]} /><M c={GOLD} m={0.8} r={0.2} /></mesh>
      {[[-0.65, 0.42], [0.65, 0.42], [-0.65, -0.42], [0.65, -0.42]].map(([x, z], i) => <mesh key={i} position={[x, 0.1, z]} rotation-x={Math.PI / 2}><torusGeometry args={[0.1, 0.05, 8, 20]} /><M c={NOIR} /></mesh>)}
    </group>
  );
}
function Phone() {
  const tex = useMemo(() => {
    const c = document.createElement("canvas"); c.width = 256; c.height = 512; const g = c.getContext("2d")!;
    const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#fbf1e2"); gr.addColorStop(1, "#f3e4d5"); g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
    g.fillStyle = BORD; g.fillRect(0, 0, 256, 70); g.fillStyle = "#fff"; g.font = "600 26px serif"; g.fillText("Menu · Meja A3", 22, 46);
    const cols = ["#f4c9cf", "#f6e1b4", "#cfe5d4", "#d6dcf3"];
    for (let i = 0; i < 4; i++) { g.fillStyle = "#fff"; g.fillRect(16, 88 + i * 92, 224, 80); g.fillStyle = cols[i]; g.beginPath(); g.arc(56, 128 + i * 92, 26, 0, 7); g.fill(); g.fillStyle = "#2a1219"; g.fillRect(96, 110 + i * 92, 110, 12); g.fillStyle = "#a6354f"; g.fillRect(96, 134 + i * 92, 60, 10); }
    g.fillStyle = BORD; g.fillRect(16, 460, 224, 38); g.fillStyle = "#fff"; g.font = "600 18px sans-serif"; g.fillText("Kirim pesanan", 70, 485);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, []);
  return (
    <group rotation={[0.1, -0.35, 0.05]}>
      <mesh><boxGeometry args={[1.05, 2.1, 0.1]} /><M c={NOIR} r={0.25} m={0.5} /></mesh>
      <mesh position={[0, 0, 0.051]}><planeGeometry args={[0.95, 1.95]} /><meshBasicMaterial map={tex} toneMapped={false} /></mesh>
      <mesh position={[0.95, -0.6, -0.3]} rotation={[0, 0.5, 0]}><boxGeometry args={[0.55, 0.55, 0.04]} /><M c="#fff" r={0.8} /></mesh>
      {Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[0.8 + (i % 3) * 0.14, -0.46 - Math.floor(i / 3) * 0.14, -0.2]} rotation-y={0.5}><boxGeometry args={[0.1, 0.1, 0.02]} /><M c={(i * 7) % 3 ? NOIR : "#fff"} /></mesh>)}
    </group>
  );
}
function Pot() {
  const steam = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { steam.current?.children.forEach((m, i) => { const t = (clock.elapsedTime * 0.5 + i / 5) % 1; m.position.y = 0.8 + t * 1.3; m.scale.setScalar(0.15 + t * 0.35); ((m as THREE.Mesh).material as THREE.MeshStandardMaterial).opacity = (1 - t) * 0.55; }); });
  return (
    <group position={[0, -0.5, 0]}>
      <mesh position={[0, 0.4, 0]}><cylinderGeometry args={[0.9, 0.8, 0.8, 40, 1, true]} /><meshStandardMaterial color="#c9ccd1" metalness={0.9} roughness={0.25} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 0.72, 0]} rotation-x={-Math.PI / 2}><circleGeometry args={[0.86, 40]} /><M c="#b5531f" r={0.4} /></mesh>
      {[[-0.3, 0.1], [0.25, -0.2], [0.1, 0.35]].map(([x, z], i) => <mesh key={i} position={[x, 0.76, z]}><sphereGeometry args={[0.1, 12, 10]} /><M c={i === 1 ? "#e9d25a" : "#7b3a1a"} /></mesh>)}
      {[-1, 1].map((s) => <mesh key={s} position={[s * 1.0, 0.6, 0]} rotation-z={Math.PI / 2}><torusGeometry args={[0.13, 0.04, 8, 20, Math.PI]} /><M c={GOLD} m={0.8} r={0.2} /></mesh>)}
      <group ref={steam}>{Array.from({ length: 5 }, (_, i) => <mesh key={i} position={[Math.sin(i * 2) * 0.3, 1, Math.cos(i * 2) * 0.2]}><sphereGeometry args={[1, 12, 10]} /><meshStandardMaterial color="#fff" transparent opacity={0.4} depthWrite={false} /></mesh>)}</group>
      <mesh position={[0, -0.02, 0]}><cylinderGeometry args={[1.15, 1.2, 0.08, 6]} /><M c={NOIR} /></mesh>
    </group>
  );
}
function Bistro() {
  return (
    <group position={[0, -0.9, 0]} rotation-y={-0.45} scale={0.9}>
      <mesh position={[0, 0.9, 0]}><boxGeometry args={[2.4, 1.8, 1.4]} /><M c="#f4e6d6" r={0.8} /></mesh>
      <mesh position={[0, 1.88, 0]}><boxGeometry args={[2.55, 0.16, 1.55]} /><M c={BORD} /></mesh>
      {Array.from({ length: 8 }, (_, i) => <mesh key={i} position={[-1.05 + i * 0.3, 1.45, 0.95]} rotation-x={0.45}><boxGeometry args={[0.3, 0.05, 0.6]} /><M c={i % 2 ? CREAM : "#a6354f"} r={0.6} /></mesh>)}
      <mesh position={[0, 0.65, 0.71]}><planeGeometry args={[0.6, 1.1]} /><M c="#3a1520" e="#ffb86b" /></mesh>
      {[-0.75, 0.75].map((x) => <mesh key={x} position={[x, 0.85, 0.71]}><planeGeometry args={[0.5, 0.6]} /><M c="#ffd99a" e="#ffc773" /></mesh>)}
      <mesh position={[0, 1.65, 0.72]}><planeGeometry args={[1.3, 0.22]} /><M c={NOIR} /></mesh>
      {[-0.5, 0, 0.5].map((x) => <mesh key={x} position={[x, 1.65, 0.73]}><planeGeometry args={[0.32, 0.08]} /><M c={GOLD} e="#b48640" /></mesh>)}
      {[-1.4, 1.4].map((x) => <group key={x} position={[x, 0, 1.1]}><mesh position={[0, 0.3, 0]}><cylinderGeometry args={[0.2, 0.15, 0.4, 12]} /><M c={NOIR} /></mesh><mesh position={[0, 0.7, 0]}><sphereGeometry args={[0.3, 14, 12]} /><M c="#3f7d3a" /></mesh></group>)}
      <mesh position={[0, -0.02, 0.4]}><boxGeometry args={[3.4, 0.04, 2.6]} /><M c="#e6d6c2" /></mesh>
    </group>
  );
}
function Ledger() {
  const bars = [0.5, 0.8, 0.65, 1.1, 0.9, 1.35];
  return (
    <group position={[0, -0.7, 0]} rotation={[0.25, -0.5, 0]}>
      <mesh><boxGeometry args={[2.4, 0.08, 1.6]} /><M c={CREAM} r={0.7} /></mesh>
      {bars.map((h, i) => <mesh key={i} position={[-0.95 + i * 0.38, h / 2 + 0.04, 0]}><boxGeometry args={[0.24, h, 0.24]} /><M c={i === 5 ? GOLD : i % 2 ? "#a6354f" : BORD} m={i === 5 ? 0.8 : 0} r={0.35} /></mesh>)}
      {[0, 1, 2].map((i) => <mesh key={i} position={[0.9 - i * 0.12, 0.08 + i * 0.07, 0.55]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.2, 0.2, 0.06, 28]} /><M c={GOLD} m={0.95} r={0.2} /></mesh>)}
    </group>
  );
}
function Globe() {
  return (
    <group>
      <mesh><sphereGeometry args={[1, 40, 28]} /><meshStandardMaterial color="#f6e9da" roughness={0.6} /></mesh>
      <mesh><sphereGeometry args={[1.01, 18, 12]} /><meshStandardMaterial color={BORD} wireframe /></mesh>
      <mesh rotation-x={Math.PI / 2}><torusGeometry args={[1.25, 0.03, 8, 64]} /><M c={GOLD} m={0.9} r={0.2} /></mesh>
      <mesh position={[0.55, 0.6, 0.65]}><boxGeometry args={[0.7, 0.45, 0.05]} /><M c="#fff" r={0.5} /></mesh>
      <mesh position={[0.55, 0.68, 0.68]}><planeGeometry args={[0.6, 0.08]} /><M c={BORD} /></mesh>
    </group>
  );
}
function Bell() {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (g.current) g.current.rotation.z = Math.sin(clock.elapsedTime * 5) * 0.12 * Math.max(0, Math.sin(clock.elapsedTime * 0.8)); });
  return (
    <group position={[0, -0.4, 0]}>
      <mesh position={[0, 0.02, 0]}><cylinderGeometry args={[1.1, 1.15, 0.12, 48]} /><M c={NOIR} r={0.3} /></mesh>
      <group ref={g}>
        <mesh position={[0, 0.12, 0]}><sphereGeometry args={[0.9, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} /><M c={GOLD} m={0.95} r={0.15} /></mesh>
        <mesh position={[0, 1.08, 0]}><cylinderGeometry args={[0.06, 0.06, 0.2]} /><M c={GOLD} m={1} r={0.2} /></mesh>
        <mesh position={[0, 1.2, 0]}><sphereGeometry args={[0.11, 16, 12]} /><M c={GOLD} m={1} r={0.15} /></mesh>
      </group>
      <mesh position={[1.0, 1.0, 0.2]}><sphereGeometry args={[0.2, 16, 12]} /><M c="#d94a5f" /></mesh>
    </group>
  );
}
function Box() {
  return (
    <group position={[0, -0.6, 0]} rotation-y={-0.5}>
      {[[0, 0, 0, "#c99a5b"], [1.05, 0, 0.1, "#b98a4d"], [0.5, 0.9, 0, "#d6a868"]].map(([x, y, z, c], i) => (
        <group key={i} position={[x as number - 0.5, (y as number) + 0.45, z as number]}>
          <mesh><boxGeometry args={[0.95, 0.9, 0.9]} /><M c={c as string} r={0.85} /></mesh>
          <mesh position={[0, 0.451, 0]}><boxGeometry args={[0.95, 0.01, 0.16]} /><M c="#e8d6b2" /></mesh>
          <mesh position={[0, 0, 0.451]}><planeGeometry args={[0.5, 0.3]} /><M c={i === 2 ? BORD : CREAM} /></mesh>
        </group>
      ))}
    </group>
  );
}

const KINDS: Record<ModelKind, () => ReactNode> = { dish: Dish, register: Register, cart: Cart, phone: Phone, pot: Pot, bistro: Bistro, ledger: Ledger, globe: Globe, bell: Bell, box: Box };

/** Panggung model: lampu hangat seperti etalase butik. Hanya berjalan saat terlihat. */
export function Showcase({ kind, className, zoom = 1 }: { kind: ModelKind; className?: string; zoom?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [vis, setVis] = useState(false);
  const [gl] = useState(() => typeof document !== "undefined" && hasWebGL());
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVis(e.isIntersecting), { rootMargin: "80px" });
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  const K = KINDS[kind];
  return (
    <div ref={ref} className={className} aria-hidden>
      {gl && vis && (
        <Suspense fallback={null}>
          <Canvas dpr={isMobile() ? [1, 1.5] : [1, 2]} camera={{ position: [0, 1.1, 4.6 / zoom], fov: 35 }} gl={{ antialias: true, alpha: true, powerPreference: "low-power" }} frameloop={vis ? "always" : "never"} onCreated={({ camera, gl, scene }) => { camera.lookAt(0, 0, 0); const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.85; pm.dispose(); }}>
            <hemisphereLight args={["#fff4e6", "#4a1a2c", 0.5]} />
            <directionalLight position={[3, 5, 4]} intensity={1.6} color="#fff1dc" />
            <pointLight position={[-3, 1.5, 2]} intensity={5} color="#ffb3c1" />
            <Float><K /></Float>
          </Canvas>
        </Suspense>
      )}
    </div>
  );
}
