import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Flame, CheckCircle2, LogIn, Target, Timer, ChefHat, MoreHorizontal, Package, StickyNote, UtensilsCrossed, PlayCircle, BookOpen } from "lucide-react";
import { RecipeBody } from "../parts/Recipe";
import { useWs, act, useMe } from "../../store/ws";
import { kitchenTickets, readyToServe, billPlace, ingredientState, staffName } from "../../domain/logic";
import type { Order, OrderItem, Bill, MenuItem } from "../../domain/types";
import { Badge, Button, Empty, Modal, PageHead, ReasonDialog, Segmented } from "../../ui/kit";
import { cx, minutesSince, qtyUnit, time } from "../../lib/format";
import { useNow } from "../useNow";
import { FoodArt } from "../../ui/FoodArt";

type Col = "antre" | "masak" | "siap";

const TONE = {
  queue: { border: "border-line", bar: "bg-ink-3/40", code: "bg-paper-2 text-ink", soft: "bg-paper-2/60", text: "text-ink" },
  cook: { border: "border-[#bcd6c4]", bar: "bg-forest", code: "bg-forest-soft text-forest", soft: "bg-forest-soft/60", text: "text-forest" },
  near: { border: "border-[#ecd8ae]", bar: "bg-warn", code: "bg-warn-soft text-[#7a5410]", soft: "bg-warn-soft/70", text: "text-[#7a5410]" },
  late: { border: "border-bad", bar: "bg-bad", code: "bg-bad text-white", soft: "bg-bad-soft", text: "text-bad" },
} as const;


/** Keterangan warna & ikon tiket. */
function Legend() {
  const dot = (c: string, t: string) => <span className="inline-flex items-center gap-1.5"><span className={cx("h-2 w-4 rounded-full", c)} />{t}</span>;
  const ic = (I: typeof Timer, t: string) => <span className="inline-flex items-center gap-1.5"><I size={13} className="text-ink-2" />{t}</span>;
  return (
    <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-line bg-card px-4 py-2.5 text-[0.75rem] text-ink-2">
      <b className="font-semibold text-ink">Keterangan</b>
      {dot("bg-ink-3/40", "Antre")}{dot("bg-forest", "Dimasak, sesuai target")}{dot("bg-warn", "Mendekati/lewat target")}{dot("bg-bad", "Terlambat")}
      <span className="hidden h-4 w-px bg-line sm:block" />
      {ic(LogIn, "Jam masuk")}{ic(Target, "Jam target selesai")}{ic(Timer, "Menit berjalan")}{ic(ChefHat, "Koki")}
    </div>
  );
}

export default function Kitchen() {
  const ws = useWs((s) => s.ws)!;
  const me = useMe()!;
  const now = useNow(15000);
  const [pick, setPick] = useState<Col | null>(null);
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
    const inAt = o.confirmedAt || o.createdAt;
    const startAt = stage === "masak" ? Math.min(...items.map((i) => i.at.cooking || now)) : inAt;
    const since = minutesSince(startAt, now);
    const target = Math.max(...items.map((i) => menuOf(i.menuId)?.prepMin || 10));
    const dueAt = (stage === "masak" ? startAt : now) + target * 60000;
    const late = stage === "masak" && since > target + ws.settings.lateAfterMin;
    const near = stage === "masak" && !late && since >= target;
    const waitLong = stage === "antre" && since >= 10;
    const tone = late ? "late" : near ? "near" : stage === "masak" ? "cook" : waitLong ? "near" : "queue";
    const pct = stage === "masak" ? Math.min(100, (since / Math.max(1, target)) * 100) : 0;
    return (
      <article className={cx("overflow-hidden rounded-2xl border bg-card shadow-[var(--shadow-1)]", TONE[tone].border)}>
        <div className={cx("h-1.5", TONE[tone].bar)} />
        <header className="flex items-start gap-3 px-4 pt-3 pb-2.5">
          <span className={cx("shrink-0 rounded-lg px-2 py-1 font-mono text-[0.95rem] font-bold tracking-wide", TONE[tone].code)} title="Kode pesanan">{o.no}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold leading-tight">{billPlace(ws, bill)}</p>
            <p className="truncate text-[0.75rem] text-ink-3">{bill.guestName || "Tamu"}{o.source === "guest" ? " · pesan sendiri" : ""}</p>
          </div>
        </header>
        <dl className="mx-4 mb-2.5 grid grid-cols-3 overflow-hidden rounded-xl border border-line text-center">
          <div className="px-1.5 py-1.5"><dt className="flex items-center justify-center gap-1 text-[0.66rem] font-semibold tracking-wide text-ink-3 uppercase"><LogIn size={11} /><span data-en="Time in">Masuk</span></dt><dd className="num text-[0.9rem] font-semibold">{time(inAt)}</dd></div>
          <div className="border-x border-line px-1.5 py-1.5"><dt className="flex items-center justify-center gap-1 text-[0.66rem] font-semibold tracking-wide text-ink-3 uppercase"><Target size={11} />Target</dt><dd className="num text-[0.9rem] font-semibold">{stage === "masak" ? time(dueAt) : `${target}′`}</dd></div>
          <div className={cx("px-1.5 py-1.5", TONE[tone].soft)}><dt className="flex items-center justify-center gap-1 text-[0.66rem] font-semibold tracking-wide text-ink-3 uppercase"><Timer size={11} />{stage === "masak" ? "Dimasak" : "Menunggu"}</dt><dd className={cx("num text-[0.9rem] font-bold", TONE[tone].text)}>{since}′</dd></div>
        </dl>
        {stage === "masak" && <div className="mx-4 -mt-1.5 mb-3 h-1 overflow-hidden rounded-full bg-paper-3" aria-hidden><div className={cx("h-full rounded-full", TONE[tone].bar)} style={{ width: `${pct}%` }} /></div>}
        {o.note && <p className="mx-4 mb-2.5 flex items-start gap-2 rounded-xl bg-brass-soft/60 px-3 py-2 text-[0.8125rem] font-medium text-[#6d4b14]"><StickyNote size={14} className="mt-0.5 shrink-0" />{o.note}</p>}
        <ul className="divide-y divide-line border-t border-line">
          {items.map((it) => {
            const m = menuOf(it.menuId);
            return (
              <li key={it.id} className="flex items-center gap-2.5 px-4 py-2.5">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-paper-2 text-[0.875rem] font-bold num">{it.qty}×</span>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 font-semibold leading-snug" title={it.name}>{it.name}</p>
                  <p className="flex flex-wrap items-center gap-x-2 text-[0.72rem] text-ink-3">
                    {m && <button type="button" aria-label={`Resep ${it.name}`} onClick={() => setRecipe({ m, qty: it.qty })} className="inline-flex items-center gap-1 font-semibold text-[#a8772f] hover:underline">{m.video ? <PlayCircle size={11} /> : <BookOpen size={11} />}Resep</button>}
                    {stage === "masak" && it.chefId && <span className="inline-flex items-center gap-1"><ChefHat size={11} />{staffName(ws, it.chefId).split(" ")[0]}</span>}
                  </p>
                  {it.note && <p className="text-[0.78rem] font-semibold text-chili">“{it.note}”</p>}
                </div>
                <button type="button" aria-label={`Batalkan ${it.name}`} title="Batalkan item" onClick={() => setVoiding({ o, it })} className="grid size-8 shrink-0 place-items-center rounded-lg text-ink-3 hover:bg-paper-2"><MoreHorizontal size={16} /></button>
                {stage === "antre"
                  ? <Button size="sm" icon={<Flame size={14} />} onClick={() => act({ type: "item/start", orderId: o.id, itemId: it.id } as any)}>Masak</Button>
                  : <Button size="sm" variant="brass" icon={<CheckCircle2 size={14} />} onClick={() => act({ type: "item/ready", orderId: o.id, itemId: it.id } as any)}>Siap</Button>}
              </li>
            );
          })}
        </ul>
        {stage === "antre" && items.length > 1 && (
          <button type="button" onClick={() => startAll(o, items)} className="flex w-full items-center justify-center gap-1.5 border-t border-line bg-paper/60 px-4 py-2 text-[0.8125rem] font-semibold text-forest hover:bg-forest-soft"><Flame size={14} />Masak semua ({items.length} item)</button>
        )}
      </article>
    );
  };

  const counts = { antre: queue.reduce((a, t) => a + t.items.length, 0), masak: cooking.reduce((a, t) => a + t.items.length, 0), siap: ready.length };
  const lateCount = cooking.reduce((a, t) => a + (t.items.some((i) => minutesSince(i.at.cooking || now, now) > (menuOf(i.menuId)?.prepMin || 10) + ws.settings.lateAfterMin) ? 1 : 0), 0);
  // tahap yang dibuka: pilihan koki, atau otomatis tahap pertama yang ada isinya
  const col: Col = pick || (counts.antre ? "antre" : counts.masak ? "masak" : counts.siap ? "siap" : "antre");
  const STAGES: { c: Col; label: string; short: string; hint: string; icon: typeof Timer; dot: string }[] = [
    { c: "antre", label: "Antre", short: "Antre", hint: "Belum mulai dimasak", icon: LogIn, dot: "bg-ink-3" },
    { c: "masak", label: "Sedang dimasak", short: "Masak", hint: lateCount ? `${lateCount} pesanan terlambat` : "Di atas kompor", icon: Flame, dot: "bg-forest" },
    { c: "siap", label: "Siap di konter", short: "Siap", hint: "Menunggu diantar pelayan", icon: CheckCircle2, dot: "bg-brass" },
  ];
  const GRID = "grid items-start gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr))]";
  const Column = ({ c }: { c: Col }) => (
    <section aria-label={STAGES.find((x) => x.c === c)!.label} key={c} className="anim-rise">
      {c === "antre" && (queue.length ? <div className={GRID}>{queue.map((t) => <Ticket key={t.order.id} o={t.order} bill={t.bill} items={t.items} stage="antre" />)}</div> : <Empty title="Antrean kosong" desc="Pesanan baru akan muncul di sini dan kamu mendapat notifikasi." />)}
      {c === "masak" && (cooking.length ? <div className={GRID}>{cooking.map((t) => <Ticket key={t.order.id} o={t.order} bill={t.bill} items={t.items} stage="masak" />)}</div> : <Empty title={mine ? "Kamu belum memasak apa pun" : "Belum ada yang dimasak"} desc="Tekan “Masak” pada tiket antre. Bahan otomatis terpotong dari stok sesuai resep." />)}
      {c === "siap" && (ready.length ? (
        <ul className={cx(GRID, "gap-2.5")}>{ready.map(({ order, bill, item }) => (
          <li key={item.id} className="flex items-center gap-3 rounded-2xl border border-line bg-card px-3.5 py-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brass-soft text-[0.875rem] font-bold num">{item.qty}×</span>
            <div className="min-w-0 flex-1"><p className="truncate font-semibold leading-snug">{item.name}</p><p className="truncate text-[0.75rem] text-ink-3"><span className="font-mono font-semibold text-ink-2">{order.no}</span> · {billPlace(ws, bill)}</p></div>
            <Badge tone="forest"><Timer size={12} className="mr-1 inline" />{minutesSince(item.at.ready || now, now)}′</Badge>
          </li>))}
          <p className="col-span-full text-[0.8125rem] text-ink-3">Pelayan sudah dikabari untuk mengantar.</p>
        </ul>
      ) : <Empty title="Konter saji kosong" desc="Masakan yang ditandai siap akan menunggu pelayan di sini." />)}
    </section>
  );

  return (
    <div>
      <PageHead how={["Tekan Masak saat mulai memasak. Bahan di stok terpotong sesuai resep.", "Tekan Siap saat hidangan selesai. Pelayan langsung mendapat notifikasi.", "Kartu bertanda merah berarti masak lebih lama dari perkiraan."]} eyebrow="Dapur" title="Antrean masak" desc="Urut dari pesanan paling lama. Menekan “Masak” memotong bahan dari stok sesuai resep; “Siap” memanggil pelayan."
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
      <Legend />
      {/* alur tahap masak: satu tahap tampil penuh, jadi tidak perlu menggulir tiga kolom panjang */}
      <div role="tablist" aria-label="Tahap masak" className="mb-4 grid grid-cols-3 gap-1.5 rounded-[20px] border border-line bg-card p-1.5 sm:gap-2">
        {STAGES.map((st, i) => {
          const on = col === st.c;
          return (
            <button key={st.c} type="button" role="tab" aria-selected={on} onClick={() => setPick(st.c)}
              className={cx("relative flex min-w-0 items-center gap-2.5 rounded-[14px] px-2.5 py-2.5 text-left transition-colors sm:px-3.5", on ? "bg-forest text-white shadow-[0_10px_24px_-16px_rgba(122,31,58,.9)]" : "text-ink-2 hover:bg-paper-2")}>
              <span className={cx("hidden size-9 shrink-0 place-items-center rounded-xl sm:grid", on ? "bg-white/15" : "bg-paper-2")}><st.icon size={17} /></span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-[0.8125rem] font-semibold sm:text-[0.9rem]"><span className={cx("size-2 shrink-0 rounded-full sm:hidden", st.dot)} /><span className="truncate sm:hidden">{st.short}</span><span className="hidden truncate sm:inline">{st.label}</span></span>
                <span className={cx("hidden truncate text-[0.72rem] md:block", on ? "text-white/75" : st.c === "masak" && lateCount ? "font-semibold text-bad" : "text-ink-3")}>{st.hint}</span>
              </span>
              <span className={cx("grid h-7 min-w-7 shrink-0 place-items-center rounded-full px-2 text-[0.8125rem] font-bold num", on ? "bg-white/20" : st.c === "masak" && lateCount ? "bg-bad text-white" : "bg-paper-2 text-ink")}>{counts[st.c]}</span>
              {i < 2 && <span aria-hidden className="pointer-events-none absolute top-1/2 -right-[7px] z-[1] hidden size-3 -translate-y-1/2 rotate-45 border-t border-r border-line bg-card sm:block" />}
            </button>
          );
        })}
      </div>
      <Column c={col} />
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
