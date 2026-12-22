import { useEffect, useState, type ReactNode } from "react";
import { LogoMark } from "./Logo";

const STEPS = ["Menata meja", "Menyalakan lilin", "Menyiapkan dapur", "Hampir siap"];

/** Layar muat: cahaya lembut yang bergerak, cincin piring berornamen, monogram berkilau,
 *  langkah persiapan bergantian, dan garis progres yang terus terisi.
 *  `tone` mengikuti mode terang/gelap; website restoran memberi warna temanya sendiri. */
export function LuxLoader({ title = "MaisonGrid", sub, steps = STEPS, mark, accent = "#7a1f3a", bg, gold = "#e2bf78", tone }: {
  title?: string; sub?: string; steps?: string[]; mark?: ReactNode; accent?: string; bg?: string; gold?: string; tone?: "light" | "dark";
}) {
  const dark = (tone ?? (typeof document !== "undefined" && document.documentElement.classList.contains("dark") ? "dark" : "light")) === "dark";
  const base = bg ?? (dark ? "#14070d" : "#f8f1e8");
  const ink = dark ? "#fbf1e2" : "#2a1118";
  const goldInk = dark ? gold : "#9a6b25";
  const [i, setI] = useState(0);
  const [p, setP] = useState(8);
  useEffect(() => {
    const a = setInterval(() => setI((n) => (n + 1) % steps.length), 1400);
    // progres semu yang melambat mendekati 92%: terasa bergerak tanpa pernah "selesai" palsu
    const b = setInterval(() => setP((v) => v + (92 - v) * 0.09), 160);
    return () => { clearInterval(a); clearInterval(b); };
  }, [steps.length]);

  return (
    <div role="status" aria-live="polite" aria-label={`${title}: ${sub || steps[i]}`}
      className="lux-loader fixed inset-0 z-[200] grid place-items-center overflow-hidden text-center"
      style={{ background: base, ["--lux-gold" as any]: gold, ["--lux-accent" as any]: accent }}>
      {/* cahaya: dua gumpalan lembut yang bergeser pelan */}
      <span aria-hidden className="lux-blob absolute -top-[22%] -left-[12%] size-[70vmax] rounded-full" style={{ background: `radial-gradient(closest-side, ${accent}${dark ? "cc" : "40"}, transparent)` }} />
      <span aria-hidden className="lux-blob lux-blob-2 absolute -right-[18%] -bottom-[30%] size-[64vmax] rounded-full" style={{ background: `radial-gradient(closest-side, ${gold}${dark ? "55" : "45"}, transparent)` }} />
      <span aria-hidden className="pointer-events-none absolute inset-0" style={{ opacity: dark ? 0.06 : 0.08, backgroundImage: `repeating-linear-gradient(45deg, ${dark ? gold : accent} 0 1px, transparent 1px 24px), repeating-linear-gradient(-45deg, ${dark ? gold : accent} 0 1px, transparent 1px 24px)` }} />
      <span aria-hidden className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(80% 70% at 50% 45%, transparent 40%, ${dark ? "rgba(0,0,0,.55)" : "rgba(120,80,60,.14)"})` }} />

      <div className="relative flex flex-col items-center px-6">
        <div className="relative grid size-[176px] place-items-center">
          {/* piring: garis luar + 24 takik seperti pinggiran porselen */}
          <svg aria-hidden viewBox="0 0 176 176" className="absolute inset-0 size-full">
            <circle cx="88" cy="88" r="86" fill="none" stroke={goldInk} strokeOpacity=".28" />
            {Array.from({ length: 24 }, (_, k) => {
              const a = (k / 24) * Math.PI * 2, r1 = k % 6 === 0 ? 76 : 79, r2 = 83;
              return <line key={k} x1={88 + Math.cos(a) * r1} y1={88 + Math.sin(a) * r1} x2={88 + Math.cos(a) * r2} y2={88 + Math.sin(a) * r2} stroke={goldInk} strokeOpacity={k % 6 === 0 ? 0.7 : 0.3} strokeWidth={k % 6 === 0 ? 1.4 : 1} />;
            })}
          </svg>
          <span aria-hidden className="lux-ring absolute inset-[2px] rounded-full" />
          <span aria-hidden className="lux-ring-rev absolute inset-[22px] rounded-full border border-dashed" style={{ borderColor: `color-mix(in srgb, ${goldInk} 35%, transparent)` }} />
          <span aria-hidden className="lux-orbit absolute inset-[22px]"><span className="absolute top-[-3px] left-1/2 size-[6px] -translate-x-1/2 rounded-full" style={{ background: gold, boxShadow: `0 0 10px 2px ${gold}` }} /></span>
          <span className="lux-rise relative grid size-[84px] place-items-center overflow-hidden rounded-[24px] shadow-[0_22px_44px_-14px_rgba(40,6,18,.7)]">
            {mark ?? <LogoMark size={84} />}
            <span aria-hidden className="lux-shine pointer-events-none absolute inset-0" />
          </span>
        </div>

        <p className="lux-rise mt-8 font-display text-[2rem] leading-tight font-semibold [animation-delay:.12s]" style={{ color: ink }}>{title}</p>
        <div className="lux-rise relative mt-2.5 h-5 w-72 overflow-hidden [animation-delay:.22s]">
          {sub ? <p className="text-[0.72rem] font-semibold tracking-[0.3em] uppercase" style={{ color: goldInk }}>{sub}</p>
            : <p key={i} className="lux-step text-[0.72rem] font-semibold tracking-[0.3em] uppercase" style={{ color: goldInk }}>{steps[i]}…</p>}
        </div>
        <span aria-hidden className="lux-rise mt-6 block h-[3px] w-56 overflow-hidden rounded-full [animation-delay:.3s]" style={{ background: dark ? "rgba(255,255,255,.1)" : "rgba(74,15,36,.1)" }}>
          <span className="relative block h-full rounded-full transition-[width] duration-200 ease-out" style={{ width: `${p}%`, background: `linear-gradient(90deg, ${accent}, ${gold})` }}>
            <span className="lux-sweep absolute inset-y-0 right-0 w-10" />
          </span>
        </span>
      </div>
    </div>
  );
}
