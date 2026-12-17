import { useId } from "react";
import { cx } from "../lib/format";

/* Logo MaisonGrid:
   - Tudung saji emas (cloche) = rumah makan, hidangan yang disajikan dengan hormat.
   - Puncak atap kecil di gagang tudung = "maison", rumah tempat semua orang berkumpul.
   - Empat jendela 2×2 di kubah = "grid": meja, lantai, dan catatan yang tertata dalam satu sistem.
   - Kilau bintang = layanan yang hidup dan menyenangkan.
   Latar gradasi plum → mawar dengan kilau emas champagne untuk kesan mewah. */
export function LogoMark({ size = 32, className, invert }: { size?: number; className?: string; invert?: boolean }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden>
      <defs>
        <linearGradient id={`b${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={invert ? "#fff7fa" : "#4a1d55"} />
          <stop offset=".55" stopColor={invert ? "#fde8f1" : "#8e3277"} />
          <stop offset="1" stopColor={invert ? "#ffeedd" : "#c4506e"} />
        </linearGradient>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff1c9" />
          <stop offset=".5" stopColor="#efc46c" />
          <stop offset="1" stopColor="#c08a2e" />
        </linearGradient>
        <radialGradient id={`h${id}`} cx=".3" cy=".18" r=".7">
          <stop offset="0" stopColor="#fff" stopOpacity=".32" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="48" height="48" rx="13" fill={`url(#b${id})`} />
      <rect width="48" height="48" rx="13" fill={`url(#h${id})`} />
      <rect x=".75" y=".75" width="46.5" height="46.5" rx="12.3" fill="none" stroke={`url(#g${id})`} strokeOpacity=".55" strokeWidth="1.2" />
      {/* atap kecil sebagai gagang tudung */}
      <path d="M20.2 17.6v-2.4L24 11.9l3.8 3.3v2.4z" fill={`url(#g${id})`} />
      {/* kubah tudung saji */}
      <path d="M10.5 32.5a13.5 13.5 0 0 1 27 0z" fill={`url(#g${id})`} />
      {/* jendela grid 2x2 */}
      <g fill={invert ? "#8e3277" : "#6a2668"}>
        <rect x="18.6" y="22.4" width="4.6" height="4" rx="1.1" />
        <rect x="24.8" y="22.4" width="4.6" height="4" rx="1.1" />
        <rect x="18.6" y="27.6" width="4.6" height="4" rx="1.1" />
        <rect x="24.8" y="27.6" width="4.6" height="4" rx="1.1" />
      </g>
      {/* nampan */}
      <rect x="7.5" y="33.4" width="33" height="3.4" rx="1.7" fill={`url(#g${id})`} />
      {/* kilau */}
      <path d="M36.5 9.5c.4 2.2 1.2 3 3.4 3.4-2.2.4-3 1.2-3.4 3.4-.4-2.2-1.2-3-3.4-3.4 2.2-.4 3-1.2 3.4-3.4z" fill="#fff6dc" />
      <circle cx="12.5" cy="13" r="1.1" fill="#fff6dc" opacity=".8" />
    </svg>
  );
}

export function Logo({ className, invert, size = 30 }: { className?: string; invert?: boolean; size?: number }) {
  return (
    <span className={cx("inline-flex items-center gap-2.5", className)}>
      <LogoMark size={size} />
      <span className={cx("text-[1.3rem] leading-none tracking-[-0.01em]", invert ? "text-[#fff3f8]" : "text-ink")}>
        <span className={cx("font-display font-semibold", !invert && "text-luxe")}>Maison</span><span className="font-sans font-semibold">Grid</span>
      </span>
    </span>
  );
}
