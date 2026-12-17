import { useId } from "react";
import { cx } from "../lib/format";

/* Logo MaisonGrid — lambang brasserie Prancis:
   - Pintu lengkung emas = "maison", rumah makan tempat tamu disambut.
   - Kanopi bergaris bordeaux-krem = kanopi khas bistro Paris di depan rumah makan.
   - Tudung saji (cloche) emas di nampan = hidangan yang disajikan dengan hormat.
   - Belah ketupat di puncak = batu kunci lengkung; garis-garis kanopi juga membentuk "grid" yang rapi.
   Latar noir → bordeaux beludru dengan aksen emas champagne. */
export function LogoMark({ size = 32, className }: { size?: number; className?: string; invert?: boolean }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden>
        <defs>
        <linearGradient id={`b${id}`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#2a0d18"/>
        <stop offset=".55" stopColor="#5e1429"/>
        <stop offset="1" stopColor="#8c2742"/>
        </linearGradient>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fbeec8"/>
        <stop offset=".5" stopColor="#e0bd76"/>
        <stop offset="1" stopColor="#b48640"/>
        </linearGradient>
        <clipPath id={`a${id}`}>
        <path d="M12.5 41V23.5a11.5 11.5 0 0 1 23 0V41z"/>
        </clipPath>
        </defs>
        <rect width="48" height="48" rx="12" fill={`url(#b${id})`}/>
        <path d="M12.5 41V23.5a11.5 11.5 0 0 1 23 0V41z" fill="#1c0910" opacity=".55"/>
        <g clipPath={`url(#a${id})`}>
        <path d="M10 10h28v17H10z" fill="#f8ecd8"/>
        <g fill="#a6354f">
        <path d="M13.7 10h3.3v17h-3.3zM20.3 10h3.3v17h-3.3zM26.9 10h3.3v17h-3.3zM33.5 10h3.3v17h-3.3z"/>
        </g>
        <g fill="#f8ecd8">
        <circle cx="13.85" cy="27" r="1.65"/>
        <circle cx="20.45" cy="27" r="1.65"/>
        <circle cx="27.05" cy="27" r="1.65"/>
        <circle cx="33.65" cy="27" r="1.65"/>
        </g>
        <g fill="#a6354f">
        <circle cx="17.15" cy="27" r="1.65"/>
        <circle cx="23.75" cy="27" r="1.65"/>
        <circle cx="30.35" cy="27" r="1.65"/>
        </g>
        </g>
        <path d="M17 37.2a7 7 0 0 1 14 0z" fill={`url(#g${id})`}/>
        <circle cx="24" cy="29.4" r="1.15" fill={`url(#g${id})`}/>
        <rect x="15" y="37.4" width="18" height="1.9" rx=".95" fill={`url(#g${id})`}/>
        <path d="M12.5 41V23.5a11.5 11.5 0 0 1 23 0V41" fill="none" stroke={`url(#g${id})`} strokeWidth="1.7"/>
        <path d="M10.5 41.2h27" stroke={`url(#g${id})`} strokeWidth="1.7" strokeLinecap="round"/>
        <path d="M24 7.2l1.6 2.6L24 12.4l-1.6-2.6z" fill={`url(#g${id})`}/>
    </svg>
  );
}

export function Logo({ className, invert, size = 30 }: { className?: string; invert?: boolean; size?: number }) {
  return (
    <span className={cx("inline-flex items-center gap-2.5", className)}>
      <LogoMark size={size} />
      <span className="flex flex-col leading-none">
        <span className={cx("font-display text-[1.32rem] font-semibold italic tracking-[-0.01em]", invert ? "text-[#fbf1e2]" : "text-[#4a0f24]")}>Maison</span>
        <span className={cx("mt-0.5 font-sans text-[0.62rem] font-semibold tracking-[0.42em]", invert ? "text-[#e0bd76]" : "text-[#a07432]")}>GRID</span>
      </span>
    </span>
  );
}
