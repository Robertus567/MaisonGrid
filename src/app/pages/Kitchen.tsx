import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Flame, CheckCircle2, Clock, MoreHorizontal, Package, StickyNote, UtensilsCrossed, PlayCircle, BookOpen } from "lucide-react";
import { RecipeBody } from "../parts/Recipe";
import { useWs, act, useMe } from "../../store/ws";
import { kitchenTickets, readyToServe, billPlace, ingredientState, staffName } from "../../domain/logic";
import type { Order, OrderItem, Bill, MenuItem } from "../../domain/types";
import { Badge, Button, Empty, Modal, PageHead, ReasonDialog, Segmented } from "../../ui/kit";
import { cx, minutesSince, qtyUnit, time } from "../../lib/format";
import { useNow, useMedia } from "../useNow";
import { FoodArt } from "../../ui/FoodArt";

type Col = "antre" | "masak" | "siap";

export default function Kitchen() {
  const ws = useWs((s) => s.ws)!;
  const me = useMe()!;
  const now = useNow(15000);
  const wide = useMedia("(min-width: 1100px)");
  const [col, setCol] = useState<Col>("antre");
  const [mine, setMine] = useState(false);
  const [voiding, setVoiding] = useState<{ o: Order; it: OrderItem } | null>(null);
  const [recipe, setRecipe] = useState<{ m: MenuItem; qty: number } | null>(null);
  const ingMap = useMemo(() => new Map(ws.ingredients.map((i) => [i.id, i])), [ws.ingredients]);

  const tickets = useMemo(() => kitchenTickets(ws), [ws]);
  const queue = tickets.map((t) => ({ ...t, items: t.items.filter((i) => i.status === "queued") })).filter((t) => t.items.length);
  const cooking = tickets.map((t) => ({ ...t, items: t.items.filter((i) => i.status === "cooking" && (!mine || i.chefId === me.id)) })).filter((t) => t.items.length);
  const ready = readyToServe(ws);
  const low = ws.ingredients.filter((i) => ["below", "empty"].includes(ingredientState(i)));
  const menuOf = (id: string) => ws.menu.find((m) => m.id === id);

  const startAll = (o: Order, items: OrderItem[]) => { for (const it of items) if (act({ type: "item/start", orderId: o.id, itemId: it.id } as any).ok === false) break; };

  const Ticket = ({ o, bill, items, stage }: { o: Order; bill: Bill; items: OrderItem[]; stage: "antre" | "masak" }) => {
    const since = minutesSince(stage === "masak" ? Math.min(...items.map((i) => i.at.cooking || now)) : o.confirmedAt || o.createdAt, now);
    const target = Math.max(...items.map((i) => menuOf(i.menuId)?.prepMin || 10));
    const late = stage === "masak" && since > target + ws.settings.lateAfterMin;
    const near = stage === "masak" && since >= target;
    return (
      <article className={cx("overflow-hidden rounded-lg border bg-card shadow-[var(--shadow-1)]", late ? "border-bad" : "border-line")}>
        <header className={cx("flex items-center justify-between gap-2 px-3.5 py-2.5", stage === "masak" ? (late ? "bg-bad-soft" : near ? "bg-warn-soft" : "bg-forest-soft") : "bg-paper-2")}>
          <div className="min-w-0">
            <p className="truncate font-semibold">{billPlace(ws, bill)}</p>
            <p className="font-mono text-[0.75rem] text-ink-2">{o.no} · masuk {time(o.confirmedAt || o.createdAt)}{o.source === "guest" ? " · dari tamu" : ""}</p>
          </div>
          <span className={cx("inline-flex items-center gap-1 rounded-full px-2 py-1 text-[0.8125rem] font-bold num", late ? "bg-bad text-white" : near ? "bg-warn text-white" : "bg-card text-ink-2")} title={stage === "masak" ? `Target ${target} menit` : "Lama menunggu"}>
            <Clock size={13} />{since}′{stage === "masak" && <span className="font-medium opacity-80">/{target}′</span>}
          </span>
        </header>
        {o.note && <p className="flex items-start gap-2 border-b border-line bg-brass-soft/50 px-3.5 py-2 text-[0.8125rem] font-medium text-[#6d4b14]"><StickyNote size={14} className="mt-0.5 shrink-0" />{o.note}</p>}
        <ul className="divide-y divide-line">
          {items.map((it) => {
            const m = menuOf(it.menuId);
            return (
              <li key={it.id} className="flex items-center gap-3 px-3.5 py-2.5">
                {m && <FoodArt art={m.art} photo={m.photo} size={34} />}
                <div className="min-w-0 flex-1">
                  <p className="font-semibold leading-snug"><span className="mr-1 num">{it.qty}×</span>{it.name}</p>
                  {it.note && <p className="text-[0.8125rem] font-semibold text-chili">“{it.note}”</p>}
                  {stage === "masak" && it.chefId && <p className="text-[0.75rem] text-ink-3">{staffName(ws, it.chefId)}</p>}
                  {m && <button type="button" aria-label={`Resep ${it.name}`} onClick={() => setRecipe({ m, qty: it.qty })} className="mt-0.5 inline-flex items-center gap-1 rounded text-[0.75rem] font-semibold text-[#a8772f] hover:underline">{m.video ? <PlayCircle size={12} /> : <BookOpen size={12} />}Resep{m.video ? " & video" : ""}</button>}
                </div>
                <button type="button" aria-label={`Batalkan ${it.name}`} title="Batalkan item" onClick={() => setVoiding({ o, it })} className="grid size-9 place-items-center rounded-md text-ink-3 hover:bg-paper-2"><MoreHorizontal size={17} /></button>
                {stage === "antre"
                  ? <Button size="sm" icon={<Flame size={15} />} onClick={() => act({ type: "item/start", orderId: o.id, itemId: it.id } as any)}>Masak</Button>
                  : <Button size="sm" variant="brass" icon={<CheckCircle2 size={15} />} onClick={() => act({ type: "item/ready", orderId: o.id, itemId: it.id } as any)}>Siap</Button>}
              </li>
            );
          })}
        </ul>
        {stage === "antre" && items.length > 1 && (
          <div className="border-t border-line px-3.5 py-2"><button type="button" onClick={() => startAll(o, items)} className="text-[0.8125rem] font-semibold text-forest hover:underline">Masak semua ({items.length} item)</button></div>
        )}
      </article>
    );
  };

  const counts = { antre: queue.reduce((a, t) => a + t.items.length, 0), masak: cooking.reduce((a, t) => a + t.items.length, 0), siap: ready.length };
  const Column = ({ c }: { c: Col }) => (
    <section aria-label={c} className="grid content-start gap-3">
      {wide && <h2 className="flex items-center gap-2 font-sans text-[0.8125rem] font-bold tracking-[0.12em] uppercase text-ink-2">{{ antre: "Antre", masak: "Sedang dimasak", siap: "Siap di konter" }[c]}<span className="rounded-full bg-paper-3 px-2 text-[11px] text-ink num">{counts[c]}</span></h2>}
      {c === "antre" && (queue.length ? queue.map((t) => <Ticket key={t.order.id} o={t.order} bill={t.bill} items={t.items} stage="antre" />) : <Empty title="Antrean kosong" desc="Pesanan baru akan muncul di sini dan kamu mendapat notifikasi." />)}
      {c === "masak" && (cooking.length ? cooking.map((t) => <Ticket key={t.order.id} o={t.order} bill={t.bill} items={t.items} stage="masak" />) : <Empty title={mine ? "Kamu belum memasak apa pun" : "Belum ada yang dimasak"} desc="Tekan “Masak” pada tiket antre. Bahan otomatis terpotong dari stok sesuai resep." />)}
      {c === "siap" && (ready.length ? (
        <ul className="grid gap-2">{ready.map(({ order, bill, item }) => (
          <li key={item.id} className="flex items-center justify-between gap-3 rounded-lg border border-line bg-card px-3.5 py-3">
            <div className="min-w-0"><p className="font-semibold leading-snug"><span className="num">{item.qty}×</span> {item.name}</p><p className="text-[0.8125rem] text-ink-3">{billPlace(ws, bill)} · <span className="font-mono">{order.no}</span></p></div>
            <Badge tone="forest">{minutesSince(item.at.ready || now, now)}′ menunggu</Badge>
          </li>))}
          <p className="text-[0.8125rem] text-ink-3">Pelayan sudah dikabari untuk mengantar.</p>
        </ul>
      ) : <Empty title="Konter saji kosong" desc="Masakan yang ditandai siap akan menunggu pelayan di sini." />)}
    </section>
  );

  return (
    <div>
      <PageHead eyebrow="Dapur" title="Antrean masak" desc="Urut dari pesanan paling lama. Menekan “Masak” memotong bahan dari stok sesuai resep; “Siap” memanggil pelayan."
        actions={<>
          <Segmented size="sm" label="Tampilkan" value={mine ? "mine" : "all"} onChange={(v) => setMine(v === "mine")} options={[{ value: "all", label: "Semua koki" }, { value: "mine", label: "Masakanku" }]} />
        </>} />
      {!!low.length && (
        <Link to="/app/persediaan" className="mb-4 flex items-center gap-3 rounded-lg border border-[#ecd8ae] bg-warn-soft px-4 py-3 text-[0.875rem] hover:border-warn">
          <Package size={18} className="shrink-0 text-warn" />
          <span className="min-w-0 flex-1"><b className="font-semibold">{low.length} bahan di bawah batas aman:</b> {low.slice(0, 4).map((i) => `${i.name} (${qtyUnit(i.stock, i.unit)})`).join(", ")}{low.length > 4 ? "…" : ""}</span>
          <span className="font-semibold text-warn whitespace-nowrap">Lihat stok</span>
        </Link>
      )}
      {wide ? (
        <div className="grid grid-cols-3 gap-5"><Column c="antre" /><Column c="masak" /><Column c="siap" /></div>
      ) : (
        <>
          <div className="mb-3"><Segmented label="Tahap" value={col} onChange={setCol} options={[{ value: "antre", label: "Antre", count: counts.antre }, { value: "masak", label: "Dimasak", count: counts.masak }, { value: "siap", label: "Siap", count: counts.siap }]} /></div>
          <Column c={col} />
        </>
      )}
      <Modal open={!!recipe} onClose={() => setRecipe(null)} title={recipe ? `Resep ${recipe.m.name}` : ""} desc={recipe ? `${recipe.qty} porsi · target ${recipe.m.prepMin} menit` : ""} size="lg">
        {recipe && <RecipeBody m={recipe.m} ings={ingMap} qty={recipe.qty} />}
      </Modal>
      <ReasonDialog open={!!voiding} onClose={() => setVoiding(null)} title={`Batalkan ${voiding?.it.name ?? ""}?`}
        desc={voiding?.it.status === "cooking" ? "Bahan sudah terpakai dan akan tercatat terbuang. Tamu dan pelayan diberi tahu." : "Item ini belum dimasak, jadi bahannya dikembalikan ke stok."}
        presets={["Bahan habis", "Tamu membatalkan", "Salah input", "Masakan gagal"]} confirmLabel="Batalkan item"
        onConfirm={(reason) => { if (voiding) return act({ type: "item/void", orderId: voiding.o.id, itemId: voiding.it.id, reason } as any).ok; }} />
      <p className="mt-8 flex items-center gap-2 text-[0.8125rem] text-ink-3"><UtensilsCrossed size={14} />Resep dan takaran bisa dilihat di <Link to="/app/menu" className="font-semibold text-forest underline underline-offset-2">Menu & resep</Link>.</p>
    </div>
  );
}
