import { useEffect, useRef, useState } from "react";
import { printPart } from "../parts/Receipt";
import { useNavigate } from "react-router-dom";
import { Plus, Trash2, Copy, QrCode, LogOut, Building2, Check, ChevronDown } from "lucide-react";
import { useWs, act, useMe } from "../../store/ws";
import type { Settings as S, Floor, Table } from "../../domain/types";
import { canEdit } from "../../domain/roles";
import { openBillOfTable } from "../../domain/logic";
import { Badge, Button, Card, CardHead, Field, Input, Modal, PageHead, Stepper, Switch, Textarea } from "../../ui/kit";
import { cx, slugify, uid } from "../../lib/format";
import { toast } from "../../store/toast";
import { guestUrl, origin, siteUrl, staffUrl } from "../../lib/links";
import { QR } from "../../ui/QR";

export default function Settings() {
  const me = useMe()!;
  const edit = canEdit(me.role, "pengaturan");
  const sections = [["profil", "Profil usaha"], ["jam", "Jam buka"], ["layanan", "Pesanan & pajak"], ["lantai", "Lantai & meja"], ["perangkat", "Perangkat & tautan"]];
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState("profil");
  const lock = useRef(0);
  // penanda bagian aktif mengikuti posisi gulir, baik di halaman biasa maupun di panel di atas 3D
  useEffect(() => {
    const el = root.current; if (!el) return;
    const scroller: HTMLElement | Window = el.closest<HTMLElement>(".panel-scroll") || window;
    const onScroll = () => {
      if (Date.now() < lock.current) return;
      const top = scroller instanceof Window ? 0 : scroller.getBoundingClientRect().top;
      const line = top + (scroller instanceof Window ? 160 : 120);
      let cur = sections[0][0];
      for (const [id] of sections) { const r = document.getElementById(id)?.getBoundingClientRect(); if (r && r.top <= line) cur = id; }
      const atEnd = scroller instanceof Window ? innerHeight + scrollY >= document.documentElement.scrollHeight - 4 : scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4;
      setActive(atEnd ? sections[sections.length - 1][0] : cur);
    };
    onScroll(); scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => scroller.removeEventListener("scroll", onScroll);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const go = (id: string) => {
    setActive(id); lock.current = Date.now() + 700;
    document.getElementById(id)?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  };
  return (
    <div>
      <PageHead eyebrow="Lainnya" title="Pengaturan" desc={edit ? "Perubahan berlaku untuk semua perangkat dalam beberapa detik." : "Kamu bisa melihat pengaturan, tetapi hanya pemilik yang bisa mengubahnya."} />
      <div ref={root} className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[210px_minmax(0,1fr)] lg:gap-8">
        <SectionNav sections={sections} active={active} go={go} />
        <div className="grid max-w-3xl gap-6">
          <Profile edit={edit} />
          <Hours edit={edit} />
          <Service edit={edit} />
          <Floors edit={edit} />
          <Devices />
        </div>
      </div>
    </div>
  );
}

function useSettingsForm() {
  const ws = useWs((s) => s.ws)!;
  const [s, setS] = useState<S>(structuredClone(ws.settings));
  const dirty = JSON.stringify(s) !== JSON.stringify(ws.settings);
  const save = (msg: string) => { const r = act({ type: "settings/save", settings: s } as any); if (r.ok) toast({ tone: "good", title: msg }); return r.ok; };
  return { s, setS, dirty, save, reset: () => setS(structuredClone(ws.settings)) };
}
function SaveBar({ dirty, onSave, onReset, edit }: { dirty: boolean; onSave: () => void; onReset: () => void; edit: boolean }) {
  if (!edit) return null;
  return <div className="mt-5 flex items-center justify-end gap-2 border-t border-line pt-4">{dirty && <span className="mr-auto text-[0.8125rem] text-warn">Ada perubahan yang belum disimpan.</span>}<Button variant="ghost" disabled={!dirty} onClick={onReset}>Batalkan</Button><Button disabled={!dirty} onClick={onSave}>Simpan</Button></div>;
}

function Profile({ edit }: { edit: boolean }) {
  const f = useSettingsForm();
  const [err, setErr] = useState<Record<string, string>>({});
  const set = (p: Partial<S>) => f.setS({ ...f.s, ...p });
  const save = () => {
    const e: Record<string, string> = {};
    if (f.s.name.trim().length < 3) e.name = "Nama rumah makan minimal 3 huruf.";
    if (f.s.whatsapp && !/^(\+?62|0)8\d{7,12}$/.test(f.s.whatsapp.replace(/[\s-]/g, ""))) e.whatsapp = "Nomor WhatsApp tidak valid. Contoh: 081234567890.";
    if (f.s.phone && !/^[\d\s+()-]{6,20}$/.test(f.s.phone)) e.phone = "Nomor telepon hanya boleh berisi angka.";
    setErr(e);
    if (!Object.keys(e).length) f.save("Profil usaha disimpan");
  };
  return (
    <Card as="section"><span id="profil" className="set-anchor block" />
      <CardHead title="Profil usaha" desc="Tampil di struk, layar tamu, dan website." />
      <fieldset disabled={!edit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Nama rumah makan" required error={err.name}><Input value={f.s.name} onChange={(e) => set({ name: e.target.value, slug: slugify(e.target.value) })} maxLength={40} invalid={!!err.name} /></Field>
        <Field label="Huruf logo" hint="Satu atau dua huruf untuk ikon di struk."><Input value={f.s.logoText} onChange={(e) => set({ logoText: e.target.value.slice(0, 2).toUpperCase() })} /></Field>
        <Field label="Kalimat singkat" className="sm:col-span-2"><Textarea rows={2} value={f.s.tagline} onChange={(e) => set({ tagline: e.target.value.replace(/\n/g, " ") })} maxLength={90} className="min-h-0 resize-none" /></Field>
        <Field label="Alamat" className="sm:col-span-2"><Textarea rows={2} value={f.s.address} onChange={(e) => set({ address: e.target.value })} maxLength={120} /></Field>
        <Field label="Kota"><Input value={f.s.city} onChange={(e) => set({ city: e.target.value })} maxLength={40} /></Field>
        <Field label="Telepon" error={err.phone}><Input inputMode="tel" value={f.s.phone} onChange={(e) => set({ phone: e.target.value })} invalid={!!err.phone} /></Field>
        <Field label="WhatsApp" error={err.whatsapp} hint="Dipakai tombol “Chat WhatsApp” di website."><Input inputMode="tel" value={f.s.whatsapp} onChange={(e) => set({ whatsapp: e.target.value })} invalid={!!err.whatsapp} /></Field>
      </fieldset>
      <SaveBar edit={edit} dirty={f.dirty} onSave={save} onReset={() => { f.reset(); setErr({}); }} />
    </Card>
  );
}

function Hours({ edit }: { edit: boolean }) {
  const f = useSettingsForm();
  const [err, setErr] = useState("");
  const setH = (i: number, p: Partial<S["hours"][number]>) => f.setS({ ...f.s, hours: f.s.hours.map((h, j) => (j === i ? { ...h, ...p } : h)) });
  const save = () => {
    const bad = f.s.hours.find((h) => !h.closed && h.close <= h.open);
    if (bad) return setErr(`Jam tutup hari ${bad.day} harus setelah jam buka.`);
    setErr(""); f.save("Jam buka disimpan");
  };
  return (
    <Card as="section"><span id="jam" className="set-anchor block" />
      <CardHead title="Jam buka" desc="Tampil di website dan layar tamu." />
      <fieldset disabled={!edit}>
        <ul className="divide-y divide-line">
          {f.s.hours.map((h, i) => (
            <li key={h.day} className="flex flex-wrap items-center gap-3 py-2.5">
              <span className="w-20 font-semibold">{h.day}</span>
              <label className="flex items-center gap-2 text-[0.875rem]"><input type="checkbox" checked={!h.closed} onChange={(e) => setH(i, { closed: !e.target.checked })} className="size-4 accent-forest" />Buka</label>
              {!h.closed ? (
                <span className="flex items-center gap-2"><Input aria-label={`Buka ${h.day}`} type="time" value={h.open} onChange={(e) => setH(i, { open: e.target.value })} className="w-[120px]" /><span className="text-ink-3">sampai</span><Input aria-label={`Tutup ${h.day}`} type="time" value={h.close} onChange={(e) => setH(i, { close: e.target.value })} className="w-[120px]" /></span>
              ) : <span className="text-ink-3">Tutup</span>}
            </li>
          ))}
        </ul>
      </fieldset>
      {err && <p role="alert" className="mt-2 text-[0.875rem] text-bad">{err}</p>}
      <SaveBar edit={edit} dirty={f.dirty} onSave={save} onReset={() => { f.reset(); setErr(""); }} />
    </Card>
  );
}

function Service({ edit }: { edit: boolean }) {
  const f = useSettingsForm();
  const set = (p: Partial<S>) => f.setS({ ...f.s, ...p });
  return (
    <Card as="section"><span id="layanan" className="set-anchor block" />
      <CardHead title="Pesanan & pajak" />
      <fieldset disabled={!edit} className="grid gap-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Pajak restoran (PB1)"><Stepper label="Pajak" value={f.s.taxPct} min={0} max={25} onChange={(v) => set({ taxPct: v })} /><span className="text-[0.8125rem] text-ink-3">{f.s.taxPct}%</span></Field>
          <Field label="Biaya layanan"><Stepper label="Biaya layanan" value={f.s.servicePct} min={0} max={15} onChange={(v) => set({ servicePct: v })} /><span className="text-[0.8125rem] text-ink-3">{f.s.servicePct}%</span></Field>
          <Field label="Dianggap terlambat"><Stepper label="Menit terlambat" value={f.s.lateAfterMin} min={1} max={30} onChange={(v) => set({ lateAfterMin: v })} /><span className="text-[0.8125rem] text-ink-3">{f.s.lateAfterMin} menit lewat target masak</span></Field>
        </div>
        <Switch checked={f.s.guestOrderNeedsConfirm} onChange={(v) => set({ guestOrderNeedsConfirm: v })} label="Pesanan dari HP tamu dicek pelayan dulu" desc="Bila aktif, pesanan tamu menunggu persetujuan pelayan/kasir sebelum masuk dapur. Cocok bila sering ada pesanan iseng." />
      </fieldset>
      <SaveBar edit={edit} dirty={f.dirty} onSave={() => f.save("Pengaturan pesanan disimpan")} onReset={f.reset} />
    </Card>
  );
}

function Floors({ edit }: { edit: boolean }) {
  const ws = useWs((s) => s.ws)!;
  const [adding, setAdding] = useState(false);
  const [tables, setTables] = useState(6);
  const [seats, setSeats] = useState(4);
  const [table, setTable] = useState<Table | null>(null);
  const [removeFloor, setRemoveFloor] = useState<Floor | null>(null);
  const floors = ws.floors.slice().sort((a, b) => a.level - b.level);
  const top = floors[floors.length - 1];
  return (
    <Card as="section"><span id="lantai" className="set-anchor block" />
      <CardHead icon={<Building2 size={18} />} title="Lantai & meja" desc={`${floors.length} lantai, ${ws.tables.length} meja, ${ws.tables.reduce((t, x) => t + x.seats, 0)} kursi. Gedung 3D ikut bertambah tinggi (tampil sampai 5 lantai).`}
        right={edit && <Button size="sm" icon={<Plus size={15} />} onClick={() => setAdding(true)}>Tambah lantai</Button>} />
      <div className="grid gap-4">
        {floors.map((f) => {
          const ts = ws.tables.filter((t) => t.floorId === f.id);
          return (
            <div key={f.id} className="rounded-lg border border-line">
              <div className="flex flex-wrap items-center gap-2 border-b border-line bg-paper px-4 py-2.5">
                <p className="font-semibold">{f.name}</p>
                <FloorLabel floor={f} edit={edit} />
                <span className="ml-auto text-[0.8125rem] text-ink-3">{ts.length} meja</span>
                {edit && <Button size="sm" variant="ghost" icon={<Plus size={14} />} onClick={() => act({ type: "table/add", floorId: f.id, seats: 4, count: 1 } as any)}>Meja</Button>}
                {edit && f.id === top.id && floors.length > 1 && <Button size="sm" variant="ghost" className="text-bad" icon={<Trash2 size={14} />} onClick={() => setRemoveFloor(f)}>Hapus lantai</Button>}
              </div>
              <div className="flex flex-wrap gap-2 p-3">
                {ts.map((t) => (
                  <button key={t.id} type="button" disabled={!edit} onClick={() => setTable(t)} className="grid min-w-16 rounded-md border border-line px-3 py-2 text-left hover:border-forest disabled:hover:border-line">
                    <span className="font-semibold num">{t.code}</span><span className="text-[0.75rem] text-ink-3">{t.seats} kursi</span>
                  </button>
                ))}
                {!ts.length && <p className="px-1 py-2 text-[0.875rem] text-ink-3">Belum ada meja di lantai ini.</p>}
              </div>
            </div>
          );
        })}
      </div>
      <Modal open={adding} onClose={() => setAdding(false)} size="sm" title={`Tambah Lantai ${floors.length + 1}`} desc="Lantai baru otomatis punya lift, toilet pria & wanita, dan wastafel di denah 3D."
        footer={<><Button variant="ghost" onClick={() => setAdding(false)}>Batal</Button><Button onClick={() => { if (act({ type: "floor/add", floorId: uid("f"), tables, seats } as any).ok) { toast({ tone: "good", title: `Lantai ${floors.length + 1} ditambahkan`, body: `${tables} meja siap dipakai.` }); setAdding(false); } }}>Tambah lantai</Button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Jumlah meja"><Stepper label="Jumlah meja" value={tables} min={0} max={40} onChange={setTables} /></Field>
          <Field label="Kursi per meja"><Stepper label="Kursi per meja" value={seats} min={1} max={12} onChange={setSeats} /></Field>
        </div>
      </Modal>
      <Modal open={!!removeFloor} onClose={() => setRemoveFloor(null)} size="sm" title={`Hapus ${removeFloor?.name}?`} desc="Semua meja di lantai ini ikut terhapus. Riwayat tagihan tetap tersimpan."
        footer={<><Button variant="ghost" onClick={() => setRemoveFloor(null)}>Batal</Button><Button variant="danger" onClick={() => { if (act({ type: "floor/remove", floorId: removeFloor!.id } as any).ok) setRemoveFloor(null); }}>Hapus lantai</Button></>}><span /></Modal>
      {table && <TableDialog t={table} onClose={() => setTable(null)} />}
    </Card>
  );
}
function FloorLabel({ floor, edit }: { floor: Floor; edit: boolean }) {
  const [v, setV] = useState(floor.label || "");
  if (!edit) return floor.label ? <Badge>{floor.label}</Badge> : null;
  return <input aria-label={`Sebutan ${floor.name}`} value={v} placeholder="Sebutan, misal: Lesehan" maxLength={24} onChange={(e) => setV(e.target.value)} onBlur={() => v !== (floor.label || "") && act({ type: "floor/update", floorId: floor.id, label: v.trim() } as any)} className="h-8 w-48 rounded-md border border-transparent bg-transparent px-2 text-[0.875rem] hover:border-line-2 focus:border-forest focus:bg-card" />;
}
function TableDialog({ t, onClose }: { t: Table; onClose: () => void }) {
  const ws = useWs((s) => s.ws)!;
  const [code, setCode] = useState(t.code);
  const [seats, setSeats] = useState(t.seats);
  const [err, setErr] = useState("");
  const busy = !!openBillOfTable(ws, t.id);
  const save = () => { const r = act({ type: "table/update", tableId: t.id, code: code.trim().toUpperCase(), seats } as any, { silent: true }); if (r.ok) onClose(); else setErr(r.error || ""); };
  return (
    <Modal open onClose={onClose} size="sm" title={`Meja ${t.code}`}
      footer={<div className="flex w-full gap-2"><Button variant="ghost" className="text-bad" disabled={busy} icon={<Trash2 size={15} />} onClick={() => act({ type: "table/remove", tableId: t.id } as any).ok && onClose()}>{busy ? "Masih ada tamu" : "Hapus meja"}</Button><span className="flex-1" /><Button variant="ghost" onClick={onClose}>Batal</Button><Button onClick={save}>Simpan</Button></div>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Kode meja" error={err} hint="Huruf/angka, ditempel di meja."><Input value={code} onChange={(e) => { setCode(e.target.value.toUpperCase()); setErr(""); }} maxLength={6} invalid={!!err} /></Field>
        <Field label="Jumlah kursi"><Stepper label="Jumlah kursi" value={seats} min={1} max={12} onChange={setSeats} /></Field>
      </div>
    </Modal>
  );
}

function CopyRow({ label, url, hint }: { label: string; url: string; hint: string }) {
  const [done, setDone] = useState(false);
  const full = origin() + url;
  return (
    <div className="grid gap-1.5">
      <p className="text-[0.875rem] font-semibold">{label}</p>
      <div className="flex gap-2"><input readOnly value={full} aria-label={label} onFocus={(e) => e.target.select()} className="h-10 min-w-0 flex-1 rounded-md border border-line-2 bg-paper px-3 text-[0.8125rem] num" />
        <Button variant="secondary" icon={done ? <Check size={15} /> : <Copy size={15} />} onClick={() => { navigator.clipboard?.writeText(full); setDone(true); setTimeout(() => setDone(false), 1600); }}>{done ? "Tersalin" : "Salin"}</Button></div>
      <p className="text-[0.8125rem] text-ink-3">{hint}</p>
    </div>
  );
}

function Devices() {
  const ws = useWs((s) => s.ws)!;
  const mode = useWs((s) => s.mode);
  const leave = useWs((s) => s.leave);
  const nav = useNavigate();
  const [qr, setQr] = useState<Table | null>(null);
  const [confirm, setConfirm] = useState(false);
  return (
    <Card as="section"><span id="perangkat" className="set-anchor block" />
      <CardHead title="Perangkat & tautan" desc={mode === "cloud" ? "Data tersimpan di server dan tersinkron ke semua perangkat." : "Mode lokal: data hanya tersimpan di peramban ini karena server tidak terjangkau."} right={<Badge tone={mode === "cloud" ? "good" : "warn"} dot>{mode === "cloud" ? "Tersinkron" : "Lokal"}</Badge>} />
      <div className="grid gap-5">
        <div className="rounded-md bg-paper px-4 py-3"><p className="text-[0.8125rem] text-ink-3">Kode rumah makan</p><p className="font-mono text-[1.25rem] tracking-[0.15em]">{ws.id}</p></div>
        <CopyRow label="Tautan untuk staf" url={staffUrl(ws.id)} hint="Buka di HP pelayan, tablet dapur, atau komputer kasir. Masing-masing memilih namanya sendiri." />
        <CopyRow label="Menu & pesan untuk tamu" url={guestUrl(ws.id)} hint="Tamu memilih meja sendiri, lalu memesan dari HP-nya." />
        <CopyRow label="Website rumah makan" url={siteUrl(ws)} hint="Bisa langsung dibagikan, tanpa beli domain." />
        <div>
          <p className="mb-2 text-[0.875rem] font-semibold">Kode QR per meja</p>
          <div className="flex flex-wrap gap-1.5">{ws.tables.map((t) => <Button key={t.id} size="sm" variant="secondary" icon={<QrCode size={14} />} onClick={() => setQr(t)}>{t.code}</Button>)}</div>
        </div>
        <div className="flex flex-wrap gap-2 border-t border-line pt-4">
          <Button variant="ghost" icon={<LogOut size={16} />} onClick={() => setConfirm(true)}>Keluar dari rumah makan ini</Button>
        </div>
      </div>
      <Modal open={!!qr} onClose={() => setQr(null)} size="sm" title={`QR meja ${qr?.code}`} desc="Cetak dan tempel di meja. Tamu memindai untuk memesan langsung ke meja ini.">
        {qr && <div className="grid justify-items-center gap-3 py-2" id="qr-print"><QR text={origin() + guestUrl(ws.id, qr.id)} size={220} /><p className="font-display text-[1.5rem]">Meja {qr.code}</p><p className="text-center text-[0.875rem] text-ink-2">Pindai untuk melihat menu & memesan<br />{ws.settings.name}</p><Button variant="secondary" onClick={() => printPart("qr-print", `QR Meja ${qr.code}`)}>Cetak</Button></div>}
      </Modal>
      <Modal open={confirm} onClose={() => setConfirm(false)} size="sm" title="Keluar dari perangkat ini?" desc={mode === "cloud" ? "Data tetap aman di server. Masuk lagi kapan saja dengan tautan staf di atas." : "Data mode lokal tetap ada di peramban ini dan bisa dibuka lagi."}
        footer={<><Button variant="ghost" onClick={() => setConfirm(false)}>Batal</Button><Button onClick={() => { leave(); nav("/masuk"); }}>Keluar</Button></>}><span /></Modal>
    </Card>
  );
}
export { cx };

/** Navigasi bagian: daftar samping di layar lebar, deretan chip menempel di HP/tablet. Tidak memakai #hash supaya tidak bentrok dengan rute. */
function SectionNav({ sections, active, go }: { sections: string[][]; active: string; go: (id: string) => void }) {
  const bar = useRef<HTMLDivElement>(null);
  return (
    <>
      <nav aria-label="Bagian pengaturan" className="hidden lg:block">
        <ul className="sticky top-[96px] grid gap-1 [.panel-scroll_&]:top-5">
          {sections.map(([id, l]) => (
            <li key={id}>
              <button type="button" onClick={() => go(id)} aria-current={active === id ? "true" : undefined}
                className={cx("relative flex w-full items-center rounded-xl py-2.5 pr-3 pl-4 text-left text-[0.9rem] transition-colors", active === id ? "bg-card font-semibold text-ink shadow-[var(--shadow-1)] ring-1 ring-line" : "text-ink-2 hover:bg-paper-2 hover:text-ink")}>
                <span aria-hidden className={cx("absolute top-1/2 left-1.5 h-5 w-[3px] -translate-y-1/2 rounded-full transition-colors", active === id ? "bg-forest" : "bg-transparent")} />{l}
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <div className="sticky top-[64px] z-20 -mx-4 border-b border-line bg-paper px-4 py-2.5 md:-mx-6 md:px-6 lg:hidden [.panel-scroll_&]:top-0">
        {/* HP: satu pilihan bagian (tidak ada chip yang terpotong di tepi layar) */}
        <label className="relative flex h-11 items-center gap-2 rounded-full border border-line-2 bg-card pr-3 pl-4 text-[0.875rem] font-semibold sm:hidden">
          <span className="text-ink-3 font-medium">Bagian</span>
          <select value={active} onChange={(e) => go(e.target.value)} aria-label="Pilih bagian pengaturan" className="min-w-0 flex-1 appearance-none truncate bg-transparent pr-6 text-ink outline-none">
            {sections.map(([id, l]) => <option key={id} value={id}>{l}</option>)}
          </select>
          <span className="pointer-events-none absolute right-9 text-[0.75rem] font-medium text-ink-3 num">{sections.findIndex(([id]) => id === active) + 1}/{sections.length}</span>
          <ChevronDown size={16} className="pointer-events-none shrink-0 text-ink-3" />
        </label>
        {/* tablet: chip membungkus ke baris baru */}
        <div ref={bar} role="tablist" aria-label="Bagian pengaturan" className="hidden flex-wrap gap-1.5 sm:flex">
          {sections.map(([id, l]) => (
            <button key={id} data-id={id} type="button" role="tab" aria-selected={active === id} onClick={() => go(id)}
              className={cx("relative h-9 shrink-0 rounded-full border px-3.5 text-[0.8125rem] font-semibold whitespace-nowrap transition-colors", active === id ? "border-forest bg-forest text-white" : "border-line-2 bg-card text-ink-2")}>{l}</button>
          ))}
        </div>
      </div>
    </>
  );
}
