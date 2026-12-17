import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Plane, Search, Sparkles, Plus, Receipt as ReceiptIcon, ShoppingCart, ChevronRight } from "lucide-react";
import { useWs } from "../../store/ws";
import { ingredientState } from "../../domain/logic";
import { Badge, Button, Card, CardHead, Field, Input, Modal, Segmented, Select } from "../../ui/kit";
import { cx, dateShort, money, qtyUnit, time } from "../../lib/format";
import { CartPanel, useCart, useRestockAi, stockBadge, cartTotal } from "../parts/shop";
import { ingCatsOf } from "../../domain/logic";
import { staffName } from "../../domain/logic";

export default function Shopping() {
  const ws = useWs((s) => s.ws)!;
  const add = useCart((s) => s.add);
  const lines = useCart((s) => s.lines);
  const ai = useRestockAi();
  const [days, setDays] = useState<"3" | "7">("3");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [via, setVia] = useState<"supermarket" | "manual">("supermarket");
  const [supplier, setSupplier] = useState("Pasar Johar");
  const list = useMemo(() => ws.ingredients
    .filter((i) => (cat === "all" || i.category === cat) && (!q || i.name.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => (ingredientState(a) === "ok" ? 1 : 0) - (ingredientState(b) === "ok" ? 1 : 0) || a.name.localeCompare(b.name)), [ws.ingredients, q, cat]);
  const count = Object.values(lines).reduce((a, b) => a + b, 0);
  const [cartOpen, setCartOpen] = useState(false);
  const cart = (
    <>
      <div className="mb-4 grid gap-3">
        <Segmented size="sm" label="Tempat belanja" value={via} onChange={(v) => { setVia(v); setSupplier(v === "supermarket" ? "Grand Pangan Market" : "Pasar Johar"); }} options={[{ value: "supermarket", label: "Supermarket" }, { value: "manual", label: "Pasar / pemasok" }]} />
        {via === "manual" && <Field label="Nama pasar atau pemasok"><Input value={supplier} onChange={(e) => setSupplier(e.target.value)} maxLength={40} /></Field>}
      </div>
      <CartPanel ws={ws} supplier={via === "supermarket" ? "Grand Pangan Market" : supplier || "Pemasok"} via={via} onDone={() => setCartOpen(false)} />
    </>
  );

  return (
    <div className="@container">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-[0.9rem] text-ink-2">Isi keranjang, bayar, dan stok langsung bertambah. Pengeluaran tercatat otomatis di Keuangan.</p>
        <Link to="/app?ke=supermarket" className="inline-flex h-11 items-center gap-2 rounded-full bg-forest px-5 font-semibold text-white hover:bg-forest-2"><Plane size={17} />Terbang ke supermarket 3D</Link>
      </div>
      <div className="grid gap-5 @4xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="grid content-start gap-5">
          <Card className="bg-forest-ink text-white">
            <div className="flex flex-col gap-4 md:flex-row md:items-center">
              <div className="flex-1">
                <p className="flex items-center gap-2 text-[0.8125rem] font-semibold text-brass-2"><Sparkles size={15} />Saran belanja</p>
                <p className="mt-1 font-display text-[1.375rem] leading-snug">Biar AI hitung berapa yang perlu dibeli.</p>
                <p className="mt-1 text-[0.875rem] text-white/70">Dihitung dari stok sekarang, batas aman, dan pemakaian 7 hari terakhir. Hasilnya masuk keranjang, kamu tetap bisa ubah.</p>
                {ai.note && <p className="mt-3 rounded-md bg-white/10 px-3 py-2 text-[0.875rem]">{ai.note}{ai.source && <span className="mt-0.5 block text-[0.75rem] text-white/60">{ai.source}</span>}</p>}
              </div>
              <div className="flex shrink-0 flex-col gap-2">
                <div className="rounded-md bg-white/10 p-1"><Segmented size="sm" label="Aman untuk berapa hari" value={days} onChange={setDays} options={[{ value: "3", label: "Aman 3 hari" }, { value: "7", label: "Aman 7 hari" }]} /></div>
                <Button variant="brass" loading={ai.busy} icon={<Sparkles size={16} />} onClick={() => ai.run(Number(days))}>Isi keranjang otomatis</Button>
              </div>
            </div>
          </Card>
          <Card pad={false}>
            <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center">
              <h2 className="flex-1 font-sans text-[1rem] font-semibold tracking-normal">Daftar bahan</h2>
              <Select aria-label="Kategori" value={cat} onChange={(e) => setCat(e.target.value)} className="sm:w-44"><option value="all">Semua kategori</option>{ingCatsOf(ws).map((c) => <option key={c}>{c}</option>)}</Select>
              <label className="relative block sm:w-56"><span className="sr-only">Cari bahan</span><Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-3" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari…" className="h-10 w-full rounded-md border border-line-2 bg-card pr-3 pl-9 text-[0.9rem]" /></label>
            </div>
            <ul className="divide-y divide-line">
              {list.map((i) => (
                <li key={i.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">{i.name}{stockBadge(ws, i.id)}</p>
                    <p className="text-[0.8125rem] text-ink-3">Sisa {qtyUnit(i.stock, i.unit)} · aman ≥ {qtyUnit(i.safeMin, i.unit)} · {i.pack.label} {money(i.pack.price)}</p>
                  </div>
                  {lines[i.id] ? <Badge tone="forest">{lines[i.id]} di keranjang</Badge> : null}
                  <Button size="sm" variant="secondary" icon={<Plus size={14} />} onClick={() => add(i.id)} aria-label={`Tambah ${i.name} ke keranjang`}>{i.pack.label}</Button>
                </li>
              ))}
            </ul>
          </Card>
          <PurchaseHistory />
        </div>
        {/* keranjang: kolom lengket di layar lebar; di layar sempit jadi bilah melayang di bawah */}
        <div className="hidden @4xl:sticky @4xl:top-2 @4xl:block @4xl:self-start">
          <Card>
            <CardHead icon={<ShoppingCart size={18} />} title={`Keranjang${count ? ` · ${count} kemasan` : ""}`} desc="Dibayar dari kas rumah makan." />
            {cart}
          </Card>
        </div>
      </div>
      {count > 0 && (
        <button type="button" onClick={() => setCartOpen(true)} className="sticky bottom-3 z-20 mt-4 flex w-full items-center gap-3 rounded-2xl bg-[linear-gradient(135deg,#4a0f24,#7a1f3a)] px-4 py-3 text-left text-white shadow-[0_18px_40px_-16px_rgba(74,15,36,.8)] @4xl:hidden">
          <span className="grid size-10 place-items-center rounded-xl bg-white/15"><ShoppingCart size={19} /></span>
          <span className="min-w-0 flex-1"><span className="block font-semibold">Keranjang · {count} kemasan</span><span className="text-[0.8125rem] text-white/75 num">{money(cartTotal(ws, lines))}</span></span>
          <span className="inline-flex items-center gap-1 font-semibold">Bayar<ChevronRight size={16} /></span>
        </button>
      )}
      <Modal open={cartOpen} onClose={() => setCartOpen(false)} title={`Keranjang · ${count} kemasan`} desc="Dibayar dari kas rumah makan." side>{cart}</Modal>
    </div>
  );
}

function PurchaseHistory() {
  const ws = useWs((s) => s.ws)!;
  const [open, setOpen] = useState<string | null>(null);
  const list = ws.purchases.slice().sort((a, b) => b.at - a.at).slice(0, 12);
  return (
    <Card>
      <CardHead icon={<ReceiptIcon size={18} />} title="Riwayat belanja" desc="Nota belanja yang sudah tercatat." />
      {!list.length ? <p className="text-ink-3">Belum ada belanja.</p> : (
        <ul className="divide-y divide-line">
          {list.map((p) => (
            <li key={p.id}>
              <button type="button" aria-expanded={open === p.id} onClick={() => setOpen(open === p.id ? null : p.id)} className="flex w-full items-center gap-3 py-3 text-left">
                <span className="num text-[0.8125rem] text-ink-3">{p.no}</span>
                <span className="min-w-0 flex-1"><span className="block font-semibold">{p.supplier}</span><span className="text-[0.8125rem] text-ink-3">{dateShort(p.at)} {time(p.at)} · {p.lines.length} bahan · {staffName(ws, p.by)}</span></span>
                <span className="num font-semibold">{money(p.total)}</span>
              </button>
              {open === p.id && (
                <ul className={cx("mb-3 rounded-md bg-paper px-3 py-2 text-[0.8125rem]")}>
                  {p.lines.map((l) => { const g = ws.ingredients.find((i) => i.id === l.ingredientId); return <li key={l.ingredientId} className="flex justify-between py-0.5"><span>{g?.name || "Bahan terhapus"} · {l.packs} × {g?.pack.label}</span><span className="num">{money(l.packs * l.packPrice)}</span></li>; })}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
