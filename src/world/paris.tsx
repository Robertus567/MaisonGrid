import { useMemo } from "react";
import * as THREE from "three";
import { ctex } from "./luxe";
import { SERIF } from "./tex";

/* Pemandangan dari jendela saat mode jalan: jalan kota bergaya Paris (fasad batu krem, balkon besi,
   atap mansard, menara di kejauhan) yang dilukis di kanvas panorama. Siang, malam, dan Natal berbeda. */

function paint(g: CanvasRenderingContext2D, r: () => number, night: boolean, xmas: boolean) {
  const W = 2048, H = 640;
  const sky = g.createLinearGradient(0, 0, 0, H * 0.75);
  if (night) { sky.addColorStop(0, "#0b0a1e"); sky.addColorStop(0.55, "#23183a"); sky.addColorStop(1, "#5a2a44"); }
  else if (xmas) { sky.addColorStop(0, "#9fb4c8"); sky.addColorStop(0.6, "#d9dfe6"); sky.addColorStop(1, "#f2e6dc"); }
  else { sky.addColorStop(0, "#7fb2dc"); sky.addColorStop(0.55, "#c9dceb"); sky.addColorStop(1, "#f6dcc4"); }
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  if (night) for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; g.fillRect(r() * W, r() * H * 0.45, 1.5, 1.5); }
  if (night) { g.fillStyle = "#fff4d6"; g.beginPath(); g.arc(1620, 90, 26, 0, 7); g.fill(); }
  else if (!xmas) { for (let i = 0; i < 9; i++) { g.fillStyle = "rgba(255,255,255,.55)"; const x = r() * W, y = 40 + r() * 120; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + k * 26, y + (k % 2) * 8, 34, 14, 0, 0, 7); g.fill(); } } }
  // menara besi di kejauhan
  const tx = 1180, ty = 470;
  g.strokeStyle = night ? "#c99a52" : "#6b5a52"; g.lineWidth = 3;
  g.beginPath(); g.moveTo(tx - 70, ty); g.quadraticCurveTo(tx - 22, ty - 120, tx - 6, ty - 330); g.lineTo(tx + 6, ty - 330); g.quadraticCurveTo(tx + 22, ty - 120, tx + 70, ty); g.stroke();
  for (let k = 0; k < 14; k++) { const y = ty - k * 22, w = 70 - k * 4.6; g.beginPath(); g.moveTo(tx - w, y); g.lineTo(tx + w, y); g.stroke(); }
  g.beginPath(); g.moveTo(tx, ty - 330); g.lineTo(tx, ty - 380); g.stroke();
  if (night) for (let k = 0; k < 40; k++) { g.fillStyle = "#ffd27a"; const t = r(); g.fillRect(tx + (r() - 0.5) * (70 - t * 60) * 2, ty - t * 330, 2, 2); }
  // deretan gedung Haussmann
  let x = 0;
  while (x < W) {
    const w = 150 + r() * 120, h = 260 + r() * 90, base = H - 40;
    const stone = night ? "#3a2f3a" : xmas ? "#e6ddd2" : ["#efe2cc", "#e9d7bd", "#f3e6d2", "#e2d0b6"][Math.floor(r() * 4)];
    g.fillStyle = stone; g.fillRect(x, base - h, w - 4, h);
    // atap mansard
    g.fillStyle = night ? "#232235" : xmas ? "#f7f9fb" : "#5d6b78";
    g.beginPath(); g.moveTo(x - 4, base - h); g.lineTo(x + 14, base - h - 54); g.lineTo(x + w - 18, base - h - 54); g.lineTo(x + w, base - h); g.closePath(); g.fill();
    for (let d = x + 26; d < x + w - 30; d += 40) { g.fillStyle = night ? "#ffcf7a" : "#d9e2ea"; g.fillRect(d, base - h - 40, 14, 22); }
    g.fillStyle = night ? "#4a3a46" : "#c9a68a"; for (let c = x + 30; c < x + w - 20; c += 58) g.fillRect(c, base - h - 74, 12, 22);
    // jendela & balkon
    for (let fl = 0; fl < 5; fl++) {
      const y = base - h + 22 + fl * ((h - 70) / 5);
      for (let c = x + 16; c < x + w - 24; c += 34) {
        const lit = night && r() > 0.35;
        g.fillStyle = lit ? (r() > 0.5 ? "#ffd892" : "#ffbf6a") : night ? "#1b1724" : "#3d4a58";
        g.fillRect(c, y, 16, 30);
        g.fillStyle = stone; g.fillRect(c + 7, y, 2, 30);
        if (fl === 1 || fl === 4) { g.strokeStyle = night ? "#0c0a10" : "#2a2a2e"; g.lineWidth = 1.5; g.strokeRect(c - 3, y + 22, 22, 8); for (let b = c - 2; b < c + 19; b += 4) { g.beginPath(); g.moveTo(b, y + 22); g.lineTo(b, y + 30); g.stroke(); } }
      }
      if (fl === 1 || fl === 4) { g.fillStyle = night ? "#18131c" : "#2d2b30"; g.fillRect(x, y + 30, w - 4, 3); }
    }
    // toko di lantai dasar dengan kanopi
    const aw = ["#7a1f3a", "#1f4a3c", "#2d3e5a", "#94692a"][Math.floor(r() * 4)];
    g.fillStyle = night ? "#ffcf86" : "#2e2a30"; g.fillRect(x + 10, base - 56, w - 24, 50);
    g.fillStyle = aw; g.fillRect(x + 6, base - 74, w - 16, 20);
    for (let s = x + 6; s < x + w - 10; s += 16) { g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(s, base - 74, 8, 20); }
    if (xmas) { g.fillStyle = "#ffffff"; g.fillRect(x - 4, base - h - 6, w + 4, 8); for (let s = x; s < x + w; s += 10) { g.fillStyle = ["#ff5a5a", "#ffd34d", "#7ad0ff"][Math.floor(s / 10) % 3]; g.beginPath(); g.arc(s, base - 76, 2.5, 0, 7); g.fill(); } }
    x += w;
  }
  // trotoar & lampu jalan
  g.fillStyle = night ? "#1f1a22" : xmas ? "#e8ecf0" : "#9b9088"; g.fillRect(0, H - 40, W, 40);
  for (let lx = 60; lx < W; lx += 220) {
    g.fillStyle = "#1a1a1e"; g.fillRect(lx, H - 170, 5, 130);
    g.fillRect(lx - 9, H - 182, 23, 14);
    if (night) { const gr = g.createRadialGradient(lx + 2, H - 176, 2, lx + 2, H - 176, 60); gr.addColorStop(0, "rgba(255,220,150,.9)"); gr.addColorStop(1, "rgba(255,200,120,0)"); g.fillStyle = gr; g.fillRect(lx - 60, H - 236, 124, 120); }
  }
  if (xmas) for (let i = 0; i < 900; i++) { g.fillStyle = "rgba(255,255,255,.85)"; g.beginPath(); g.arc(r() * W, r() * H, 1 + r() * 1.6, 0, 7); g.fill(); }
  g.fillStyle = night ? "rgba(255,220,170,.25)" : "rgba(90,40,50,.18)"; g.font = `italic 600 26px ${SERIF}`;
}

/** Silinder panorama + jalan berbatu di luar gedung (hanya saat mode jalan). */
export function ParisBackdrop({ night, xmas, depth }: { night: boolean; xmas: boolean; depth: number }) {
  const tex = useMemo(() => {
    const t = ctex(`paris${night ? "n" : "d"}${xmas ? "x" : ""}`, 2048, 640, (g, r) => paint(g, r, night, xmas));
    t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1);
    return t;
  }, [night, xmas]);
  const cobble = useMemo(() => ctex(`cobble${xmas ? "x" : ""}`, 256, 256, (g, r) => {
    g.fillStyle = xmas ? "#dfe5ea" : "#3a3438"; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const v = xmas ? 220 + r() * 30 : 70 + r() * 40;
      g.fillStyle = `rgb(${v},${v * 0.95},${v * 0.92})`;
      g.beginPath(); g.ellipse(x * 16 + 8 + (y % 2) * 8, y * 16 + 8, 7, 6.5, 0, 0, 7); g.fill();
    }
  }), [xmas]);
  const radius = 46;
  return (
    <group position={[0, 0, depth / 2 - 4]}>
      <mesh position={[0, 13, 0]}>
        <cylinderGeometry args={[radius, radius, 30, 64, 1, true]} />
        <meshBasicMaterial map={tex} side={THREE.BackSide} toneMapped={false} fog={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
        <circleGeometry args={[radius, 48]} />
        <meshStandardMaterial map={cobble} roughness={0.85} onUpdate={(m) => { if (m.map) { m.map.repeat.set(26, 26); } }} />
      </mesh>
    </group>
  );
}

/** Kubah langit bergradasi (siang/malam/Natal) supaya cakrawala jelas & tidak "kosong". */
export function SkyDome({ night, xmas, radius = 900 }: { night: boolean; xmas: boolean; radius?: number }) {
  const mat = useMemo(() => {
    const top = new THREE.Color(night ? "#070818" : xmas ? "#8fa6bd" : "#4f8fd0");
    const mid = new THREE.Color(night ? "#2a1a40" : xmas ? "#d5dde6" : "#a9d0ee");
    const hor = new THREE.Color(night ? "#6a3050" : xmas ? "#f1ece6" : "#f7dcc0");
    return new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: top }, mid: { value: mid }, hor: { value: hor }, stars: { value: night ? 1 : 0 } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: `varying vec3 vP; uniform vec3 top; uniform vec3 mid; uniform vec3 hor; uniform float stars;
        float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }
        void main(){ float y = clamp(vP.y, -1.0, 1.0);
          vec3 c = y < 0.0 ? hor : (y < 0.25 ? mix(hor, mid, y / 0.25) : mix(mid, top, (y - 0.25) / 0.75));
          if (stars > 0.5 && y > 0.1) { vec3 q = floor(vP * 420.0); float s = step(0.9975, h(q)); c += vec3(s) * 0.9 * y; }
          gl_FragColor = vec4(c, 1.0); }`,
    });
  }, [night, xmas]);
  return <mesh material={mat} scale={radius} renderOrder={-1}><sphereGeometry args={[1, 32, 16]} /></mesh>;
}
