import { useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

/* Bahan & perabot interior "brasserie" gelap-mewah: parket chevron walnut, marmer Calacatta & Nero,
   dinding beludru damask bordeaux, panel walnut berlis emas, lampu gantung kristal kuningan.
   Semua tekstur digambar sendiri di kanvas (tanpa aset luar) dan dipakai bersama lewat cache. */

type V3 = [number, number, number];
function rng(seed: number) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }

const texCache = new Map<string, THREE.CanvasTexture>();
export function ctex(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, r: () => number) => void, color = true) {
  let t = texCache.get(key);
  if (t) return t;
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d")!, rng(key.length * 977 + w));
  t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  texCache.set(key, t);
  return t;
}

/* ---------- tekstur ---------- */
function veins(g: CanvasRenderingContext2D, r: () => number, w: number, h: number, col: string, n: number, width: number) {
  g.strokeStyle = col; g.lineCap = "round";
  for (let i = 0; i < n; i++) {
    let x = r() * w, y = r() * h, a = r() * Math.PI * 2;
    g.lineWidth = width * (0.4 + r());
    g.globalAlpha = 0.25 + r() * 0.5;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 60; k++) { a += (r() - 0.5) * 0.6; x += Math.cos(a) * 9; y += Math.sin(a) * 9; g.lineTo(x, y); if (r() < 0.04) g.lineWidth *= 0.7; }
    g.stroke();
  }
  g.globalAlpha = 1;
}
function marble(base: [string, string], vein: string, seedKey: string) {
  return ctex("marble" + seedKey, 512, 512, (g, r) => {
    const gr = g.createLinearGradient(0, 0, 512, 512); gr.addColorStop(0, base[0]); gr.addColorStop(1, base[1]);
    g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.05})`; g.beginPath(); g.arc(r() * 512, r() * 512, 20 + r() * 90, 0, 7); g.fill(); }
    veins(g, r, 512, 512, vein, 7, 2.2);
    veins(g, r, 512, 512, vein, 16, 0.7);
  });
}
export const TEX = {
  get parquet() {
    return ctex("parquet", 512, 512, (g, r) => {
      const S = 64, T = 32;
      const tones = ["#5a3421", "#4c2b1b", "#663d27", "#3f2416", "#6d432b", "#553220"];
      g.fillStyle = "#2a160d"; g.fillRect(0, 0, 512, 512);
      for (let s = 0; s < 8; s++) {
        const x0 = s * S, up = s % 2 === 0;
        for (let y = -S - T; y < 512 + S; y += T) {
          const yl = up ? y : y - S, yr = up ? y - S : y;
          g.fillStyle = tones[Math.floor(r() * tones.length)];
          g.beginPath(); g.moveTo(x0 + 1, yl + 1); g.lineTo(x0 + S - 1, yr + 1); g.lineTo(x0 + S - 1, yr + T - 1); g.lineTo(x0 + 1, yl + T - 1); g.closePath(); g.fill();
          g.strokeStyle = "rgba(20,8,4,.35)"; g.lineWidth = 0.8;
          for (let k = 0; k < 3; k++) { const o = 6 + r() * (T - 12); g.beginPath(); g.moveTo(x0 + 3, yl + o); g.lineTo(x0 + S - 3, yr + o + (r() - 0.5) * 3); g.stroke(); }
          g.fillStyle = "rgba(255,220,180,.05)"; g.beginPath(); g.moveTo(x0 + 1, yl + 1); g.lineTo(x0 + S - 1, yr + 1); g.lineTo(x0 + S - 1, yr + 5); g.lineTo(x0 + 1, yl + 5); g.fill();
        }
      }
    });
  },
  get marbleW() { return marble(["#f3eee8", "#e2d9cf"], "#8d8177", "W"); },
  get marbleN() { return marble(["#1d1a1c", "#121012"], "#d8cfc4", "N"); },
  get marbleG() { return marble(["#1f3a30", "#12251e"], "#cfe0d3", "G"); },
  get marbleR() { return marble(["#e9cfcf", "#d8b5b8"], "#a07a80", "R"); },
  get bistro() {
    return ctex("bistro", 256, 256, (g) => {
      g.fillStyle = "#1a1416"; g.fillRect(0, 0, 256, 256);
      const s = 32, c = 9;
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
        const px = x * s, py = y * s;
        g.fillStyle = (x + y) % 7 === 0 ? "#e9dccc" : "#f4ede3";
        g.beginPath(); g.moveTo(px + c, py + 1); g.lineTo(px + s - c, py + 1); g.lineTo(px + s - 1, py + c); g.lineTo(px + s - 1, py + s - c); g.lineTo(px + s - c, py + s - 1); g.lineTo(px + c, py + s - 1); g.lineTo(px + 1, py + s - c); g.lineTo(px + 1, py + c); g.closePath(); g.fill();
      }
    });
  },
  get damask() {
    return ctex("damask", 256, 256, (g, r) => {
      g.fillStyle = "#4a1222"; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,200,210" : "0,0,0"},${r() * 0.05})`; g.fillRect(r() * 256, r() * 256, 2, 2); }
      const motif = (cx: number, cy: number) => {
        g.save(); g.translate(cx, cy);
        g.fillStyle = "rgba(120,36,60,.55)"; g.strokeStyle = "rgba(214,170,100,.22)"; g.lineWidth = 1.2;
        g.beginPath(); g.ellipse(0, 0, 14, 30, 0, 0, 7); g.fill(); g.stroke();
        for (const sx of [-1, 1]) {
          g.beginPath(); g.moveTo(0, 18); g.bezierCurveTo(sx * 30, 10, sx * 34, -22, sx * 12, -34); g.bezierCurveTo(sx * 24, -12, sx * 18, 6, 0, 18); g.fill(); g.stroke();
          g.beginPath(); g.arc(sx * 30, 20, 5, 0, 7); g.fill();
        }
        g.beginPath(); g.moveTo(0, -38); g.lineTo(6, -48); g.lineTo(0, -58); g.lineTo(-6, -48); g.closePath(); g.fill(); g.stroke();
        g.restore();
      };
      for (const [x, y] of [[64, 70], [192, 198], [192, -58], [-64, 198], [320, 198], [64, 326]]) motif(x, y);
    });
  },
  get wainscot() {
    return ctex("wainscot", 256, 256, (g, r) => {
      g.fillStyle = "#2e1a12"; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${r() > 0.5 ? "90,55,35" : "20,10,6"},.35)`; g.lineWidth = 1; const y = r() * 256; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + 3, 170, y - 3, 256, y + (r() - 0.5) * 4); g.stroke(); }
      g.strokeStyle = "#c9a25c"; g.lineWidth = 2; g.strokeRect(22, 26, 212, 204);
      g.strokeStyle = "rgba(0,0,0,.55)"; g.lineWidth = 6; g.strokeRect(30, 34, 196, 188);
      g.strokeStyle = "rgba(255,210,160,.08)"; g.lineWidth = 3; g.strokeRect(36, 40, 184, 176);
    });
  },
  get walnut() {
    return ctex("walnut", 256, 256, (g, r) => {
      g.fillStyle = "#3b2216"; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 140; i++) { g.strokeStyle = `rgba(${r() > 0.5 ? "110,66,40" : "22,10,5"},${0.2 + r() * 0.3})`; g.lineWidth = 0.5 + r() * 1.4; const y = r() * 256; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(90, y + (r() - 0.5) * 12, 170, y + (r() - 0.5) * 12, 256, y); g.stroke(); }
    });
  },
  get ceiling() {
    return ctex("ceiling", 256, 256, (g) => {
      g.fillStyle = "#24121a"; g.fillRect(0, 0, 256, 256);
      g.fillStyle = "#2f1722"; g.fillRect(14, 14, 228, 228);
      g.strokeStyle = "#b8904c"; g.lineWidth = 3; g.strokeRect(14, 14, 228, 228);
      g.strokeStyle = "rgba(184,144,76,.5)"; g.lineWidth = 1; g.strokeRect(28, 28, 200, 200);
      g.beginPath(); g.arc(128, 128, 26, 0, 7); g.stroke(); g.beginPath(); g.arc(128, 128, 14, 0, 7); g.stroke();
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; g.beginPath(); g.moveTo(128 + Math.cos(a) * 14, 128 + Math.sin(a) * 14); g.lineTo(128 + Math.cos(a) * 40, 128 + Math.sin(a) * 40); g.stroke(); }
    });
  },
  get velvet() {
    return ctex("velvet", 128, 128, (g, r) => {
      g.fillStyle = "#ffffff"; g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.12})`; g.fillRect(r() * 128, r() * 128, 2, 2); }
    });
  },
  get glow() {
    return ctex("glow", 128, 128, (g) => {
      const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, "rgba(255,236,200,1)"); gr.addColorStop(0.18, "rgba(255,206,140,.55)"); gr.addColorStop(0.5, "rgba(255,170,90,.12)"); gr.addColorStop(1, "rgba(255,150,80,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    });
  },
};

/* ---------- material ---------- */
const mc = new Map<string, THREE.Material>();
function memo<T extends THREE.Material>(k: string, make: () => T): T { let m = mc.get(k) as T | undefined; if (!m) { m = make(); mc.set(k, m); } return m; }
export const LM = {
  get gold() { return memo("gold", () => new THREE.MeshStandardMaterial({ color: "#d4a857", metalness: 1, roughness: 0.28 })); },
  get brass() { return memo("brass", () => new THREE.MeshStandardMaterial({ color: "#b8893f", metalness: 0.95, roughness: 0.36 })); },
  get copper() { return memo("copper", () => new THREE.MeshStandardMaterial({ color: "#c56b3c", metalness: 1, roughness: 0.3 })); },
  get chrome() { return memo("chrome", () => new THREE.MeshStandardMaterial({ color: "#d9dde0", metalness: 1, roughness: 0.18 })); },
  get steel() { return memo("steel", () => new THREE.MeshStandardMaterial({ color: "#9aa1a5", metalness: 0.85, roughness: 0.38 })); },
  get blackEnamel() { return memo("ben", () => new THREE.MeshStandardMaterial({ color: "#151214", metalness: 0.3, roughness: 0.25 })); },
  get bordeauxEnamel() { return memo("bre", () => new THREE.MeshStandardMaterial({ color: "#5e1428", metalness: 0.35, roughness: 0.28 })); },
  get walnut() { return memo("walnut", () => new THREE.MeshStandardMaterial({ map: TEX.walnut, roughness: 0.55, color: "#ffffff" })); },
  get walnutDark() { return memo("walnutD", () => new THREE.MeshStandardMaterial({ map: TEX.walnut, roughness: 0.5, color: "#a8a0a0" })); },
  get marbleW() { return memo("mW", () => new THREE.MeshStandardMaterial({ map: TEX.marbleW, roughness: 0.16, metalness: 0.02 })); },
  get marbleN() { return memo("mN", () => new THREE.MeshStandardMaterial({ map: TEX.marbleN, roughness: 0.14, metalness: 0.05 })); },
  get marbleG() { return memo("mG", () => new THREE.MeshStandardMaterial({ map: TEX.marbleG, roughness: 0.16 })); },
  get marbleR() { return memo("mR", () => new THREE.MeshStandardMaterial({ map: TEX.marbleR, roughness: 0.18 })); },
  get velvet() { return memo("velvet", () => new THREE.MeshPhysicalMaterial({ color: "#6e1830", roughness: 0.85, sheen: 1, sheenColor: new THREE.Color("#ff9ab0"), sheenRoughness: 0.45, map: TEX.velvet })); },
  get velvetGreen() { return memo("velvetG", () => new THREE.MeshPhysicalMaterial({ color: "#1f4a3c", roughness: 0.85, sheen: 1, sheenColor: new THREE.Color("#9fe0c4"), sheenRoughness: 0.45, map: TEX.velvet })); },
  get leather() { return memo("leather", () => new THREE.MeshStandardMaterial({ color: "#4a1a14", roughness: 0.42 })); },
  get linen() { return memo("linen", () => new THREE.MeshStandardMaterial({ color: "#f6efe4", roughness: 0.92 })); },
  get porcelain() { return memo("porc", () => new THREE.MeshStandardMaterial({ color: "#fbf8f2", roughness: 0.2 })); },
  get glass() { return memo("glass", () => new THREE.MeshStandardMaterial({ color: "#e8f1f2", roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.28, depthWrite: false })); },
  get window() { return memo("win", () => new THREE.MeshStandardMaterial({ color: "#d4e6ea", roughness: 0.03, metalness: 0.2, transparent: true, opacity: 0.16, depthWrite: false })); },
  get crystal() { return memo("crys", () => new THREE.MeshStandardMaterial({ color: "#fff6e6", roughness: 0.05, metalness: 0.2, emissive: new THREE.Color("#ffd9a0"), emissiveIntensity: 0.6, transparent: true, opacity: 0.85 })); },
  get bulb() { return memo("bulb", () => new THREE.MeshBasicMaterial({ color: "#fff1d0", toneMapped: false })); },
  get flame() { return memo("flame", () => new THREE.MeshBasicMaterial({ color: "#ffd58a", toneMapped: false })); },
  get wax() { return memo("wax", () => new THREE.MeshStandardMaterial({ color: "#f5ecdc", roughness: 0.6, emissive: new THREE.Color("#ffb867"), emissiveIntensity: 0.12 })); },
  get wine() { return memo("wine", () => new THREE.MeshStandardMaterial({ color: "#3a0c16", roughness: 0.12, metalness: 0.2 })); },
  get bottleG() { return memo("botG", () => new THREE.MeshStandardMaterial({ color: "#1d3a24", roughness: 0.1, metalness: 0.3 })); },
};

/* ---------- geometri bersama ---------- */
export const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 28),
  cyl8: new THREE.CylinderGeometry(1, 1, 1, 8),
  sph: new THREE.SphereGeometry(1, 20, 14),
  cone: new THREE.ConeGeometry(1, 1, 20),
  torus: new THREE.TorusGeometry(1, 0.06, 8, 40),
  oct: new THREE.OctahedronGeometry(1, 0),
  glassBowl: new THREE.LatheGeometry([new THREE.Vector2(0, 0), new THREE.Vector2(0.03, 0.01), new THREE.Vector2(0.038, 0.05), new THREE.Vector2(0.032, 0.09), new THREE.Vector2(0.03, 0.1)], 14),
  cloche: new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
};

const uvCache = new Map<string, THREE.BoxGeometry>();
/** Kotak dengan UV per meter (tekstur tidak melar di dinding panjang). */
export function uvBox(w: number, h: number, d: number, unit = 1.2) {
  const k = `${w.toFixed(2)}|${h.toFixed(2)}|${d.toFixed(2)}|${unit}`;
  let g = uvCache.get(k);
  if (g) return g;
  g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const dims: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] / unit, uv.getY(i) * dims[f][1] / unit); }
  uv.needsUpdate = true;
  uvCache.set(k, g);
  return g;
}

/* ---------- primitif ---------- */
export function X({ p, s, m, r, cast = true, onClick }: { p: V3; s: V3; m: THREE.Material; r?: number; cast?: boolean; onClick?: (e: any) => void }) {
  return <mesh geometry={GEO.box} material={m} position={[p[0], p[1] + s[1] / 2, p[2]]} scale={s} rotation={r ? [0, r, 0] : undefined} castShadow={cast} receiveShadow onClick={onClick} />;
}
export function Cy({ p, r, h, m, r2, seg }: { p: V3; r: number; h: number; m: THREE.Material; r2?: number; seg?: number }) {
  if (r2 !== undefined) return <mesh material={m} position={[p[0], p[1] + h / 2, p[2]]} castShadow receiveShadow><cylinderGeometry args={[r2, r, h, seg ?? 24]} /></mesh>;
  return <mesh geometry={seg === 8 ? GEO.cyl8 : GEO.cyl} material={m} position={[p[0], p[1] + h / 2, p[2]]} scale={[r, h, r]} castShadow receiveShadow />;
}
export function S({ p, r, m, s }: { p: V3; r: number; m: THREE.Material; s?: V3 }) {
  return <mesh geometry={GEO.sph} material={m} position={p} scale={s ? [s[0] * r, s[1] * r, s[2] * r] : r} castShadow />;
}
export function Grp({ p = [0, 0, 0], r = 0, children, s }: { p?: V3; r?: number; children: ReactNode; s?: number }) {
  return <group position={p} rotation={[0, r, 0]} scale={s}>{children}</group>;
}

/** Cahaya lembut (sprite aditif) untuk lampu & lilin. */
export function Glow({ p, s = 1, o = 1, color = "#ffd8a0" }: { p: V3; s?: number; o?: number; color?: string }) {
  const mt = useMemo(() => new THREE.SpriteMaterial({ map: TEX.glow, color, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), [color, o]);
  return <sprite material={mt} position={p} scale={[s, s, s]} />;
}

/** Lilin dalam gelas kuningan, nyala berkedip halus. */
export function Candle({ p, night }: { p: V3; night: boolean }) {
  const fl = useRef<THREE.Mesh>(null);
  const seed = useMemo(() => Math.random() * 10, []);
  useFrame(({ clock }) => { if (fl.current) { const t = clock.elapsedTime * 9 + seed; fl.current.scale.set(0.012, 0.03 + Math.sin(t) * 0.004 + Math.sin(t * 2.3) * 0.003, 0.012); } });
  return (
    <group position={p}>
      <Cy p={[0, 0, 0]} r={0.035} h={0.012} m={LM.brass} />
      <Cy p={[0, 0.012, 0]} r={0.026} h={0.07} m={LM.wax} />
      <mesh ref={fl} geometry={GEO.sph} material={LM.flame} position={[0, 0.11, 0]} scale={[0.012, 0.03, 0.012]} />
      <mesh geometry={GEO.cyl} material={LM.glass} position={[0, 0.06, 0]} scale={[0.045, 0.12, 0.045]} />
      <Glow p={[0, 0.11, 0]} s={night ? 0.55 : 0.32} o={night ? 0.9 : 0.55} />
    </group>
  );
}

/** Lampu gantung kristal kuningan dua tingkat. */
export function Chandelier({ p, night, light, s = 1, ceil = 3.4 }: { p: V3; night: boolean; light?: boolean; s?: number; ceil?: number }) {
  const arms = 8;
  const drop = ceil - p[1];
  return (
    <group position={p} scale={s}>
      <mesh geometry={GEO.cyl8} material={LM.brass} position={[0, drop / 2, 0]} scale={[0.012, drop, 0.012]} />
      <Cy p={[0, drop - 0.04, 0]} r={0.12} h={0.04} m={LM.gold} />
      <Cy p={[0, -0.05, 0]} r={0.05} h={0.5} m={LM.gold} r2={0.03} />
      <S p={[0, -0.08, 0]} r={0.07} m={LM.gold} />
      <mesh geometry={GEO.torus} material={LM.gold} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} scale={[0.48, 0.48, 0.48]} />
      <mesh geometry={GEO.torus} material={LM.gold} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.3, 0]} scale={[0.26, 0.26, 0.4]} />
      {Array.from({ length: arms }).map((_, i) => {
        const a = (i / arms) * Math.PI * 2, x = Math.cos(a) * 0.48, z = Math.sin(a) * 0.48;
        return (
          <group key={i}>
            <Cy p={[x, 0.02, z]} r={0.022} h={0.02} m={LM.gold} />
            <Cy p={[x, 0.04, z]} r={0.014} h={0.08} m={LM.wax} />
            <mesh geometry={GEO.sph} material={LM.bulb} position={[x, 0.15, z]} scale={[0.022, 0.04, 0.022]} />
            <mesh geometry={GEO.oct} material={LM.crystal} position={[Math.cos(a + 0.4) * 0.4, -0.12, Math.sin(a + 0.4) * 0.4]} scale={[0.025, 0.05, 0.025]} />
            <mesh geometry={GEO.oct} material={LM.crystal} position={[Math.cos(a) * 0.3, -0.22, Math.sin(a) * 0.3]} scale={[0.02, 0.045, 0.02]} />
            {i % 2 === 0 && <Glow p={[x, 0.16, z]} s={night ? 0.5 : 0.3} o={0.8} />}
          </group>
        );
      })}
      {Array.from({ length: 5 }).map((_, i) => { const a = (i / 5) * Math.PI * 2 + 0.3; return <mesh key={"t" + i} geometry={GEO.oct} material={LM.crystal} position={[Math.cos(a) * 0.18, 0.22, Math.sin(a) * 0.18]} scale={[0.018, 0.04, 0.018]} />; })}
      <mesh geometry={GEO.oct} material={LM.crystal} position={[0, -0.36, 0]} scale={[0.05, 0.1, 0.05]} />
      <Glow p={[0, 0.1, 0]} s={night ? 2.6 : 1.7} o={night ? 0.55 : 0.35} />
      {light && <pointLight position={[0, 0.05, 0]} color="#ffcf8f" intensity={night ? 7 : 4} distance={8.5} decay={1.6} />}
    </group>
  );
}

/** Lampu dinding kuningan dengan kap kain. */
export function Sconce({ p, r = 0, night }: { p: V3; r?: number; night: boolean }) {
  return (
    <group position={p} rotation={[0, r, 0]}>
      <X p={[0, -0.12, 0.02]} s={[0.1, 0.24, 0.03]} m={LM.gold} cast={false} />
      <mesh geometry={GEO.cyl8} material={LM.gold} position={[0, 0, 0.12]} rotation={[Math.PI / 2, 0, 0]} scale={[0.01, 0.22, 0.01]} />
      <mesh material={LM.linen} position={[0, 0.1, 0.22]}><cylinderGeometry args={[0.06, 0.1, 0.14, 16, 1, true]} /></mesh>
      <mesh geometry={GEO.sph} material={LM.bulb} position={[0, 0.06, 0.22]} scale={0.03} />
      <Glow p={[0, 0.08, 0.24]} s={night ? 1.1 : 0.7} o={0.7} />
    </group>
  );
}

/** Kursi bistro: rangka walnut, dudukan & sandaran beludru, kaki bertutup kuningan. */
export function VelvetChair({ p, r = 0, green }: { p: V3; r?: number; green?: boolean }) {
  const v = green ? LM.velvetGreen : LM.velvet;
  return (
    <group position={p} rotation={[0, r, 0]}>
      {[[-0.19, -0.17], [0.19, -0.17], [-0.19, 0.17], [0.19, 0.17]].map(([x, z], i) => (
        <group key={i}>
          <mesh material={LM.walnutDark} position={[x, 0.22, z]}><cylinderGeometry args={[0.02, 0.016, 0.44, 8]} /></mesh>
          <Cy p={[x, 0, z]} r={0.02} h={0.03} m={LM.brass} seg={8} />
        </group>
      ))}
      <X p={[0, 0.42, 0]} s={[0.46, 0.05, 0.42]} m={LM.walnutDark} />
      <mesh geometry={GEO.sph} material={v} position={[0, 0.49, 0.01]} scale={[0.23, 0.05, 0.21]} castShadow />
      <X p={[0, 0.46, -0.2]} s={[0.44, 0.5, 0.04]} m={LM.walnutDark} />
      <mesh geometry={GEO.sph} material={v} position={[0, 0.72, -0.17]} scale={[0.2, 0.2, 0.035]} castShadow />
      <mesh geometry={GEO.cyl8} material={LM.gold} position={[0, 0.97, -0.2]} rotation={[0, 0, Math.PI / 2]} scale={[0.012, 0.44, 0.012]} />
    </group>
  );
}

/** Posisi kursi di sekeliling meja (dipakai meja & tamu yang duduk). */
export function chairSpots(seats: number, r: number) {
  const long = seats > 4;
  const w = long ? r * 2.8 : r * 1.9, d = long ? r * 1.7 : r * 1.9;
  const out: { p: V3; r: number }[] = [];
  if (!long) {
    const ang = seats <= 2 ? [0, Math.PI] : [0, Math.PI / 2, Math.PI, -Math.PI / 2].slice(0, seats);
    ang.forEach((a) => out.push({ p: [Math.sin(a) * (r + 0.36), 0, -Math.cos(a) * (r + 0.36)], r: -a })); // kursi menghadap pusat meja
    return { out, w, d, long };
  }
  const per = Math.ceil(seats / 2);
  for (let i = 0; i < per; i++) {
    const x = -w / 2 + (w / per) * (i + 0.5);
    out.push({ p: [x, 0, -d / 2 - 0.3], r: 0 });
    if (out.length < seats) out.push({ p: [x, 0, d / 2 + 0.3], r: Math.PI });
  }
  return { out: out.slice(0, seats), w, d, long };
}

const FOOD = ["#c4642f", "#e6c15a", "#8a3b22", "#5f8a3a", "#d4893c", "#b2452f"];
/** Meja makan marmer berkaki kuningan, lengkap dengan piring berbibir emas, gelas, lilin. */
export function LuxeTable({ seats, r, ring, dishes = 0, dirty, night, pulse, quality }: { seats: number; r: number; ring: string; dishes?: number; dirty?: boolean; night: boolean; pulse?: boolean; quality: "low" | "high" }) {
  const { out, w, d, long } = chairSpots(seats, r);
  const ringRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => { if (pulse && ringRef.current) (ringRef.current.material as THREE.MeshBasicMaterial).opacity = 0.35 + Math.sin(clock.elapsedTime * 4) * 0.25; });
  const ringMat = useMemo(() => new THREE.MeshBasicMaterial({ color: ring, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }), [ring]);
  const places = out.map((c) => [c.p[0] * 0.55, c.p[2] * (long ? 0.62 : 0.55), c.r] as const);
  return (
    <group>
      {/* halo status meja di lantai */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} material={ringMat}>
        {long ? <ringGeometry args={[Math.max(w, d) * 0.62 + 0.25, Math.max(w, d) * 0.62 + 0.36, 48]} /> : <ringGeometry args={[r + 0.62, r + 0.72, 48]} />}
      </mesh>
      {/* kaki & alas kuningan */}
      {long ? [-w / 2 + 0.3, w / 2 - 0.3].map((x) => <group key={x}><Cy p={[x, 0, 0]} r={0.2} h={0.03} m={LM.brass} /><Cy p={[x, 0.03, 0]} r={0.04} h={0.7} m={LM.brass} /></group>)
        : <><Cy p={[0, 0, 0]} r={0.26} h={0.035} m={LM.brass} /><Cy p={[0, 0.035, 0]} r={0.05} h={0.7} m={LM.brass} r2={0.035} /></>}
      {long ? <X p={[0, 0.735, 0]} s={[w, 0.04, d]} m={LM.marbleW} /> : <Cy p={[0, 0.735, 0]} r={r} h={0.04} m={LM.marbleW} />}
      {long ? <X p={[0, 0.725, 0]} s={[w + 0.03, 0.012, d + 0.03]} m={LM.gold} cast={false} /> : <Cy p={[0, 0.726, 0]} r={r + 0.012} h={0.012} m={LM.gold} />}
      {out.map((c, i) => <VelvetChair key={i} p={c.p} r={c.r} />)}
      {places.map(([x, z, a], i) => (
        <group key={i} position={[x, 0.775, z]} rotation={[0, a, 0]}>
          <Cy p={[0, 0, 0]} r={0.13} h={0.006} m={LM.gold} />
          <Cy p={[0, 0.006, 0]} r={0.11} h={0.008} m={LM.porcelain} />
          {i < dishes && !dirty && <mesh geometry={GEO.sph} material={memo("food" + (i % FOOD.length), () => new THREE.MeshStandardMaterial({ color: FOOD[i % FOOD.length], roughness: 0.6 }))} position={[0, 0.03, 0]} scale={[0.065, 0.035, 0.065]} />}
          {i < dishes && dirty && <mesh geometry={GEO.sph} material={LM.linen} position={[0.04, 0.02, 0.02]} scale={[0.05, 0.012, 0.03]} />}
          <X p={[0.14, 0, 0]} s={[0.012, 0.003, 0.13]} m={LM.chrome} cast={false} />
          <X p={[-0.14, 0, 0]} s={[0.012, 0.003, 0.13]} m={LM.chrome} cast={false} />
          {quality === "high" && <group position={[0.12, 0, 0.12]}>
            <Cy p={[0, 0, 0]} r={0.025} h={0.004} m={LM.glass} />
            <mesh geometry={GEO.cyl8} material={LM.glass} position={[0, 0.04, 0]} scale={[0.005, 0.08, 0.005]} />
            <mesh geometry={GEO.glassBowl} material={LM.glass} position={[0, 0.08, 0]} />
            {i < dishes && !dirty && <mesh geometry={GEO.cyl} material={LM.wine} position={[0, 0.1, 0]} scale={[0.028, 0.02, 0.028]} />}
          </group>}
        </group>
      ))}
      <Candle p={[0, 0.755, 0]} night={night} />
      {quality === "high" && !long && <group position={[0.16, 0.755, -0.05]}><Cy p={[0, 0, 0]} r={0.02} h={0.1} m={LM.glass} /><S p={[0, 0.13, 0]} r={0.03} m={memo("rose", () => new THREE.MeshStandardMaterial({ color: "#c8223e", roughness: 0.5 }))} /></group>}
    </group>
  );
}

/** Sofa panjang beludru berkancing (banquette) menempel dinding. */
export function Banquette({ p, len, r = 0 }: { p: V3; len: number; r?: number }) {
  const n = Math.max(2, Math.round(len / 0.55));
  return (
    <group position={p} rotation={[0, r, 0]}>
      <X p={[0, 0, 0]} s={[len, 0.4, 0.62]} m={LM.walnutDark} />
      <X p={[0, 0.4, 0.02]} s={[len - 0.04, 0.1, 0.58]} m={LM.velvet} />
      <X p={[0, 0.4, -0.27]} s={[len, 0.82, 0.12]} m={LM.walnutDark} />
      {Array.from({ length: n }).map((_, i) => <mesh key={i} geometry={GEO.sph} material={LM.velvet} position={[-len / 2 + (len / n) * (i + 0.5), 0.86, -0.18]} scale={[len / n / 2 - 0.01, 0.3, 0.07]} castShadow />)}
      <mesh geometry={GEO.cyl8} material={LM.gold} position={[0, 1.23, -0.27]} rotation={[0, 0, Math.PI / 2]} scale={[0.02, len, 0.02]} />
    </group>
  );
}

/** Rak anggur berlampu belakang dengan list emas. */
export function WineWall({ p, w = 3, h = 2.6, r = 0, night }: { p: V3; w?: number; h?: number; r?: number; night: boolean }) {
  const cols = Math.floor(w / 0.16), rows = 6;
  const ref = useRef<THREE.InstancedMesh>(null);
  const backlit = useMemo(() => new THREE.MeshBasicMaterial({ color: night ? "#f3b469" : "#e6b67a", toneMapped: false }), [night]);
  return (
    <group position={p} rotation={[0, r, 0]}>
      <X p={[0, 0, -0.18]} s={[w + 0.2, h + 0.1, 0.06]} m={LM.walnutDark} cast={false} />
      <mesh material={backlit} position={[0, h / 2 + 0.05, -0.145]}><planeGeometry args={[w - 0.1, h - 0.3]} /></mesh>
      {Array.from({ length: rows + 1 }).map((_, i) => <X key={i} p={[0, 0.1 + i * ((h - 0.25) / rows), -0.05]} s={[w, 0.025, 0.26]} m={LM.walnut} cast={false} />)}
      {[-w / 2, w / 2].map((x) => <X key={x} p={[x, 0, -0.05]} s={[0.08, h + 0.1, 0.3]} m={LM.walnut} />)}
      <X p={[0, h + 0.05, -0.05]} s={[w + 0.2, 0.08, 0.32]} m={LM.gold} cast={false} />
      <instancedMesh ref={(m) => {
        if (!m || (m as any)._done) return; (m as any)._done = true; ref.current = m;
        const o = new THREE.Object3D(); let k = 0;
        for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
          if ((x * 7 + y * 3) % 11 === 0) continue;
          o.position.set(-w / 2 + 0.12 + x * ((w - 0.24) / (cols - 1)), 0.2 + y * ((h - 0.25) / rows), -0.02); o.rotation.set(Math.PI / 2, 0, 0); o.scale.set(0.035, 0.22, 0.035); o.updateMatrix(); m.setMatrixAt(k++, o.matrix);
        }
        m.count = k; m.instanceMatrix.needsUpdate = true;
      }} args={[GEO.cyl8, LM.bottleG, cols * rows]} />
      <Glow p={[0, h / 2, 0.1]} s={w * 1.2} o={night ? 0.35 : 0.2} color="#ffbf73" />
    </group>
  );
}

/** Cermin berbingkai emas berukir (puncak melengkung). */
export function GildedMirror({ p, r = 0, w = 1.1, h = 1.6 }: { p: V3; r?: number; w?: number; h?: number }) {
  return (
    <group position={p} rotation={[0, r, 0]}>
      <X p={[0, -h / 2 - 0.06, 0]} s={[w + 0.14, h + 0.12, 0.05]} m={LM.gold} cast={false} />
      <mesh position={[0, h / 2 + 0.02, 0.0]} material={LM.gold}><circleGeometry args={[w / 2 + 0.07, 32, 0, Math.PI]} /></mesh>
      <mesh position={[0, 0, 0.03]} material={LM.chrome}><planeGeometry args={[w, h]} /></mesh>
      <mesh position={[0, h / 2, 0.03]} material={LM.chrome}><circleGeometry args={[w / 2, 32, 0, Math.PI]} /></mesh>
      <S p={[0, h / 2 + w / 2 + 0.08, 0.03]} r={0.06} m={LM.gold} />
    </group>
  );
}

/** Lukisan cat minyak (dibuat dari kanvas) dengan bingkai emas tebal. */
export function OilPainting({ p, r = 0, w = 1.1, h = 0.8, kind = 0 }: { p: V3; r?: number; w?: number; h?: number; kind?: number }) {
  const t = ctex("paint" + kind, 256, 192, (g, rnd) => {
    const scenes = [
      ["#2c3b4a", "#d98a5a", "#f2c78a"], // senja Seine
      ["#1f2a22", "#6f8a4a", "#e9d6a1"], // kebun anggur
      ["#2a1a22", "#a83a4a", "#f0d0b0"], // still life
    ][kind % 3];
    const gr = g.createLinearGradient(0, 0, 0, 192); gr.addColorStop(0, scenes[0]); gr.addColorStop(0.65, scenes[1]); gr.addColorStop(1, scenes[0]);
    g.fillStyle = gr; g.fillRect(0, 0, 256, 192);
    for (let i = 0; i < 260; i++) { g.fillStyle = [scenes[1], scenes[2], scenes[0]][i % 3]; g.globalAlpha = 0.08 + rnd() * 0.22; g.beginPath(); g.ellipse(rnd() * 256, 60 + rnd() * 132, 3 + rnd() * 10, 1 + rnd() * 4, rnd() * 3, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    if (kind % 3 === 0) { g.fillStyle = "#1a1a22"; g.fillRect(150, 40, 6, 90); g.beginPath(); g.moveTo(140, 130); g.lineTo(153, 30); g.lineTo(166, 130); g.closePath(); g.fill(); g.fillStyle = scenes[2]; g.beginPath(); g.arc(70, 70, 16, 0, 7); g.fill(); }
    if (kind % 3 === 2) { g.fillStyle = "#e8d6b0"; g.beginPath(); g.ellipse(128, 140, 70, 18, 0, 0, 7); g.fill(); for (const [x, c] of [[100, "#9a2030"], [130, "#c8a040"], [155, "#6a3a7a"]] as const) { g.fillStyle = c; g.beginPath(); g.arc(x, 118, 16, 0, 7); g.fill(); } }
  });
  return (
    <group position={p} rotation={[0, r, 0]}>
      <X p={[0, -h / 2 - 0.09, 0]} s={[w + 0.18, h + 0.18, 0.06]} m={LM.gold} cast={false} />
      <mesh position={[0, 0, 0.035]}><planeGeometry args={[w, h]} /><meshStandardMaterial map={t} roughness={0.7} /></mesh>
      <mesh position={[0, h / 2 + 0.2, 0.05]} rotation={[0.5, 0, 0]} material={LM.brass}><cylinderGeometry args={[0.015, 0.015, w * 0.5, 8]} /></mesh>
    </group>
  );
}

/** Tirai beludru dengan pengikat emas. */
export function Drape({ p, r = 0, h = 3, side = 1 }: { p: V3; r?: number; h?: number; side?: 1 | -1 }) {
  return (
    <group position={p} rotation={[0, r, 0]}>
      {[0, 1, 2, 3].map((i) => <mesh key={i} geometry={GEO.cyl8} material={LM.velvet} position={[side * i * 0.09, h / 2, 0.06 + (i % 2) * 0.03]} scale={[0.07, h, 0.06]} castShadow />)}
      <mesh geometry={GEO.torus} material={LM.gold} position={[side * 0.13, 1.1, 0.08]} rotation={[Math.PI / 2, 0, 0]} scale={[0.2, 0.2, 0.5]} />
    </group>
  );
}

/** Pot kuningan berisi pohon topiari. */
export function Topiary({ p, s = 1 }: { p: V3; s?: number }) {
  const leaf = useMemo(() => new THREE.MeshStandardMaterial({ color: "#2f5a36", roughness: 0.9 }), []);
  return (
    <group position={p} scale={s}>
      <Cy p={[0, 0, 0]} r={0.2} h={0.42} m={LM.brass} r2={0.26} />
      <mesh geometry={GEO.cyl8} material={LM.walnutDark} position={[0, 0.7, 0]} scale={[0.025, 0.6, 0.025]} />
      <mesh geometry={GEO.sph} material={leaf} position={[0, 1.15, 0]} scale={0.32} castShadow />
      <mesh geometry={GEO.sph} material={leaf} position={[0, 0.62, 0]} scale={0.2} castShadow />
    </group>
  );
}

/** Tudung saji emas (cloche) di atas piring. */
export function Cloche({ p, s = 1 }: { p: V3; s?: number }) {
  return (
    <group position={p} scale={s}>
      <Cy p={[0, 0, 0]} r={0.15} h={0.01} m={LM.porcelain} />
      <mesh geometry={GEO.cloche} material={LM.gold} position={[0, 0.01, 0]} scale={[0.12, 0.1, 0.12]} castShadow />
      <S p={[0, 0.12, 0]} r={0.018} m={LM.gold} />
    </group>
  );
}
