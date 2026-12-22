import { useEffect, useState } from "react";
import { UserPlus, Plus, Receipt, ArrowRightLeft, Sparkles, CheckCircle2, XCircle, HandPlatter, DoorOpen, CalendarCheck2, Phone } from "lucide-react";
import type { Bill, Table, WorkspaceState } from "../../domain/types";
import { billStage, BILL_STAGE_LABEL, openBillOfTable, tableState, TABLE_STATE_LABEL, tableLabel, readyToServe, billPlace, heldBooking, upcomingOf, BOOK_BEFORE_MIN, BOOK_HOLD_MIN } from "../../domain/logic";
import { act, useMe } from "../../store/ws";
import { canEdit } from "../../domain/roles";
import { uid, time, ago, money } from "../../lib/format";
import { Badge, Button, Field, Input, Modal, ReasonDialog, Select, Stepper } from "../../ui/kit";
import { BillLines, MenuPicker } from "./order";
import { toast } from "../../store/toast";
import { hhmm } from "../../domain/reducer";

export function OrderComposer({ ws, bill, open, onClose }: { ws: WorkspaceState; bill: Bill | null; open: boolean; onClose: () => void }) {
  if (!bill) return null;
  return (
    <Modal open={open} onClose={onClose} title={`Pesanan untuk ${billPlace(ws, bill)}`} desc="Menu yang bahannya kurang otomatis tidak bisa dipilih." size="xl">
      <MenuPicker ws={ws} submitLabel="Kirim ke dapur" onSubmit={(lines, note) => {
        const r = act({ type: "order/place", orderId: uid("o"), billId: bill.id, lines, note } as any);
        if (r.ok) { toast({ tone: "good", title: "Pesanan masuk dapur", body: `${lines.reduce((a, l) => a + l.qty, 0)} item untuk ${billPlace(ws, bill)}.` }); onClose(); }
        return r.ok;
      }} />
    </Modal>
  );
}

export function TableSheet({ ws, table, onClose }: { ws: WorkspaceState; table: Table | null; onClose: () => void }) {
  const me = useMe()!;
  const [guests, setGuests] = useState(2);
  const [name, setName] = useState("");
  const [compose, setCompose] = useState(false);
  const [moving, setMoving] = useState(false);
  const [moveTo, setMoveTo] = useState("");
  const [voiding, setVoiding] = useState(false);
  useEffect(() => { setGuests(Math.min(2, table?.seats || 2)); setName(""); setMoving(false); setMoveTo(""); }, [table?.id]);
  if (!table) return null;
  const st = tableState(ws, table);
  const bill = openBillOfTable(ws, table.id) || null;
  const editable = canEdit(me.role, "meja") || canEdit(me.role, "kasir");
  const ready = bill ? readyToServe(ws).filter((r) => r.bill.id === bill.id) : [];
  const stage = bill ? billStage(ws, bill) : null;
  const freeTables = ws.tables.filter((t) => t.id !== table.id && tableState(ws, t) === "free");
  const now = Date.now();
  const held = heldBooking(ws, table.id, now);
  // booking berikutnya meja ini (di luar jam tahan), supaya staf tahu batas waktu tamu yang duduk sekarang
  const nextBk = upcomingOf(ws, table.id, now).find((b) => b.id !== held?.id && b.id !== bill?.bookingId);

  const seat = () => {
    const billId = uid("b");
    const r = act({ type: "bill/open", billId, service: "dinein", tableId: table.id, guestName: name, guests } as any);
    if (r.ok) setCompose(true);
  };

  return (
    <>
      <Modal open={!!table} onClose={onClose} side title={tableLabel(ws, table.id)} desc={`${table.seats} kursi · ${TABLE_STATE_LABEL[st]}`}
        footer={bill && editable && bill.status !== "paid" ? (
          <div className="flex w-full flex-wrap gap-2">
            <Button icon={<Plus size={16} />} onClick={() => setCompose(true)}>Tambah pesanan</Button>
            {bill.status === "open" && <Button variant="secondary" icon={<Receipt size={16} />} onClick={() => act({ type: "bill/request", billId: bill.id } as any).ok && toast({ tone: "good", title: "Tagihan dikirim ke kasir" })}>Minta tagihan</Button>}
          </div>
        ) : undefined}>
        {st === "dirty" && (
          <div className="grid gap-4">
            <p className="text-ink-2">Tamu sebelumnya sudah membayar. Rapikan piring, lap meja, dan susun kursi sebelum tamu baru duduk.</p>
            {editable && <Button size="lg" icon={<Sparkles size={18} />} onClick={() => { act({ type: "table/clean", tableId: table.id } as any); onClose(); }}>Meja sudah bersih</Button>}
          </div>
        )}
        {st === "reserved" && held && (
          <div className="grid gap-4">
            <div className="rounded-lg border border-[#d9c8ee] bg-[#f4eefb] p-4">
              <p className="flex items-center gap-2 font-semibold text-[#5b3590]"><CalendarCheck2 size={16} className="shrink-0" />Dibooking {held.name} · {hhmm(held.at)}</p>
              <p className="mt-1 text-[0.875rem] text-ink-2">{held.party} orang · booking <span className="font-mono">{held.no}</span>{held.lines.length ? ` · pesanan di muka ${held.lines.reduce((a, l) => a + l.qty, 0)} item${held.paid ? `, lunas ${money(held.paid.amount)}` : ", bayar di kasir"}` : ""}{held.note ? ` · “${held.note}”` : ""}</p>
              <p className="mt-2 text-[0.8125rem] text-ink-2">Meja ini ditahan untuk tamu booking sampai {hhmm(held.at + 30 * 60000)} dan tidak bisa dipakai tamu lain. Bila tamu tidak datang sampai jam itu, tandai “Tidak datang” agar meja bebas lagi{held.paid ? " (uang di muka otomatis dikembalikan)" : ""}.</p>
              <a href={`tel:${held.phone}`} className="mt-2 inline-flex items-center gap-1.5 text-[0.8125rem] font-semibold text-[#5b3590] underline-offset-2 hover:underline"><Phone size={13} />{held.phone}</a>
            </div>
            {editable && (
              <div className="flex flex-wrap gap-2">
                <Button size="lg" icon={<DoorOpen size={18} />} disabled={now < held.at - BOOK_BEFORE_MIN * 60000} onClick={() => { if (act({ type: "booking/arrive", bookingId: held.id, billId: uid("b"), orderId: uid("o") } as any).ok) toast({ tone: "good", title: `${held.name.split(" ")[0]} sudah duduk`, body: held.lines.length ? "Pesanan di muka masuk dapur." : "Catat pesanannya dari meja ini." }); }}>{now < held.at - BOOK_BEFORE_MIN * 60000 ? `Check-in mulai ${hhmm(held.at - BOOK_BEFORE_MIN * 60000)}` : "Tamu booking datang"}</Button>
                {now > held.at + 30 * 60000 && <Button size="lg" variant="secondary" onClick={() => act({ type: "booking/noshow", bookingId: held.id } as any).ok && toast({ tone: "good", title: "Meja dilepas", body: `${tableLabel(ws, table.id)} bisa dipakai tamu lain.` })}>Tidak datang</Button>}
              </div>
            )}
          </div>
        )}
        {(st === "free" || (bill && bill.status !== "paid")) && nextBk && nextBk.at - now < (BOOK_HOLD_MIN + 120) * 60000 && (
          <p className="flex items-start gap-2 rounded-md border border-[#d9c8ee] bg-[#f4eefb] px-3 py-2 text-[0.8125rem] text-[#5b3590]"><CalendarCheck2 size={15} className="mt-0.5 shrink-0" /><span>Dibooking {nextBk.name} ({nextBk.party} orang) pukul {hhmm(nextBk.at)}. {st === "free" ? `Tamu baru masih bisa duduk sampai ${hhmm(nextBk.at - BOOK_HOLD_MIN * 60000)}, tapi harus selesai sebelum ${hhmm(nextBk.at)}.` : "Pastikan tamu ini selesai sebelum itu, atau pindahkan ke meja lain."}</span></p>
        )}
        {st === "free" && (
          editable ? (
            <div className="grid gap-4">
              <p className="text-ink-2">Meja kosong dan siap dipakai. Dudukkan tamu untuk membuka tagihan meja ini.</p>
              <Field label="Jumlah tamu" hint={guests > table.seats ? `Lebih dari ${table.seats} kursi: siapkan kursi tambahan.` : undefined}><Stepper label="jumlah tamu" value={guests} min={1} max={table.seats + 2} onChange={setGuests} /></Field>
              <Field label="Nama tamu (opsional)" hint="Memudahkan saat memanggil dan di struk."><Input value={name} onChange={(e) => setName(e.target.value)} maxLength={30} placeholder="Contoh: Pak Budi" /></Field>
              <Button size="lg" icon={<UserPlus size={18} />} onClick={seat}>Dudukkan tamu & catat pesanan</Button>
            </div>
          ) : <p className="text-ink-2">Meja kosong.</p>
        )}
        {bill && bill.status === "paid" && (
          <div className="grid gap-4">
            <div className="rounded-lg border border-[#c9d6f0] bg-[#eef3fc] p-4">
              <p className="font-semibold text-[#2f4f8f]">Sudah lunas · tamu masih di meja</p>
              <p className="mt-1 text-[0.875rem] text-ink-2">{bill.guests} orang{bill.guestName ? ` · ${bill.guestName}` : ""} · bayar {time(bill.payment?.paidAt || 0)}. Tandai saat tamu sudah meninggalkan meja agar meja bisa dibersihkan.</p>
            </div>
            {editable && <Button size="lg" icon={<DoorOpen size={18} />} onClick={() => { if (act({ type: "bill/leave", billId: bill.id } as any).ok) { toast({ tone: "good", title: "Tamu sudah pulang", body: `${tableLabel(ws, table.id)} perlu dibersihkan.` }); onClose(); } }}>Tamu sudah pulang</Button>}
          </div>
        )}
        {bill && bill.status !== "paid" && (
          <div className="grid gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={stage === "requested" ? "warn" : stage === "to-serve" ? "forest" : "info"} dot>{BILL_STAGE_LABEL[stage!]}</Badge>
              <span className="text-[0.8125rem] text-ink-3"><span className="font-mono">{bill.no}</span> · {bill.guests} orang{bill.guestName ? ` · ${bill.guestName}` : ""} · duduk {time(bill.openedAt)} ({ago(bill.openedAt)})</span>
            </div>
            {!!ready.length && editable && (
              <div className="rounded-lg border border-[#c8dbcf] bg-forest-soft p-3">
                <p className="mb-2 flex items-center gap-2 text-[0.875rem] font-semibold text-forest"><HandPlatter size={16} />Siap diantar ke meja ini</p>
                <ul className="grid gap-2">{ready.map(({ order, item }) => (
                  <li key={item.id} className="flex items-center justify-between gap-2"><span className="text-[0.9rem]"><b className="num">{item.qty}×</b> {item.name}</span>
                    <Button size="sm" icon={<CheckCircle2 size={15} />} onClick={() => act({ type: "item/serve", orderId: order.id, itemId: item.id } as any)}>Sudah diantar</Button></li>))}</ul>
              </div>
            )}
            <BillLines ws={ws} bill={bill} />
            {bill.status === "requested" && <p className="rounded-md bg-warn-soft px-3 py-2 text-[0.875rem] text-warn">Tamu menunggu di kasir atau kasir sedang menyiapkan tagihan.</p>}
            {editable && (
              <div className="grid gap-2 border-t border-line pt-4">
                {!moving ? (
                  <div className="flex flex-wrap gap-2">
                    <Button variant="ghost" size="sm" icon={<ArrowRightLeft size={15} />} onClick={() => setMoving(true)} disabled={!freeTables.length}>Pindah meja</Button>
                    <Button variant="ghost" size="sm" icon={<XCircle size={15} />} className="text-bad" onClick={() => setVoiding(true)}>Tutup tanpa transaksi</Button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-end gap-2">
                    <Field label="Pindah ke meja" className="min-w-[180px] flex-1">
                      <Select value={moveTo} onChange={(e) => setMoveTo(e.target.value)}>
                        <option value="">Pilih meja kosong</option>
                        {freeTables.map((t) => <option key={t.id} value={t.id}>{tableLabel(ws, t.id)} · {t.seats} kursi</option>)}
                      </Select>
                    </Field>
                    <Button disabled={!moveTo} onClick={() => { if (act({ type: "bill/move", billId: bill.id, tableId: moveTo } as any).ok) onClose(); }}>Pindahkan</Button>
                    <Button variant="ghost" onClick={() => setMoving(false)}>Batal</Button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>
      <OrderComposer ws={ws} bill={bill} open={compose && !!bill} onClose={() => setCompose(false)} />
      <ReasonDialog open={voiding} onClose={() => setVoiding(false)} title="Tutup tagihan tanpa pembayaran?" desc="Pakai bila tamu pergi sebelum memesan atau pesanan dibatalkan semua. Dapur dan pemilik akan diberi tahu."
        presets={["Tamu pergi sebelum memesan", "Salah buka meja", "Tamu pindah ke bungkus"]} confirmLabel="Tutup tagihan"
        onConfirm={(reason) => { if (!bill) return; const r = act({ type: "bill/void", billId: bill.id, reason } as any); if (r.ok) onClose(); return r.ok; }} />
    </>
  );
}
