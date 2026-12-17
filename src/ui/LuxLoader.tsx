import type { ReactNode } from "react";
import { LogoMark } from "./Logo";

/** Layar muat mewah: lingkar emas berputar, monogram, nama, dan garis progres berkilau. */
export function LuxLoader({ title = "MaisonGrid", sub = "Menyiapkan rumah makan…", mark, accent = "#7a1f3a", bg = "#1a0910", gold = "#e2bf78" }: { title?: string; sub?: string; mark?: ReactNode; accent?: string; bg?: string; gold?: string }) {
  return (
    <div role="status" aria-live="polite" className="lux-loader fixed inset-0 z-[200] grid place-items-center overflow-hidden text-center"
      style={{ background: `radial-gradient(120% 90% at 50% 0%, ${accent} 0%, ${bg} 62%)`, ["--lux-gold" as any]: gold }}>
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[.07]" style={{ backgroundImage: `repeating-linear-gradient(45deg, ${gold} 0 1px, transparent 1px 22px), repeating-linear-gradient(-45deg, ${gold} 0 1px, transparent 1px 22px)` }} />
      <div className="relative flex flex-col items-center px-6">
        <div className="relative grid size-[132px] place-items-center">
          <span aria-hidden className="lux-ring absolute inset-0 rounded-full" />
          <span aria-hidden className="absolute inset-[10px] rounded-full border border-[color:var(--lux-gold)]/25" />
          <span className="lux-rise grid size-[76px] place-items-center overflow-hidden rounded-[22px] shadow-[0_18px_40px_-12px_rgba(0,0,0,.6)]">{mark ?? <LogoMark size={76} />}</span>
        </div>
        <p className="lux-rise mt-8 font-display text-[1.9rem] leading-tight font-semibold text-[#fbf1e2] [animation-delay:.12s]">{title}</p>
        <p className="lux-rise mt-2 text-[0.72rem] font-semibold tracking-[0.34em] text-[color:var(--lux-gold)] uppercase [animation-delay:.22s]">{sub}</p>
        <span aria-hidden className="mt-7 block h-px w-48 overflow-hidden bg-white/10"><span className="lux-sweep block h-full w-1/3" /></span>
      </div>
    </div>
  );
}
