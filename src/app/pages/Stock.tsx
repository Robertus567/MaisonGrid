import { lazy, Suspense, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Plus, Search, Trash2, PackageMinus, ClipboardCheck, Pencil, ShoppingBasket, AlertTriangle } from "lucide-react";
import { useWs, act, useMe } from "../../store/ws";
import type { Ingredient, IngredientCategory, Unit, MoveType } from "../../domain/types";
import { ingredientState, ING_STATE_LABEL, reservedMap, staffName, unitsOf, ingCatsOf, type IngState } from "../../domain/logic";
import { useCart } from "../parts/shop";
const ShoppingTab = lazy(() => import("./Shopping"));
import { canEdit } from "../../domain/roles";
import { Badge, Button, Empty, Field, Input, LinkButton, Modal, PageHead, Segmented, Select, Card, CardHead } from "../../ui/kit";
import { ago, cx, money, num, qtyUnit, uid } from "../../lib/format";
import { toast } from "../../store/toast";

export const STATE_TONE: Record<IngState, "good" | "warn" | "bad"> = { ok: "good", low: "warn", below: "bad", empty: "bad" };
const MOVE_LABEL: Record<MoveType, string> = { purchase: "Belanja", usage: "Dipakai masak", waste: "Terbuang", adjust: "Hitung ulang" };

/** Persediaan & belanja dalam satu halaman: tab Stok, Belanja, dan Riwayat stok. */
export default function Stock() {
  const [sp, setSp] = useSearchParams();
  const tab = (sp.get("tab") as "stok" | "belanja" | "riwayat") || "stok";
  const setTab = (t: string) => { const n = new URLSearchParams(sp); if (t === "stok") n.delete("tab"); else n.set("tab", t); setSp(n, { replace: true }); };
  const ws = useWs((s) => s.ws)!;
  const cartN = useCart((s) => Object.values(s.lines).reduce((a, b) => a + b, 0));
  const warn = ws.ingredients.filter((i) => ingredientState(i) !== "ok").length;
  return (
    <div>
      <PageHead how={["Stok berkurang sendiri saat koki menekan Masak.", "Bahan di bawah batas minimum masuk daftar belanja.", "Belanja dari sini atau dari supermarket 3D. Pengeluarannya tercatat di Keuangan."]} eyebrow="Usaha" title="Persediaan & belanja" desc="Stok berkurang sendiri saat koki mulai memasak. Belanja dari sini atau dari supermarket 3D; stok & pengeluaran tercatat otomatis." />
      <div className="mb-5"><Segmented label="Bagian persediaan" value={tab} onChange={setTab} options={[{ value: "stok", label: "Stok bahan", count: warn || undefined }, { value: "belanja", label: "Belanja", count: cartN || undefined }, { value: "riwayat", label: "Riwayat stok" }]} /></div>
      {tab === "belanja" ? <Suspense fallback={null}><ShoppingTab /></Suspense>
        : tab === "riwayat" ? <Card><CardHead title="Riwayat keluar-masuk stok" desc="Belanja, pemakaian masak, bahan terbuang, dan hitung ulang." /><MoveList /></Card>
        : <StockTab onShop={() => setTab("belanja")} />}
    </div>
  );
}

function StockTab({ onShop }: { onShop: () => void }) {
  const ws = useWs((s) => s.ws)!;
  const me = useMe()!;
  const edit = canEdit(me.role, "persediaan");
  const [q, setQ] = useState("");
  const [f, setF] = useState<"all" | "warn" | IngState>("all");
  const [cat, setCat] = useState<IngredientCategory | "all">("all");
  const [draft, setDraft] = useState<{ item: Ingredient; isNew: boolean } | null>(null);
  const [adj, setAdj] = useState<{ ing: Ingredient; mode: "waste" | "count" } | null>(null);
  const [hist, setHist] = useState<Ingredient | null>(null);
  const reserved = useMemo(() => reservedMap(ws), [ws]);
  const counts = useMemo(() => {
    const c = { ok: 0, low: 0, below: 0, empty: 0 } as Record<IngState, number>;
    ws.ingredients.forEach((i) => c[ingredientState(i)]++);
    return c;
  }, [ws.ingredients]);
  const usedBy = (id: string) => ws.menu.filter((m) => m.recipe.some((r) => r.ingredientId === id));
  const list = ws.ingredients
    .filter((i) => (cat === "all" || i.category === cat) && (!q || i.name.toLowerCase().includes(q.toLowerCase())))
    .filter((i) => { const s = ingredientState(i); return f === "all" ? true : f === "warn" ? s !== "ok" : s === f; })
    .sort((a, b) => order(ingredientState(a)) - order(ingredientState(b)) || a.name.localeCompare(b.name));
  const value = ws.ingredients.reduce((t, i) => t + i.stock * i.costPerUnit, 0);
  const warn = counts.low + counts.below + counts.empty;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-end gap-2 md:relative md:-mt-[65px] md:mb-6 md:ml-auto md:w-fit">
        {warn > 0 && <Button variant="brass" icon={<ShoppingBasket size={17} />} onClick={onShop}>Belanja {warn} bahan</Button>}
        {canEdit(me.role, "menu") && <Button variant="secondary" icon={<Plus size={17} />} onClick={() => setDraft({ isNew: true, item: { id: uid("i"), name: "", unit: "g", category: "Bahan pokok", stock: 0, safeMin: 0, costPerUnit: 0, pack: { size: 1000, label: "1 kg", price: 0 } } })}>Bahan baru</Button>}
      </div>
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <SumTile label="Aman" value={counts.ok} tone="good" active={f === "ok"} onClick={() => setF(f === "ok" ? "all" : "ok")} sub="Di atas batas aman" />
        <SumTile label="Menipis" value={counts.low} tone="warn" active={f === "low"} onClick={() => setF(f === "low" ? "all" : "low")} sub="Mendekati batas aman" />
        <SumTile label="Di bawah batas aman" value={counts.below} tone="bad" active={f === "below"} onClick={() => setF(f === "below" ? "all" : "below")} sub="Segera belanja" />
        <SumTile label="Habis" value={counts.empty} tone="bad" active={f === "empty"} onClick={() => setF(f === "empty" ? "all" : "empty")} sub="Menu terkait otomatis habis" />
      </div>
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Segmented label="Saring stok" value={f === "all" || f === "warn" ? f : "all"} onChange={(v) => setF(v as any)} options={[{ value: "all", label: "Semua", count: ws.ingredients.length }, { value: "warn", label: "Perlu perhatian", count: warn }]} />
          <Select aria-label="Kategori bahan" value={cat} onChange={(e) => setCat(e.target.value as any)} className="h-[46px] w-auto min-w-[160px]"><option value="all">Semua kategori</option>{ingCatsOf(ws).map((c) => <option key={c}>{c}</option>)}</Select>
        </div>
        <div className="flex items-center gap-3">
          <p className="hidden text-[0.8125rem] text-ink-3 xl:block">Nilai stok ± <b className="text-ink num">{money(value)}</b></p>
          <label className="relative block w-full lg:w-64"><span className="sr-only">Cari bahan</span><Search size={17} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-3" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari bahan…" className="h-10 w-full rounded-md border border-line-2 bg-card pr-3 pl-9 text-[0.9rem] field-ring" /></label>
        </div>
      </div>
      {!list.length ? <Empty title="Tidak ada bahan di sini" desc="Ubah saringan atau tambah bahan baru." /> : (
        <div className="card overflow-hidden @container">
          <div className="hidden grid-cols-[minmax(0,1.5fr)_minmax(0,2fr)_150px_auto] gap-4 border-b border-line bg-paper px-4 py-2.5 text-[0.75rem] font-semibold tracking-wide text-ink-3 uppercase @5xl:grid">
            <span>Bahan</span><span>Stok terhadap batas aman</span><span>Status</span><span className="text-right">Tindakan</span>
          </div>
          <ul className="divide-y divide-line">
            {list.map((i) => {
              const s = ingredientState(i);
              const pct = Math.min(100, i.safeMin ? (i.stock / (i.safeMin * 3)) * 100 : 100);
              const safePct = Math.min(100, 100 / 3);
              const res = reserved[i.id] || 0;
              const menus = usedBy(i.id);
              return (
                <li key={i.id} className="grid gap-3 px-4 py-3.5 @xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] @xl:items-center @5xl:grid-cols-[minmax(0,1.5fr)_minmax(0,2fr)_150px_auto] @5xl:gap-4">
                  <div className="min-w-0">
                    <button type="button" onClick={() => setHist(i)} className="text-left font-semibold hover:text-forest hover:underline" title="Lihat riwayat stok">{i.name}</button>
                    <p className="line-clamp-2 text-[0.8125rem] text-ink-3">{i.category} · dipakai {menus.length ? menus.slice(0, 2).map((m) => m.name).join(", ") + (menus.length > 2 ? ` +${menus.length - 2}` : "") : "belum di resep mana pun"}</p>
                  </div>
                  <div>
                    <div className="flex items-baseline justify-between text-[0.8125rem]">
                      <span className="num font-semibold text-ink">{qtyUnit(i.stock, i.unit)}</span>
                      <span className="text-ink-3">aman ≥ {qtyUnit(i.safeMin, i.unit)}{res > 0 && <> · dipesan {qtyUnit(res, i.unit)}</>}</span>
                    </div>
                    <div className="relative mt-1.5 h-2 rounded-full bg-line" role="meter" aria-valuemin={0} aria-valuemax={i.safeMin * 3} aria-valuenow={i.stock} aria-label={`Stok ${i.name}`}>
                      <div className={cx("h-full rounded-full transition-[width] duration-500", s === "ok" ? "bg-ok" : s === "low" ? "bg-warn" : "bg-bad")} style={{ width: `${Math.max(pct, i.stock > 0 ? 3 : 0)}%` }} />
                      <span className="absolute -top-0.5 h-3 w-0.5 bg-ink/60" style={{ left: `${safePct}%` }} title="Batas aman" />
                    </div>
                  </div>
                  <div><Badge tone={STATE_TONE[s]} dot>{ING_STATE_LABEL[s]}</Badge></div>
                  <div className="flex flex-wrap gap-1 @xl:justify-end">
                    {edit && <Button size="sm" variant="ghost" icon={<PackageMinus size={14} />} onClick={() => setAdj({ ing: i, mode: "waste" })}>Buang</Button>}
                    {edit && <Button size="sm" variant="ghost" icon={<ClipboardCheck size={14} />} onClick={() => setAdj({ ing: i, mode: "count" })}>Hitung ulang</Button>}
                    {canEdit(me.role, "menu") && <Button size="sm" variant="ghost" icon={<Pencil size={14} />} onClick={() => setDraft({ isNew: false, item: structuredClone(i) })}>Ubah</Button>}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {adj && <AdjustDialog ing={adj.ing} mode={adj.mode} onClose={() => setAdj(null)} />}
      {draft && <IngEditor {...draft} onClose={() => setDraft(null)} />}
      <Modal open={!!hist} onClose={() => setHist(null)} title={hist ? `Riwayat ${hist.name}` : ""} desc="Setiap perubahan stok tercatat: siapa, kapan, dan kenapa." side>
        {hist && <MoveList ingredientId={hist.id} unit={hist.unit} />}
      </Modal>
    </div>
  );
}
const order = (s: IngState) => ({ empty: 0, below: 1, low: 2, ok: 3 }[s]);

function SumTile({ label, value, tone, active, onClick, sub }: { label: string; value: number; tone: "good" | "warn" | "bad"; active: boolean; onClick: () => void; sub?: string }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={cx("card px-4 py-3 text-left transition-colors hover:border-ink-3", active && "border-forest ring-2 ring-forest/15")}>
      <span className="flex items-center gap-2 text-[0.8125rem] font-semibold text-ink-2"><span className={cx("size-2 rounded-full", tone === "good" ? "bg-ok" : tone === "warn" ? "bg-warn" : "bg-bad")} />{label}</span>
      <span className="mt-1 block font-display text-[1.75rem] leading-none num">{value}</span>
      {sub && <span className="mt-1 block text-[0.75rem] text-ink-3">{sub}</span>}
    </button>
  );
}

export function MoveList({ ingredientId, unit }: { ingredientId?: string; unit?: Unit }) {
  const ws = useWs((s) => s.ws)!;
  const ings = new Map(ws.ingredients.map((i) => [i.id, i]));
  const list = ws.moves.filter((m) => !ingredientId || m.ingredientId === ingredientId).slice(0, 80);
  if (!list.length) return <p className="py-8 text-center text-ink-3">Belum ada perubahan stok.</p>;
  return (
    <ul className="divide-y divide-line">
      {list.map((m) => {
        const g = ings.get(m.ingredientId);
        const u = unit || g?.unit || "g";
        return (
          <li key={m.id} className="flex items-start justify-between gap-3 py-2.5">
            <div className="min-w-0">
              <p className="text-[0.875rem] font-semibold">{!ingredientId && g ? `${g.name} · ` : ""}{MOVE_LABEL[m.type]}</p>
              <p className="text-[0.8125rem] text-ink-3">{m.note} · {staffName(ws, m.by)} · {ago(m.at)}</p>
            </div>
            <div className="shrink-0 text-right">
              <p className={cx("num text-[0.875rem] font-semibold", m.delta < 0 ? "text-bad" : "text-ok")}>{m.delta > 0 ? "+" : "−"}{qtyUnit(Math.abs(m.delta), u)}</p>
              <p className="num text-[0.75rem] text-ink-3">sisa {qtyUnit(m.balance, u)}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function AdjustDialog({ ing, mode, onClose }: { ing: Ingredient; mode: "waste" | "count"; onClose: () => void }) {
  const [qty, setQty] = useState(mode === "count" ? String(ing.stock) : "");
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const presets = mode === "waste" ? ["Basi / busuk", "Jatuh / tumpah", "Salah masak", "Kedaluwarsa"] : ["Stok opname mingguan", "Selisih hitung", "Bahan dipinjam"];
  const n = Number(qty.replace(",", "."));
  const submit = () => {
    if (!(n >= 0) || qty === "") return setErr("Isi jumlah dengan angka.");
    if (mode === "waste" && n <= 0) return setErr("Jumlah terbuang harus lebih dari 0.");
    if (mode === "waste" && n > ing.stock) return setErr(`Stok hanya ${qtyUnit(ing.stock, ing.unit)}.`);
    if (!note.trim()) return setErr("Tulis alasannya supaya pemilik tahu.");
    const r = act({ type: "stock/adjust", ingredientId: ing.id, mode, qty: n, note: note.trim() } as any);
    if (r.ok) { toast({ tone: "good", title: mode === "waste" ? "Bahan terbuang dicatat" : "Stok diperbarui", body: ing.name }); onClose(); }
  };
  return (
    <Modal open onClose={onClose} size="sm" title={mode === "waste" ? `Catat ${ing.name} terbuang` : `Hitung ulang ${ing.name}`}
      desc={mode === "waste" ? "Stok dikurangi dan nilainya dicatat sebagai kerugian bahan." : `Tulis jumlah yang benar-benar ada di rak. Tercatat sekarang: ${qtyUnit(ing.stock, ing.unit)}.`}
      footer={<><Button variant="ghost" onClick={onClose}>Batal</Button><Button variant={mode === "waste" ? "danger" : "primary"} onClick={submit}>Simpan</Button></>}>
      <div className="grid gap-4">
        <Field label={mode === "waste" ? "Jumlah terbuang" : "Jumlah sebenarnya"} required error={err && !note ? null : err}>
          <Input autoFocus inputMode="decimal" value={qty} suffix={ing.unit} onChange={(e) => { setQty(e.target.value); setErr(""); }} invalid={!!err} />
        </Field>
        <Field label="Alasan" required>
          <div className="flex flex-wrap gap-1.5">{presets.map((p) => <button key={p} type="button" onClick={() => { setNote(p); setErr(""); }} className={cx("rounded-full border px-3 py-1 text-[0.8125rem]", note === p ? "border-forest bg-forest-soft text-forest" : "border-line-2 hover:border-ink-3")}>{p}</button>)}</div>
          <Input value={note} onChange={(e) => { setNote(e.target.value); setErr(""); }} placeholder="Atau tulis sendiri" maxLength={80} />
        </Field>
        {mode === "count" && qty !== "" && n >= 0 && n !== ing.stock && <p className="rounded-md bg-paper px-3 py-2 text-[0.875rem]">Selisih <b className={cx("num", n < ing.stock ? "text-bad" : "text-ok")}>{n > ing.stock ? "+" : "−"}{qtyUnit(Math.abs(n - ing.stock), ing.unit)}</b></p>}
      </div>
    </Modal>
  );
}

function IngEditor({ item, isNew, onClose }: { item: Ingredient; isNew: boolean; onClose: () => void }) {
  const ws = useWs((s) => s.ws)!;
  const [g, setG] = useState(item);
  const [err, setErr] = useState<Record<string, string>>({});
  const [del, setDel] = useState(false);
  const used = ws.menu.filter((m) => m.recipe.some((r) => r.ingredientId === g.id));
  const set = (p: Partial<Ingredient>) => setG({ ...g, ...p });
  const save = () => {
    const e: Record<string, string> = {};
    if (!g.name.trim()) e.name = "Nama bahan wajib diisi.";
    else if (ws.ingredients.some((x) => x.id !== g.id && x.name.toLowerCase() === g.name.trim().toLowerCase())) e.name = "Sudah ada bahan dengan nama ini.";
    if (!(g.safeMin >= 0)) e.safeMin = "Batas aman tidak boleh negatif.";
    if (!(g.pack.size > 0)) e.pack = "Isi kemasan harus lebih dari 0.";
    if (!(g.pack.price > 0)) e.price = "Harga kemasan wajib diisi supaya modal menu bisa dihitung.";
    if (isNew && !(g.stock >= 0)) e.stock = "Stok awal tidak boleh negatif.";
    setErr(e);
    if (Object.keys(e).length) return;
    const it = { ...g, name: g.name.trim(), costPerUnit: g.pack.price / g.pack.size };
    if (act({ type: "ing/save", item: it, isNew } as any).ok) { toast({ tone: "good", title: isNew ? "Bahan ditambahkan" : "Bahan disimpan", body: it.name }); onClose(); }
  };
  return (
    <Modal open onClose={onClose} title={isNew ? "Bahan baru" : `Ubah ${item.name}`}
      footer={<div className="flex w-full items-center gap-2">
        {!isNew && (used.length ? <span className="text-[0.8125rem] text-ink-3">Dipakai {used.length} menu, tidak bisa dihapus.</span> : del ? <><Button size="sm" variant="danger" onClick={() => act({ type: "ing/delete", ingredientId: g.id } as any).ok && onClose()}>Ya, hapus</Button><Button size="sm" variant="ghost" onClick={() => setDel(false)}>Tidak</Button></> : <Button size="sm" variant="ghost" className="text-bad" icon={<Trash2 size={15} />} onClick={() => setDel(true)}>Hapus</Button>)}
        <span className="flex-1" /><Button variant="ghost" onClick={onClose}>Batal</Button><Button onClick={save}>Simpan</Button></div>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nama bahan" required error={err.name} className="sm:col-span-2"><Input value={g.name} onChange={(e) => set({ name: e.target.value })} maxLength={40} placeholder="Contoh: Daging sapi" invalid={!!err.name} /></Field>
        <ListSelect label="Kategori" list="ingCategories" value={g.category} options={ingCatsOf(ws)} onChange={(v) => set({ category: v })} max={24} addLabel="Kategori baru…"
          hint="Kategori di luar bawaan tampil di rak “Lainnya” di supermarket 3D." />
        <ListSelect label="Satuan" list="units" value={g.unit} options={unitsOf(ws)} onChange={(v) => set({ unit: v })} max={12} addLabel="Satuan baru…"
          hint={!isNew && g.unit !== item.unit ? `Angka stok, batas aman, & resep tidak dikonversi otomatis dari “${item.unit}”. Periksa kembali.` : "Satuan terkecil yang dipakai di resep."} />
        {isNew && <Field label="Stok awal" error={err.stock}><Input type="number" min={0} value={g.stock} suffix={g.unit} onChange={(e) => set({ stock: Number(e.target.value) })} /></Field>}
        <Field label="Batas aman" required error={err.safeMin} hint="Di bawah angka ini, pemilik dan koki diberi peringatan."><Input type="number" min={0} value={g.safeMin} suffix={g.unit} onChange={(e) => set({ safeMin: Number(e.target.value) })} invalid={!!err.safeMin} /></Field>
        <fieldset className="grid gap-3 rounded-lg border border-line bg-paper p-4 sm:col-span-2 sm:grid-cols-3">
          <legend className="px-1 text-[0.8125rem] font-semibold text-ink-2">Kemasan di supermarket</legend>
          <Field label="Nama kemasan"><Input value={g.pack.label} onChange={(e) => set({ pack: { ...g.pack, label: e.target.value } })} placeholder="1 kg" maxLength={20} /></Field>
          <Field label="Isi" error={err.pack}><Input type="number" min={0} value={g.pack.size} suffix={g.unit} onChange={(e) => set({ pack: { ...g.pack, size: Number(e.target.value) } })} invalid={!!err.pack} /></Field>
          <Field label="Harga" error={err.price}><Input inputMode="numeric" prefix="Rp" value={g.pack.price ? g.pack.price.toLocaleString("id-ID") : ""} onChange={(e) => set({ pack: { ...g.pack, price: Number(e.target.value.replace(/\D/g, "")) } })} invalid={!!err.price} /></Field>
          {g.pack.size > 0 && g.pack.price > 0 && <p className="text-[0.8125rem] text-ink-3 sm:col-span-3">= {money(g.pack.price / g.pack.size)} per {g.unit}. Dipakai untuk menghitung modal tiap menu.</p>}
        </fieldset>
      </div>
    </Modal>
  );
}

/** Pilihan dari daftar bersama (satuan / kategori) + opsi menambah item baru yang berlaku di semua bahan. */
function ListSelect({ label, list, value, options, onChange, max, addLabel, hint }: { label: string; list: "units" | "ingCategories"; value: string; options: string[]; onChange: (v: string) => void; max: number; addLabel: string; hint?: string }) {
  const [adding, setAdding] = useState(false);
  const [v, setV] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const save = () => {
    const t = v.trim();
    if (!t) return setErr("Isi namanya dulu.");
    if (options.some((o) => o.toLowerCase() === t.toLowerCase())) { onChange(options.find((o) => o.toLowerCase() === t.toLowerCase())!); setAdding(false); setV(""); return; }
    const r = act({ type: "list/add", list, value: t } as any);
    if (r.ok) { onChange(t); setAdding(false); setV(""); toast({ tone: "good", title: `${label} “${t}” ditambahkan`, body: "Bisa dipakai di semua bahan." }); }
  };
  return (
    <Field label={label} hint={adding ? `Maksimal ${max} karakter. Berlaku untuk semua bahan.` : hint} error={err}>
      {adding ? (
        <div className="flex gap-2">
          <Input autoFocus value={v} maxLength={max} onChange={(e) => { setV(e.target.value); setErr(null); }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); save(); } if (e.key === "Escape") { e.stopPropagation(); setAdding(false); } }} placeholder={list === "units" ? "Contoh: toples" : "Contoh: Kue & roti"} invalid={!!err} />
          <Button onClick={save}>Tambah</Button><Button variant="ghost" onClick={() => setAdding(false)}>Batal</Button>
        </div>
      ) : (
        <Select value={value} onChange={(e) => { if (e.target.value === "__add") { setAdding(true); return; } onChange(e.target.value); }}>
          {!options.includes(value) && value && <option value={value}>{value}</option>}
          {options.map((o) => <option key={o} value={o}>{o}</option>)}
          <option value="__add">＋ {addLabel}</option>
        </Select>
      )}
    </Field>
  );
}

export function LowStockBanner() {
  const ws = useWs((s) => s.ws)!;
  const bad = ws.ingredients.filter((i) => ingredientState(i) !== "ok");
  if (!bad.length) return null;
  return (
    <Card className="border-warn/40 bg-warn-soft">
      <CardHead icon={<AlertTriangle size={18} className="text-warn" />} title={`${bad.length} bahan perlu dibeli`} desc={bad.slice(0, 4).map((i) => `${i.name} (${qtyUnit(i.stock, i.unit)})`).join(", ") + (bad.length > 4 ? "…" : "")} right={<LinkButton size="sm" to="/app/persediaan?tab=belanja" variant="brass">Belanja</LinkButton>} />
    </Card>
  );
}
export { num };
