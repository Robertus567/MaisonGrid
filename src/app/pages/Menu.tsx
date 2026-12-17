import { useMemo, useState } from "react";
import { Plus, Search, Pencil, Flame, Sparkles, Trash2, EyeOff, Eye, Info } from "lucide-react";
import { useWs, act, useMe } from "../../store/ws";
import type { MenuItem, MenuCategory, RecipeLine } from "../../domain/types";
import { availabilityAll, recipeCost } from "../../domain/logic";
import { canEdit } from "../../domain/roles";
import { Badge, Button, Empty, Field, Input, Modal, PageHead, Segmented, Select, Textarea, Switch } from "../../ui/kit";
import { cx, money, qtyUnit, uid } from "../../lib/format";
import { FoodArt, ART_OPTIONS } from "../../ui/FoodArt";
import { CATS, availText } from "../parts/order";
import { askAi, AI_SOURCE_LABEL } from "../../lib/ai";
import { toast } from "../../store/toast";

const blank = (): MenuItem => ({ id: uid("m"), name: "", category: "Makanan utama", price: 0, desc: "", art: "rice-plate", recipe: [], active: true, prepMin: 10, spicy: 0 });

export default function Menu() {
  const ws = useWs((s) => s.ws)!;
  const me = useMe()!;
  const edit = canEdit(me.role, "menu");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<MenuCategory | "all">("all");
  const [filter, setFilter] = useState<"all" | "out" | "hidden">("all");
  const [draft, setDraft] = useState<MenuItem | null>(null);
  const [view, setView] = useState<MenuItem | null>(null);
  const avail = useMemo(() => availabilityAll(ws), [ws]);
  const ings = useMemo(() => new Map(ws.ingredients.map((i) => [i.id, i])), [ws.ingredients]);
  const outCount = ws.menu.filter((m) => m.active && (avail[m.id]?.portions ?? 0) <= 0).length;
  const list = ws.menu.filter((m) => (cat === "all" || m.category === cat) && (!q || m.name.toLowerCase().includes(q.toLowerCase())) &&
    (filter === "all" ? true : filter === "out" ? m.active && (avail[m.id]?.portions ?? 0) <= 0 : !m.active));

  return (
    <div>
      <PageHead eyebrow="Usaha" title="Menu & resep" desc="Setiap menu punya takaran bahan per porsi. Dari sini MaisonGrid tahu kapan menu habis dan berapa modalnya."
        actions={edit && <Button icon={<Plus size={17} />} onClick={() => setDraft(blank())}>Menu baru</Button>} />
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          <Segmented label="Saring" value={filter} onChange={setFilter} options={[{ value: "all", label: "Semua", count: ws.menu.length }, { value: "out", label: "Habis", count: outCount }, { value: "hidden", label: "Disembunyikan", count: ws.menu.filter((m) => !m.active).length }]} />
          <Select value={cat} onChange={(e) => setCat(e.target.value as any)} aria-label="Kategori" className="h-[46px] w-auto min-w-[170px]">
            <option value="all">Semua kategori</option>{CATS.map((c) => <option key={c}>{c}</option>)}
          </Select>
        </div>
        <label className="relative block lg:w-72"><span className="sr-only">Cari menu</span><Search size={17} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-3" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari menu…" className="h-10 w-full rounded-md border border-line-2 bg-card pr-3 pl-9 text-[0.9rem] focus:border-forest focus:ring-2 focus:ring-forest/15" /></label>
      </div>
      {list.length ? (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((m) => {
            const a = avail[m.id];
            const out = (a?.portions ?? 0) <= 0;
            const cost = recipeCost(m, ings);
            const margin = m.price ? Math.round(((m.price - cost) / m.price) * 100) : 0;
            return (
              <li key={m.id} className={cx("card flex flex-col p-4", !m.active && "opacity-60")}>
                <div className="flex items-start gap-3">
                  <FoodArt art={m.art} photo={m.photo} size={60} className={out ? "grayscale" : ""} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[0.75rem] font-semibold text-ink-3">{m.category}</p>
                    <p className="font-semibold leading-snug">{m.name}</p>
                    <p className="mt-0.5 flex items-center gap-2"><span className="font-semibold text-forest num">{money(m.price)}</span>{m.spicy > 0 && <span className="inline-flex text-chili" aria-label={`Pedas ${m.spicy}`}>{Array.from({ length: m.spicy }).map((_, i) => <Flame key={i} size={12} />)}</span>}</p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {!m.active ? <Badge>Disembunyikan</Badge> : out ? <Badge tone="bad">Habis</Badge> : a?.portions <= 5 ? <Badge tone="warn">Sisa {a.portions} porsi</Badge> : <Badge tone="good">Tersedia{a?.noRecipe ? "" : ` · ${a.portions >= 99 ? "99+" : a.portions} porsi`}</Badge>}
                  {edit && <Badge tone={margin < 40 ? "warn" : "neutral"}>Modal {money(cost)} · margin {margin}%</Badge>}
                </div>
                {out && m.active && a?.limiting && <p className="mt-2 text-[0.8125rem] text-bad">{availText(a)}: sisa {qtyUnit(a.limiting.free, a.limiting.ingredient.unit)}, butuh {qtyUnit(a.limiting.need, a.limiting.ingredient.unit)} per porsi.</p>}
                <div className="mt-auto flex gap-2 pt-4">
                  <Button size="sm" variant="secondary" onClick={() => setView(m)}>Lihat resep</Button>
                  {edit && <Button size="sm" variant="ghost" icon={<Pencil size={14} />} onClick={() => setDraft(structuredClone(m))}>Ubah</Button>}
                  {edit && <Button size="sm" variant="ghost" icon={m.active ? <EyeOff size={14} /> : <Eye size={14} />} onClick={() => act({ type: "menu/toggle", menuId: m.id, active: !m.active } as any)}>{m.active ? "Sembunyikan" : "Tampilkan"}</Button>}
                </div>
              </li>
            );
          })}
        </ul>
      ) : <Empty title="Tidak ada menu di sini" desc={filter === "out" ? "Semua menu sedang bisa dipesan." : "Ubah saringan atau tambah menu baru."} />}

      <Modal open={!!view} onClose={() => setView(null)} title={view?.name || ""} desc={view ? `${view.category} · ${money(view.price)} · target masak ${view.prepMin} menit` : ""} size="sm">
        {view && (
          <div className="grid gap-3">
            <p className="text-ink-2">{view.desc}</p>
            <h3 className="font-sans text-[0.875rem] font-semibold tracking-normal">Takaran per porsi</h3>
            <ul className="divide-y divide-line rounded-md border border-line">
              {view.recipe.map((r) => { const g = ings.get(r.ingredientId); return <li key={r.ingredientId} className="flex justify-between px-3 py-2 text-[0.9rem]"><span>{g?.name || "Bahan terhapus"}</span><span className="num text-ink-2">{g ? qtyUnit(r.qty, g.unit) : r.qty}</span></li>; })}
              {!view.recipe.length && <li className="px-3 py-3 text-[0.875rem] text-ink-3">Belum ada resep. Stok tidak akan terpotong untuk menu ini.</li>}
            </ul>
          </div>
        )}
      </Modal>
      {draft && <MenuEditor draft={draft} onClose={() => setDraft(null)} />}
    </div>
  );
}

function MenuEditor({ draft, onClose }: { draft: MenuItem; onClose: () => void }) {
  const ws = useWs((s) => s.ws)!;
  const [m, setM] = useState<MenuItem>(draft);
  const [err, setErr] = useState<Record<string, string>>({});
  const [ai, setAi] = useState<{ busy: boolean; note?: string }>({ busy: false });
  const [confirmDel, setConfirmDel] = useState(false);
  const isNew = !ws.menu.some((x) => x.id === m.id);
  const ings = new Map(ws.ingredients.map((i) => [i.id, i]));
  const cost = recipeCost(m, ings);
  const margin = m.price ? Math.round(((m.price - cost) / m.price) * 100) : 0;
  const set = (p: Partial<MenuItem>) => setM({ ...m, ...p });
  const setLine = (i: number, p: Partial<RecipeLine>) => set({ recipe: m.recipe.map((r, j) => (j === i ? { ...r, ...p } : r)) });

  const save = () => {
    const e: Record<string, string> = {};
    if (!m.name.trim()) e.name = "Nama menu wajib diisi.";
    if (!(m.price >= 500)) e.price = "Harga minimal Rp 500.";
    if (m.recipe.some((r) => !r.ingredientId)) e.recipe = "Pilih bahan untuk setiap baris resep, atau hapus barisnya.";
    else if (m.recipe.some((r) => !(r.qty > 0))) e.recipe = "Takaran setiap bahan harus lebih dari 0.";
    else if (new Set(m.recipe.map((r) => r.ingredientId)).size !== m.recipe.length) e.recipe = "Ada bahan yang dimasukkan dua kali.";
    setErr(e);
    if (Object.keys(e).length) return;
    const r = act({ type: "menu/save", item: m } as any);
    if (r.ok) { toast({ tone: "good", title: isNew ? "Menu ditambahkan" : "Menu disimpan", body: m.name }); onClose(); }
    else setErr({ name: r.error });
  };
  const writeAi = async () => {
    if (!m.name.trim()) { setErr({ name: "Isi nama menu dulu supaya AI tahu apa yang ditulis." }); return; }
    setAi({ busy: true });
    const res = await askAi<{ desc: string }>("menu-desc", { name: m.name, category: m.category, ingredients: m.recipe.map((r) => ings.get(r.ingredientId)?.name || "").filter(Boolean), spicy: m.spicy });
    set({ desc: res.data.desc });
    setAi({ busy: false, note: res.message || AI_SOURCE_LABEL[res.source] });
  };

  return (
    <Modal open onClose={onClose} title={isNew ? "Menu baru" : `Ubah ${draft.name}`} size="lg"
      footer={<div className="flex w-full items-center gap-2">
        {!isNew && (confirmDel ? <><span className="text-[0.8125rem] text-bad">Hapus permanen?</span><Button size="sm" variant="danger" onClick={() => { if (act({ type: "menu/delete", menuId: m.id } as any).ok) onClose(); }}>Ya, hapus</Button><Button size="sm" variant="ghost" onClick={() => setConfirmDel(false)}>Tidak</Button></>
          : <Button size="sm" variant="ghost" className="text-bad" icon={<Trash2 size={15} />} onClick={() => setConfirmDel(true)}>Hapus</Button>)}
        <span className="flex-1" /><Button variant="ghost" onClick={onClose}>Batal</Button><Button onClick={save}>Simpan menu</Button></div>}>
      <div className="grid gap-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama menu" required error={err.name}><Input value={m.name} onChange={(e) => { set({ name: e.target.value }); setErr({ ...err, name: "" }); }} maxLength={50} placeholder="Contoh: Nasi Ayam Penyet" invalid={!!err.name} /></Field>
          <Field label="Harga jual" required error={err.price}><Input inputMode="numeric" prefix="Rp" value={m.price ? m.price.toLocaleString("id-ID") : ""} onChange={(e) => { set({ price: Number(e.target.value.replace(/\D/g, "")) }); setErr({ ...err, price: "" }); }} placeholder="25.000" invalid={!!err.price} /></Field>
          <Field label="Kategori"><Select value={m.category} onChange={(e) => set({ category: e.target.value as any })}>{CATS.map((c) => <option key={c}>{c}</option>)}</Select></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Target masak"><Input type="number" min={1} max={120} suffix="menit" value={m.prepMin} onChange={(e) => set({ prepMin: Math.max(1, Number(e.target.value) || 1) })} /></Field>
            <Field label="Tingkat pedas"><Select value={m.spicy} onChange={(e) => set({ spicy: Number(e.target.value) as any })}><option value={0}>Tidak pedas</option><option value={1}>Sedikit</option><option value={2}>Sedang</option><option value={3}>Pedas</option></Select></Field>
          </div>
        </div>
        <Field label="Deskripsi" hint={ai.note ? <span className="inline-flex items-center gap-1"><Sparkles size={12} />{ai.note}</span> : "Tampil di layar tamu dan website. Satu kalimat cukup."}>
          <Textarea value={m.desc} onChange={(e) => set({ desc: e.target.value })} maxLength={220} placeholder="Apa yang membuat menu ini istimewa?" />
          <div><Button size="sm" variant="secondary" icon={<Sparkles size={14} />} loading={ai.busy} onClick={writeAi}>Tulis dengan AI</Button></div>
        </Field>
        <Field label="Gambar di menu">
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Pilih ilustrasi">
            {ART_OPTIONS.map((o) => (
              <button key={o.key} type="button" role="radio" aria-checked={m.art === o.key} onClick={() => set({ art: o.key, photo: undefined })} title={o.label} className={cx("rounded-md border p-1 transition-colors", m.art === o.key && !m.photo ? "border-forest bg-forest-soft" : "border-line hover:border-ink-3")}>
                <FoodArt art={o.key} size={40} /><span className="sr-only">{o.label}</span>
              </button>
            ))}
            <label className="grid h-[50px] cursor-pointer place-items-center rounded-md border border-dashed border-line-2 px-3 text-[0.8125rem] font-semibold text-ink-2 hover:border-ink-3">
              {m.photo ? "Ganti foto" : "Unggah foto"}
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => {
                const f = e.target.files?.[0]; if (!f) return;
                if (f.size > 4_000_000) { toast({ tone: "bad", title: "Foto terlalu besar", body: "Maksimal 4 MB." }); return; }
                const img = new Image(); const url = URL.createObjectURL(f);
                img.onload = () => { const c = document.createElement("canvas"); const s = 240; c.width = s; c.height = s; const ctx = c.getContext("2d")!; const k = Math.max(s / img.width, s / img.height); ctx.drawImage(img, (s - img.width * k) / 2, (s - img.height * k) / 2, img.width * k, img.height * k); set({ photo: c.toDataURL("image/jpeg", 0.8) }); URL.revokeObjectURL(url); };
                img.src = url;
              }} />
            </label>
          </div>
        </Field>
        <section className="rounded-lg border border-line bg-paper p-4">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-sans text-[0.9375rem] font-semibold tracking-normal">Resep per porsi</h3>
            <p className="text-[0.8125rem] text-ink-2">Modal <b className="num">{money(cost)}</b> · margin <b className={cx("num", margin < 40 && "text-warn")}>{margin}%</b></p>
          </div>
          <p className="mb-3 flex items-start gap-1.5 text-[0.8125rem] text-ink-3"><Info size={14} className="mt-0.5 shrink-0" />Saat koki menekan “Masak”, takaran ini dikalikan jumlah porsi lalu dipotong dari stok.</p>
          <div className="grid gap-2">
            {m.recipe.map((r, i) => {
              const g = ings.get(r.ingredientId);
              return (
                <div key={i} className="grid grid-cols-[1fr_120px_40px] items-center gap-2">
                  <Select aria-label={`Bahan ${i + 1}`} value={r.ingredientId} onChange={(e) => setLine(i, { ingredientId: e.target.value })}>
                    <option value="">Pilih bahan</option>
                    {ws.ingredients.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                  </Select>
                  <Input aria-label={`Takaran ${g?.name || ""}`} type="number" min={0} step="any" value={r.qty || ""} suffix={g?.unit || ""} onChange={(e) => setLine(i, { qty: Number(e.target.value) })} />
                  <button type="button" aria-label="Hapus baris" onClick={() => set({ recipe: m.recipe.filter((_, j) => j !== i) })} className="grid size-10 place-items-center rounded-md text-ink-3 hover:bg-bad-soft hover:text-bad"><Trash2 size={16} /></button>
                </div>
              );
            })}
            {err.recipe && <p role="alert" className="text-[0.8125rem] font-medium text-bad">{err.recipe}</p>}
            <div><Button size="sm" variant="secondary" icon={<Plus size={14} />} onClick={() => set({ recipe: [...m.recipe, { ingredientId: "", qty: 0 }] })}>Tambah bahan</Button></div>
          </div>
        </section>
        <Switch checked={m.active} onChange={(v) => set({ active: v })} label="Dijual" desc="Matikan untuk menyembunyikan menu dari tamu tanpa menghapusnya." />
      </div>
    </Modal>
  );
}
