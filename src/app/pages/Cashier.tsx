import { useEffect, useMemo, useState } from "react";
import { Receipt as ReceiptIcon, Banknote, QrCode, CreditCard, Landmark, ShoppingBag, Printer, AlertCircle, CheckCircle2, ChevronRight, DoorOpen, HandCoins, Utensils } from "lucide-react";
import { useWs, act, useMe } from "../../store/ws";
import type { Bill, PayMethod } from "../../domain/types";
import { billPlace, billStage, BILL_STAGE_LABEL, billTotals, payBlockers, readyToServe, discountCap, CASHIER_DISC_MAX_PCT } from "../../domain/logic";
import { PAY_LABEL } from "../../domain/reducer";
import { Badge, Button, Card, CardHead, Empty, Field, Input, Modal, PageHead, Segmented } from "../../ui/kit";
import { cx, money, startOfDay, time, uid } from "../../lib/format";
import { BillLines, MenuPicker } from "../parts/order";
import { Receipt, printReceipt } from "../parts/Receipt";
import { useMedia } from "../useNow";
import { toast } from "../../store/toast";

const METHOD_ICON: Record<PayMethod, any> = { cash: Banknote, qris: QrCode, debit: CreditCard, transfer: Landmark };

function quickCash(total: number) {
  const opts = new Set<number>([total]);
  for (const step of [10000, 20000, 50000, 100000]) opts.add(Math.ceil(total / step) * step);
  opts.add(Math.ceil(total / 100000) * 100000 + 100000);
  return [...opts].filter((x) => x >= total).sort((a, b) => a - b).slice(0, 5);
}

function PayPanel({ bill, onPaid }: { bill: Bill; onPaid: (b: Bill) => void }) {
  const ws = useWs((s) => s.ws)!;
  const [method, setMethod] = useState<PayMethod>("cash");
  const [disc, setDisc] = useState("");
  const [recv, setRecv] = useState("");
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { setMethod("cash"); setDisc(""); setRecv(""); setErr(null); }, [bill.id]);
  const discount = Number(disc.replace(/\D/g, "")) || 0;
  const t = billTotals(ws, bill, discount);
  const received = Number(recv.replace(/\D/g, "")) || 0;
  const blockers = payBlockers(ws, bill);
  const ready = readyToServe(ws).filter((r) => r.bill.id === bill.id);
  const me = useMe()!;
  const boss = me.role === "owner" || me.role === "deputy";
  // diskon penuh = makan gratis: hanya pemilik/wakil, dan tombolnya tidak boleh berbunyi "lunas" bila tidak ada uang masuk
  const cap = discountCap(t.subtotal, boss);
  const discErr = discount > t.subtotal ? "Diskon tidak boleh melebihi subtotal." : discount > cap ? `Diskon di atas ${CASHIER_DISC_MAX_PCT}% (maks. ${money(cap)}) hanya bisa diberikan pemilik atau wakil pemilik.` : null;
  // tamu yang sudah membayar sebagian dari HP: kasir hanya menagih sisanya
  const due = Math.max(0, t.total - t.paid);
  const pay = () => {
    if (discErr) return;
    if (method === "cash" && received < due) { setErr(received ? `Uang kurang ${money(due - received)}.` : "Isi uang yang diterima dari tamu."); return; }
    const r = act({ type: "bill/pay", billId: bill.id, method, discount, received: method === "cash" ? received : due } as any);
    if (r.ok) {
      toast({ tone: "good", title: due > 0 ? `Lunas ${money(due)}` : t.paid > 0 ? "Tagihan ditutup, sudah dibayar dari HP" : "Tagihan ditutup tanpa pembayaran", body: `${billPlace(ws, bill)} · ${PAY_LABEL[method]}${method === "cash" && received > due ? ` · kembalian ${money(received - due)}` : ""}` });
      onPaid(bill);
    }
  };
  return (
    <div className="grid gap-4">
      <BillLines ws={ws} bill={bill} discount={discount} />
      {!!blockers.length && (
        <div role="alert" className="rounded-md border border-[#ecc9c1] bg-bad-soft p-3 text-[0.875rem] text-bad">
          <p className="mb-1 flex items-center gap-1.5 font-semibold"><AlertCircle size={15} />Belum bisa dibayar</p>
          <ul className="list-disc pl-5">{blockers.map((b) => <li key={b}>{b}</li>)}</ul>
          {!!ready.length && (
            <div className="mt-2 flex flex-wrap gap-2">{ready.map(({ order, item }) => <Button key={item.id} size="sm" variant="secondary" onClick={() => act({ type: "item/serve", orderId: order.id, itemId: item.id } as any)}>Serahkan {item.qty}× {item.name}</Button>)}</div>
          )}
        </div>
      )}
      {!blockers.length && (
        <div className="grid gap-4 border-t border-line pt-4">
          <Field label="Cara bayar">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(Object.keys(PAY_LABEL) as PayMethod[]).map((m) => {
                const I = METHOD_ICON[m];
                return <button key={m} type="button" aria-pressed={method === m} onClick={() => { setMethod(m); setErr(null); }} className={cx("flex min-h-[64px] flex-col items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-center text-[0.8125rem] leading-tight font-semibold transition-colors", method === m ? "border-forest bg-forest text-white shadow-sm" : "border-line-2 bg-card hover:border-ink-3")}><I size={19} className="shrink-0" /><span>{PAY_LABEL[m]}</span></button>;
              })}
            </div>
          </Field>
          <Field label="Diskon (opsional)" error={discErr} hint={boss ? "Potongan rupiah sebelum pajak, misal promo atau pelanggan setia." : `Potongan rupiah sebelum pajak. Kasir maks. ${CASHIER_DISC_MAX_PCT}% (${money(cap)}); lebih dari itu oleh pemilik atau wakil.`}>
            <Input inputMode="numeric" prefix="Rp" value={disc} onChange={(e) => setDisc(e.target.value.replace(/\D/g, "") ? Number(e.target.value.replace(/\D/g, "")).toLocaleString("id-ID") : "")} placeholder="0" invalid={!!discErr} />
          </Field>
          {method === "cash" && (
            <Field label="Uang diterima" error={err} required>
              <Input inputMode="numeric" prefix="Rp" value={recv} onChange={(e) => { setErr(null); setRecv(e.target.value.replace(/\D/g, "") ? Number(e.target.value.replace(/\D/g, "")).toLocaleString("id-ID") : ""); }} placeholder="Ketik nominal, atau pilih tombol di bawah" invalid={!!err} />
              <div className="flex flex-wrap gap-1.5">{quickCash(due).map((v, i) => <button key={v} type="button" onClick={() => { setRecv(v.toLocaleString("id-ID")); setErr(null); }} className="rounded-full border border-line-2 bg-card px-3 py-1.5 text-[0.8125rem] font-semibold hover:border-forest num">{i === 0 ? "Uang pas" : money(v)}</button>)}</div>
            </Field>
          )}
          {method === "cash" && due > 0 && received >= due && <p className="flex items-baseline justify-between rounded-md bg-ok-soft px-3 py-2.5 text-ok"><span className="font-semibold">Kembalian</span><span className="font-display text-[1.35rem] font-semibold num">{money(received - due)}</span></p>}
          {method === "qris" && <p className="rounded-md bg-paper px-3 py-2.5 text-[0.875rem] text-ink-2">Arahkan tamu memindai QRIS di meja kasir, lalu cek notifikasi dana masuk sebelum menekan tombol di bawah.</p>}
          <Button size="lg" icon={<CheckCircle2 size={18} />} onClick={pay} disabled={!!discErr}>{due > 0 ? `Terima ${money(due)}` : t.paid > 0 ? "Tutup tagihan (sudah lunas dari HP)" : t.subtotal > 0 ? "Tutup tagihan tanpa bayar (diskon penuh)" : "Tutup tagihan (Rp 0)"}</Button>
        </div>
      )}
    </div>
  );
}

export default function Cashier() {
  const ws = useWs((s) => s.ws)!;
  const wide = useMedia("(min-width: 1024px)");
  const [sel, setSel] = useState<string | null>(null);
  const [tab, setTab] = useState<"tagih" | "makan" | "bungkus" | "lunas">("tagih");
  const [paid, setPaid] = useState<string | null>(null);
  const [takeaway, setTakeaway] = useState(false);
  const [tkName, setTkName] = useState("");
  const [tkErr, setTkErr] = useState<string | null>(null);

  const open = ws.bills.filter((b) => b.status === "open" || b.status === "requested");
  const lists = {
    tagih: open.filter((b) => b.status === "requested").sort((a, b) => (a.requestedAt || 0) - (b.requestedAt || 0)),
    makan: open.filter((b) => b.status === "open" && b.type === "dinein"),
    bungkus: open.filter((b) => b.type === "takeaway" && b.status === "open"),
    lunas: ws.bills.filter((b) => b.status === "paid" && b.type === "dinein" && !b.leftAt).sort((a, b) => (a.payment?.paidAt || 0) - (b.payment?.paidAt || 0)),
  };
  const leave = (b: Bill) => { if (act({ type: "bill/leave", billId: b.id } as any).ok) toast({ tone: "good", title: "Tamu sudah pulang", body: `${billPlace(ws, b)} siap dibersihkan pelayan.` }); };
  useEffect(() => { if (!lists.tagih.length && tab === "tagih" && lists.bungkus.length) setTab("bungkus"); }, []);
  const bill = ws.bills.find((b) => b.id === sel) || null;
  const paidBill = ws.bills.find((b) => b.id === paid) || null;
  const today = startOfDay(Date.now());
  const todays = ws.bills.filter((b) => b.status === "paid" && (b.payment?.paidAt || 0) >= today);
  const byMethod = useMemo(() => {
    const m: Record<string, number> = {};
    for (const b of todays) m[b.payment!.method] = (m[b.payment!.method] || 0) + b.payment!.total;
    return m;
  }, [todays.length]);

  const startTakeaway = (lines: any[], note: string) => {
    if (!tkName.trim()) { setTkErr("Tulis nama pemesan agar mudah dipanggil saat siap."); return false; }
    const billId = uid("b");
    if (!act({ type: "bill/open", billId, service: "takeaway", tableId: null, guestName: tkName.trim(), guests: 1 } as any).ok) return false;
    const r = act({ type: "order/place", orderId: uid("o"), billId, lines, note } as any);
    if (r.ok) { toast({ tone: "good", title: "Pesanan bungkus masuk dapur", body: `Atas nama ${tkName.trim()}.` }); setTakeaway(false); setTkName(""); setTab("bungkus"); }
    return r.ok;
  };

  const List = (
    <div className="grid gap-3">
      <div role="tablist" aria-label="Daftar tagihan" className="grid grid-cols-2 gap-1.5 rounded-2xl border border-line bg-paper-2 p-1.5">
        {([["tagih", "Minta bayar", HandCoins], ["makan", "Masih makan", Utensils], ["bungkus", "Bungkus", ShoppingBag], ["lunas", "Lunas", DoorOpen]] as const).map(([v, l, I]) => (
          <button key={v} type="button" role="tab" aria-selected={tab === v} onClick={() => setTab(v)} title={v === "lunas" ? "Sudah lunas, tamu belum pulang" : undefined} className={cx("flex h-10 min-w-0 items-center gap-2 rounded-xl px-3 text-left text-[0.8125rem] font-semibold transition-colors", tab === v ? "bg-card text-ink shadow-[var(--shadow-1)]" : "text-ink-2 hover:bg-card/60")}>
            <I size={15} className={tab === v ? "text-forest" : "text-ink-3"} /><span className="min-w-0 flex-1 truncate">{l}</span>
            <span className={cx("rounded-full px-1.5 text-[11px] num", tab === v ? "bg-forest text-white" : "bg-paper-3 text-ink-2")}>{lists[v].length}</span>
          </button>
        ))}
      </div>
      {lists[tab].length ? (
        <ul className="grid gap-2">
          {tab === "lunas" ? lists.lunas.map((b) => (
            <li key={b.id} className="flex items-center gap-3 rounded-lg border border-line bg-card p-3.5">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{billPlace(ws, b)}</p>
                <p className="text-[0.8125rem] text-ink-3"><span className="font-mono">{b.no}</span> · {b.guestName || `${b.guests} orang`} · lunas {time(b.payment?.paidAt || 0)} · {PAY_LABEL[b.payment!.method]}</p>
              </div>
              <Button size="sm" variant="secondary" icon={<DoorOpen size={15} />} onClick={() => leave(b)}>Tamu pulang</Button>
            </li>
          )) : lists[tab].map((b) => {
            const st = billStage(ws, b);
            const t = billTotals(ws, b);
            return (
              <li key={b.id}>
                <button type="button" onClick={() => setSel(b.id)} aria-current={sel === b.id} className={cx("flex w-full items-center gap-3 rounded-lg border bg-card p-3.5 text-left transition-colors", sel === b.id ? "border-forest ring-1 ring-forest/25" : "border-line hover:border-ink-3")}>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{billPlace(ws, b)}</p>
                    <p className="text-[0.8125rem] text-ink-3"><span className="font-mono">{b.no}</span> · {b.guestName || `${b.guests} orang`} · buka {time(b.openedAt)}</p>
                    <Badge tone={st === "requested" ? "warn" : st === "to-serve" ? "forest" : "neutral"} className="mt-1.5" dot>{BILL_STAGE_LABEL[st]}</Badge>
                  </div>
                  <span className="text-right"><span className="block font-display text-[1.15rem] font-semibold num">{money(Math.max(0, t.total - t.paid))}</span>{t.paid > 0 && <span className="block text-[0.75rem] text-ok">{t.total - t.paid <= 0 ? "Lunas dari HP" : `Dibayar ${money(t.paid)}`}</span>}</span>
                  <ChevronRight size={16} className="text-ink-3" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : <Empty title={{ tagih: "Belum ada yang minta tagihan", makan: "Tidak ada meja yang sedang makan", bungkus: "Tidak ada pesanan bungkus", lunas: "Semua tamu yang lunas sudah pulang" }[tab]} desc={tab === "tagih" ? "Saat tamu atau pelayan meminta tagihan, meja itu muncul di sini dan kamu mendapat notifikasi." : tab === "lunas" ? "Setelah membayar, tandai tamu pulang di sini agar meja bisa dibersihkan dan tampilan 3D ikut kosong." : undefined} />}
    </div>
  );

  return (
    <div>
      <PageHead how={["Pilih tagihan dari daftar. Tagihan yang minta bayar ada di urutan teratas.", "Cek rinciannya. Pesanan yang sudah dibayar dari HP tamu otomatis dipotong.", "Pilih cara bayar lalu tekan Terima. Pemasukan tercatat di Keuangan."]} eyebrow="Kasir" title="Pembayaran" desc="Pilih tagihan, cek rinciannya, lalu terima pembayaran. Pemasukan otomatis tercatat di Keuangan."
        actions={<Button icon={<ShoppingBag size={17} />} onClick={() => setTakeaway(true)}>Pesanan bungkus</Button>} />
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-5">
        <div className="card @container col-span-2 p-4 md:col-span-4 xl:col-span-1"><p className="text-[0.8125rem] text-ink-3">Diterima hari ini</p><p className="font-display text-[min(1.5rem,12.5cqw)] font-semibold whitespace-nowrap num">{money(todays.reduce((a, b) => a + b.payment!.total, 0))}</p><p className="text-[0.8125rem] text-ink-3">{todays.length} tagihan lunas</p></div>
        {(Object.keys(PAY_LABEL) as PayMethod[]).map((m) => <div key={m} className="card @container p-4"><p className="text-[0.8125rem] text-ink-3">{PAY_LABEL[m]}</p><p className="text-[min(1rem,12.5cqw)] font-semibold whitespace-nowrap num">{money(byMethod[m] || 0)}</p></div>)}
      </div>
      {wide ? (
        <div className="grid grid-cols-[minmax(320px,420px)_1fr] gap-5">
          <div>{List}</div>
          <Card>{bill ? (<><CardHead title={billPlace(ws, bill)} desc={`${bill.no} · ${bill.guests} orang${bill.guestName ? ` · ${bill.guestName}` : ""}`} icon={<ReceiptIcon size={18} />} /><PayPanel bill={bill} onPaid={(b) => { setPaid(b.id); setSel(null); }} /></>) : <Empty title="Pilih tagihan" desc="Rincian dan pembayaran tampil di sini." />}</Card>
        </div>
      ) : (
        <>
          {List}
          <Modal open={!!bill} onClose={() => setSel(null)} title={bill ? billPlace(ws, bill) : ""} desc={bill ? `${bill.no} · ${bill.guests} orang` : ""}>
            {bill && <PayPanel bill={bill} onPaid={(b) => { setPaid(b.id); setSel(null); }} />}
          </Modal>
        </>
      )}
      <Modal open={!!paidBill} onClose={() => setPaid(null)} title="Pembayaran berhasil" desc="Struk siap dicetak atau ditunjukkan ke tamu." size="sm"
        footer={<><Button variant="secondary" icon={<Printer size={16} />} onClick={printReceipt}>Cetak struk</Button>{paidBill && paidBill.type === "dinein" && !paidBill.leftAt && <Button variant="secondary" icon={<DoorOpen size={16} />} onClick={() => { leave(paidBill); setPaid(null); }}>Tamu langsung pulang</Button>}<Button onClick={() => { setPaid(null); if (paidBill?.type === "dinein" && !paidBill.leftAt) setTab("lunas"); }}>Selesai</Button></>}>
        {paidBill && <div className="bg-paper-2 py-4"><Receipt ws={ws} bill={paidBill} /></div>}
      </Modal>
      <Modal open={takeaway} onClose={() => setTakeaway(false)} title="Pesanan bungkus" desc="Untuk tamu yang menunggu di kasir atau pengemudi ojek online." size="xl">
        <div className="mb-4 max-w-sm"><Field label="Atas nama" required error={tkErr}><Input value={tkName} onChange={(e) => { setTkName(e.target.value); setTkErr(null); }} placeholder="Contoh: Ojol · Sinta" maxLength={30} invalid={!!tkErr} /></Field></div>
        <MenuPicker ws={ws} submitLabel="Kirim ke dapur" onSubmit={startTakeaway} />
      </Modal>
    </div>
  );
}
