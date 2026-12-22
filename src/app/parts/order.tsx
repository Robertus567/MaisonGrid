import { play } from "../../lib/sfx";
import { useEffect, useMemo, useState } from "react";
import { Plus, Search, ShoppingBag, Trash2, Flame, ChevronUp, MessageSquare } from "lucide-react";
import type { ItemStatus, MenuCategory, MenuItem, WorkspaceState, Bill } from "../../domain/types";
import { availabilityAll, billTotals, billableLines, ITEM_LABEL, ITEM_LABEL_GUEST, type Availability } from "../../domain/logic";
import { money, cx, qtyUnit, time } from "../../lib/format";
import { Badge, Button, Input, Stepper, type Tone } from "../../ui/kit";
import { FoodArt } from "../../ui/FoodArt";

export const ITEM_TONE: Record<ItemStatus, Tone> = { queued: "neutral", cooking: "warn", ready: "forest", served: "good", void: "bad" };
export function ItemChip({ s, guest }: { s: ItemStatus; guest?: boolean }) {
  return <Badge tone={ITEM_TONE[s]} dot>{guest ? ITEM_LABEL_GUEST[s] : ITEM_LABEL[s]}</Badge>;
}

export const CATS: MenuCategory[] = ["Makanan utama", "Lauk", "Sayur", "Camilan", "Penutup", "Minuman"];

export type CartLine = { menuId: string; qty: number; note: string };

export function availText(a: Availability | undefined) {
  if (!a) return "";
  if (a.noRecipe) return "Tanpa resep";
  if (a.portions <= 0) return a.limiting ? `Habis · ${a.limiting.ingredient.name} kurang` : "Habis";
  if (a.portions <= 5) return `Sisa ${a.portions} porsi`;
  return "";
}

/** Pemilih menu + keranjang. Dipakai pelayan, kasir, dan tamu. */
export function MenuPicker({ ws, onSubmit, submitLabel, guest, busy, addRequest, page, initialCart, initialNote }: { initialCart?: CartLine[]; initialNote?: string; page?: boolean; ws: WorkspaceState; onSubmit: (lines: CartLine[], note: string) => boolean | void; submitLabel: string; guest?: boolean; busy?: boolean; addRequest?: { menuId: string; key: number } | null }) {
  const avail = useMemo(() => availabilityAll(ws), [ws]);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<MenuCategory | "all">("all");
  const [cart, setCart] = useState<CartLine[]>(initialCart || []);
  const [note, setNote] = useState(initialNote || "");
  const [open, setOpen] = useState(false);
  const [noteFor, setNoteFor] = useState<string | null>(null);
  const menu = ws.menu.filter((m) => m.active);
  const cats = CATS.filter((c) => menu.some((m) => m.category === c));
  const shown = menu.filter((m) => (cat === "all" || m.category === cat) && (!q || m.name.toLowerCase().includes(q.toLowerCase())));
  const inCart = (id: string) => cart.find((c) => c.menuId === id)?.qty || 0;
  // efek tambah: kartu menu berdenyut, angka keranjang melompat, baris baru masuk dari atas
  const [pop, setPop] = useState<{ id: string; k: number } | null>(null);
  const setQty = (id: string, qty: number) => { if (qty > inCart(id)) { setPop({ id, k: Date.now() }); play("tap"); } setQtyRaw(id, qty); };
  const setQtyRaw = (id: string, qty: number) => setCart((c) => (qty <= 0 ? c.filter((x) => x.menuId !== id) : c.some((x) => x.menuId === id) ? c.map((x) => (x.menuId === id ? { ...x, qty } : x)) : [...c, { menuId: id, qty, note: "" }]));
  useEffect(() => {
    if (!addRequest) return;
    const p = avail[addRequest.menuId]?.portions ?? 0;
    if (p > inCart(addRequest.menuId)) setQty(addRequest.menuId, inCart(addRequest.menuId) + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addRequest?.key]);
  const total = cart.reduce((a, l) => a + (ws.menu.find((m) => m.id === l.menuId)?.price || 0) * l.qty, 0);
  const count = cart.reduce((a, l) => a + l.qty, 0);
  const problems = cart.filter((l) => (avail[l.menuId]?.portions ?? 0) < l.qty);
  const submit = () => {
    if (!cart.length || problems.length) return;
    const r = onSubmit(cart, note);
    if (r !== false) { setCart([]); setNote(""); setOpen(false); }
  };

  const CartBody = (
    <div className="grid gap-3">
      {!cart.length ? <p className="rounded-md bg-paper px-3 py-6 text-center text-[0.875rem] text-ink-3">Pilih menu di sebelah untuk mulai.</p> : cart.map((l) => {
        const m = ws.menu.find((x) => x.id === l.menuId)!;
        const p = avail[m.id]?.portions ?? 0;
        return (
          <div key={l.menuId} className={cx("rounded-md border border-line bg-card p-3 anim-rise", pop?.id === l.menuId && "anim-added")}>
            <div className="flex items-start gap-3">
              <FoodArt art={m.art} photo={m.photo} size={40} />
              <div className="min-w-0 flex-1">
                <p className="text-[0.9rem] font-semibold leading-snug">{m.name}</p>
                <p className="text-[0.8125rem] text-ink-3 num">{money(m.price * l.qty)}</p>
                {p < l.qty && <p className="mt-1 text-[0.8125rem] font-medium text-bad">{p <= 0 ? "Baru saja habis. Hapus dari daftar." : `Tinggal ${p} porsi.`}</p>}
              </div>
              <Stepper size="sm" label={m.name} value={l.qty} min={0} max={Math.max(l.qty, Math.min(50, p))} onChange={(n) => setQty(m.id, n)} />
            </div>
            {noteFor === m.id || l.note ? (
              <Input className="mt-2 h-9 text-[0.875rem]" autoFocus={noteFor === m.id} value={l.note} maxLength={120} placeholder="Catatan: tidak pedas, tanpa bawang…" onChange={(e) => setCart((c) => c.map((x) => (x.menuId === m.id ? { ...x, note: e.target.value } : x)))} onBlur={() => setNoteFor(null)} />
            ) : (
              <button type="button" onClick={() => setNoteFor(m.id)} className="mt-2 inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-forest"><MessageSquare size={13} />Tambah catatan</button>
            )}
          </div>
        );
      })}
      {!!cart.length && (
        <>
          <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder={guest ? "Pesan untuk dapur (opsional)" : "Catatan pesanan (opsional)"} aria-label="Catatan pesanan" />
          <div className="flex items-center justify-between border-t border-line pt-3">
            <span className="text-[0.875rem] text-ink-2">{count} item</span>
            <span className="font-display text-[1.35rem] font-semibold num">{money(total)}</span>
          </div>
          {!!ws.settings.taxPct && <p className="-mt-2 text-right text-[0.75rem] text-ink-3">Belum termasuk pajak {ws.settings.taxPct}%{ws.settings.servicePct ? ` dan layanan ${ws.settings.servicePct}%` : ""}</p>}
          <Button size="lg" block onClick={submit} loading={busy} disabled={!!problems.length}>{submitLabel}</Button>
          {!!problems.length && <p role="alert" className="text-[0.8125rem] text-bad">Ada menu yang stoknya kurang. Kurangi jumlah atau hapus dulu.</p>}
        </>
      )}
    </div>
  );

  return (
    <div className="@container">
    <div className="grid gap-5 @3xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0">
        {/* pencarian + kategori. Di halaman: menempel di atas dengan latar padat; di dalam modal: tidak menempel supaya tidak menutupi isi */}
        <div className={cx("mb-3 grid gap-2.5", (page || guest) && "sticky top-14 z-10 -mx-2 border-b border-line bg-paper px-2 pt-2 pb-3")}>
          <label className="relative block">
            <span className="sr-only">Cari menu</span>
            <Search size={17} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-3" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari menu…" className="h-10 w-full rounded-full border border-line-2 bg-card pr-3 pl-9 text-[0.9375rem] field-ring" />
          </label>
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Kategori menu">
            {(["all", ...cats] as const).map((c) => {
              const k = c === "all" ? menu.length : menu.filter((m) => m.category === c).length;
              return (
                <button key={c} type="button" role="tab" aria-selected={cat === c} onClick={() => setCat(c as any)}
                  className={cx("inline-flex h-9 items-center gap-1.5 rounded-full border pr-2 pl-3.5 text-[0.8125rem] font-semibold whitespace-nowrap transition-[background-color,border-color,color,transform] duration-200 active:scale-95", cat === c ? "border-forest bg-forest text-white shadow-[0_6px_16px_-10px_rgba(122,31,58,.9)]" : "border-line-2 bg-card text-ink-2 hover:-translate-y-px hover:border-ink-3 hover:text-ink")}>
                  {c === "all" ? "Semua" : c}<span className={cx("rounded-full px-1.5 text-[0.7rem] leading-[18px] num", cat === c ? "bg-white/20" : "bg-paper-2 text-ink-3")}>{k}</span>
                </button>
              );
            })}
          </div>
        </div>
        <ul className="grid gap-2 @xl:grid-cols-2">
          {shown.map((m) => {
            const a = avail[m.id];
            const out = (a?.portions ?? 0) <= 0;
            const n = inCart(m.id);
            const max = Math.min(50, a?.portions ?? 0);
            return (
              <li key={m.id}>
                <div key={pop?.id === m.id ? pop.k : undefined} className={cx("flex h-full items-start gap-3 rounded-lg border bg-card p-3 transition-[border-color,box-shadow] duration-300", n ? "border-forest shadow-[0_0_0_1px_var(--color-forest),0_10px_24px_-18px_rgba(122,31,58,.9)]" : "border-line hover:border-ink-3", out && "opacity-70", pop?.id === m.id && "anim-added")}>
                  <FoodArt art={m.art} photo={m.photo} size={guest ? 64 : 54} className={out ? "grayscale" : ""} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold leading-snug">{m.name}</p>
                    {guest && <p className="mt-0.5 text-[0.8125rem] text-ink-3 line-clamp-2">{m.desc}</p>}
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span className="text-[0.9rem] font-semibold text-forest num">{money(m.price)}</span>
                      {m.spicy > 0 && <span className="inline-flex text-chili" title={`Pedas ${m.spicy}`} aria-label={`Pedas tingkat ${m.spicy}`}>{Array.from({ length: m.spicy }).map((_, i) => <Flame key={i} size={13} />)}</span>}
                      {out ? <Badge tone="bad">Habis</Badge> : availText(a) ? <Badge tone="warn">{availText(a)}</Badge> : null}
                    </div>
                    {out && !guest && a?.limiting && <p className="mt-1 text-[0.75rem] text-bad">{a.limiting.ingredient.name}: sisa {qtyUnit(a.limiting.free, a.limiting.ingredient.unit)}, butuh {qtyUnit(a.limiting.need, a.limiting.ingredient.unit)}</p>}
                    {out && guest && <p className="mt-1 text-[0.75rem] text-ink-3">Sedang tidak bisa dipesan, bahan sedang dibeli.</p>}
                  </div>
                  <div className="self-center">
                    {n ? <Stepper size="sm" label={m.name} value={n} min={0} max={Math.max(n, max)} onChange={(v) => setQty(m.id, v)} />
                      : <button type="button" disabled={out} onClick={() => setQty(m.id, 1)} aria-label={`Tambah ${m.name}`} title="Tambah" className="grid size-9 place-items-center rounded-full border border-line-2 bg-card text-forest transition-colors hover:border-forest hover:bg-forest hover:text-white disabled:opacity-40"><Plus size={17} /></button>}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        {!shown.length && <p className="py-10 text-center text-ink-3">Tidak ada menu dengan nama itu.</p>}
      </div>

      {/* Keranjang: panel samping di layar lebar, lembar bawah di HP */}
      <aside className="hidden @3xl:block">
        <div className={cx("sticky card p-4", page || guest ? "top-20" : "top-0")}>
          <h2 className="mb-3 flex items-center gap-2 font-sans text-[1rem] font-semibold tracking-normal"><ShoppingBag size={18} className="text-brass" />Daftar pesanan{!!count && <span key={pop?.k} className="ml-auto grid h-6 min-w-6 place-items-center rounded-full bg-forest px-1.5 text-[0.75rem] font-bold text-white anim-bump num">{count}</span>}</h2>
          {CartBody}
        </div>
      </aside>
      <div className="contents @3xl:hidden">
        {!!cart.length && !open && (
          <button type="button" onClick={() => setOpen(true)} className={cx("z-30 flex h-14 items-center justify-between rounded-2xl bg-forest px-4 text-white shadow-[var(--shadow-3)] anim-rise", page || guest ? "fixed inset-x-3 bottom-[76px]" : "sticky bottom-0 mt-3 w-full")} style={guest ? { bottom: 16 } : undefined}>
            <span className="flex items-center gap-2 font-semibold"><span key={pop?.k} className="grid h-7 min-w-7 place-items-center rounded-full bg-white/20 px-1.5 text-[0.8125rem] anim-bump num">{count}</span>item · {money(total)}</span>
            <span className="flex items-center gap-1 text-[0.875rem] font-semibold">Lihat<ChevronUp size={16} /></span>
          </button>
        )}
        {open && (
          <div className="fixed inset-0 z-[90]" role="dialog" aria-modal="true" aria-label="Daftar pesanan">
            <div className="absolute inset-0 bg-[#141a16]/45" onClick={() => setOpen(false)} />
            <div className="absolute inset-x-0 bottom-0 max-h-[88dvh] overflow-y-auto rounded-t-xl bg-paper p-4 pb-safe anim-sheet">
              <div className="mb-3 flex items-center justify-between"><h2 className="font-sans text-[1.05rem] font-semibold tracking-normal">Daftar pesanan</h2><Button size="sm" variant="ghost" onClick={() => setOpen(false)}>Tutup</Button></div>
              {CartBody}
              {!!cart.length && <button type="button" onClick={() => setCart([])} className="mt-3 inline-flex items-center gap-1.5 text-[0.8125rem] font-semibold text-bad"><Trash2 size={14} />Kosongkan</button>}
            </div>
          </div>
        )}
      </div>
    </div>
    </div>
  );
}

/** Rincian tagihan: item, status, subtotal, pajak */
export function BillLines({ ws, bill, guest, discount = 0 }: { ws: WorkspaceState; bill: Bill; guest?: boolean; discount?: number }) {
  const lines = ws.orders.filter((o) => o.billId === bill.id).flatMap((o) => o.items.map((it) => ({ ...it, orderNo: o.no, rejected: o.status === "rejected", pending: o.status === "pending" })));
  const t = billTotals(ws, bill, discount);
  return (
    <div>
      <ul className="divide-y divide-line">
        {lines.map((l) => (
          <li key={l.id} className={cx("flex items-start gap-3 py-2.5", (l.status === "void" || l.rejected) && "opacity-55")}>
            <span className="w-7 shrink-0 text-[0.9rem] font-semibold num">{l.qty}×</span>
            <span className="min-w-0 flex-1">
              <span className={cx("block text-[0.9rem] font-medium leading-snug", l.status === "void" && "line-through")}>{l.name}</span>
              {l.note && <span className="block text-[0.8125rem] text-ink-3">“{l.note}”</span>}
              <span className="mt-1 flex flex-wrap items-center gap-1.5">
                {l.pending ? <Badge tone="brass" dot>Menunggu dicek</Badge> : <ItemChip s={l.status} guest={guest} />}
                {!guest && <span className="text-[0.75rem] text-ink-3 font-mono">{l.orderNo} · {time(l.at.queued)}</span>}
              </span>
              {l.voidReason && <span className="mt-0.5 block text-[0.75rem] text-bad">{l.voidReason}</span>}
            </span>
            <span className="text-[0.9rem] num">{l.status === "void" || l.rejected ? "—" : money(l.price * l.qty)}</span>
          </li>
        ))}
      </ul>
      {!lines.length && <p className="py-4 text-center text-[0.875rem] text-ink-3">Belum ada pesanan.</p>}
      <dl className="mt-2 grid gap-1 border-t border-line pt-3 text-[0.9rem]">
        <div className="flex justify-between"><dt className="text-ink-2">Subtotal</dt><dd className="num">{money(t.subtotal)}</dd></div>
        {!!t.discount && <div className="flex justify-between text-ok"><dt>Diskon</dt><dd className="num">−{money(t.discount)}</dd></div>}
        {!!t.service && <div className="flex justify-between"><dt className="text-ink-2">Layanan {ws.settings.servicePct}%</dt><dd className="num">{money(t.service)}</dd></div>}
        {!!t.tax && <div className="flex justify-between"><dt className="text-ink-2">Pajak restoran {ws.settings.taxPct}%</dt><dd className="num">{money(t.tax)}</dd></div>}
        <div className="mt-1 flex items-baseline justify-between border-t border-line pt-2"><dt className="font-semibold">Total</dt><dd className="font-display text-[1.4rem] font-semibold num">{money(t.total)}</dd></div>
        {t.paid > 0 && bill.status !== "paid" && <>
          <div className="flex justify-between text-ok"><dt>Sudah dibayar dari HP ({[...new Set((bill.prepayments || []).map((p) => p.method === "qris" ? "QRIS" : "Debit"))].join(", ")})</dt><dd className="num">−{money(Math.min(t.paid, t.total))}</dd></div>
          {t.refund > 0 ? <div className="flex justify-between font-semibold text-sky"><dt>Dikembalikan ke tamu</dt><dd className="num">{money(t.refund)}</dd></div>
            : <div className="flex justify-between font-semibold"><dt>{t.due > 0 ? "Sisa dibayar di kasir" : "Sisa"}</dt><dd className="num">{money(t.due)}</dd></div>}
        </>}
      </dl>
    </div>
  );
}

export const countItems = (ws: WorkspaceState, billId: string) => billableLines(ws, billId).reduce((a, l) => a + l.qty, 0);
export type { MenuItem };
