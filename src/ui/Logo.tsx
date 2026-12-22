import { useId } from "react";
import { cx } from "../lib/format";

/* Logo MaisonGrid:
   - dua lengkung pintu "maison" yang membentuk huruf M,
   - garis pintu tipis di dalam tiap lengkung (kesan pintu ganda bistro),
   - berlian emas di puncak sebagai batu kunci,
   di atas ubin bordeaux beludru berbingkai emas tipis.
   Gradasi memakai koordinat ruang (userSpaceOnUse) agar garis lurus tetap terwarnai. */
export function LogoMark({ size = 36, className }: { size?: number; className?: string; invert?: boolean }) {
  const id = useId().replace(/:/g, "");
  const g = `url(#g${id})`;
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={cx("shrink-0", className)} aria-hidden>
      <defs>
        <linearGradient id={`b${id}`} x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#3a0d1d" /><stop offset=".6" stopColor="#6d1830" /><stop offset="1" stopColor="#93294a" /></linearGradient>
        <linearGradient id={`g${id}`} x1="10" y1="6" x2="38" y2="42" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#fff3d6" /><stop offset=".45" stopColor="#e8c47e" /><stop offset="1" stopColor="#b8853d" /></linearGradient>
        <radialGradient id={`s${id}`} cx="14" cy="6" r="40" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#fff" stopOpacity=".22" /><stop offset=".6" stopColor="#fff" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="48" height="48" rx="13" fill={`url(#b${id})`} />
      <rect width="48" height="48" rx="13" fill={`url(#s${id})`} />
      <rect x="2.2" y="2.2" width="43.6" height="43.6" rx="11.2" fill="none" stroke={g} strokeOpacity=".4" strokeWidth=".6" />
      <g transform="translate(24 24.4) scale(1.14) translate(-24 -20.3)">
      <path d="M12.5 33V21a5.75 5.75 0 0 1 11.5 0v12M24 21a5.75 5.75 0 0 1 11.5 0v12" fill="none" stroke={g} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M15.6 33V21.6a2.65 2.65 0 0 1 5.3 0V33M27.1 33V21.6a2.65 2.65 0 0 1 5.3 0V33" fill="none" stroke={g} strokeWidth={size < 34 ? 0.9 : 0.7} strokeOpacity=".8" />
      <path d="M24 7.6l1.7 2.6L24 12.8l-1.7-2.6z" fill={g} />
      </g>
    </svg>
  );
}

/** Logo lengkap: monogram + nama satu baris. Teks diberi tinggi baris tetap agar sejajar tengah dengan monogram. */
export function Logo({ className, invert, size = 38 }: { className?: string; invert?: boolean; size?: number }) {
  return (
    <span className={cx("inline-flex items-center gap-2.5", className)}>
      <LogoMark size={size} />
      <span className={cx("flex h-[1.2em] items-center font-display text-[1.6rem] font-semibold tracking-[-0.012em] whitespace-nowrap", invert ? "text-[#fbf1e2]" : "text-[#4a0f24]")}>
        <span className="leading-none">Maison</span><span className={cx("leading-none font-medium italic", invert ? "text-[#e6c27c]" : "text-[#a87a35]")}>Grid</span>
      </span>
    </span>
  );
}
