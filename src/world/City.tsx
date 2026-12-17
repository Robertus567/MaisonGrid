import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { B, C, mat } from "./parts";
import { useCanvasTex, SERIF, SANS } from "./tex";
import { STOREY } from "./layout";
import { StreetLamps, StringLights, Wreath, XmasTree } from "./decor";
import { Stroll } from "./MarketInside";
import { lookFor } from "./chibi";

/* Kota di sekitar rumah makan. Semua yang berulang memakai InstancedMesh: ratusan benda, belasan draw call. */
export const MARKET = { x: 92, z: -96 }; // pusat supermarket
const ROAD_Z = 16, ROAD2_Z = -60, ROAD_X = 44;

function rng(seed: number) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }

export function City({ quality, night = false, xmas = false }: { floors: number; name: string; quality: "low" | "high"; night?: boolean; xmas?: boolean }) {
  const lamps = useMemo(() => { const o: [number, number][] = []; for (let x = -260; x <= 260; x += 18) { o.push([x + 3, ROAD_Z - 4.6], [x + 12, ROAD_Z + 4.6], [x + 6, ROAD2_Z + 4.6]); } for (let z = -260; z <= 120; z += 18) o.push([ROAD_X - 4.6, z]); return o; }, []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow material={mat(xmas ? "#eef2f6" : night ? "#3b3442" : "#d8cfc0")}><planeGeometry args={[2400, 2400]} /></mesh>
      <Roads xmas={xmas} />
      <Blocks quality={quality} night={night} xmas={xmas} />
      <Trees xmas={xmas} />
      <StreetLamps pts={lamps} night={night} />
      <Cars count={quality === "high" ? 26 : 14} />
      <Walkers count={quality === "high" ? 10 : 5} xmas={xmas} />
      <Market />
    </group>
  );
}

function Roads({ xmas }: { xmas: boolean }) {
  const walk = xmas ? "#e6ebf1" : "#cdbfae";
  const dash = useMemo(() => Array.from({ length: 70 }, (_, i) => -350 + i * 10), []);
  return (
    <group>
      {/* jalan depan, jalan belakang, jalan melintang */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, ROAD_Z]} material={mat("#45474a", { rough: 0.95 })}><planeGeometry args={[1400, 8]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, ROAD2_Z]} material={mat("#45474a", { rough: 0.95 })}><planeGeometry args={[1400, 8]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[ROAD_X, 0.002, -60]} material={mat("#45474a", { rough: 0.95 })}><planeGeometry args={[8, 1400]} /></mesh>
      {dash.map((x) => <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.01, ROAD_Z]} material={mat("#efe9d8")}><planeGeometry args={[3, 0.18]} /></mesh>)}
      {dash.map((x) => <mesh key={"b" + x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.01, ROAD2_Z]} material={mat("#efe9d8")}><planeGeometry args={[3, 0.18]} /></mesh>)}
      {/* trotoar */}
      <B p={[0, 0, ROAD_Z - 5.75]} s={[1400, 0.14, 3.5]} c={walk} cast={false} />
      <B p={[0, 0, ROAD_Z + 5.75]} s={[1400, 0.14, 3.5]} c={walk} cast={false} />
      <B p={[0, 0, ROAD2_Z - 5.75]} s={[1400, 0.14, 3.5]} c={walk} cast={false} />
      <B p={[0, 0, ROAD2_Z + 5.75]} s={[1400, 0.14, 3.5]} c={walk} cast={false} />
      {/* zebra cross di depan rumah makan */}
      {Array.from({ length: 8 }).map((_, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-3.5 + i, 0.012, ROAD_Z]} material={mat("#f3efe4")}><planeGeometry args={[0.5, 7]} /></mesh>)}
    </group>
  );
}

/** Gedung rumah makan: fasad brasserie bordeaux-hitam berlis emas, kanopi bergaris, tinggi mengikuti jumlah lantai (maks 5). */
export function Building({ floors, name, base, night = false, xmas = false }: { floors: number; name: string; base?: boolean; night?: boolean; xmas?: boolean }) {
  const n = Math.max(1, Math.min(5, floors));
  const sign = useCanvasTex(1024, 160, (g) => {
    g.fillStyle = "#160b11"; g.fillRect(0, 0, 1024, 160);
    g.strokeStyle = "#d4a857"; g.lineWidth = 5; g.strokeRect(10, 10, 1004, 140);
    g.fillStyle = "#f6e7bf"; g.font = `italic 600 78px ${SERIF}`; g.textAlign = "center"; g.textBaseline = "middle";
    let s = 78; while (g.measureText(name).width > 940 && s > 30) { s -= 4; g.font = `italic 600 ${s}px ${SERIF}`; }
    g.fillText(name, 512, 84);
  }, [name]);
  const stone = xmas ? "#efe9e2" : "#e9dcc8";
  const win = night ? "#ffcf86" : "#2a2a34";
  return (
    <group>
      {Array.from({ length: n }).map((_, i) => (
        <group key={i} position={[0, i * STOREY, 0]}>
          <B p={[0, 0, -11]} s={[24.4, STOREY, 0.3]} c={stone} />
          <B p={[-12.1, 0, -1.5]} s={[0.3, STOREY, 19.4]} c={stone} />
          <B p={[12.1, 0, -1.5]} s={[0.3, STOREY, 19.4]} c={stone} />
          {i === 0 ? (
            <>
              <B p={[0, 0, 8.05]} s={[24.4, 0.9, 0.3]} c="#2a0f1a" />
              <B p={[0, 0.9, 8]} s={[23.6, 2.0, 0.08]} c={win} o={{ opacity: night ? 0.85 : 0.55, rough: 0.05, metal: 0.3, emissive: night ? "#a8622e" : undefined }} cast={false} />
              {Array.from({ length: 9 }).map((_, k) => <B key={k} p={[-12 + k * 3, 0, 8.12]} s={[0.22, STOREY, 0.22]} c="#2a0f1a" />)}
              <B p={[0, 2.9, 8.12]} s={[24.6, 0.5, 0.3]} c="#2a0f1a" />
              <B p={[0, 2.88, 8.3]} s={[24.6, 0.05, 0.1]} c="#d4a857" o={{ metal: 0.9, rough: 0.3 }} cast={false} />
            </>
          ) : (
            <>
              <B p={[0, 0, 8.05]} s={[24.4, STOREY, 0.25]} c={stone} />
              {Array.from({ length: 6 }).map((_, k) => (
                <group key={k}>
                  <B p={[-10 + k * 4, 0.7, 8.2]} s={[1.5, 2.0, 0.06]} c={win} o={{ emissive: night ? "#b8742e" : undefined, rough: 0.1, metal: 0.3 }} cast={false} />
                  <B p={[-10 + k * 4, 0.55, 8.35]} s={[1.9, 0.08, 0.4]} c="#1b1416" cast={false} />
                  {[-0.8, -0.4, 0, 0.4, 0.8].map((dx) => <B key={dx} p={[-10 + k * 4 + dx, 0.6, 8.52]} s={[0.03, 0.42, 0.03]} c="#1b1416" cast={false} />)}
                  <B p={[-10 + k * 4, 1.02, 8.52]} s={[1.9, 0.04, 0.04]} c="#1b1416" cast={false} />
                </group>
              ))}
              <B p={[0, STOREY - 0.12, 8.2]} s={[24.6, 0.12, 0.3]} c="#cdbba0" cast={false} />
            </>
          )}
        </group>
      ))}
      {!base && <>
        {/* atap mansard */}
        <mesh position={[0, n * STOREY + 1.1, -1.5]} scale={[1, 1, 1.18]} material={mat(xmas ? "#f7f9fb" : "#4a5562", { rough: 0.6, metal: 0.2 })}><cylinderGeometry args={[11.5, 14.2, 2.2, 4, 1]} /></mesh>
        <B p={[0, n * STOREY, -1.5]} s={[24.8, 0.25, 19.8]} c="#cdbba0" />
        {[-8, -4, 0, 4, 8].map((x) => <group key={x}><B p={[x, n * STOREY + 0.6, 7.4]} s={[1.2, 1.3, 0.6]} c={xmas ? "#f7f9fb" : "#4a5562"} /><B p={[x, n * STOREY + 0.8, 7.72]} s={[0.7, 0.8, 0.04]} c={win} o={{ emissive: night ? "#b8742e" : undefined }} cast={false} /></group>)}
      </>}
      {!base && <mesh position={[0, 2.62, 8.32]}><planeGeometry args={[10, 0.46]} /><meshBasicMaterial map={sign} toneMapped={false} /></mesh>}
      {/* kanopi bergaris bordeaux-krem */}
      {Array.from({ length: 16 }).map((_, k) => <mesh key={k} position={[-7.5 + k + 0.5, 2.25, 9.15]} rotation={[0.42, 0, 0]} material={mat(k % 2 ? "#f4ecdc" : "#7a1f3a", { rough: 0.85 })}><boxGeometry args={[1, 0.05, 2.1]} /></mesh>)}
      <B p={[0, 1.78, 10.12]} s={[16.1, 0.16, 0.06]} c="#7a1f3a" />
      {xmas && !base && <Wreath p={[0, 1.95, 8.35]} />}
      {xmas && <XmasTree p={[-9.5, 0, 10.6]} s={1.1} night={night} />}
      {[-9.8, 9.8].map((x) => <group key={x}><B p={[x, 0, 9.6]} s={[0.7, 0.5, 0.7]} c="#2a0f1a" /><mesh position={[x, 1.05, 9.6]} material={mat("#3f6a46")}><sphereGeometry args={[0.55, 12, 10]} /></mesh></group>)}
      {/* teras kafe: meja bistro bundar & kursi */}
      {[-5, -2.6, 2.6, 5].map((x) => <group key={x} position={[x, 0, 10.6]}>
        <B p={[0, 0, 0]} s={[0.05, 0.72, 0.05]} c="#1b1416" />
        <mesh position={[0, 0.74, 0]} material={mat("#efe7da", { rough: 0.2 })}><cylinderGeometry args={[0.32, 0.32, 0.03, 20]} /></mesh>
        {[-0.45, 0.45].map((dx) => <B key={dx} p={[dx, 0.42, 0]} s={[0.36, 0.04, 0.36]} c="#7a1f3a" />)}
      </group>)}
      <B p={[0, -0.01, 9.6]} s={[24.4, 0.02, 3]} c={xmas ? "#eef2f7" : "#cfc4b4"} cast={false} />
      <StringLights a={[-12.2, 3.2, 8.5]} b={[12.2, 3.2, 8.5]} n={30} sag={0.2} night={night} />
    </group>
  );
}

function Blocks({ quality, night, xmas }: { quality: "low" | "high"; night: boolean; xmas: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const caps = useRef<THREE.InstancedMesh>(null);
  const items = useMemo(() => {
    const r = rng(7);
    const out: { x: number; z: number; w: number; d: number; h: number; c: THREE.Color }[] = [];
    const tones = ["#efe2cc", "#e9d7bd", "#f3e6d2", "#e2d0b6", "#d9c8b0", "#ead9c6", "#cdbba6", "#f1e4d4", "#e7d3c2", "#d6c4ae"];
    const step = quality === "high" ? 15 : 19;
    for (let x = -330; x <= 330; x += step)
      for (let z = -330; z <= 160; z += step) {
        if ((Math.abs(x) > 200 || z < -220) && r() < 0.35) continue;
        const near = (v: number, c: number, m: number) => Math.abs(v - c) < m;
        if (near(z, ROAD_Z, 13) || near(z, ROAD2_Z, 13) || near(x, ROAD_X, 13)) continue;
        if (Math.abs(x) < 24 && z > -26 && z < 12) continue;
        if (x > -16 && x < 70 && z > 12 && z < 80) continue; // sudut pandang kamera ke gedung tetap terbuka
        if (x > MARKET.x - 44 && x < MARKET.x + 44 && z > MARKET.z - 40 && z < ROAD2_Z - 6) continue;
        if (x > 0 && x < 90 && z > -70 && z < 20 && Math.abs(z - ROAD2_Z) < 16) continue;
        const w = 8 + r() * 5, d = 8 + r() * 5;
        const far = Math.hypot(x - 40, z + 40) > 120;
        out.push({ x: x + (r() - 0.5) * 2, z: z + (r() - 0.5) * 2, w, d, h: (far ? 10 : 5) + r() * (far ? 40 : 16), c: new THREE.Color(tones[Math.floor(r() * tones.length)]) });
      }
    return out;
  }, [quality]);
  const tex = useCanvasTex(64, 128, (g) => {
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, 64, 128);
    g.fillStyle = "#56607e";
    for (let y = 8; y < 128; y += 32) for (let x = 6; x < 64; x += 20) g.fillRect(x, y, 12, 16);
  }, []);
  const lit = useCanvasTex(64, 128, (g) => {
    g.fillStyle = "#000000"; g.fillRect(0, 0, 64, 128);
    let k = 0;
    for (let y = 8; y < 128; y += 32) for (let x = 6; x < 64; x += 20) { k++; if (k % 5 !== 2) { g.fillStyle = k % 3 ? "#ffd27a" : "#ffe9b8"; g.fillRect(x, y, 12, 16); } }
  }, []);
  useLayoutEffect(() => {
    const m = ref.current!; const o = new THREE.Object3D();
    const dim = new THREE.Color("#3a4170");
    items.forEach((b, i) => {
      o.position.set(b.x, b.h / 2, b.z); o.scale.set(b.w, b.h, b.d); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, night ? b.c.clone().lerp(dim, 0.62) : b.c);
      if (caps.current) { o.position.set(b.x, b.h + 0.15, b.z); o.scale.set(b.w + 0.3, 0.3, b.d + 0.3); o.updateMatrix(); caps.current.setMatrixAt(i, o.matrix); }
    });
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
    if (caps.current) caps.current.instanceMatrix.needsUpdate = true;
    for (const t of [tex, lit]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 3); }
  }, [items, tex, lit, night, xmas]);
  return (
    <group>
      <instancedMesh ref={ref} args={[undefined, undefined, items.length]} castShadow={false} receiveShadow><boxGeometry /><meshStandardMaterial map={tex} roughness={0.9} emissiveMap={lit} emissive={night ? "#ffcf7a" : "#000000"} emissiveIntensity={night ? 1.1 : 0} /></instancedMesh>
      {xmas && <instancedMesh ref={caps} args={[undefined, mat("#ffffff", { rough: 1 }), items.length]}><boxGeometry /></instancedMesh>}
    </group>
  );
}

function Trees({ xmas }: { xmas: boolean }) {
  const trunk = useRef<THREE.InstancedMesh>(null);
  const crown = useRef<THREE.InstancedMesh>(null);
  const snow = useRef<THREE.InstancedMesh>(null);
  const pts = useMemo(() => {
    const out: [number, number][] = [];
    for (let x = -260; x <= 260; x += 12) { if (Math.abs(x) > 14) out.push([x, ROAD_Z - 6.6]); out.push([x + 6, ROAD_Z + 6.6]); if (Math.abs(x - MARKET.x) > 26) out.push([x, ROAD2_Z + 6.6]); }
    return out;
  }, []);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    pts.forEach(([x, z], i) => {
      o.position.set(x, 1, z); o.scale.set(0.18, 2, 0.18); o.updateMatrix(); trunk.current!.setMatrixAt(i, o.matrix);
      const sc = 1.3 + ((i * 37) % 10) / 20;
      o.position.set(x, 2.8, z); o.scale.setScalar(sc); o.updateMatrix(); crown.current!.setMatrixAt(i, o.matrix);
      crown.current!.setColorAt(i, new THREE.Color(xmas ? (i % 2 ? "#2f6a46" : "#3a7a52") : ["#5f8a4e", "#4f7a44", "#6c9658", "#55804a"][i % 4]));
      if (snow.current) { o.position.set(x, 2.8 + sc * 0.55, z); o.scale.set(sc * 0.8, sc * 0.35, sc * 0.8); o.updateMatrix(); snow.current.setMatrixAt(i, o.matrix); }
    });
    trunk.current!.instanceMatrix.needsUpdate = crown.current!.instanceMatrix.needsUpdate = true;
    crown.current!.instanceColor!.needsUpdate = true;
    if (snow.current) snow.current.instanceMatrix.needsUpdate = true;
  }, [pts, xmas]);
  return (
    <group>
      <instancedMesh ref={trunk} args={[undefined, mat("#6b4b33"), pts.length]}><cylinderGeometry args={[1, 1, 1, 6]} /></instancedMesh>
      <instancedMesh ref={crown} args={[undefined, undefined, pts.length]}><icosahedronGeometry args={[1, 0]} /><meshStandardMaterial roughness={0.85} /></instancedMesh>
      {xmas && <instancedMesh ref={snow} args={[undefined, mat("#ffffff", { rough: 1 }), pts.length]}><sphereGeometry args={[1, 8, 6]} /></instancedMesh>}
    </group>
  );
}

/* Mobil low-poly: bodi (diwarnai per instance) + kabin/roda gelap. */
function carGeo() {
  const body = mergeGeometries([new THREE.BoxGeometry(1.8, 0.6, 4).translate(0, 0.6, 0), new THREE.BoxGeometry(1.6, 0.55, 2).translate(0, 1.15, 0.2)].map((g) => g.toNonIndexed()));
  const wheels: THREE.BufferGeometry[] = [];
  for (const x of [-0.85, 0.85]) for (const z of [-1.3, 1.3]) wheels.push(new THREE.CylinderGeometry(0.33, 0.33, 0.25, 10).rotateZ(Math.PI / 2).translate(x, 0.33, z).toNonIndexed());
  wheels.push(new THREE.BoxGeometry(1.62, 0.45, 2.02).translate(0, 1.15, 0.2).toNonIndexed());
  return { body, dark: mergeGeometries(wheels) };
}
function Cars({ count }: { count: number }) {
  const geo = useMemo(carGeo, []);
  const body = useRef<THREE.InstancedMesh>(null);
  const dark = useRef<THREE.InstancedMesh>(null);
  const cars = useMemo(() => {
    const r = rng(11);
    const tones = ["#7a1f3a", "#f4f1ea", "#22232a", "#2d3e5a", "#94692a", "#1f4a3c", "#c9c2b6", "#3b3a4a"];
    return Array.from({ length: count }, (_, i) => {
      const lane = i % 5; // 0,1: jalan depan; 2: jalan belakang; 3,4: jalan melintang
      return { lane, t: r() * 700, speed: 7 + r() * 6, c: new THREE.Color(tones[i % tones.length]) };
    });
  }, [count]);
  useLayoutEffect(() => { cars.forEach((c, i) => body.current!.setColorAt(i, c.c)); body.current!.instanceColor!.needsUpdate = true; }, [cars]);
  const o = useMemo(() => new THREE.Object3D(), []);
  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05);
    cars.forEach((c, i) => {
      c.t = (c.t + c.speed * d) % 700;
      const s = c.t - 350;
      if (c.lane === 0) { o.position.set(s, 0, ROAD_Z - 2); o.rotation.y = Math.PI / 2; }
      else if (c.lane === 1) { o.position.set(-s, 0, ROAD_Z + 2); o.rotation.y = -Math.PI / 2; }
      else if (c.lane === 2) { o.position.set(s, 0, ROAD2_Z + (i % 2 ? 2 : -2)); o.rotation.y = i % 2 ? -Math.PI / 2 : Math.PI / 2; if (i % 2) o.position.x = -s; }
      else if (c.lane === 3) { o.position.set(ROAD_X - 2, 0, -s - 60); o.rotation.y = Math.PI; }
      else { o.position.set(ROAD_X + 2, 0, s - 60); o.rotation.y = 0; }
      o.updateMatrix();
      body.current!.setMatrixAt(i, o.matrix); dark.current!.setMatrixAt(i, o.matrix);
    });
    body.current!.instanceMatrix.needsUpdate = dark.current!.instanceMatrix.needsUpdate = true;
  });
  return (
    <group>
      <instancedMesh ref={body} args={[geo.body, undefined, cars.length]} frustumCulled={false}><meshStandardMaterial roughness={0.45} metalness={0.3} /></instancedMesh>
      <instancedMesh ref={dark} args={[geo.dark, mat("#24292c", { rough: 0.5 }), cars.length]} frustumCulled={false} />
    </group>
  );
}

/** Pejalan kaki chibi di trotoar depan rumah makan & alun-alun supermarket. */
function Walkers({ count, xmas }: { count: number; xmas: boolean }) {
  const routes = useMemo(() => {
    const r = rng(23);
    return Array.from({ length: count }, (_, i) => {
      const nearShop = i % 3 === 2;
      if (nearShop) { const z = ROAD2_Z - 8 - r() * 6; return { a: [MARKET.x - 18 + r() * 8, z] as [number, number], b: [MARKET.x + 10 + r() * 8, z] as [number, number], i }; }
      const z = i % 2 ? ROAD_Z - 5 - r() * 1.4 : ROAD_Z + 5 + r() * 1.4;
      const x0 = -40 + r() * 30;
      return { a: [x0, z] as [number, number], b: [x0 + 40 + r() * 30, z] as [number, number], i };
    });
  }, [count]);
  return <>{routes.map((w) => <Stroll key={w.i} a={w.a} b={w.b} look={lookFor(w.i % 2 ? "dress" : w.i % 3 ? "casual" : "suit", 50 + w.i * 11, xmas)} speed={1 + (w.i % 3) * 0.15} />)}</>;
}

/** Grand Pangan Market: gedung tiga lantai kaca & batu dengan papan nama, kanopi, dan parkir. */
export function Market() {
  const sign = useCanvasTex(1024, 180, (g) => {
    g.fillStyle = "#1d1418"; g.fillRect(0, 0, 1024, 180);
    g.strokeStyle = "#d4a857"; g.lineWidth = 6; g.strokeRect(10, 10, 1004, 160);
    g.fillStyle = "#f6e7bf"; g.font = `italic 600 84px ${SERIF}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("Grand Pangan", 512, 74);
    g.fillStyle = "#d4a857"; g.font = `600 28px ${SANS}`; g.fillText("M A R K E T   ·   S E G A R   S E T I A P   H A R I", 512, 140);
  }, []);
  const { x, z } = MARKET;
  return (
    <group position={[x, 0, z]}>
      {[0, 1, 2].map((lv) => (
        <group key={lv} position={[0, lv * 5.5, 0]}>
          <B p={[0, 0, 0]} s={[56, 5.5, 36]} c="#efe7da" />
          <B p={[0, 0, 18.05]} s={[50, lv === 0 ? 4.2 : 3.8, 0.12]} c="#8fb3b8" o={{ opacity: 0.75, rough: 0.05, metal: 0.4 }} cast={false} />
          {Array.from({ length: 11 }).map((_, k) => <B key={k} p={[-25 + k * 5, 0, 18.15]} s={[0.25, 5.5, 0.25]} c="#1d1418" cast={false} />)}
          <B p={[0, lv === 0 ? 4.25 : 3.85, 18.12]} s={[56.2, 0.3, 0.4]} c="#d6c7b2" cast={false} />
          <B p={[0, 5.3, 18.2]} s={[56.4, 0.2, 0.5]} c="#d4a857" o={{ metal: 0.9, rough: 0.3 }} cast={false} />
        </group>
      ))}
      <B p={[0, 16.5, 0]} s={[57, 0.6, 37]} c="#1d1418" />
      <mesh position={[0, 13.9, 18.4]}><planeGeometry args={[26, 4.6]} /><meshBasicMaterial map={sign} toneMapped={false} /></mesh>
      {/* kanopi pintu masuk */}
      <B p={[0, 4.4, 21.5]} s={[18, 0.25, 7]} c="#1d1418" />
      <B p={[0, 4.35, 25]} s={[18.1, 0.12, 0.1]} c="#d4a857" o={{ metal: 0.9, rough: 0.3 }} cast={false} />
      {[-8.6, 8.6].map((px) => <B key={px} p={[px, 0, 24.6]} s={[0.3, 4.4, 0.3]} c="#d4a857" o={{ metal: 0.9, rough: 0.3 }} />)}
      {/* alun-alun & parkir */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 27]} material={mat("#cbbfae", { rough: 0.9 })}><planeGeometry args={[60, 18]} /></mesh>
      {Array.from({ length: 12 }).map((_, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-27 + i * 5, 0.02, 31]} material={mat("#efe9d8")}><planeGeometry args={[0.15, 6]} /></mesh>)}
      {[-22, -12, 13, 23].map((px, i) => <B key={px} p={[px, 0, 31]} s={[1.8, 1.4, 4]} c={["#f2efe8", "#2d3e5a", "#7a1f3a", "#1f4a3c"][i]} />)}
      {[-14, -6, 6, 14].map((px) => <group key={"p" + px}><B p={[px, 0, 22.5]} s={[1.2, 0.5, 1.2]} c="#1d1418" /><mesh position={[px, 1.0, 22.5]} material={mat("#3f6a46")}><sphereGeometry args={[0.6, 12, 10]} /></mesh></group>)}
    </group>
  );
}
