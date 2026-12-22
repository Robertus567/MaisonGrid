import { useMemo, useState } from "react";
import { HandPlatter, CheckCircle2, Users, Sparkles, Receipt, Clock, CalendarCheck2, Phone, DoorOpen, UserX } from "lucide-react";
import { useWs, act } from "../../store/ws";
import { billPlace, billStage, BILL_STAGE_LABEL, openBillOfTable, readyToServe, tableState, TABLE_STATE_LABEL, tableLabel, heldBooking, BOOK_BEFORE_MIN, BOOK_GRACE_MIN, type TableState } from "../../domain/logic";
import { hhmm, dayDate, PAY_LABEL } from "../../domain/reducer";
import type { Booking } from "../../domain/types";
import { Badge, Button, Empty, PageHead, ReasonDialog, Segmented } from "../../ui/kit";
import { cx, minutesSince, money, uid } from "../../lib/format";
import { useNow } from "../useNow";
import { TableSheet } from "../parts/TableSheet";
import { countItems } from "../parts/order";

export const TABLE_STYLE: Record<TableState, { tile: string; dot: string }> = {
  free: { tile: "border-line bg-card hover:border-forest", dot: "bg-line-2" },
  reserved: { tile: "border-[#cdb6e6] bg-[#f4edfb] hover:border-[#8b5cc8]", dot: "bg-[#8b5cc8]" },
  occupied: { tile: "border-[#9fc2ae] bg-forest-soft hover:border-forest", dot: "bg-forest" },
  requested: { tile: "border-[#e2c58d] bg-warn-soft hover:border-warn", dot: "bg-warn" },
  paid: { tile: "border-[#b9c8ea] bg-[#eef2fb] hover:border-[#4d6fd0]", dot: "bg-[#4d6fd0]" },
  dirty: { tile: "border-dashed border-line-2 bg-paper-2 hover:border-ink-3", dot: "bg-ink-3" },
};

export default function Tables() {
  const ws = useWs((s) => s.ws)!;
  const now = useNow(30000);
  const [floor, setFloor] = useState(ws.floors[0]?.id);
  const [openId, setOpenId] = useState<string | null>(null);
  const ready = useMemo(() => readyToServe(ws), [ws]);
  const table = ws.tables.find((t) => t.id === openId) || null;
  const pending = ws.orders.filter((o) => o.status === "pending");

  const floorStats = ws.floors.map((f) => {
    const ts = ws.tables.filter((t) => t.floorId === f.id);
    return { f, used: ts.filter((t) => tableState(ws, t) !== "free").length, total: ts.length };
  });
  const tables = ws.tables.filter((t) => t.floorId === floor);

  return (
    <div>
      <PageHead how={["Ketuk meja kosong untuk mendudukkan tamu dan mencatat jumlah orangnya.", "Hidangan yang sudah siap muncul di Siap diantar. Tekan Diantar setelah sampai di meja.", "Booking dari website tampil di bagian Booking. Tekan Tamu datang saat mereka tiba."]} eyebrow="Pelayan" title="Meja & antar" desc="Ketuk meja untuk mendudukkan tamu, mencatat pesanan, atau mengirim tagihan ke kasir." />

      <section aria-labelledby="siap" className="mb-6">
        <h2 id="siap" className="mb-2 flex items-center gap-2 font-sans text-[0.8125rem] font-bold tracking-[0.12em] uppercase text-ink-2"><HandPlatter size={15} className="text-forest" />Siap diantar <span className="rounded-full bg-paper-3 px-2 text-[11px] text-ink num">{ready.length}</span></h2>
        {ready.length ? (
          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {ready.map(({ order, bill, item }) => {
              const w = minutesSince(item.at.ready || now, now);
              return (
                <li key={item.id} className={cx("flex items-center gap-3 rounded-lg border bg-card p-3", w >= 4 ? "border-warn" : "border-line")}>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold leading-snug"><span className="num">{item.qty}×</span> {item.name}</p>
                    <p className="text-[0.8125rem] text-ink-3">{billPlace(ws, bill)} · <span className={cx(w >= 4 && "font-semibold text-warn")}><Clock size={12} className="inline -mt-0.5" /> {w}′ di konter</span></p>
                  </div>
                  <Button size="sm" icon={<CheckCircle2 size={15} />} onClick={() => act({ type: "item/serve", orderId: order.id, itemId: item.id } as any)}>Diantar</Button>
                </li>
              );
            })}
          </ul>
        ) : <p className="rounded-lg border border-dashed border-line-2 px-4 py-4 text-[0.875rem] text-ink-3">Belum ada masakan siap. Kamu akan dapat notifikasi saat koki menandai siap.</p>}
        {!!pending.length && <p className="mt-2 text-[0.875rem] text-warn">{pending.length} pesanan tamu menunggu dicek di halaman <a href="/app/pesanan" className="font-semibold underline">Pesanan</a>.</p>}
      </section>

      <Bookings />

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        {ws.floors.length > 1 ? (
          <Segmented label="Pilih lantai" value={floor} onChange={setFloor} options={floorStats.map(({ f, used, total }) => ({ value: f.id, label: <>{f.name}<span className="text-ink-3 font-medium num"> {used}/{total}</span></> }))} />
        ) : <h2 className="font-sans text-[1rem] font-semibold tracking-normal">{ws.floors[0]?.name}</h2>}
        <ul className="flex flex-wrap gap-3 text-[0.8125rem] text-ink-2" aria-label="Keterangan warna">
          {(Object.keys(TABLE_STATE_LABEL) as TableState[]).map((k) => <li key={k} className="flex items-center gap-1.5"><span className={cx("size-2.5 rounded-full", TABLE_STYLE[k].dot)} />{TABLE_STATE_LABEL[k]}</li>)}
        </ul>
      </div>

      {tables.length ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {tables.map((t) => {
            const st = tableState(ws, t);
            const bill = openBillOfTable(ws, t.id);
            const stage = bill ? billStage(ws, bill) : null;
            const hasReady = bill && ready.some((r) => r.bill.id === bill.id);
            return (
              <li key={t.id}>
                <button type="button" onClick={() => setOpenId(t.id)} className={cx("flex h-full min-h-[128px] w-full flex-col rounded-lg border p-3 text-left transition-colors", TABLE_STYLE[st].tile)}>
                  <span className="flex items-start justify-between">
                    <span className="font-display text-[1.6rem] leading-none font-semibold">{t.code}</span>
                    <span className="inline-flex items-center gap-1 text-[0.75rem] text-ink-3"><Users size={13} />{bill ? `${bill.guests}/${t.seats}` : t.seats}</span>
                  </span>
                  <span className="mt-auto pt-3">
                    {bill ? (<>
                      <span className="block truncate text-[0.8125rem] font-semibold">{bill.guestName || "Tamu"}</span>
                      <span className={cx("mt-0.5 flex items-center gap-1 text-[0.75rem]", hasReady ? "font-semibold text-forest" : stage === "requested" ? "font-semibold text-warn" : "text-ink-2")}>
                        {hasReady ? <HandPlatter size={12} /> : stage === "requested" ? <Receipt size={12} /> : null}{hasReady ? "Antar sekarang" : BILL_STAGE_LABEL[stage!]}
                      </span>
                      <span className="mt-0.5 block text-[0.75rem] text-ink-3 num">{countItems(ws, bill.id)} item · {minutesSince(bill.openedAt, now)}′</span>
                    </>) : st === "reserved" ? <ReservedNote tableId={t.id} now={now} />
                    : st === "dirty" ? (
                      <span className="flex items-center gap-1 text-[0.8125rem] font-semibold text-ink-2"><Sparkles size={13} />Perlu dibersihkan</span>
                    ) : <span className="text-[0.8125rem] text-ink-3">Kosong</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : <Empty title="Belum ada meja di lantai ini" desc="Pemilik bisa menambah meja di Pengaturan → Lantai & meja." />}
      <TableSheet ws={ws} table={table} onClose={() => setOpenId(null)} />
    </div>
  );
}

function ReservedNote({ tableId, now }: { tableId: string; now: number }) {
  const ws = useWs((s) => s.ws)!;
  const hb = heldBooking(ws, tableId, now);
  return (
    <span className="block text-[0.8125rem]">
      <span className="flex items-center gap-1 font-semibold text-[#5b3590]"><CalendarCheck2 size={13} />Dipesan {hb ? hhmm(hb.at) : ""}</span>
      {hb && <span className="block truncate text-ink-3">{hb.name} · {hb.party} orang</span>}
    </span>
  );
}

/** Booking dari website / HP pelanggan: dudukkan saat datang, tandai tidak datang, atau batalkan. */
function Bookings() {
  const ws = useWs((s) => s.ws)!;
  const now = useNow(30000);
  const [cancel, setCancel] = useState<Booking | null>(null);
  const list = (ws.bookings || []).filter((b) => b.status === "booked").sort((a, b) => a.at - b.at);
  if (!list.length) return null;
  const today = list.filter((b) => dayDate(b.at) === dayDate(now));
  return (
    <section aria-labelledby="bk" className="mb-6">
      <h2 id="bk" className="mb-2 flex items-center gap-2 font-sans text-[0.8125rem] font-bold tracking-[0.12em] uppercase text-ink-2"><CalendarCheck2 size={15} className="text-[#8b5cc8]" />Booking <span className="rounded-full bg-paper-3 px-2 text-[11px] text-ink num">{list.length}</span>{!!today.length && <span className="font-medium tracking-normal normal-case text-ink-3">· {today.length} hari ini</span>}</h2>
      <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {list.slice(0, 9).map((b) => {
          const canSeat = now >= b.at - BOOK_BEFORE_MIN * 60000;
          const late = now > b.at + BOOK_GRACE_MIN * 60000;
          const items = b.lines.reduce((a, l) => a + l.qty, 0);
          return (
            <li key={b.id} className={cx("rounded-lg border bg-card p-3", late ? "border-warn" : "border-line")}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold leading-snug">{dayDate(b.at) === dayDate(now) ? "Hari ini" : dayDate(b.at)}, {hhmm(b.at)} · {tableLabel(ws, b.tableId)}</p>
                  <p className="truncate text-[0.8125rem] text-ink-2">{b.name} · {b.party} orang · <span className="font-mono text-ink-3">{b.no}</span></p>
                  <p className="mt-0.5 flex items-center gap-1 text-[0.75rem] text-ink-3"><Phone size={11} />{b.phone}{b.note ? ` · “${b.note}”` : ""}</p>
                </div>
                {items ? <Badge tone={b.paid ? "good" : "brass"} className="shrink-0">{items} item · {b.paid ? `lunas ${PAY_LABEL[b.paid.method]}` : "bayar di kasir"}</Badge> : null}
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <Button size="sm" icon={<DoorOpen size={14} />} disabled={!canSeat} onClick={() => act({ type: "booking/arrive", bookingId: b.id, billId: uid("b"), orderId: uid("o") } as any)}>{canSeat ? "Tamu datang" : `Check-in ${hhmm(b.at - BOOK_BEFORE_MIN * 60000)}`}</Button>
                {late && <Button size="sm" variant="secondary" icon={<UserX size={14} />} onClick={() => act({ type: "booking/noshow", bookingId: b.id } as any)}>Tidak datang</Button>}
                <Button size="sm" variant="ghost" onClick={() => setCancel(b)}>Batalkan</Button>
              </div>
            </li>
          );
        })}
      </ul>
      <ReasonDialog open={!!cancel} onClose={() => setCancel(null)} title={`Batalkan booking ${cancel?.no || ""}`}
        desc={cancel?.paid ? `Uang ${money(cancel.paid.amount)} dikembalikan ke tamu lewat ${PAY_LABEL[cancel.paid.method]} dan tercatat di keuangan.` : "Tamu akan menerima kabar pembatalan di HP-nya."}
        confirmLabel="Batalkan booking" presets={["Rumah makan tutup mendadak", "Meja dipakai acara", "Permintaan tamu lewat telepon"]}
        onConfirm={(reason) => { const r = act({ type: "booking/cancel", bookingId: cancel!.id, reason } as any); if (r.ok) setCancel(null); return r.ok; }} />
    </section>
  );
}
