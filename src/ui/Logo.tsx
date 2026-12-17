import { cx } from "../lib/format";

/* Logo MaisonGrid:
   atap (maison = rumah) menaungi denah meja (grid) dilihat dari atas.
   Tiga meja persegi dan satu piring bundar kuningan: pesanan yang sudah tersaji.
   Artinya: setiap meja, piring, dan catatan rumah makan tertata dalam satu denah. */
export function LogoMark({ size = 32, className, invert }: { size?: number; className?: string; invert?: boolean }) {
  const bg = invert ? "#F7F3EC" : "#1F4A3A";
  const fg = invert ? "#1F4A3A" : "#F7F3EC";
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" className={className} aria-hidden>
      <rect width="40" height="40" rx="9" fill={bg} />
      <path d="M9.5 17.5 20 9.5l10.5 8" fill="none" stroke={fg} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="12" y="20.5" width="6.6" height="5.4" rx="1.2" fill={fg} />
      <rect x="21.4" y="20.5" width="6.6" height="5.4" rx="1.2" fill={fg} />
      <rect x="12" y="28.4" width="6.6" height="5.4" rx="1.2" fill={fg} />
      <circle cx="24.7" cy="31.1" r="3.3" fill="#C4974B" />
    </svg>
  );
}

export function Logo({ className, invert, size = 30 }: { className?: string; invert?: boolean; size?: number }) {
  return (
    <span className={cx("inline-flex items-center gap-2.5", className)}>
      <LogoMark size={size} invert={invert} />
      <span className={cx("text-[1.3rem] leading-none tracking-[-0.01em]", invert ? "text-[#F7F3EC]" : "text-ink")}>
        <span className="font-display font-semibold">Maison</span><span className="font-sans font-semibold">Grid</span>
      </span>
    </span>
  );
}
