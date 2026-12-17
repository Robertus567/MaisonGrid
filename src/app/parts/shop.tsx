import { create } from "zustand";
import { useState } from "react";
import { Sparkles, Minus, Plus, Trash2, ShoppingCart } from "lucide-react";
import type { PayMethod, WorkspaceState } from "../../domain/types";
import type { RestockInput, RestockOutput } from "../../domain/ai-shared";
import { ingredientState } from "../../domain/logic";
import { askAi, AI_SOURCE_LABEL } from "../../lib/ai";
import { act, getWs } from "../../store/ws";
import { toast } from "../../store/toast";
import { Button, Badge, Field, Input, Segmented } from "../../ui/kit";
import { DAY, cx, money, qtyUnit, uid } from "../../lib/format";

/** Keranjang belanja dipakai bersama oleh halaman Belanja (2D) dan supermarket 3D. */
interface Cart { lines: Record<string, number>; reasons: Record<string, string>; set: (id: string, packs: number) => void; add: (id: string, n?: number) => void; fill: (o: RestockOutput) => void; clear: () => void }
export const useCart = create<Cart>((set) => ({
  lines: {}, reasons: {},
  set: (id, packs) => set((s) => { const l = { ...s.lines }; if (packs <= 0) delete l[id]; else l[id] = Math.min(99, packs); return { lines: l }; }),
  add: (id, n = 1) => set((s) => ({ lines: { ...s.lines, [id]: Math.min(99, (s.lines[id] || 0) + n) } })),
  fill: (o) => set((s) => { const l = { ...s.lines }; const r = { ...s.reasons }; o.picks.forEach((p) => { l[p.id] = Math.max(l[p.id] || 0, p.packs); r[p.id] = p.reason; }); return { lines: l, reasons: r }; }),
  clear: () => set({ lines: {}, reasons: {} }),
}));

export function restockInput(ws: WorkspaceState, days = 3): RestockInput {
  const since = Date.now() - 7 * DAY;
  const used: Record<string, number> = {};
  for (const m of ws.moves) if (m.type === "usage" && m.at >= since) used[m.ingredientId] = (used[m.ingredientId] || 0) - m.delta;
  // hemat token: kirim hanya bahan yang menipis atau cepat terpakai (maks 14)
  const items = ws.ingredients
    .map((i) => ({ id: i.id, name: i.name, unit: i.unit, stock: Math.round(i.stock), safeMin: i.safeMin, used7d: Math.round(used[i.id] || 0), packSize: i.pack.size, packLabel: i.pack.label, packPrice: i.pack.price }))
    .filter((i) => i.stock < i.safeMin * 2 || i.used7d / 7 * days > i.stock - i.safeMin)
    .sort((a, b) => a.stock / Math.max(1, a.safeMin) - b.stock / Math.max(1, b.safeMin))
    .slice(0, 14);
  const f7 = ws.finance.filter((f) => f.at >= since);
  const in7 = f7.filter((f) => f.type === "in").reduce((a, f) => a + f.amount, 0);
  const out7 = f7.filter((f) => f.type === "out").reduce((a, f) => a + f.amount, 0);
  const m0 = new Date(); m0.setDate(1); m0.setHours(0, 0, 0, 0);
  const fm = ws.finance.filter((f) => f.at >= m0.getTime());
  const cashMonth = fm.reduce((a, f) => a + (f.type === "in" ? f.amount : -f.amount), 0);
  return { items, days, money: { in7, out7, net7: in7 - out7, cashMonth } };
}

export function useRestockAi() {
  const [state, setState] = useState<{ busy: boolean; note?: string; source?: string }>({ busy: false });
  const fill = useCart((s) => s.fill);
  const run = async (days: number) => {
    const ws = getWs()!;
    const input = restockInput(ws, days);
    if (!input.items.length) { setState({ busy: false, note: "Semua bahan masih aman. Tidak ada yang perlu dibeli sekarang." }); return; }
    setState({ busy: true });
    const r = await askAi<RestockOutput>("restock", input);
    const valid = { ...r.data, picks: r.data.picks.filter((p) => ws.ingredients.some((i) => i.id === p.id) && p.packs > 0) };
    fill(valid);
    setState({ busy: false, note: valid.note, source: r.message || AI_SOURCE_LABEL[r.source] });
    toast({ tone: "good", title: `${valid.picks.length} bahan masuk keranjang`, body: "Silakan periksa jumlahnya sebelum membayar." });
  };
  return { ...state, run };
}

export function cartTotal(ws: WorkspaceState, lines: Record<string, number>) {
  return Object.entries(lines).reduce((t, [id, n]) => t + (ws.ingredients.find((i) => i.id === id)?.pack.price || 0) * n, 0);
}

export function checkout(ws: WorkspaceState, lines: Record<string, number>, method: PayMethod, supplier: string, via: "supermarket" | "manual") {
  const pl = Object.entries(lines).map(([id, packs]) => { const g = ws.ingredients.find((i) => i.id === id)!; return { ingredientId: id, packs, packSize: g.pack.size, packPrice: g.pack.price }; }).filter((l) => l.packs > 0);
  return act({ type: "purchase/record", purchaseId: uid("p"), supplier, lines: pl, method, via } as any);
}

const METHODS: { value: PayMethod; label: string }[] = [{ value: "cash", label: "Tunai" }, { value: "debit", label: "Debit" }, { value: "qris", label: "QRIS" }, { value: "transfer", label: "Transfer" }];

export function CartPanel({ ws, supplier, via, onDone, dark }: { ws: WorkspaceState; supplier: string; via: "supermarket" | "manual"; onDone?: () => void; dark?: boolean }) {
  const { lines, reasons, set, clear } = useCart();
  const [method, setMethod] = useState<PayMethod>("debit");
  const [busy, setBusy] = useState(false);
  const ids = Object.keys(lines);
  const total = cartTotal(ws, lines);
  const pay = () => {
    setBusy(true);
    const r = checkout(ws, lines, method, supplier, via);
    setBusy(false);
    if (r.ok) { toast({ tone: "good", title: `Belanja ${money(total)} tercatat`, body: "Stok bertambah dan pengeluaran masuk ke keuangan." }); clear(); onDone?.(); }
  };
  if (!ids.length) return (
    <div className={cx("grid place-items-center rounded-lg border border-dashed px-4 py-8 text-center", dark ? "border-white/20 text-white/70" : "border-line-2 text-ink-3")}>
      <ShoppingCart size={22} className="mb-2 opacity-60" />
      <p className="text-[0.875rem]">Keranjang masih kosong.<br />Tambah bahan dari daftar, atau minta saran AI.</p>
    </div>
  );
  return (
    <div className="grid gap-3">
      <ul className={cx("divide-y", dark ? "divide-white/10" : "divide-line")}>
        {ids.map((id) => {
          const g = ws.ingredients.find((i) => i.id === id);
          if (!g) return null;
          const n = lines[id];
          return (
            <li key={id} className="py-2.5">
              <div className="flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[0.875rem] font-semibold">{g.name}</p>
                  <p className={cx("text-[0.75rem]", dark ? "text-white/60" : "text-ink-3")}>{n} × {g.pack.label} = +{qtyUnit(n * g.pack.size, g.unit)}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button type="button" aria-label={`Kurangi ${g.name}`} onClick={() => set(id, n - 1)} className={cx("grid size-8 place-items-center rounded-md border", dark ? "border-white/20 hover:bg-white/10" : "border-line-2 hover:bg-paper")}>{n === 1 ? <Trash2 size={13} /> : <Minus size={13} />}</button>
                  <span className="w-6 text-center num text-[0.875rem] font-semibold">{n}</span>
                  <button type="button" aria-label={`Tambah ${g.name}`} onClick={() => set(id, n + 1)} className={cx("grid size-8 place-items-center rounded-md border", dark ? "border-white/20 hover:bg-white/10" : "border-line-2 hover:bg-paper")}><Plus size={13} /></button>
                </div>
                <span className="w-24 text-right num text-[0.875rem]">{money(n * g.pack.price)}</span>
              </div>
              {reasons[id] && <p className={cx("mt-1 flex items-start gap-1 text-[0.75rem]", dark ? "text-brass-2" : "text-brass")}><Sparkles size={11} className="mt-0.5 shrink-0" />{reasons[id]}</p>}
            </li>
          );
        })}
      </ul>
      <div className={cx("flex items-baseline justify-between border-t pt-3", dark ? "border-white/15" : "border-line")}><span className="font-semibold">Total</span><span className="font-display text-[1.5rem] num">{money(total)}</span></div>
      <Field label="Dibayar dengan"><Segmented size="sm" label="Metode bayar belanja" value={method} onChange={setMethod} options={METHODS} /></Field>
      <Button size="lg" block variant="brass" loading={busy} onClick={pay}>Bayar & catat belanja</Button>
      <button type="button" onClick={clear} className={cx("text-[0.8125rem] underline-offset-2 hover:underline", dark ? "text-white/60" : "text-ink-3")}>Kosongkan keranjang</button>
    </div>
  );
}

export function stockBadge(ws: WorkspaceState, id: string) {
  const g = ws.ingredients.find((i) => i.id === id)!;
  const s = ingredientState(g);
  return s === "ok" ? null : <Badge tone={s === "low" ? "warn" : "bad"} dot>{s === "low" ? "Menipis" : s === "below" ? "Di bawah aman" : "Habis"}</Badge>;
}
export { Input };
