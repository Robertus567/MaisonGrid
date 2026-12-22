import { useMemo, useState } from "react";
import { Search, Plus, Check, X, Smartphone, User, MoreHorizontal } from "lucide-react";
import { toast } from "../../store/toast";
import { useWs, act, useMe } from "../../store/ws";
import type { Order, OrderItem } from "../../domain/types";
import { billPlace, staffName, tableState, tableLabel, openBillOfTable } from "../../domain/logic";
import { canEdit } from "../../domain/roles";
import { Badge, Button, Empty, Field, Modal, PageHead, ReasonDialog, Segmented, Select } from "../../ui/kit";
import { ago, cx, money, time, startOfDay, uid } from "../../lib/format";
import { ItemChip } from "../parts/order";
import { OrderComposer } from "../parts/TableSheet";
import { useNow } from "../useNow";

type Tab = "cek" | "jalan" | "selesai" | "batal";
const stageOf = (o: Order): Tab => {
  if (o.status === "pending") return "cek";
  if (o.status === "rejected") return "batal";
  const live = o.items.filter((i) => i.status !== "void");
  if (!live.length) return "batal";
  return live.some((i) => i.status !== "served") ? "jalan" : "selesai";
};

export default function Orders() {
  const ws = useWs((s) => s.ws)!;
  const me = useMe()!;
  useNow(30000);
  const edit = canEdit(me.role, "pesanan");
  const [tab, setTab] = useState<Tab>(() => (ws.orders.some((o) => o.status === "pending") ? "cek" : "jalan"));
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<Order | null>(null);
  const [voiding, setVoiding] = useState<{ o: Order; it: OrderItem } | null>(null);
  const [newOrder, setNewOrder] = useState(false);
  const [target, setTarget] = useState("");
  const [composeBill, setComposeBill] = useState<string | null>(null);

  const today = startOfDay(Date.now());
  const bills = useMemo(() => new Map(ws.bills.map((b) => [b.id, b])), [ws.bills]);
  const all = ws.orders.filter((o) => o.createdAt >= today - 86400000 || stageOf(o) === "jalan" || stageOf(o) === "cek");
  const groups: Record<Tab, Order[]> = { cek: [], jalan: [], selesai: [], batal: [] };
  for (const o of all) groups[stageOf(o)].push(o);
  const shown = groups[tab].filter((o) => {
    if (!q) return true;
    const b = bills.get(o.billId);
    const hay = `${o.no} ${b ? billPlace(ws, b) : ""} ${b?.guestName || ""} ${o.items.map((i) => i.name).join(" ")}`.toLowerCase();
    return hay.includes(q.toLowerCase());
  }).sort((a, b) => (tab === "selesai" || tab === "batal" ? b.createdAt - a.createdAt : a.createdAt - b.createdAt));
  const order = ws.orders.find((o) => o.id === openId) || null;
  /* Tab Dibatalkan dihitung per item: item yang dibatalkan dari pesanan yang masih berjalan pun masuk,
     dan pesanan yang ditolak utuh tampil sebagai satu baris. Pesanan aslinya tetap di tab tahapnya. */
  type Cancel = { key: string; o: Order; at: number; items: OrderItem[]; reason: string; whole: boolean; wasted: boolean };
  const cancels: Cancel[] = useMemo(() => {
    const out: Cancel[] = [];
    for (const o of ws.orders) {
      if (o.status === "rejected") { if (o.createdAt >= today) out.push({ key: o.id, o, at: o.createdAt, items: o.items, reason: o.rejectReason || "Ditolak", whole: true, wasted: false }); continue; }
      for (const it of o.items) if (it.status === "void" && (it.at.void || o.createdAt) >= today)
        out.push({ key: it.id, o, at: it.at.void || o.createdAt, items: [it], reason: it.voidReason || "Dibatalkan", whole: false, wasted: !!it.wasted });
    }
    return out.sort((a, b) => b.at - a.at);
  }, [ws.orders, today]);
  const cancelShown = cancels.filter((c) => {
    if (!q) return true;
    const b = bills.get(c.o.billId);
    return `${c.o.no} ${b ? billPlace(ws, b) : ""} ${b?.guestName || ""} ${c.items.map((i) => i.name).join(" ")} ${c.reason}`.toLowerCase().includes(q.toLowerCase());
  });

  const startNew = () => {
    if (target === "takeaway") return; // ditangani di kasir
    const t = ws.tables.find((x) => x.id === target);
    if (!t) return;
    const existing = openBillOfTable(ws, t.id);
    if (existing && existing.status === "paid") { toast({ tone: "warn", title: `Meja ${t.code} sudah lunas`, body: "Tandai tamu pulang dulu, lalu dudukkan tamu baru." }); return; }
    if (existing) { setComposeBill(existing.id); setNewOrder(false); return; }
    const billId = uid("b");
    if (act({ type: "bill/open", billId, service: "dinein", tableId: t.id, guestName: "", guests: Math.min(2, t.seats) } as any).ok) { setComposeBill(billId); setNewOrder(false); }
  };

  return (
    <div>
      <PageHead how={["Pesanan dari HP tamu masuk ke Perlu dicek. Terima, atau tolak dengan alasan.", "Pesanan yang diterima langsung muncul di Dapur dan statusnya ikut berubah di sini.", "Item yang dibatalkan masuk tab Dibatalkan lengkap dengan alasannya."]} eyebrow="Operasional" title="Pesanan" desc="Dari dicek, dimasak, diantar, sampai lunas. Pesanan dari HP tamu ditandai ikon ponsel."
        actions={edit && <Button icon={<Plus size={17} />} onClick={() => { setTarget(""); setNewOrder(true); }}>Pesanan baru</Button>} />
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <Segmented label="Tahap pesanan" value={tab} onChange={setTab} options={[
          { value: "cek", label: "Perlu dicek", count: groups.cek.length }, { value: "jalan", label: "Berjalan", count: groups.jalan.length },
          { value: "selesai", label: "Selesai", count: groups.selesai.length }, { value: "batal", label: "Dibatalkan", count: cancels.length }]} />
        <label className="relative block md:w-72">
          <span className="sr-only">Cari pesanan</span>
          <Search size={17} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-3" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nomor, meja, nama, menu…" className="h-10 w-full rounded-md border border-line-2 bg-card pr-3 pl-9 text-[0.9rem] field-ring" />
        </label>
      </div>
      {tab === "cek" && !!groups.cek.length && <p className="mb-3 rounded-md bg-brass-soft px-3 py-2 text-[0.875rem] text-[#6d4b14]">Pastikan pesanan tamu masuk akal (jumlah, meja, catatan) sebelum diteruskan ke dapur. Pengaturan ini bisa dimatikan di Pengaturan.</p>}
      {tab === "batal" ? (cancelShown.length ? (
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">
          {cancelShown.map((c) => {
            const b = bills.get(c.o.billId);
            const lost = c.items.reduce((a, i) => a + i.price * i.qty, 0);
            return (
              <li key={c.key}>
                <button type="button" onClick={() => setOpenId(c.o.id)} className="flex w-full items-start gap-3 rounded-lg border border-line bg-card p-3.5 text-left transition-colors hover:border-ink-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-md bg-bad-soft text-bad"><X size={18} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2"><span className="font-semibold">{c.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</span>
                      {c.whole ? <Badge tone="bad">Pesanan ditolak</Badge> : <Badge tone="neutral">1 item dari {c.o.no}</Badge>}
                      {c.wasted && <Badge tone="warn">Bahan terbuang</Badge>}</span>
                    <span className="mt-0.5 block text-[0.875rem] text-ink-2">{b ? billPlace(ws, b) : "—"} · <span className="font-mono text-ink-3">{c.o.no}</span> · {time(c.at)}</span>
                    <span className="mt-1 block text-[0.8125rem] text-bad">Alasan: {c.reason}</span>
                  </span>
                  <span className="hidden text-right md:block"><span className="block font-semibold text-ink-3 line-through num">{money(lost)}</span><span className="text-[0.75rem] text-ink-3">tidak ditagih</span></span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : <Empty title="Tidak ada pembatalan hari ini" desc={q ? "Coba kata kunci lain." : "Item yang dibatalkan dari meja mana pun akan tampil di sini beserta alasannya."} />)
      : shown.length ? (
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">
          {shown.map((o) => {
            const b = bills.get(o.billId);
            const live = o.items.filter((i) => i.status !== "void");
            const served = live.filter((i) => i.status === "served").length;
            const total = live.reduce((a, i) => a + i.price * i.qty, 0);
            return (
              <li key={o.id}>
                <div className="flex flex-col gap-3 rounded-lg border border-line bg-card p-3.5 md:flex-row md:items-center">
                  <button type="button" onClick={() => setOpenId(o.id)} className="flex min-w-0 flex-1 items-start gap-3 text-left">
                    <span className="grid size-10 shrink-0 place-items-center rounded-md bg-paper-2 text-ink-2" title={o.source === "guest" ? "Dipesan tamu dari HP" : `Dicatat ${staffName(ws, o.createdBy)}`}>{o.source === "guest" ? <Smartphone size={18} /> : <User size={18} />}</span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2"><span className="font-semibold">{b ? billPlace(ws, b) : "—"}</span><span className="font-mono text-[0.8125rem] text-ink-3">{o.no}</span><span className="text-[0.8125rem] text-ink-3">{time(o.createdAt)} · {ago(o.createdAt)}</span></span>
                      <span className="mt-0.5 block truncate text-[0.875rem] text-ink-2">{(o.status === "rejected" ? o.items : live).map((i) => `${i.qty}× ${i.name}`).join(", ")}</span>
                      {tab === "jalan" && <span className="mt-2 flex items-center gap-2"><span className="h-1.5 w-32 overflow-hidden rounded-full bg-paper-3"><span className="block h-full rounded-full bg-forest" style={{ width: `${(served / Math.max(1, live.length)) * 100}%` }} /></span><span className="text-[0.75rem] text-ink-3 num">{served}/{live.length} diantar</span></span>}
                      {o.rejectReason && <span className="mt-1 block text-[0.8125rem] text-bad">Ditolak: {o.rejectReason}</span>}
                      {o.status !== "rejected" && o.items.some((i) => i.status === "void") && <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-bad-soft px-2 py-0.5 text-[0.75rem] font-semibold text-bad"><X size={12} />{o.items.filter((i) => i.status === "void").length} item dibatalkan</span>}
                    </span>
                    <span className="hidden font-semibold num md:block">{money(total)}</span>
                  </button>
                  {tab === "cek" && edit && (
                    <div className="flex gap-2 md:shrink-0">
                      <Button size="sm" variant="danger" icon={<X size={15} />} onClick={() => setRejecting(o)}>Tolak</Button>
                      <Button size="sm" icon={<Check size={15} />} onClick={() => act({ type: "order/confirm", orderId: o.id } as any)}>Teruskan ke dapur</Button>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : <Empty title={{ cek: "Tidak ada yang perlu dicek", jalan: "Tidak ada pesanan berjalan", selesai: "Belum ada yang selesai hari ini", batal: "Tidak ada pembatalan" }[tab]} desc={q ? "Coba kata kunci lain." : undefined} />}

      <Modal open={!!order} onClose={() => setOpenId(null)} side title={order ? `Pesanan ${order.no}` : ""} desc={order && bills.get(order.billId) ? `${billPlace(ws, bills.get(order.billId)!)} · ${time(order.createdAt)} · ${order.source === "guest" ? "dari HP tamu" : `dicatat ${staffName(ws, order.createdBy)}`}` : ""}>
        {order && (
          <div className="grid gap-4">
            {order.note && <p className="rounded-md bg-brass-soft px-3 py-2 text-[0.875rem]">Catatan: {order.note}</p>}
            <ul className="divide-y divide-line">
              {order.items.map((it) => (
                <li key={it.id} className="flex items-start gap-3 py-3">
                  <span className="w-7 font-semibold num">{it.qty}×</span>
                  <div className="min-w-0 flex-1">
                    <p className={cx("font-medium", it.status === "void" && "line-through text-ink-3")}>{it.name}</p>
                    {it.note && <p className="text-[0.8125rem] text-chili">“{it.note}”</p>}
                    <div className="mt-1 flex flex-wrap items-center gap-2"><ItemChip s={order.status === "pending" ? "queued" : it.status} />
                      <span className="text-[0.75rem] text-ink-3">{[it.at.cooking && `masak ${time(it.at.cooking)}${it.chefId ? ` (${staffName(ws, it.chefId)})` : ""}`, it.at.ready && `siap ${time(it.at.ready)}`, it.at.served && `diantar ${time(it.at.served)}${it.waiterId ? ` (${staffName(ws, it.waiterId)})` : ""}`].filter(Boolean).join(" · ")}</span></div>
                    {it.voidReason && <p className="mt-1 text-[0.8125rem] text-bad">{it.voidReason}{it.wasted ? " · bahan terbuang" : ""}</p>}
                  </div>
                  <div className="flex items-center gap-1">
                    {edit && it.status === "ready" && <Button size="sm" onClick={() => act({ type: "item/serve", orderId: order.id, itemId: it.id } as any)}>Diantar</Button>}
                    {edit && order.status === "confirmed" && it.status !== "void" && it.status !== "served" && <button type="button" aria-label={`Batalkan ${it.name}`} onClick={() => setVoiding({ o: order, it })} className="grid size-9 place-items-center rounded-md text-ink-3 hover:bg-paper-2"><MoreHorizontal size={17} /></button>}
                  </div>
                </li>
              ))}
            </ul>
            {order.status === "pending" && edit && (
              <div className="flex flex-wrap gap-2"><Button icon={<Check size={16} />} onClick={() => act({ type: "order/confirm", orderId: order.id } as any)}>Teruskan ke dapur</Button><Button variant="danger" onClick={() => setRejecting(order)}>Tolak pesanan</Button></div>
            )}
            {order.status === "confirmed" && edit && bills.get(order.billId)?.status !== "paid" && <Button variant="secondary" icon={<Plus size={16} />} onClick={() => { setComposeBill(order.billId); setOpenId(null); }}>Tambah pesanan untuk meja ini</Button>}
          </div>
        )}
      </Modal>

      <Modal open={newOrder} onClose={() => setNewOrder(false)} title="Pesanan baru" desc="Pilih meja. Untuk pesanan bungkus, gunakan halaman Kasir." size="sm"
        footer={<><Button variant="ghost" onClick={() => setNewOrder(false)}>Batal</Button><Button disabled={!target} onClick={startNew}>Lanjut pilih menu</Button></>}>
        <Field label="Meja" hint="Meja yang sedang terisi akan menambah pesanan ke tagihan yang sama.">
          <Select value={target} onChange={(e) => setTarget(e.target.value)}>
            <option value="">Pilih meja</option>
            {ws.floors.map((f) => (
              <optgroup key={f.id} label={f.name}>
                {ws.tables.filter((t) => t.floorId === f.id).map((t) => { const st = tableState(ws, t); return <option key={t.id} value={t.id} disabled={st === "dirty"}>{tableLabel(ws, t.id)} · {st === "free" ? "kosong" : st === "dirty" ? "perlu dibersihkan" : "terisi"}</option>; })}
              </optgroup>
            ))}
          </Select>
        </Field>
      </Modal>
      <OrderComposer ws={ws} bill={ws.bills.find((b) => b.id === composeBill) || null} open={!!composeBill} onClose={() => setComposeBill(null)} />
      <ReasonDialog open={!!rejecting} onClose={() => setRejecting(null)} title={`Tolak pesanan ${rejecting?.no ?? ""}?`} desc="Tamu akan melihat alasan ini di HP-nya." presets={["Meja tidak sesuai", "Pesanan ganda", "Dapur sudah tutup"]} confirmLabel="Tolak pesanan"
        onConfirm={(reason) => !!rejecting && act({ type: "order/reject", orderId: rejecting.id, reason } as any).ok} />
      <ReasonDialog open={!!voiding} onClose={() => setVoiding(null)} title={`Batalkan ${voiding?.it.name ?? ""}?`} desc={voiding && voiding.it.status !== "queued" ? "Sudah dimasak: bahan tercatat terbuang dan pemilik diberi tahu." : "Belum dimasak: bahan dikembalikan ke stok."}
        presets={["Tamu membatalkan", "Terlalu lama", "Salah input"]} confirmLabel="Batalkan item"
        onConfirm={(reason) => !!voiding && act({ type: "item/void", orderId: voiding.o.id, itemId: voiding.it.id, reason } as any).ok} />
    </div>
  );
}
