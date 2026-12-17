import { useState } from "react";
import { Plane, Sparkles, ChevronDown, ChevronUp } from "lucide-react";
import type { WorkspaceState } from "../domain/types";
import { ingredientState } from "../domain/logic";
import { CartPanel, useCart, useRestockAi } from "../app/parts/shop";
import { cx, money, qtyUnit } from "../lib/format";

/** Panel belanja di dalam supermarket 3D. Bahan = isi persediaan rumah makan; bayar = stok bertambah + pengeluaran tercatat. */
export function MarketHud({ ws, onBack, canBuy }: { ws: WorkspaceState; onBack: () => void; canBuy: boolean }) {
  const ai = useRestockAi();
  const add = useCart((s) => s.add);
  const lines = useCart((s) => s.lines);
  const [open, setOpen] = useState(true);
  const need = ws.ingredients.filter((i) => ingredientState(i) !== "ok");
  const count = Object.values(lines).reduce((a, b) => a + b, 0);
  return (
    <aside aria-label="Belanja di Grand Pangan Market" className="pointer-events-auto absolute inset-x-2 bottom-2 z-20 flex max-h-[62%] flex-col overflow-hidden rounded-xl bg-[#14241e]/95 text-white shadow-2xl ring-1 ring-white/10 backdrop-blur md:inset-x-auto md:top-3 md:right-3 md:bottom-3 md:max-h-none md:w-[380px]">
      <div className="flex items-start gap-3 border-b border-white/10 px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="text-[0.75rem] font-semibold tracking-[0.12em] text-[#e8a594] uppercase">Grand Pangan Market</p>
          <p className="font-display text-[1.25rem] leading-tight">Belanja bahan {ws.settings.name}</p>
        </div>
        <button type="button" onClick={() => setOpen(!open)} className="grid size-9 place-items-center rounded-md hover:bg-white/10 md:hidden" aria-label={open ? "Kecilkan panel" : "Buka panel"}>{open ? <ChevronDown size={18} /> : <ChevronUp size={18} />}</button>
      </div>
      <div className={cx("min-h-0 flex-1 overflow-y-auto px-4 py-3 scroll-thin", !open && "hidden md:block")}>
        {!canBuy && <p className="mb-3 rounded-md bg-white/10 px-3 py-2 text-[0.875rem]">Kamu bisa melihat-lihat. Pembayaran belanja dilakukan pemilik atau wakil pemilik.</p>}
        <p className="text-[0.8125rem] text-white/70">Klik label harga di rak untuk menambah ke keranjang, atau biar AI hitungkan.</p>
        <button type="button" disabled={ai.busy} onClick={() => ai.run(3)} className="mt-2 inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-brass font-semibold text-[#2a180c] hover:brightness-105 disabled:opacity-60">
          <Sparkles size={16} />{ai.busy ? "Menghitung…" : "Isi keranjang dengan saran AI"}
        </button>
        {ai.note && <p className="mt-2 text-[0.8125rem] text-white/80">{ai.note}<span className="block text-[0.6875rem] text-white/50">{ai.source}</span></p>}
        {need.length > 0 && (
          <div className="mt-4">
            <p className="mb-1.5 text-[0.8125rem] font-semibold text-white/80">Perlu dibeli ({need.length})</p>
            <ul className="grid gap-1">
              {need.map((i) => (
                <li key={i.id} className="flex items-center gap-2 rounded-md bg-white/5 px-2.5 py-1.5 text-[0.8125rem]">
                  <span className="min-w-0 flex-1 truncate">{i.name} <span className="text-white/55">· sisa {qtyUnit(i.stock, i.unit)}</span></span>
                  <button type="button" onClick={() => add(i.id)} className="rounded border border-white/25 px-2 py-0.5 font-semibold hover:bg-white/10">+ {i.pack.label}</button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-4">
          <p className="mb-1.5 text-[0.8125rem] font-semibold text-white/80">Keranjang{count ? ` · ${count} kemasan` : ""}</p>
          {canBuy ? <CartPanel ws={ws} supplier="Grand Pangan Market" via="supermarket" dark onDone={() => {}} /> : <p className="text-[0.8125rem] text-white/60">{count} kemasan · {money(0)}</p>}
        </div>
      </div>
      <div className="border-t border-white/10 p-3">
        <button type="button" onClick={onBack} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-white font-semibold text-forest-ink hover:bg-paper"><Plane size={17} className="-scale-x-100" />Terbang pulang ke rumah makan</button>
      </div>
    </aside>
  );
}
