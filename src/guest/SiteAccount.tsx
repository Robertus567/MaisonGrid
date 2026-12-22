import { useEffect, useRef, useState } from "react";
import { CalendarCheck2, LogOut, UserRound, UtensilsCrossed } from "lucide-react";
import { customerLogout, storedCustomer } from "../store/ws";
import type { CustomerProfile } from "../domain/types";
import { CustomerAuthModal } from "./CustomerAuth";
import { cx } from "../lib/format";

/** Tombol akun pelanggan di kanan atas website rumah makan: masuk/daftar, lalu akses pesanan & booking. */
export function SiteAccount({ wsId, restoName, preview }: { wsId: string; restoName: string; preview?: boolean }) {
  const [me, setMe] = useState<CustomerProfile | null>(() => (preview ? null : storedCustomer(wsId)));
  const [auth, setAuth] = useState(false);
  const [menu, setMenu] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // kartu booking di widget 3D bisa memicu masuk; samakan tombol ini
    const on = () => setMe(storedCustomer(wsId));
    window.addEventListener("mg:customer", on);
    return () => window.removeEventListener("mg:customer", on);
  }, [wsId]);
  useEffect(() => {
    if (!menu) return;
    const d = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setMenu(false); };
    document.addEventListener("mousedown", d);
    return () => document.removeEventListener("mousedown", d);
  }, [menu]);

  const base = "inline-flex h-10 items-center gap-2 rounded-full border border-[var(--s-line)] text-[0.875rem] font-semibold transition-colors hover:border-[var(--s-accent)] hover:text-[var(--s-accent)]";
  if (!me) return (
    <>
      <button type="button" onClick={() => !preview && setAuth(true)} className={cx(base, "px-3 @lg:px-4")} aria-label="Masuk atau daftar akun pelanggan">
        <UserRound size={17} /><span className="hidden @lg:inline">Masuk</span>
      </button>
      <CustomerAuthModal open={auth} onClose={() => setAuth(false)} wsId={wsId} restoName={restoName}
        onDone={(c) => { setMe(c); setAuth(false); window.dispatchEvent(new Event("mg:customer")); }} />
    </>
  );
  const first = me.name.split(" ")[0];
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label={`Akun ${me.name}`} className={cx(base, "pr-3 pl-1")}>
        <span className="grid size-8 place-items-center rounded-full bg-[var(--s-accent)] [background-image:var(--s-grad)] text-[0.8125rem] font-bold text-[var(--s-accentInk)]">{first.charAt(0).toUpperCase()}</span>
        <span className="hidden max-w-[9ch] truncate @lg:inline">{first}</span>
      </button>
      {menu && (
        <div role="menu" className="anim-rise absolute top-12 right-0 z-30 w-64 overflow-hidden rounded-2xl border border-[var(--s-line)] bg-[var(--s-surface)] p-1.5 text-[var(--s-ink)] shadow-[0_24px_50px_-20px_rgba(0,0,0,.45)]">
          <div className="px-3 py-2.5">
            <p className="truncate font-semibold">{me.name}</p>
            <p className="truncate text-[0.8125rem] opacity-70">{me.email}</p>
          </div>
          <a role="menuitem" href={`/tamu/${wsId}`} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[0.9rem] font-medium hover:bg-[var(--s-soft)]"><UtensilsCrossed size={16} className="text-[var(--s-accent)]" />Pesan dari meja</a>
          <a role="menuitem" href={`/tamu/${wsId}?mode=booking`} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[0.9rem] font-medium hover:bg-[var(--s-soft)]"><CalendarCheck2 size={16} className="text-[var(--s-accent)]" />Booking saya</a>
          <button role="menuitem" type="button" onClick={() => { customerLogout(wsId); setMe(null); setMenu(false); window.dispatchEvent(new Event("mg:customer")); }} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[0.9rem] font-medium hover:bg-[var(--s-soft)]"><LogOut size={16} className="opacity-70" />Keluar</button>
        </div>
      )}
    </div>
  );
}
