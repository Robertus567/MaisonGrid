import { useMemo, useState } from "react";
import { Plus, Trash2, Bot, ArrowDownLeft, ArrowUpRight, Download } from "lucide-react";
import { useWs, act, useMe } from "../../store/ws";
import type { FinanceCategory, PayMethod } from "../../domain/types";
import { canEdit } from "../../domain/roles";
import { PAY_LABEL } from "../../domain/reducer";
import { staffName, salesNet, cogs, uncostedSales } from "../../domain/logic";
import { Badge, Button, Card, CardHead, Field, Input, Modal, PageHead, Segmented, Select, Empty } from "../../ui/kit";
import { Bars, SERIES } from "../../ui/Bars";
import { DAY, cx, dateShort, money, startOfDay, time, uid } from "../../lib/format";
import { toast } from "../../store/toast";

const OUT_CATS: FinanceCategory[] = ["Belanja bahan", "Gaji", "Listrik & air", "Sewa", "Gas", "Perawatan", "Lainnya"];
const IN_CATS: FinanceCategory[] = ["Penjualan", "Lainnya"];
type Period = "today" | "7" | "30";

export default function Finance() {
  const ws = useWs((s) => s.ws)!;
  const me = useMe()!;
  const edit = canEdit(me.role, "keuangan");
  const [period, setPeriod] = useState<Period>("7");
  const [kind, setKind] = useState<"all" | "in" | "out">("all");
  const [adding, setAdding] = useState<"in" | "out" | null>(null);
  const [del, setDel] = useState<string | null>(null);
  const today = startOfDay(Date.now());
  const from = period === "today" ? today : today - (Number(period) - 1) * DAY;
  const entries = useMemo(() => ws.finance.filter((f) => f.at >= from), [ws.finance, from]);
  const inSum = entries.filter((e) => e.type === "in").reduce((t, e) => t + e.amount, 0);
  const outSum = entries.filter((e) => e.type === "out").reduce((t, e) => t + e.amount, 0);
  const sales = salesNet(ws, from, today + DAY);
  const hpp = cogs(ws, from, today + DAY);
  // penjualan manual tanpa data modal tidak ikut laba kotor, supaya margin tidak tampak 100%
  const manual = Math.min(uncostedSales(ws, from, today + DAY), Math.max(0, sales));
  const costed = sales - manual;
  const gross = costed - hpp;
  const cash = inSum - outSum;
  const byCat = useMemo(() => {
    const m = new Map<string, number>();
    entries.filter((e) => e.type === "out").forEach((e) => m.set(e.category, (m.get(e.category) || 0) + e.amount));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [entries]);
  const byMethod = useMemo(() => {
    const m: Record<string, number> = {};
    entries.filter((e) => e.type === "in").forEach((e) => (m[e.method] = (m[e.method] || 0) + e.amount));
    return m;
  }, [entries]);
  const days = period === "30" ? 30 : 14;
  const chart = useMemo(() => Array.from({ length: days }, (_, k) => {
    const d0 = today - (days - 1 - k) * DAY;
    const es = ws.finance.filter((f) => f.at >= d0 && f.at < d0 + DAY);
    const dt = new Date(d0);
    return { label: String(dt.getDate()), full: dateShort(d0), values: [es.filter((e) => e.type === "in").reduce((t, e) => t + e.amount, 0), es.filter((e) => e.type === "out").reduce((t, e) => t + e.amount, 0)] };
  }), [ws.finance, today, days]);
  const ledger = entries.filter((e) => kind === "all" || e.type === kind);

  const exportCsv = () => {
    const rows = [["Tanggal", "Jam", "Jenis", "Kategori", "Metode", "Jumlah", "Catatan", "Dicatat oleh", "Otomatis"], ...ledger.map((e) => [dateShort(e.at), time(e.at), e.type === "in" ? "Masuk" : "Keluar", e.category, PAY_LABEL[e.method], String(e.amount), e.note, staffName(ws, e.by), e.auto ? "ya" : "tidak"])];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" }));
    a.download = `keuangan-${ws.settings.slug}-${period}.csv`;
    a.click();
  };

  return (
    <div>
      <PageHead how={["Penjualan dari kasir dan pembayaran dari HP tamu tercatat otomatis.", "Belanja bahan dari Persediaan tercatat sebagai uang keluar.", "Catat gaji, listrik, atau sewa lewat tombol Uang keluar."]} eyebrow="Usaha" title="Keuangan" desc="Penjualan dan belanja bahan tercatat sendiri. Pengeluaran lain seperti gaji atau listrik dicatat manual di sini."
        actions={edit && <><Button variant="secondary" icon={<ArrowDownLeft size={17} />} onClick={() => setAdding("in")}>Uang masuk</Button><Button icon={<ArrowUpRight size={17} />} onClick={() => setAdding("out")}>Uang keluar</Button></>} />
      <div className="mb-5"><Segmented label="Periode" value={period} onChange={setPeriod} options={[{ value: "today", label: "Hari ini" }, { value: "7", label: "7 hari" }, { value: "30", label: "30 hari" }]} /></div>
      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Tile label="Uang masuk" value={money(inSum)} color={SERIES.in} sub={`Penjualan bersih ${money(sales)}${inSum - sales > 0 ? ` · lainnya ${money(inSum - sales)}` : ""}`} />
        <Tile label="Uang keluar" value={money(outSum)} color={SERIES.out} sub={outSum ? `Terbesar: ${byCat[0]?.[0] || "-"}` : "Belum ada pengeluaran"} />
        <div className="card px-5 py-4">
          <p className="text-[0.8125rem] font-semibold text-ink-2">Laba kotor</p>
          <p className={cx("mt-1 font-display text-[1.75rem] leading-tight num", gross < 0 && "text-bad")}>{gross < 0 ? "−" : ""}{money(Math.abs(gross))}</p>
          <p className="text-[0.75rem] text-ink-3">{costed > 0 ? `Penjualan ${money(costed)} − modal bahan ${money(hpp)} · margin ${Math.round((gross / costed) * 100)}%` : "Belum ada penjualan dari kasir"}{manual > 0 ? ` · ${money(manual)} penjualan manual tidak dihitung (modal tidak diketahui)` : ""}</p>
        </div>
        <div className="card px-5 py-4">
          <p className="text-[0.8125rem] font-semibold text-ink-2">Selisih kas</p>
          <p className={cx("mt-1 font-display text-[1.75rem] leading-tight num", cash < 0 && "text-bad")}>{cash < 0 ? "−" : ""}{money(Math.abs(cash))}</p>
          <p className="text-[0.75rem] text-ink-3">Uang masuk dikurangi uang keluar. Bukan laba: belanja stok yang belum terpakai ikut terhitung.</p>
        </div>
      </div>
      <div className="mb-5 grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card>
          <CardHead title={`Arus kas ${days} hari terakhir`} desc="Arahkan kursor atau fokus ke batang untuk melihat angkanya." />
          <Bars data={chart} series={[{ name: "Uang masuk", color: SERIES.in }, { name: "Uang keluar", color: SERIES.out }]} height={220} />
        </Card>
        <Card>
          <CardHead title="Ke mana uang keluar" />
          {!byCat.length ? <p className="text-ink-3">Belum ada pengeluaran di periode ini.</p> : (
            <ul className="grid gap-3">
              {byCat.map(([c, v]) => (
                <li key={c}>
                  <div className="flex justify-between text-[0.875rem]"><span>{c}</span><span className="num font-semibold">{money(v)}</span></div>
                  <div className="mt-1 h-1.5 rounded-full bg-line"><div className="h-full rounded-full" style={{ width: `${(v / outSum) * 100}%`, background: SERIES.out }} /></div>
                </li>
              ))}
            </ul>
          )}
          <h3 className="mt-6 mb-2 font-sans text-[0.875rem] font-semibold tracking-normal">Pemasukan per metode</h3>
          <dl className="grid grid-cols-2 gap-2 text-[0.8125rem]">
            {(["cash", "qris", "debit", "transfer"] as PayMethod[]).map((m) => <div key={m} className="rounded-md bg-paper px-3 py-2"><dt className="text-ink-3">{PAY_LABEL[m]}</dt><dd className="num font-semibold">{money(byMethod[m] || 0)}</dd></div>)}
          </dl>
        </Card>
      </div>
      <Card pad={false}>
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center">
          <h2 className="flex-1 font-sans text-[1rem] font-semibold tracking-normal">Buku kas</h2>
          <Segmented size="sm" label="Jenis" value={kind} onChange={setKind} options={[{ value: "all", label: "Semua" }, { value: "in", label: "Uang masuk" }, { value: "out", label: "Uang keluar" }]} />
          <Button size="sm" variant="ghost" icon={<Download size={14} />} onClick={exportCsv}>Unduh CSV</Button>
        </div>
        {!ledger.length ? <Empty title="Belum ada catatan" desc="Catatan muncul otomatis saat ada pembayaran atau belanja." /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-[0.875rem]">
              <thead className="bg-paper text-left text-[0.75rem] tracking-wide text-ink-3 uppercase"><tr><th className="px-4 py-2 font-semibold">Waktu</th><th className="px-4 py-2 font-semibold">Keterangan</th><th className="px-4 py-2 font-semibold">Metode</th><th className="px-4 py-2 text-right font-semibold">Jumlah</th><th className="w-10" /></tr></thead>
              <tbody className="divide-y divide-line">
                {ledger.slice(0, 150).map((e) => (
                  <tr key={e.id}>
                    <td className="px-4 py-2.5 whitespace-nowrap text-ink-2 num">{dateShort(e.at)} {time(e.at)}</td>
                    <td className="px-4 py-2.5"><p className="font-semibold">{e.category}{e.auto && <Badge className="ml-2" tone="neutral"><Bot size={11} />otomatis</Badge>}</p><p className="text-[0.8125rem] text-ink-3">{e.note} · {staffName(ws, e.by)}</p></td>
                    <td className="px-4 py-2.5 text-ink-2">{PAY_LABEL[e.method]}</td>
                    <td className={cx("px-4 py-2.5 text-right font-semibold whitespace-nowrap num", e.type === "in" ? "text-ok" : "text-bad")}>{e.type === "in" ? "+" : "−"}{money(e.amount)}</td>
                    <td className="pr-3">{edit && !e.auto && <button type="button" aria-label="Hapus catatan" onClick={() => setDel(e.id)} className="grid size-8 place-items-center rounded-md text-ink-3 hover:bg-bad-soft hover:text-bad"><Trash2 size={15} /></button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {adding && <EntryDialog kind={adding} onClose={() => setAdding(null)} />}
      <Modal open={!!del} onClose={() => setDel(null)} size="sm" title="Hapus catatan ini?" desc="Catatan otomatis (penjualan dan belanja) tidak bisa dihapus dari sini."
        footer={<><Button variant="ghost" onClick={() => setDel(null)}>Batal</Button><Button variant="danger" onClick={() => { if (act({ type: "finance/delete", entryId: del! } as any).ok) setDel(null); }}>Hapus</Button></>}><span /></Modal>
    </div>
  );
}

function Tile({ label, value, color, sub }: { label: string; value: string; color: string; sub?: string }) {
  return <div className="card px-5 py-4"><p className="flex items-center gap-2 text-[0.8125rem] font-semibold text-ink-2"><span className="size-2.5 rounded-sm" style={{ background: color }} />{label}</p><p className="mt-1 font-display text-[1.75rem] leading-tight num">{value}</p>{sub && <p className="text-[0.75rem] text-ink-3">{sub}</p>}</div>;
}

function EntryDialog({ kind, onClose }: { kind: "in" | "out"; onClose: () => void }) {
  const cats = kind === "in" ? IN_CATS : OUT_CATS;
  const [cat, setCat] = useState<FinanceCategory>(kind === "in" ? "Lainnya" : "Gaji");
  const [amount, setAmount] = useState(0);
  const [method, setMethod] = useState<PayMethod>("cash");
  const [note, setNote] = useState("");
  const [err, setErr] = useState<Record<string, string>>({});
  const save = () => {
    const e: Record<string, string> = {};
    if (!(amount >= 1000)) e.amount = "Jumlah minimal Rp 1.000.";
    if (amount > 1_000_000_000) e.amount = "Jumlah terlalu besar. Periksa lagi angkanya.";
    if (!note.trim()) e.note = "Tulis keterangan singkat, misalnya “Gaji Kenneth minggu ke-2”.";
    setErr(e);
    if (Object.keys(e).length) return;
    if (act({ type: "finance/add", entryId: uid("f"), kind, category: cat, amount, method, note: note.trim() } as any).ok) { toast({ tone: "good", title: kind === "in" ? "Uang masuk dicatat" : "Uang keluar dicatat", body: `${cat} · ${money(amount)}` }); onClose(); }
  };
  return (
    <Modal open onClose={onClose} size="sm" title={kind === "in" ? "Catat uang masuk" : "Catat uang keluar"} desc={kind === "out" ? "Untuk belanja bahan, pakai halaman Belanja supaya stok ikut bertambah." : "Penjualan dari kasir sudah tercatat otomatis."}
      footer={<><Button variant="ghost" onClick={onClose}>Batal</Button><Button onClick={save}>Simpan</Button></>}>
      <div className="grid gap-4">
        <Field label="Kategori"><Select value={cat} onChange={(e) => setCat(e.target.value as FinanceCategory)}>{cats.map((c) => <option key={c}>{c}</option>)}</Select></Field>
        <Field label="Jumlah" required error={err.amount}><Input autoFocus inputMode="numeric" prefix="Rp" value={amount ? amount.toLocaleString("id-ID") : ""} onChange={(e) => setAmount(Number(e.target.value.replace(/\D/g, "")))} invalid={!!err.amount} /></Field>
        <Field label="Metode"><Segmented size="sm" label="Metode" value={method} onChange={setMethod} options={(["cash", "transfer", "qris", "debit"] as PayMethod[]).map((m) => ({ value: m, label: PAY_LABEL[m] }))} /></Field>
        <Field label="Keterangan" required error={err.note}><Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={80} invalid={!!err.note} /></Field>
      </div>
    </Modal>
  );
}
