import { useRef, useState, type MutableRefObject } from "react";

/** Joystick sentuh untuk mode jalan di HP. Menulis arah ke ref (tanpa render ulang tiap gerakan). */
export function Joystick({ out }: { out: MutableRefObject<{ x: number; y: number }> }) {
  const base = useRef<HTMLDivElement>(null);
  const [k, setK] = useState({ x: 0, y: 0 });
  const id = useRef<number | null>(null);
  const R = 44;
  const move = (e: React.PointerEvent) => {
    if (id.current !== e.pointerId || !base.current) return;
    const r = base.current.getBoundingClientRect();
    let x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
    const l = Math.hypot(x, y);
    if (l > R) { x = (x / l) * R; y = (y / l) * R; }
    setK({ x, y });
    out.current = { x: x / R, y: y / R };
  };
  const end = () => { id.current = null; setK({ x: 0, y: 0 }); out.current = { x: 0, y: 0 }; };
  return (
    <div ref={base} aria-label="Joystick: geser untuk berjalan" role="application"
      onPointerDown={(e) => { id.current = e.pointerId; (e.target as HTMLElement).setPointerCapture(e.pointerId); move(e); }}
      onPointerMove={move} onPointerUp={end} onPointerCancel={end}
      className="relative grid size-[120px] touch-none place-items-center rounded-full border border-white/40 bg-ink/25 backdrop-blur-sm select-none">
      <div className="size-14 rounded-full bg-white/90 shadow-lg" style={{ transform: `translate(${k.x}px, ${k.y}px)` }} />
    </div>
  );
}
