import { useEffect, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";

/* Label 3D buatan sendiri: satu lapisan DOM di luar kanvas, posisinya diperbarui langsung tiap frame
   (tanpa render ulang React). Lebih ringan daripada satu portal per label, dan aman saat lantai berganti. */
export interface Anchor { id: string; x: number; y: number; z: number; node: ReactNode; z2?: number }
export type Registry = Map<string, { el: HTMLDivElement; v: THREE.Vector3 }>;

export function LabelLayer({ anchors, reg, hidden }: { anchors: Anchor[]; reg: React.MutableRefObject<Registry>; hidden?: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" style={{ display: hidden ? "none" : undefined }} aria-label="Label benda di ruang 3D">
      {anchors.map((a) => (
        <div key={a.id} ref={(el) => { if (el) reg.current.set(a.id, { el, v: new THREE.Vector3(a.x, a.y, a.z) }); else reg.current.delete(a.id); }}
          className="pointer-events-auto absolute top-0 left-0 will-change-transform" style={{ visibility: "hidden", zIndex: a.z2 ?? 1 }}>
          <div className="-translate-x-1/2 -translate-y-1/2">{a.node}</div>
        </div>
      ))}
    </div>
  );
}

export function Projector({ reg, ver, fade }: { reg: React.MutableRefObject<Registry>; ver: string; fade?: number }) {
  const { camera, size, invalidate } = useThree();
  useEffect(() => { invalidate(); }, [ver, invalidate]);
  const tmp = useRef(new THREE.Vector3());
  const placed = useRef<{ x0: number; y0: number; x1: number; y1: number }[]>([]);
  useFrame(() => {
    // urutkan: prioritas (zIndex) tinggi dulu, lalu yang lebih dekat; label yang bertumpuk dengan label penting disembunyikan
    placed.current.length = 0;
    const items = [...reg.current.values()].map((r) => ({ ...r, pr: Number(r.el.style.zIndex || 1), d: camera.position.distanceToSquared(r.v) }))
      .sort((a, b) => b.pr - a.pr || a.d - b.d);
    items.forEach(({ el, v, pr }) => {
      const p = tmp.current.copy(v).project(camera);
      const vis = p.z < 1 && p.x > -1.02 && p.x < 1.02 && p.y > -1.02 && p.y < 1.02;
      if (!vis) { el.style.visibility = "hidden"; return; }
      if (fade) {
        const d = camera.position.distanceTo(v);
        const o = Math.max(0, Math.min(1, (fade - d) / 2));
        if (o <= 0) { el.style.visibility = "hidden"; return; }
        el.style.opacity = o.toFixed(2);
      } else if (el.style.opacity) el.style.opacity = "";
      const w = (el.firstElementChild as HTMLElement)?.offsetWidth || 60, h = (el.firstElementChild as HTMLElement)?.offsetHeight || 22;
      // label tidak boleh keluar layar: titiknya boleh di tepi, kartunya digeser masuk
      const cl = (n: number, lo: number, hi: number) => (hi < lo ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, n)));
      const x = cl((p.x * 0.5 + 0.5) * size.width, w / 2 + 6, size.width - w / 2 - 6), y = cl((-p.y * 0.5 + 0.5) * size.height, h / 2 + 6, size.height - h / 2 - 6);
      const box = { x0: x - w / 2 - 3, y0: y - h / 2 - 2, x1: x + w / 2 + 3, y1: y + h / 2 + 2 };
      if (pr > 0 && placed.current.some((q) => box.x0 < q.x1 && box.x1 > q.x0 && box.y0 < q.y1 && box.y1 > q.y0)) { el.style.visibility = "hidden"; return; }
      placed.current.push(box);
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      el.style.visibility = "visible";
    });
  });
  return null;
}
