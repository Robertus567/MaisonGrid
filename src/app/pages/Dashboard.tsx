import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Sparkles, AlertTriangle, Clock, PackageX, Armchair, ArrowRight, TrendingUp, TrendingDown } from "lucide-react";
import { useWs, useMe } from "../../store/ws";
import { availabilityAll, ingredientState, tableState, kitchenTickets, billPlace, salesNet } from "../../domain/logic";
import type { DailyInput, DailyOutput } from "../../domain/ai-shared";
import { askAi, AI_SOURCE_LABEL } from "../../lib/ai";
import { Button, Card, CardHead, PageHead, Badge } from "../../ui/kit";
import { Bars, SERIES } from "../../ui/Bars";
import { DAY, cx, dateLong, dateShort, money, qtyUnit, startOfDay } from "../../lib/format";
import { useNow } from "../useNow";
import { TABLE_STYLE } from "./Tables";

export default function Dashboard() {
  const ws = useWs((s) => s.ws)!;
  const me = useMe()!;
  const now = useNow(30000);
  const today = startOfDay(now);
  const paid = (from: number, to: number) => ws.bills.filter((b) => b.status === "paid" && b.payment && b.payment.paidAt >= from && b.payment.paidAt < to);
  const tBills = paid(today, today + DAY);
  // angka penjualan diambil dari buku Keuangan (sama persis dengan Keuangan → Penjualan bersih)
  const sales = salesNet(ws, today, today + DAY);
  const salesY = salesNet(ws, today - DAY, now - DAY);
  const salesYFull = salesNet(ws, today - DAY, today);
  const diff = salesY ? Math.round(((sales - salesY) / salesY) * 100) : null;
  const avail = useMemo(() => availabilityAll(ws), [ws]);
  const soldOut = ws.menu.filter((m) => m.active && (avail[m.id]?.portions ?? 0) <= 0);
  const low = ws.ingredients.filter((i) => ingredientState(i) !== "ok").sort((a, b) => a.stock / Math.max(1, a.safeMin) - b.stock / Math.max(1, b.safeMin));
  const tickets = kitchenTickets(ws);
  const late = tickets.flatMap((t) => t.items.map((item) => ({ item, place: billPlace(ws, t.bill) }))).filter((t) => t.item.status !== "ready" && (now - (t.item.at.cooking || t.item.at.queued)) / 60000 > ws.settings.lateAfterMin);
  const openBills = ws.bills.filter((b) => b.status === "open" || b.status === "requested");
  const top = useMemo(() => {
    const m = new Map<string, number>();
    const ids = new Set(tBills.map((b) => b.id));
    ws.orders.filter((o) => ids.has(o.billId)).forEach((o) => o.items.filter((i) => i.status === "served").forEach((i) => m.set(i.name, (m.get(i.name) || 0) + i.qty)));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [ws.orders, tBills]);
  const cookTimes = ws.orders.flatMap((o) => o.items).filter((i) => i.at.cooking && i.at.ready && i.at.ready >= today).map((i) => (i.at.ready! - i.at.cooking!) / 60000);
  const avgCook = cookTimes.length ? Math.round(cookTimes.reduce((a, b) => a + b, 0) / cookTimes.length) : 0;
  const chart = Array.from({ length: 14 }, (_, k) => {
    const d0 = today - (13 - k) * DAY;
    const v = salesNet(ws, d0, d0 + DAY);
    return { label: k === 13 ? "Hari ini" : String(new Date(d0).getDate()), full: dateShort(d0), values: [v] };
  });
  const hour = new Date(now).getHours();
  const greet = hour < 11 ? "Selamat pagi" : hour < 15 ? "Selamat siang" : hour < 18 ? "Selamat sore" : "Selamat malam";

  return (
    <div>
      <PageHead eyebrow={dateLong(now)} title={`${greet}, ${shortName(me.name)}.`} desc={`Ini keadaan ${ws.settings.name} sekarang. Hal yang mendesak dikumpulkan di bagian “Perlu ditangani”.`} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Penjualan hari ini" value={money(sales)} sub={diff === null ? (salesYFull ? `Kemarin seharian ${money(salesYFull)}` : "Kemarin belum ada penjualan") : <span className={cx("inline-flex items-center gap-1", diff >= 0 ? "text-ok" : "text-bad")}>{diff >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}{`${diff >= 0 ? "Naik" : "Turun"} ${Math.abs(diff)}% dibanding jam yang sama kemarin`}</span>} />
        <Kpi label="Tagihan lunas" value={String(tBills.length)} sub={tBills.length ? `Rata-rata ${money(tBills.reduce((t, b) => t + b.payment!.total, 0) / tBills.length)}` : "Belum ada"} />
        <Kpi label="Tamu sedang dilayani" value={String(openBills.length)} sub={`${ws.tables.filter((t) => tableState(ws, t) !== "free").length} dari ${ws.tables.length} meja terpakai`} />
        <Kpi label="Rata-rata masak" value={avgCook ? `${avgCook} menit` : "–"} sub={late.length ? <span className="text-bad">{late.length} pesanan lewat {ws.settings.lateAfterMin} menit</span> : "Tidak ada yang terlambat"} />
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="grid content-start gap-5">
          <DailyBrief input={{ restaurant: ws.settings.name, sales, salesYesterday: salesY, bills: tBills.length, avgTicket: tBills.length ? Math.round(sales / tBills.length) : 0, topMenus: top.map(([n]) => n).slice(0, 3), soldOut: soldOut.map((m) => m.name).slice(0, 4), lowStock: low.map((i) => i.name).slice(0, 5), avgCookMin: avgCook, lateCount: late.length, openBills: openBills.length }} />
          <Card>
            <CardHead title="Penjualan 14 hari" desc="Dari pembayaran yang sudah lunas." right={<Link to="/app/keuangan" className="text-[0.875rem] font-semibold text-forest hover:underline">Keuangan</Link>} />
            <Bars data={chart} series={[{ name: "Penjualan", color: SERIES.in }]} highlightLast height={200} />
          </Card>
          <div className="grid gap-5 md:grid-cols-2">
            <Card>
              <CardHead title="Paling laku hari ini" />
              {!top.length ? <p className="text-ink-3">Belum ada menu yang terjual hari ini.</p> : (
                <ol className="grid gap-2.5">
                  {top.map(([n, q], i) => (
                    <li key={n} className="flex items-center gap-3"><span className="w-5 font-display text-[1.125rem] text-brass">{i + 1}</span><span className="flex-1">{n}</span><span className="num text-[0.875rem] text-ink-2">{q} porsi</span></li>
                  ))}
                </ol>
              )}
            </Card>
            <Card>
              <CardHead title="Kondisi meja" right={<Link to="/app/meja" className="text-[0.875rem] font-semibold text-forest hover:underline">Buka</Link>} />
              <div className="grid gap-3">
                {ws.floors.slice().sort((a, b) => a.level - b.level).map((f) => {
                  const ts = ws.tables.filter((t) => t.floorId === f.id);
                  return (
                    <div key={f.id}>
                      <p className="mb-1.5 text-[0.8125rem] font-semibold text-ink-2">{`${f.name}${f.label ? ` · ${f.label}` : ""}`}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {ts.map((t) => { const s = tableState(ws, t); return <span key={t.id} title={`${t.code}`} className={cx("grid h-8 min-w-9 place-items-center rounded-md border px-1.5 text-[0.75rem] font-semibold num", TABLE_STYLE[s].tile)}>{t.code}</span>; })}
                        {!ts.length && <span className="text-[0.8125rem] text-ink-3">Belum ada meja.</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        </div>
        <div className="grid content-start gap-5">
          <Card>
            <CardHead icon={<AlertTriangle size={18} className="text-warn" />} title="Perlu ditangani" />
            <ul className="grid gap-2">
              {late.slice(0, 3).map((t) => <Alert key={t.item.id} icon={<Clock size={16} />} tone="bad" to="/app/dapur" title={`${t.item.qty}× ${t.item.name} terlambat`} body={`${t.place} · sudah ${Math.round((now - (t.item.at.cooking || t.item.at.queued)) / 60000)} menit`} />)}
              {soldOut.slice(0, 4).map((m) => <Alert key={m.id} icon={<PackageX size={16} />} tone="bad" to="/app/persediaan?tab=belanja" title={`${m.name} habis`} body={avail[m.id]?.limiting ? `Kurang ${avail[m.id].limiting!.ingredient.name}. Tamu tidak bisa memesan.` : "Tamu tidak bisa memesan menu ini."} />)}
              {low.slice(0, 5).map((i) => <Alert key={i.id} icon={<AlertTriangle size={16} />} tone={ingredientState(i) === "low" ? "warn" : "bad"} to="/app/persediaan" title={`${i.name}: sisa ${qtyUnit(i.stock, i.unit)}`} body={`Batas aman ${qtyUnit(i.safeMin, i.unit)}`} />)}
              {ws.tables.filter((t) => t.needsCleaning).slice(0, 3).map((t) => <Alert key={t.id} icon={<Armchair size={16} />} tone="warn" to="/app/meja" title={`Meja ${t.code} belum dibersihkan`} body="Tamu baru belum bisa duduk di sini." />)}
              {!late.length && !soldOut.length && !low.length && <li className="rounded-md bg-ok-soft px-4 py-6 text-center text-ok">Semua berjalan lancar. Tidak ada yang mendesak.</li>}
            </ul>
          </Card>
          <Card>
            <CardHead title="Jalan pintas" />
            <div className="grid gap-1">
              {[["/app/persediaan?tab=belanja", "Belanja bahan yang menipis"], ["/app/menu", "Ubah harga atau resep menu"], ["/app/website", "Perbarui website rumah makan"], ["/app/pengaturan", "Tambah lantai atau meja"]].map(([to, l]) => (
                <Link key={to} to={to} className="group flex items-center justify-between rounded-md px-3 py-2.5 hover:bg-paper"><span>{l}</span><ArrowRight size={16} className="text-ink-3 transition-transform group-hover:translate-x-0.5" /></Link>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Kpi({ label, value, sub }: { label: string; value: string; sub: React.ReactNode }) {
  return <div className="card @container px-4 py-4 md:px-5"><p className="text-[0.8125rem] font-semibold text-ink-2">{label}</p><p className="mt-1 font-display text-[min(1.875rem,13cqw)] leading-tight whitespace-nowrap num">{value}</p><p className="mt-1 text-[0.75rem] text-ink-3">{sub}</p></div>;
}
function Alert({ icon, tone, title, body, to }: { icon: React.ReactNode; tone: "warn" | "bad"; title: string; body: string; to: string }) {
  return (
    <li><Link to={to} className={cx("flex gap-3 rounded-md border px-3 py-2.5 hover:border-ink-3", tone === "bad" ? "border-bad/25 bg-bad-soft/50" : "border-warn/25 bg-warn-soft/60")}>
      <span className={cx("mt-0.5", tone === "bad" ? "text-bad" : "text-warn")}>{icon}</span>
      <span className="min-w-0"><span className="block text-[0.875rem] font-semibold">{title}</span><span className="block text-[0.8125rem] text-ink-2">{body}</span></span>
    </Link></li>
  );
}

function DailyBrief({ input }: { input: DailyInput }) {
  const [res, setRes] = useState<{ data: DailyOutput; note: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async () => { setBusy(true); const r = await askAi<DailyOutput>("daily", input); setRes({ data: r.data, note: r.message || AI_SOURCE_LABEL[r.source] }); setBusy(false); };
  return (
    <Card className="relative overflow-hidden border-forest/20 bg-forest-ink text-white">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="flex-1">
          <p className="flex items-center gap-2 text-[0.8125rem] font-semibold text-brass-2"><Sparkles size={15} />Catatan harian</p>
          {res ? (
            <>
              <p className="mt-1 font-display text-[1.375rem] leading-snug">{res.data.headline}</p>
              <ul className="mt-3 grid gap-1.5 text-[0.9rem] text-white/85">{res.data.points.map((p, i) => <li key={i} className="flex gap-2"><span className="text-brass-2">—</span>{p}</li>)}</ul>
              <p className="mt-3 rounded-md bg-white/10 px-3 py-2 text-[0.9rem]"><b className="text-brass-2">Langkah berikutnya:</b> {res.data.action}</p>
              <p className="mt-2 text-[0.75rem] text-white/50">{res.note}</p>
            </>
          ) : <p className="mt-1 max-w-[52ch] text-[0.9375rem] text-white/80">Ringkasan singkat keadaan hari ini dan satu saran yang bisa langsung dikerjakan. Dibaca dari penjualan, stok, dan kecepatan dapur.</p>}
        </div>
        <Button variant="brass" loading={busy} icon={<Sparkles size={16} />} onClick={run}>{res ? "Perbarui" : "Buat catatan"}</Button>
      </div>
    </Card>
  );
}
export { Badge };

export function shortName(n: string) { const w = n.split(" "); return /^(bu|pak|mas|mbak|kak)$/i.test(w[0]) && w[1] ? `${w[0]} ${w[1]}` : w[0]; }
