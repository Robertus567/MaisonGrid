import { useMemo, useState } from "react";
import { Plane, Sparkles, ChevronDown, ChevronUp, ScanLine, ShoppingCart, Store } from "lucide-react";
import type { WorkspaceState } from "../domain/types";
import { ingredientState } from "../domain/logic";
import { CartPanel, useCart, useRestockAi } from "../app/parts/shop";
import { cx, money, qtyUnit } from "../lib/format";
import { aisleOf, marketLayout, type MarketFocus } from "./MarketInside";

/** Panel belanja di dalam supermarket 3D. Lorong & produk menggerakkan kamera; bayar = stok bertambah + pengeluaran tercatat. */
export function MarketHud({ ws, onBack, canBuy, focus, onFocus }: { ws: WorkspaceState; onBack: () => void; canBuy: boolean; focus: MarketFocus; onFocus: (f: MarketFocus) => void }) {
  const ai = useRestockAi();
  const add = useCart((s) => s.add);
  const lines = useCart((s) => s.lines);
  const [open, setOpen] = useState(() => typeof window === "undefined" || window.innerWidth >= 768);
  const lay = useMemo(() => marketLayout(ws.ingredients), [ws.ingredients]);
  const need = ws.ingredients.filter((i) => ingredientState(i) !== "ok");
  const count = Object.values(lines).reduce((a, b) => a + b, 0);
  const total = Object.entries(lines).reduce((a, [id, n]) => a + (ws.ingredients.find((i) => i.id === id)?.pack.price || 0) * n, 0);
  const atCashier = focus?.kind === "cashier";
  const curAisle = focus?.kind === "aisle" ? focus.cat : focus?.kind === "product" ? aisleOf(ws.ingredients.find((i) => i.id === focus.id)?.category || "") : null;
  const aisleOn = (cat: string) => curAisle === cat;
  const aisleVal = atCashier ? "__kasir" : curAisle || "";
  return (
    <>
      {/* lorong: kamera berpindah antar rak & lantai.
          Desktop/tablet: kartu di kiri bawah yang membungkus ke baris baru (tidak pernah tertutup tombol 3D/2D di kanan atas).
          HP: satu tombol pilih lorong, supaya tidak ada deretan chip yang terpotong di tepi layar. */}
      <nav aria-label="Lorong supermarket" className="absolute bottom-4 left-4 z-20 hidden max-w-[min(560px,calc(100%-384px))] rounded-[22px] border border-[#d4a857]/40 bg-[linear-gradient(135deg,#2a1320f0,#160b11f0)] p-2 shadow-xl backdrop-blur md:block">
        <p className="px-2 pt-0.5 pb-1.5 text-[0.66rem] font-semibold tracking-[0.2em] text-[#f6e7bf]/70 uppercase">Pilih lorong</p>
        <div className="flex flex-wrap gap-1">
          <Chip on={!focus} onClick={() => onFocus(null)}><Store size={14} />Pintu masuk</Chip>
          {lay.cats.map((c) => <Chip key={c.cat} on={aisleOn(c.cat)} onClick={() => onFocus({ kind: "aisle", cat: c.cat })}>{c.cat}<span className="text-[0.66rem] opacity-60">Lt {c.y ? 2 : 1}</span></Chip>)}
          <Chip on={atCashier} onClick={() => onFocus({ kind: "cashier" })}><ScanLine size={14} />Kasir</Chip>
        </div>
      </nav>
      <label className="absolute top-[72px] left-3 z-20 flex h-11 max-w-[calc(100%-24px)] items-center gap-2 rounded-full border border-[#d4a857]/40 bg-[linear-gradient(135deg,#2a1320f0,#160b11f0)] pr-3 pl-3.5 text-[0.8125rem] font-semibold text-[#fbf1e2] shadow-xl backdrop-blur md:hidden">
        <Store size={15} className="shrink-0 text-[#f6e7bf]" /><span className="sr-only">Pilih lorong supermarket</span>
        <select value={aisleVal} onChange={(e) => { const v = e.target.value; onFocus(v === "" ? null : v === "__kasir" ? { kind: "cashier" } : { kind: "aisle", cat: v }); }}
          className="min-w-0 flex-1 appearance-none truncate bg-transparent pr-1 outline-none [&>option]:text-ink">
          <option value="">Pintu masuk</option>
          {lay.cats.map((c) => <option key={c.cat} value={c.cat}>{c.cat} · Lt {c.y ? 2 : 1}</option>)}
          <option value="__kasir">Kasir</option>
        </select>
        <ChevronDown size={15} className="pointer-events-none shrink-0 opacity-70" />
      </label>

      <aside aria-label="Belanja di Grand Pangan Market" className="pointer-events-auto absolute inset-x-2 bottom-2 z-20 flex max-h-[58%] flex-col overflow-hidden rounded-3xl border border-[#ead9c4] bg-[#fffaf3]/96 text-ink shadow-[0_30px_80px_-30px_rgba(34,17,26,.7)] backdrop-blur-xl md:inset-x-auto md:top-20 md:right-4 md:bottom-4 md:max-h-none md:w-[336px] anim-rise">
        <div className="relative overflow-hidden bg-[linear-gradient(135deg,#4a0f24,#7a1f3a_60%,#a6354f)] px-4 py-3.5 text-[#fbf1e2]">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[0.68rem] font-semibold tracking-[0.22em] text-[#f6e7bf] uppercase">Grand Pangan Market</p>
              <p className="mt-0.5 font-display text-[1.2rem] leading-tight italic">Belanja bahan {ws.settings.name}</p>
            </div>
            <button type="button" onClick={() => setOpen(!open)} className="grid size-9 place-items-center rounded-full hover:bg-white/15 md:hidden" aria-label={open ? "Kecilkan panel" : "Buka panel"}>{open ? <ChevronDown size={18} /> : <ChevronUp size={18} />}</button>
          </div>
          <p className="mt-2 flex items-center gap-2 text-[0.8125rem] text-[#fbf1e2]/80"><ShoppingCart size={14} />{count} kemasan · <b className="text-[#f6e7bf]">{money(total)}</b></p>
        </div>
        <div className={cx("min-h-0 flex-1 overflow-y-auto px-4 py-3.5 scroll-thin", !open && "hidden md:block")}>
          {!canBuy && <p className="mb-3 rounded-2xl bg-paper-2 px-3 py-2 text-[0.8125rem] text-ink-2">Kamu bisa melihat-lihat. Pembayaran belanja dilakukan pemilik atau wakil pemilik.</p>}
          {atCashier ? (
            <>
              <p className="mb-2 text-[0.8125rem] font-semibold text-ink-2">Di kasir · periksa lalu bayar</p>
              {canBuy ? <CartPanel ws={ws} supplier="Grand Pangan Market" via="supermarket" onDone={() => onFocus(null)} /> : <p className="text-[0.8125rem] text-ink-3">{count} kemasan · {money(total)}</p>}
            </>
          ) : (
            <>
              <p className="text-[0.8125rem] text-ink-3">Klik label harga di rak (kamera mendekat ke raknya), pilih lorong, atau biar AI menghitung kebutuhan.</p>
              <button type="button" disabled={ai.busy} onClick={() => ai.run(3)} className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-brass font-semibold text-[#2a180c] ring-gold btn-shine disabled:opacity-60">
                <Sparkles size={16} />{ai.busy ? "Menghitung…" : "Isi keranjang dengan saran AI"}
              </button>
              {ai.note && <p className="mt-2 rounded-2xl bg-brass-soft px-3 py-2 text-[0.8125rem] text-ink-2">{ai.note}<span className="block text-[0.6875rem] text-ink-3">{ai.source}</span></p>}
              {need.length > 0 && (
                <div className="mt-4">
                  <p className="mb-2 text-[0.75rem] font-semibold tracking-[0.14em] text-ink-3 uppercase">Perlu dibeli · {need.length}</p>
                  <ul className="grid gap-1.5">
                    {need.map((i) => (
                      <li key={i.id} className="flex items-center gap-2 rounded-2xl border border-line bg-card px-3 py-2 text-[0.8125rem]">
                        <button type="button" onClick={() => onFocus({ kind: "product", id: i.id })} className="min-w-0 flex-1 text-left hover:text-forest"><span className="block truncate font-medium">{i.name}</span><span className="block truncate text-[0.72rem] text-ink-3">sisa {qtyUnit(i.stock, i.unit)}</span></button>
                        <button type="button" onClick={() => { add(i.id); onFocus({ kind: "product", id: i.id }); }} className="max-w-[45%] shrink-0 truncate rounded-full border border-line-2 px-2.5 py-1 text-[0.75rem] font-semibold hover:border-forest hover:text-forest" title={i.pack.label}>+ {i.pack.label}</button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
        <div className="grid gap-2 border-t border-line p-3 sm:grid-cols-2">
          {!atCashier ? <button type="button" onClick={() => onFocus({ kind: "cashier" })} disabled={!count} className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-forest font-semibold text-[#fff7ec] btn-shine disabled:opacity-45"><ScanLine size={16} />Ke kasir</button>
            : <button type="button" onClick={() => onFocus(null)} className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-line-2 font-semibold hover:bg-paper">Belanja lagi</button>}
          <button type="button" onClick={onBack} className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-line-2 font-semibold hover:bg-paper"><Plane size={16} className="-scale-x-100" />Pulang</button>
        </div>
      </aside>
    </>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" onClick={onClick} aria-pressed={on} className={cx("inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[0.78rem] font-semibold whitespace-nowrap transition-all", on ? "bg-[linear-gradient(135deg,#f6e7bf,#c09248)] text-[#2a180c]" : "text-[#fbf1e2]/80 hover:bg-white/10 hover:text-white")}>{children}</button>;
}
