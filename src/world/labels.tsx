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
  useFrame(() => {
    reg.current.forEach(({ el, v }) => {
      const p = tmp.current.copy(v).project(camera);
      const vis = p.z < 1 && p.x > -1.2 && p.x < 1.2 && p.y > -1.2 && p.y < 1.2;
      if (!vis) { el.style.visibility = "hidden"; return; }
      if (fade) {
        const d = camera.position.distanceTo(v);
        const o = Math.max(0, Math.min(1, (fade - d) / 2));
        if (o <= 0) { el.style.visibility = "hidden"; return; }
        el.style.opacity = o.toFixed(2);
      } else if (el.style.opacity) el.style.opacity = "";
      const x = (p.x * 0.5 + 0.5) * size.width, y = (-p.y * 0.5 + 0.5) * size.height;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      el.style.visibility = "visible";
    });
  });
  return null;
}
