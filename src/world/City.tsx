import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { B, C, mat } from "./parts";
import { useCanvasTex, SERIF, SANS } from "./tex";
import { STOREY } from "./layout";
import { StreetLamps, StringLights, Wreath, XmasTree, PASTEL } from "./decor";

/* Kota di sekitar rumah makan. Semua yang berulang memakai InstancedMesh: ratusan benda, belasan draw call. */
export const MARKET = { x: 92, z: -96 }; // pusat supermarket
const ROAD_Z = 16, ROAD2_Z = -60, ROAD_X = 44;

function rng(seed: number) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }

export function City({ quality, marketShell = true, night = false, xmas = false }: { floors: number; name: string; quality: "low" | "high"; marketShell?: boolean; night?: boolean; xmas?: boolean }) {
  const lamps = useMemo(() => { const o: [number, number][] = []; for (let x = -150; x <= 150; x += 18) { o.push([x + 3, ROAD_Z - 4.6], [x + 12, ROAD_Z + 4.6], [x + 6, ROAD2_Z + 4.6]); } return o; }, []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow material={mat(xmas ? "#f1f5fa" : night ? "#56607a" : "#bfe0b4")}><planeGeometry args={[420, 420]} /></mesh>
      <Roads xmas={xmas} />
      <Blocks quality={quality} night={night} xmas={xmas} />
      <Trees xmas={xmas} />
      <StreetLamps pts={lamps} night={night} />
      <Cars count={quality === "high" ? 26 : 14} />
      <Walkers count={quality === "high" ? 26 : 12} />
      {marketShell && <Market />}
    </group>
  );
}

function Roads({ xmas }: { xmas: boolean }) {
  const walk = xmas ? "#e6ebf1" : "#efc9cf";
  const dash = useMemo(() => Array.from({ length: 40 }, (_, i) => -200 + i * 10), []);
  return (
    <group>
      {/* jalan depan, jalan belakang, jalan melintang */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, ROAD_Z]} material={mat("#45474a", { rough: 0.95 })}><planeGeometry args={[420, 8]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, ROAD2_Z]} material={mat("#45474a", { rough: 0.95 })}><planeGeometry args={[420, 8]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[ROAD_X, 0.002, -60]} material={mat("#45474a", { rough: 0.95 })}><planeGeometry args={[8, 420]} /></mesh>
      {dash.map((x) => <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.01, ROAD_Z]} material={mat("#efe9d8")}><planeGeometry args={[3, 0.18]} /></mesh>)}
      {dash.map((x) => <mesh key={"b" + x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.01, ROAD2_Z]} material={mat("#efe9d8")}><planeGeometry args={[3, 0.18]} /></mesh>)}
      {/* trotoar */}
      <B p={[0, 0, ROAD_Z - 5.75]} s={[420, 0.14, 3.5]} c={walk} cast={false} />
      <B p={[0, 0, ROAD_Z + 5.75]} s={[420, 0.14, 3.5]} c={walk} cast={false} />
      <B p={[0, 0, ROAD2_Z - 5.75]} s={[420, 0.14, 3.5]} c={walk} cast={false} />
      <B p={[0, 0, ROAD2_Z + 5.75]} s={[420, 0.14, 3.5]} c={walk} cast={false} />
      {/* zebra cross di depan rumah makan */}
      {Array.from({ length: 8 }).map((_, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-3.5 + i, 0.012, ROAD_Z]} material={mat("#f3efe4")}><planeGeometry args={[0.5, 7]} /></mesh>)}
    </group>
  );
}

/** Gedung rumah makan: tinggi mengikuti jumlah lantai (maks 5 divisualkan). */
export function Building({ floors, name, base, night = false, xmas = false }: { floors: number; name: string; base?: boolean; night?: boolean; xmas?: boolean }) {
  const n = Math.max(1, Math.min(5, floors));
  const sign = useCanvasTex(1024, 160, (g) => {
    const gr = g.createLinearGradient(0, 0, 1024, 0); gr.addColorStop(0, "#5b2a5e"); gr.addColorStop(0.5, "#8a3b6e"); gr.addColorStop(1, "#5b2a5e");
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 160);
    g.strokeStyle = "#e8c06a"; g.lineWidth = 6; g.strokeRect(10, 10, 1004, 140);
    g.fillStyle = "#f6dc9c"; g.font = `600 78px ${SERIF}`; g.textAlign = "center"; g.textBaseline = "middle";
    let s = 78; while (g.measureText(name).width > 940 && s > 30) { s -= 4; g.font = `600 ${s}px ${SERIF}`; }
    g.fillText(name, 512, 84);
  }, [name]);
  return (
    <group>
      {Array.from({ length: n }).map((_, i) => (
        <group key={i} position={[0, i * STOREY, 0]}>
          {i > 0 && <B p={[0, 0, 0]} s={[24.4, 0.3, 16.4]} c="#e7dfd0" />}
          {/* fasad: dinding samping & belakang solid, depan kaca */}
          <B p={[0, i === 0 ? 0 : 0.3, -8]} s={[24.2, STOREY - (i === 0 ? 0 : 0.3), 0.25]} c="#f7e4e9" />
          <B p={[-12, i === 0 ? 0 : 0.3, 0]} s={[0.25, STOREY - (i === 0 ? 0 : 0.3), 16]} c="#f7e4e9" />
          <B p={[12, i === 0 ? 0 : 0.3, 0]} s={[0.25, STOREY - (i === 0 ? 0 : 0.3), 16]} c="#f7e4e9" />
          <B p={[0, i === 0 ? 0 : 0.3, 8]} s={[23.8, STOREY - 0.6, 0.1]} c={night ? "#ffd99a" : "#a9d6e6"} o={{ opacity: night ? 0.45 : 0.5, rough: 0.08, metal: 0.2, emissive: night ? "#a8722e" : undefined }} cast={false} />
          {Array.from({ length: 7 }).map((_, k) => <B key={k} p={[-12 + k * 4, 0, 8.05]} s={[0.2, STOREY, 0.2]} c="#7b3f73" />)}
          <B p={[0, STOREY - 0.3, 8.05]} s={[24.4, 0.3, 0.25]} c="#7b3f73" />
          <B p={[0, STOREY - 0.36, 8.12]} s={[24.4, 0.06, 0.2]} c={PASTEL.gold} o={{ metal: 0.6, rough: 0.3 }} cast={false} />
        </group>
      ))}
      {!base && <B p={[0, n * STOREY, 0]} s={[24.6, 0.35, 16.6]} c={xmas ? "#ffffff" : "#e7c6d3"} />}
      {!base && <B p={[0, n * STOREY + 0.35, -6]} s={[3, 1.2, 2.4]} c={xmas ? "#f4f7fb" : "#cfa7b9"} />}
      {!base && <StringLights a={[-12.2, n * STOREY + 0.1, 8.35]} b={[12.2, n * STOREY + 0.1, 8.35]} n={28} sag={0.25} night={night} />}
      {/* papan nama & kanopi */}
      {!base && <mesh position={[0, STOREY - 0.3, 8.3]}><planeGeometry args={[11, 1.7]} /><meshBasicMaterial map={sign} toneMapped={false} /></mesh>}
      {/* kanopi bergaris */}
      {Array.from({ length: 10 }).map((_, k) => <B key={k} p={[-3.15 + k * 0.7, 2.45, 9]} s={[0.7, 0.14, 1.9]} c={k % 2 ? "#ffffff" : "#e5637f"} />)}
      <B p={[0, 2.38, 9.95]} s={[7.1, 0.12, 0.06]} c={PASTEL.gold} />
      {xmas && !base && <Wreath p={[0, 2.0, 8.2]} />}
      {xmas && <XmasTree p={[-5, 0, 10.6]} s={1.1} night={night} />}
      {[-3.6, 3.6].map((x) => <group key={x}><B p={[x, 0, 9.6]} s={[0.7, 0.5, 0.7]} c="#7b3f73" /><mesh position={[x, 0.95, 9.6]} material={mat("#3f8a5a")}><sphereGeometry args={[0.5, 10, 8]} /></mesh></group>)}
      <B p={[0, -0.01, 9.4]} s={[24.4, 0.02, 2.6]} c={xmas ? "#eef2f7" : "#f0d8de"} cast={false} />
    </group>
  );
}

function Blocks({ quality, night, xmas }: { quality: "low" | "high"; night: boolean; xmas: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const caps = useRef<THREE.InstancedMesh>(null);
  const items = useMemo(() => {
    const r = rng(7);
    const out: { x: number; z: number; w: number; d: number; h: number; c: THREE.Color }[] = [];
    const tones = ["#f4b6c2", "#b8e0d2", "#f9e2ae", "#c7b8ea", "#a8d8f0", "#f7c59f", "#e8a6c8", "#9fd8cb", "#ffd6a5", "#cdb4db"];
    const step = quality === "high" ? 15 : 19;
    for (let x = -180; x <= 180; x += step)
      for (let z = -180; z <= 70; z += step) {
        const near = (v: number, c: number, m: number) => Math.abs(v - c) < m;
        if (near(z, ROAD_Z, 13) || near(z, ROAD2_Z, 13) || near(x, ROAD_X, 13)) continue;
        if (Math.abs(x) < 24 && z > -26 && z < 12) continue;
        if (x > -16 && x < 70 && z > 12 && z < 80) continue; // sudut pandang kamera ke gedung tetap terbuka
        if (x > MARKET.x - 44 && x < MARKET.x + 44 && z > MARKET.z - 40 && z < ROAD2_Z - 6) continue;
        const w = 8 + r() * 5, d = 8 + r() * 5;
        const far = Math.hypot(x, z) > 110;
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
    for (let x = -150; x <= 150; x += 12) { if (Math.abs(x) > 14) out.push([x, ROAD_Z - 6.6]); out.push([x + 6, ROAD_Z + 6.6]); out.push([x, ROAD2_Z + 6.6]); }
    return out;
  }, []);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    pts.forEach(([x, z], i) => {
      o.position.set(x, 1, z); o.scale.set(0.18, 2, 0.18); o.updateMatrix(); trunk.current!.setMatrixAt(i, o.matrix);
      const sc = 1.3 + ((i * 37) % 10) / 20;
      o.position.set(x, 2.8, z); o.scale.setScalar(sc); o.updateMatrix(); crown.current!.setMatrixAt(i, o.matrix);
      crown.current!.setColorAt(i, new THREE.Color(xmas ? (i % 2 ? "#2f7d4f" : "#3e9160") : ["#7cc47f", "#5fae6e", "#f3a6c0", "#8fd3a8"][i % 4]));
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
    const tones = ["#e5637f", "#ffffff", "#4fa3e0", "#f6c453", "#8fd3bf", "#b9a3e3", "#ff9671", "#3b3a4a"];
    return Array.from({ length: count }, (_, i) => {
      const lane = i % 5; // 0,1: jalan depan; 2: jalan belakang; 3,4: jalan melintang
      return { lane, t: r() * 400, speed: 7 + r() * 6, c: new THREE.Color(tones[i % tones.length]) };
    });
  }, [count]);
  useLayoutEffect(() => { cars.forEach((c, i) => body.current!.setColorAt(i, c.c)); body.current!.instanceColor!.needsUpdate = true; }, [cars]);
  const o = useMemo(() => new THREE.Object3D(), []);
  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05);
    cars.forEach((c, i) => {
      c.t = (c.t + c.speed * d) % 400;
      const s = c.t - 200;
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

function Walkers({ count }: { count: number }) {
  const body = useRef<THREE.InstancedMesh>(null);
  const head = useRef<THREE.InstancedMesh>(null);
  const ppl = useMemo(() => {
    const r = rng(23);
    const tones = ["#e5637f", "#4fa3e0", "#3fa7a0", "#f6c453", "#7b3f73", "#ff9671", "#b9a3e3"];
    return Array.from({ length: count }, (_, i) => ({ side: i % 3, x: (r() - 0.5) * 240, dir: r() > 0.5 ? 1 : -1, speed: 1 + r() * 0.6, c: new THREE.Color(tones[i % tones.length]), ph: r() * 6 }));
  }, [count]);
  useLayoutEffect(() => { ppl.forEach((p, i) => body.current!.setColorAt(i, p.c)); body.current!.instanceColor!.needsUpdate = true; }, [ppl]);
  const o = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }, dt) => {
    const d = Math.min(dt, 0.05);
    ppl.forEach((p, i) => {
      p.x += p.dir * p.speed * d;
      if (p.x > 120) p.x = -120; if (p.x < -120) p.x = 120;
      const z = p.side === 0 ? ROAD_Z - 5 - (i % 2) * 1.2 : p.side === 1 ? ROAD_Z + 5 + (i % 2) * 1.2 : ROAD2_Z + 5.5;
      const bob = Math.abs(Math.sin(clock.elapsedTime * 6 + p.ph)) * 0.06;
      o.position.set(p.x, 0.14 + 0.75 + bob, z); o.rotation.set(0, p.dir > 0 ? Math.PI / 2 : -Math.PI / 2, 0); o.scale.set(0.42, 1.5, 0.3); o.updateMatrix();
      body.current!.setMatrixAt(i, o.matrix);
      o.position.y = 0.14 + 1.72 + bob; o.scale.setScalar(0.17); o.updateMatrix();
      head.current!.setMatrixAt(i, o.matrix);
    });
    body.current!.instanceMatrix.needsUpdate = head.current!.instanceMatrix.needsUpdate = true;
  });
  return (
    <group>
      <instancedMesh ref={body} args={[undefined, undefined, ppl.length]} frustumCulled={false}><capsuleGeometry args={[0.5, 0.5, 3, 8]} /><meshStandardMaterial roughness={0.8} /></instancedMesh>
      <instancedMesh ref={head} args={[undefined, mat("#c69a74"), ppl.length]} frustumCulled={false}><sphereGeometry args={[1, 10, 8]} /></instancedMesh>
    </group>
  );
}

/** Grand Pangan Market: tampak luar supermarket tujuan belanja. */
export function Market() {
  const sign = useCanvasTex(1024, 180, (g) => {
    g.fillStyle = "#f7f3ec"; g.fillRect(0, 0, 1024, 180);
    g.fillStyle = "#b0392a"; g.font = `700 86px ${SANS}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("GRAND PANGAN", 512, 72);
    g.fillStyle = "#1f4a3a"; g.font = `600 34px ${SANS}`; g.fillText("M A R K E T  ·  segar setiap hari", 512, 144);
  }, []);
  const { x, z } = MARKET;
  return (
    <group position={[x, 0, z]}>
      <B p={[0, 0, 0]} s={[56, 11, 36]} c="#efe8db" />
      <B p={[0, 11, 0]} s={[57, 0.6, 37]} c="#b0392a" />
      <B p={[0, 0, 18.05]} s={[40, 5, 0.1]} c="#9fc1c4" o={{ opacity: 0.6, rough: 0.08, metal: 0.2 }} cast={false} />
      <mesh position={[0, 8, 18.1]}><planeGeometry args={[30, 5.3]} /><meshBasicMaterial map={sign} toneMapped={false} /></mesh>
      <B p={[0, 5, 21]} s={[20, 0.3, 6]} c="#b0392a" />
      {[-9, 9].map((px) => <B key={px} p={[px, 0, 23.6]} s={[0.3, 5, 0.3]} c="#e9e0cf" />)}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 30]} material={mat("#55585b")}><planeGeometry args={[60, 20]} /></mesh>
      {Array.from({ length: 12 }).map((_, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-27 + i * 5, 0.02, 30]} material={mat("#efe9d8")}><planeGeometry args={[0.15, 6]} /></mesh>)}
      {[-22, -12, 3, 18].map((px, i) => <B key={px} p={[px, 0, 30]} s={[1.8, 1.4, 4]} c={["#f2efe8", "#2d5b86", "#a8792e", "#3d6b54"][i]} />)}
    </group>
  );
}
