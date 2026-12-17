import { useId } from "react";
import { cx } from "../lib/format";

/* Logo MaisonGrid — monogram "MG":
   - huruf M bergaya Didone (garis tebal-tipis) di tengah,
   - dililit lengkung G emas yang terbuka ke kanan dengan palang ke dalam,
   - belah ketupat kecil di puncak sebagai batu kunci,
   - di atas ubin bordeaux beludru dengan bingkai emas tipis. */
export function LogoMark({ size = 32, className }: { size?: number; className?: string; invert?: boolean }) {
  const id = useId().replace(/:/g, "");
  const g = `url(#g${id})`;
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden>
      <defs>
        <linearGradient id={`b${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2a0b17" /><stop offset=".55" stopColor="#5b1328" /><stop offset="1" stopColor="#86233f" /></linearGradient>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fdf0cc" /><stop offset=".5" stopColor="#e2bf78" /><stop offset="1" stopColor="#b0813c" /></linearGradient>
        <radialGradient id={`s${id}`} cx=".3" cy=".2" r=".9"><stop offset="0" stopColor="#fff" stopOpacity=".16" /><stop offset=".6" stopColor="#fff" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="48" height="48" rx="13" fill={`url(#b${id})`} />
      <rect width="48" height="48" rx="13" fill={`url(#s${id})`} />
      <rect x="2.6" y="2.6" width="42.8" height="42.8" rx="10.6" fill="none" stroke={g} strokeOpacity=".38" strokeWidth=".7" />
      <path d="M34.6 15.2 A13.4 13.4 0 1 0 38.35 25.6" fill="none" stroke={g} strokeWidth="2.1" strokeLinecap="round" />
      <rect x="31.6" y="24.55" width="7.8" height="2.1" rx="1.05" fill={g} />
      <g fill={g}>
        <path d="M16.3 17.2h1.05v12.6h-1.05z" />
        <path d="M16.6 17.2h2.6l4.6 10.6-1.25 2.6z" />
        <path d="M27.55 17.2h1.05l-5.25 12.6-.62-1.6z" />
        <path d="M27.4 17.2h2.6v12.6h-2.6z" />
        <path d="M14.9 29.6h3.85v.95h-3.85zM26.1 29.6h5.3v.95h-5.3zM14.9 16.6h2.9v.9h-2.9zM27.4 16.6h4v.9h-4z" />
      </g>
      <path d="M24 5.4l1.5 2.3L24 10l-1.5-2.3z" fill={g} />
    </svg>
  );
}

/** Logo lengkap: monogram + nama satu baris, satu jenis huruf. */
export function Logo({ className, invert, size = 30 }: { className?: string; invert?: boolean; size?: number }) {
  return (
    <span className={cx("inline-flex items-center gap-2.5", className)}>
      <LogoMark size={size} />
      <span className={cx("font-display text-[1.34rem] leading-none font-semibold tracking-[-0.01em] whitespace-nowrap", invert ? "text-[#fbf1e2]" : "text-[#4a0f24]")}>
        Maison<span className={invert ? "text-[#e2bf78]" : "text-[#a87a35]"}>Grid</span>
      </span>
    </span>
  );
}
