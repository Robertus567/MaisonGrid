import { useRef, useState, type MutableRefObject } from "react";

/** Joystick sentuh untuk mode jalan di HP/tablet.
 *  Memakai Pointer Events bila ada, dan Touch Events untuk peramban lama (mis. Safari iOS < 13)
 *  supaya tetap jalan di semua peramban seluler. */
export function Joystick({ out }: { out: MutableRefObject<{ x: number; y: number }> }) {
  const base = useRef<HTMLDivElement>(null);
  const [k, setK] = useState({ x: 0, y: 0 });
  const id = useRef<number | null>(null);
  const R = 44;
  const hasPointer = typeof window !== "undefined" && "PointerEvent" in window;
  const at = (cx: number, cy: number) => {
    if (!base.current) return;
    const r = base.current.getBoundingClientRect();
    let x = cx - (r.left + r.width / 2), y = cy - (r.top + r.height / 2);
    const l = Math.hypot(x, y);
    if (l > R) { x = (x / l) * R; y = (y / l) * R; }
    setK({ x, y });
    out.current = { x: x / R, y: y / R };
  };
  const end = () => { id.current = null; setK({ x: 0, y: 0 }); out.current = { x: 0, y: 0 }; };
  const touchOf = (e: React.TouchEvent) => Array.from(e.changedTouches).find((t) => t.identifier === id.current);
  const handlers = hasPointer ? {
    onPointerDown: (e: React.PointerEvent) => { e.preventDefault(); id.current = e.pointerId; try { base.current?.setPointerCapture(e.pointerId); } catch { /* peramban tanpa capture */ } at(e.clientX, e.clientY); },
    onPointerMove: (e: React.PointerEvent) => { if (id.current === e.pointerId) at(e.clientX, e.clientY); },
    onPointerUp: (e: React.PointerEvent) => { if (id.current === e.pointerId) end(); },
    onPointerCancel: end,
    onLostPointerCapture: end,
  } : {
    onTouchStart: (e: React.TouchEvent) => { const t = e.changedTouches[0]; id.current = t.identifier; at(t.clientX, t.clientY); },
    onTouchMove: (e: React.TouchEvent) => { const t = touchOf(e); if (t) { e.preventDefault(); at(t.clientX, t.clientY); } },
    onTouchEnd: (e: React.TouchEvent) => { if (touchOf(e)) end(); },
    onTouchCancel: end,
  };
  return (
    <div ref={base} aria-label="Joystick: geser untuk berjalan" role="application" {...handlers} onContextMenu={(e) => e.preventDefault()}
      style={{ touchAction: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none" } as React.CSSProperties}
      className="relative grid size-[120px] place-items-center rounded-full border border-white/40 bg-[#160b11]/35 shadow-[0_10px_30px_-12px_rgba(0,0,0,.6)] backdrop-blur-sm select-none">
      <span aria-hidden className="pointer-events-none absolute inset-3 rounded-full border border-dashed border-white/25" />
      <div className="pointer-events-none size-14 rounded-full bg-white/90 shadow-lg transition-transform duration-75" style={{ transform: `translate(${k.x}px, ${k.y}px)` }} />
    </div>
  );
}
