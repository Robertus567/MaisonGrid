import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { B, C, mat } from "./parts";
import { useCanvasTex, SERIF, SANS } from "./tex";
import { STOREY } from "./layout";

/* Kota di sekitar rumah makan. Semua yang berulang memakai InstancedMesh: ratusan benda, belasan draw call. */
export const MARKET = { x: 92, z: -96 }; // pusat supermarket
const ROAD_Z = 16, ROAD2_Z = -60, ROAD_X = 44;

function rng(seed: number) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }

export function City({ floors, name, quality, marketShell = true }: { floors: number; name: string; quality: "low" | "high"; marketShell?: boolean }) {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow material={mat("#c9c2b3")}><planeGeometry args={[420, 420]} /></mesh>
      <Roads />
      <Blocks quality={quality} />
      <Trees />
      <Cars count={quality === "high" ? 26 : 14} />
      <Walkers count={quality === "high" ? 26 : 12} />
      {marketShell && <Market />}
    </group>
  );
}

function Roads() {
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
      <B p={[0, 0, ROAD_Z - 5.75]} s={[420, 0.14, 3.5]} c="#bdb3a2" cast={false} />
      <B p={[0, 0, ROAD_Z + 5.75]} s={[420, 0.14, 3.5]} c="#bdb3a2" cast={false} />
      <B p={[0, 0, ROAD2_Z - 5.75]} s={[420, 0.14, 3.5]} c="#bdb3a2" cast={false} />
      <B p={[0, 0, ROAD2_Z + 5.75]} s={[420, 0.14, 3.5]} c="#bdb3a2" cast={false} />
      {/* zebra cross di depan rumah makan */}
      {Array.from({ length: 8 }).map((_, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-3.5 + i, 0.012, ROAD_Z]} material={mat("#f3efe4")}><planeGeometry args={[0.5, 7]} /></mesh>)}
    </group>
  );
}

/** Gedung rumah makan: tinggi mengikuti jumlah lantai (maks 5 divisualkan). */
export function Building({ floors, name, base }: { floors: number; name: string; base?: boolean }) {
  const n = Math.max(1, Math.min(5, floors));
  const sign = useCanvasTex(1024, 160, (g) => {
    g.fillStyle = "#1f4a3a"; g.fillRect(0, 0, 1024, 160);
    g.fillStyle = "#e8cf98"; g.font = `600 78px ${SERIF}`; g.textAlign = "center"; g.textBaseline = "middle";
    let s = 78; while (g.measureText(name).width > 940 && s > 30) { s -= 4; g.font = `600 ${s}px ${SERIF}`; }
    g.fillText(name, 512, 84);
  }, [name]);
  return (
    <group>
      {Array.from({ length: n }).map((_, i) => (
        <group key={i} position={[0, i * STOREY, 0]}>
          {i > 0 && <B p={[0, 0, 0]} s={[24.4, 0.3, 16.4]} c="#e7dfd0" />}
          {/* fasad: dinding samping & belakang solid, depan kaca */}
          <B p={[0, i === 0 ? 0 : 0.3, -8]} s={[24.2, STOREY - (i === 0 ? 0 : 0.3), 0.25]} c="#e9e0cf" />
          <B p={[-12, i === 0 ? 0 : 0.3, 0]} s={[0.25, STOREY - (i === 0 ? 0 : 0.3), 16]} c="#e9e0cf" />
          <B p={[12, i === 0 ? 0 : 0.3, 0]} s={[0.25, STOREY - (i === 0 ? 0 : 0.3), 16]} c="#e9e0cf" />
          <B p={[0, i === 0 ? 0 : 0.3, 8]} s={[23.8, STOREY - 0.6, 0.1]} c="#9fc1c4" o={{ opacity: 0.55, rough: 0.08, metal: 0.2 }} cast={false} />
          {Array.from({ length: 7 }).map((_, k) => <B key={k} p={[-12 + k * 4, 0, 8.05]} s={[0.2, STOREY, 0.2]} c={C.forest} />)}
          <B p={[0, STOREY - 0.3, 8.05]} s={[24.4, 0.3, 0.25]} c={C.forest} />
        </group>
      ))}
      {!base && <B p={[0, n * STOREY, 0]} s={[24.6, 0.35, 16.6]} c="#d8cdb9" />}
      {!base && <B p={[0, n * STOREY + 0.35, -6]} s={[3, 1.2, 2.4]} c="#b9ae9b" />}
      {/* papan nama & kanopi */}
      {!base && <mesh position={[0, STOREY - 0.3, 8.3]}><planeGeometry args={[11, 1.7]} /><meshBasicMaterial map={sign} toneMapped={false} /></mesh>}
      <B p={[0, 2.5, 9]} s={[7, 0.12, 1.8]} c={C.brass} />
      <B p={[0, -0.01, 9.4]} s={[24.4, 0.02, 2.6]} c="#d1c6b2" cast={false} />
    </group>
  );
}

function Blocks({ quality }: { quality: "low" | "high" }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const items = useMemo(() => {
    const r = rng(7);
    const out: { x: number; z: number; w: number; d: number; h: number; c: THREE.Color }[] = [];
    const tones = ["#d9cbb3", "#c9b9a0", "#b7c0bd", "#d2c2b8", "#c1b49c", "#a9b4ae", "#e0d6c3", "#bfa98e"];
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
    g.fillStyle = "#6f7f86";
    for (let y = 8; y < 128; y += 32) for (let x = 6; x < 64; x += 20) g.fillRect(x, y, 12, 16);
  }, []);
  useLayoutEffect(() => {
    const m = ref.current!; const o = new THREE.Object3D();
    items.forEach((b, i) => { o.position.set(b.x, b.h / 2, b.z); o.scale.set(b.w, b.h, b.d); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, b.c); });
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2, 3);
  }, [items, tex]);
  return <instancedMesh ref={ref} args={[undefined, undefined, items.length]} castShadow={false} receiveShadow><boxGeometry /><meshStandardMaterial map={tex} roughness={0.9} /></instancedMesh>;
}

function Trees() {
  const trunk = useRef<THREE.InstancedMesh>(null);
  const crown = useRef<THREE.InstancedMesh>(null);
  const pts = useMemo(() => {
    const out: [number, number][] = [];
    for (let x = -150; x <= 150; x += 12) { if (Math.abs(x) > 14) out.push([x, ROAD_Z - 6.6]); out.push([x + 6, ROAD_Z + 6.6]); out.push([x, ROAD2_Z + 6.6]); }
    return out;
  }, []);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    pts.forEach(([x, z], i) => {
      o.position.set(x, 1, z); o.scale.set(0.18, 2, 0.18); o.updateMatrix(); trunk.current!.setMatrixAt(i, o.matrix);
      o.position.set(x, 2.8, z); o.scale.setScalar(1.3 + ((i * 37) % 10) / 20); o.updateMatrix(); crown.current!.setMatrixAt(i, o.matrix);
    });
    trunk.current!.instanceMatrix.needsUpdate = crown.current!.instanceMatrix.needsUpdate = true;
  }, [pts]);
  return (
    <group>
      <instancedMesh ref={trunk} args={[undefined, mat("#6b4b33"), pts.length]}><cylinderGeometry args={[1, 1, 1, 6]} /></instancedMesh>
      <instancedMesh ref={crown} args={[undefined, mat("#5f8a52"), pts.length]}><icosahedronGeometry args={[1, 0]} /></instancedMesh>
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
    const tones = ["#b0392a", "#f2efe8", "#2d5b86", "#1b1e1a", "#a8792e", "#6f7679", "#3d6b54", "#d9d2c3"];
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
    const tones = ["#2d5b86", "#b0392a", "#3d6b54", "#a8792e", "#5b4a6e", "#d9d2c3", "#1b1e1a"];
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
