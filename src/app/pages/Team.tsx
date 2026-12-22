import { useMemo, useState } from "react";
import { Plus, Pencil, KeyRound, Trash2, Search, Mail, Phone, ShieldCheck, Eye, Lock, Wand2, Check } from "lucide-react";
import { useWs, act, useMe } from "../../store/ws";
import type { Role, Staff } from "../../domain/types";
import { ROLE_LABEL, ROLE_DUTY, ACCESS, canEdit, type Area } from "../../domain/roles";
import { NAV } from "../nav";
import { Badge, Button, Card, Field, Input, Modal, PageHead, Segmented, Select, Switch, Empty } from "../../ui/kit";
import { cx, dateShort, uid } from "../../lib/format";
import { teamOf } from "../../domain/logic";
import { Avatar } from "../Shell";
import { toast } from "../../store/toast";

const ROLES: Role[] = ["owner", "deputy", "cashier", "chef", "waiter"];
const ROLE_TONE: Record<Role, string> = {
  owner: "bg-[#fbefd6] text-[#8c6420] ring-[#efdcb6]",
  deputy: "bg-[#f6e5e7] text-[#7a1f3a] ring-[#ecd0d6]",
  cashier: "bg-[#fbe3e9] text-[#a6354f] ring-[#f1cbd5]",
  chef: "bg-[#fde6da] text-[#a33a1c] ring-[#f5cdb9]",
  waiter: "bg-[#e2f3eb] text-[#1f6450] ring-[#c4e4d5]",
};
export function RoleBadge({ role }: { role: Role }) {
  return <span className={cx("inline-flex h-6 items-center rounded-full px-2.5 text-[0.75rem] font-semibold whitespace-nowrap ring-1", ROLE_TONE[role])}>{ROLE_LABEL[role]}</span>;
}

/** Kata sandi acak yang mudah dibacakan: 4 huruf + 4 angka */
const genPassword = () => {
  const l = "abcdefghjkmnpqrstuvwxyz", d = "23456789";
  const pick = (s: string, n: number) => Array.from({ length: n }, () => s[Math.floor(Math.random() * s.length)]).join("");
  return pick(l, 4) + pick(d, 4);
};
const pwProblem = (p: string) => (p.length < 8 ? "Minimal 8 karakter." : !/[A-Za-z]/.test(p) || !/\d/.test(p) ? "Harus berisi huruf dan angka." : "");

export default function Team() {
  const ws = useWs((s) => s.ws)!;
  const me = useMe()!;
  const edit = canEdit(me.role, "tim");
  const [q, setQ] = useState("");
  const [role, setRole] = useState<Role | "all">("all");
  const [draft, setDraft] = useState<Staff | null>(null);
  const [reset, setReset] = useState<Staff | null>(null);
  const [removing, setRemoving] = useState<Staff | null>(null);
  const [roleView, setRoleView] = useState<Role>("chef");
  const team = teamOf(ws);
  const list = useMemo(() => {
    const k = q.trim().toLowerCase();
    return team
      .filter((s) => role === "all" || s.role === role)
      .filter((s) => !k || [s.name, s.email, s.phone].some((x) => (x || "").toLowerCase().includes(k)))
      .sort((a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role) || Number(b.active) - Number(a.active) || a.name.localeCompare(b.name));
  }, [team, q, role]);
  const isNew = draft ? !ws.staff.some((s) => s.id === draft.id) : false;
  const activeCount = team.filter((s) => s.active).length;

  const toggle = (s: Staff, v: boolean) => {
    const r = act({ type: "staff/toggle", staffId: s.id, active: v } as any);
    if (r.ok) toast({ tone: v ? "good" : "info", title: v ? `${s.name} aktif lagi` : `${s.name} dinonaktifkan`, body: v ? "Bisa masuk dengan akunnya." : "Tidak bisa masuk sampai diaktifkan lagi. Riwayat kerjanya tetap tersimpan." });
  };

  return (
    <div>
      <PageHead how={["Tambah anggota dengan email, kata sandi awal, dan perannya.", "Setiap peran hanya melihat bagian yang dipakainya, misalnya koki hanya Dapur dan Persediaan.", "Nonaktifkan akun saat karyawan berhenti. Riwayat kerjanya tetap tersimpan."]} eyebrow="Lainnya" title="Tim" desc={`${activeCount} anggota aktif. Setiap orang masuk dengan email & kata sandinya sendiri, dan hanya melihat bagian sesuai perannya.`}
        actions={edit && <Button icon={<Plus size={17} />} onClick={() => setDraft({ id: uid("s"), name: "", role: "waiter", active: true, since: Date.now(), email: "", phone: "" })}>Tambah anggota</Button>} />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card pad={false} className="@container overflow-hidden">
          <div className="grid gap-3 border-b border-line p-4">
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama, email, telepon" prefix={<Search size={16} />} aria-label="Cari anggota tim" />
            {/* saringan peran: chip yang turun ke baris berikutnya, tidak pernah terpotong */}
            <div role="radiogroup" aria-label="Saring peran" className="flex flex-wrap gap-1.5">
              {[{ value: "all", label: "Semua", count: team.length }, ...ROLES.map((r) => ({ value: r, label: ROLE_LABEL[r], count: team.filter((s) => s.role === r).length }))].map((o) => (
                <button key={o.value} type="button" role="radio" aria-checked={role === o.value} onClick={() => setRole(o.value as any)}
                  className={cx("inline-flex h-9 items-center gap-2 rounded-full border pr-1.5 pl-3.5 text-[0.8125rem] font-semibold whitespace-nowrap transition-colors", role === o.value ? "border-forest bg-forest text-[#fff7ec]" : "border-line-2 bg-card text-ink-2 hover:border-ink-3 hover:text-ink")}>
                  {o.label}<span className={cx("grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-[0.72rem] num", role === o.value ? "bg-white/20" : "bg-paper-2 text-ink-3")}>{o.count}</span>
                </button>
              ))}
            </div>
          </div>
          {!list.length ? (
            <div className="p-6"><Empty title="Tidak ada anggota yang cocok" desc="Ubah kata kunci atau saringan peran." /></div>
          ) : (
            <ul className="divide-y divide-line">
              {list.map((s) => {
                const self = s.id === me.id;
                return (
                  <li key={s.id} className={cx("grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2.5 px-4 py-3.5 @3xl:grid-cols-[auto_minmax(0,1fr)_minmax(0,1.1fr)_7rem_auto]", !s.active && "bg-paper/60")}>
                    <span className={cx(!s.active && "opacity-50")}><Avatar name={s.name} size={40} /></span>
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className={cx("truncate font-semibold", !s.active && "text-ink-3")}>{s.name}</span>
                        {self && <span className="text-[0.75rem] text-ink-3">(kamu)</span>}
                      </p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1"><RoleBadge role={s.role} /><span className="text-[0.75rem] whitespace-nowrap text-ink-3">sejak {dateShort(s.since)}</span></p>
                    </div>
                    <div className="col-span-2 col-start-2 grid min-w-0 gap-0.5 text-[0.8125rem] text-ink-2 @3xl:col-span-1 @3xl:col-start-auto">
                      <span className="flex min-w-0 items-start gap-1.5"><Mail size={13} className="mt-[3px] shrink-0 text-ink-3" /><span className="min-w-0 break-all" title={s.email}>{s.email || <i className="text-ink-3">belum ada email</i>}</span></span>
                      {s.phone && <span className="flex items-center gap-1.5"><Phone size={13} className="shrink-0 text-ink-3" />{s.phone}</span>}
                    </div>
                    <div className="col-start-2 flex items-center justify-between gap-2 @3xl:contents">
                    <div className="flex items-center">
                      {edit && !self ? (
                        <label className="inline-flex cursor-pointer items-center gap-2 text-[0.8125rem] font-semibold">
                          <input type="checkbox" className="peer sr-only" checked={s.active} onChange={(e) => toggle(s, e.target.checked)} aria-label={`Akun ${s.name} aktif`} />
                          <span aria-hidden className="relative h-6 w-10 shrink-0 rounded-full bg-line-2 transition-colors peer-checked:bg-forest peer-focus-visible:ring-2 peer-focus-visible:ring-forest peer-focus-visible:ring-offset-2 after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-4" />
                          <span className={s.active ? "text-ok" : "text-ink-3"}>{s.active ? "Aktif" : "Nonaktif"}</span>
                        </label>
                      ) : <Badge tone={s.active ? "good" : "neutral"} dot>{s.active ? "Aktif" : "Nonaktif"}</Badge>}
                    </div>
                    <div className="flex items-center gap-0.5 @3xl:justify-end">
                      {edit && <Button size="sm" variant="ghost" icon={<Pencil size={14} />} onClick={() => setDraft({ ...s })} aria-label={`Ubah ${s.name}`} title="Ubah"><span className="hidden @md:inline">Ubah</span></Button>}
                      {(edit || self) && <Button size="sm" variant="ghost" icon={<KeyRound size={14} />} onClick={() => setReset(s)} aria-label={self ? "Ganti kata sandi saya" : `Atur kata sandi ${s.name}`} title={self ? "Sandi saya" : "Atur sandi"}><span className="hidden @md:inline">{self ? "Sandi saya" : "Atur sandi"}</span></Button>}
                      {edit && !self && <button type="button" onClick={() => setRemoving(s)} aria-label={`Hapus ${s.name} dari tim`} title="Hapus dari tim" className="grid size-9 place-items-center rounded-full text-ink-3 transition-colors hover:bg-bad-soft hover:text-bad"><Trash2 size={16} /></button>}
                    </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        {/* Hak akses per peran: pilih satu peran supaya tidak jadi tabel lebar */}
        <Card className="self-start">
          <div className="flex items-center gap-2.5"><span className="grid size-9 place-items-center rounded-xl bg-forest-soft text-forest"><ShieldCheck size={18} /></span><div><h2 className="font-sans text-[1rem] font-semibold">Hak akses per peran</h2><p className="text-[0.8125rem] text-ink-3">Otomatis mengikuti peran anggota.</p></div></div>
          <div className="mt-4"><Select value={roleView} onChange={(e) => setRoleView(e.target.value as Role)} aria-label="Pilih peran">{ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</Select></div>
          <p className="mt-2.5 text-[0.8125rem] text-ink-2">{ROLE_DUTY[roleView]}</p>
          <ul className="mt-3 grid gap-0.5">
            {NAV.filter((n) => n.area !== "notifikasi").map((n) => {
              const a = ACCESS[roleView][n.area as Area];
              return (
                <li key={n.area} className={cx("flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-[0.8125rem]", a ? "text-ink" : "text-ink-3")}>
                  <n.icon size={15} className={a ? "text-forest" : "text-line-2"} />
                  <span className="flex-1">{n.label}</span>
                  {a === "edit" ? <span className="inline-flex items-center gap-1 font-semibold text-ok"><Check size={13} />Ubah</span> : a === "view" ? <span className="inline-flex items-center gap-1 text-ink-2"><Eye size={13} />Lihat</span> : <span className="inline-flex items-center gap-1"><Lock size={12} />Tertutup</span>}
                </li>
              );
            })}
          </ul>
          <p className="mt-3 rounded-lg bg-paper px-3 py-2 text-[0.75rem] leading-relaxed text-ink-2">{roleView === "chef" ? "Koki bisa mencatat bahan terbuang & hitung ulang stok. Belanja bahan hanya untuk pemilik & wakil." : "Ruangan untuk bagian yang tertutup juga terkunci di denah 3D."}</p>
        </Card>
      </div>

      {draft && <StaffDialog staff={draft} isNew={isNew} onClose={() => setDraft(null)} self={draft.id === me.id} />}
      {reset && <PasswordDialog staff={reset} self={reset.id === me.id} onClose={() => setReset(null)} />}
      {removing && (
        <Modal open onClose={() => setRemoving(null)} size="sm" title={`Hapus ${removing.name}?`} desc="Akunnya tidak bisa dipakai masuk lagi. Namanya tetap tercatat di riwayat pesanan, dapur, dan kasir."
          footer={<><Button variant="ghost" onClick={() => setRemoving(null)}>Batal</Button><Button variant="danger" icon={<Trash2 size={16} />} onClick={() => { const r = act({ type: "staff/remove", staffId: removing.id } as any); if (r.ok) { toast({ tone: "info", title: `${removing.name} dihapus dari tim` }); setRemoving(null); } }}>Hapus dari tim</Button></>}>
          <p className="text-[0.875rem] text-ink-2">Bila hanya cuti atau libur, lebih baik <b className="font-semibold">nonaktifkan</b> saja supaya mudah diaktifkan lagi.</p>
        </Modal>
      )}
    </div>
  );
}

function StaffDialog({ staff, isNew, onClose, self }: { staff: Staff; isNew: boolean; onClose: () => void; self: boolean }) {
  const setPassword = useWs((s) => s.setPassword);
  const [s, setS] = useState(staff);
  const [pw, setPw] = useState(isNew ? genPassword() : "");
  const [err, setErr] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const up = (p: Partial<Staff>) => { setS({ ...s, ...p }); setErr({}); };
  const save = async () => {
    const e: Record<string, string> = {};
    if (s.name.trim().length < 2) e.name = "Nama minimal 2 huruf.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((s.email || "").trim())) e.email = "Tulis email yang valid untuk masuk.";
    if (s.phone && !/^\+?\d{9,15}$/.test(s.phone.replace(/[\s-]/g, ""))) e.phone = "Nomor telepon 9–15 angka, misal 0812 3456 7890.";
    if (isNew) { const p = pwProblem(pw); if (p) e.pw = p; }
    setErr(e);
    if (Object.keys(e).length) return;
    const r = act({ type: "staff/save", staff: s } as any, { silent: true });
    if (!r.ok) { setErr({ form: r.error }); return; }
    if (isNew) {
      setBusy(true);
      // tunggu aksi tersimpan di server dulu, supaya server mengenal anggota baru ini
      for (let i = 0; i < 40 && useWs.getState().queue.length; i++) await new Promise((res) => setTimeout(res, 150));
      const pr = await setPassword(s.id, pw);
      setBusy(false);
      if (!pr.ok) { toast({ tone: "bad", title: "Akun dibuat, tapi kata sandi belum tersimpan", body: `${pr.error} Atur ulang dari tombol "Atur sandi".` }); onClose(); return; }
    }
    toast({ tone: "good", title: isNew ? `${s.name.trim()} ditambahkan` : "Perubahan disimpan", body: isNew ? `Masuk dengan ${s.email} dan kata sandi ${pw}. Sampaikan secara pribadi.` : s.name });
    onClose();
  };
  return (
    <Modal open onClose={onClose} size="md" title={isNew ? "Tambah anggota tim" : `Ubah ${staff.name}`} desc={isNew ? "Akses ke fitur otomatis mengikuti peran yang dipilih." : undefined}
      footer={<><Button variant="ghost" onClick={onClose}>Batal</Button><Button onClick={save} loading={busy}>{isNew ? "Tambah anggota" : "Simpan"}</Button></>}>
      <div className="grid gap-4">
        <Field label="Nama lengkap" required htmlFor="sn" error={err.name}><Input id="sn" autoFocus value={s.name} onChange={(e) => up({ name: e.target.value })} maxLength={40} placeholder="Contoh: Kevin Hartono" invalid={!!err.name} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email" required htmlFor="se" error={err.email} hint={err.email ? undefined : "Dipakai untuk masuk."}><Input id="se" type="email" value={s.email || ""} onChange={(e) => up({ email: e.target.value })} placeholder="nama@rumahmakan.id" invalid={!!err.email} /></Field>
          <Field label="Nomor telepon" htmlFor="sp" error={err.phone}><Input id="sp" type="tel" inputMode="tel" value={s.phone || ""} onChange={(e) => up({ phone: e.target.value })} placeholder="0812 3456 7890" invalid={!!err.phone} /></Field>
        </div>
        <Field label="Peran" htmlFor="sr" hint={self ? "Peranmu sendiri tidak bisa diubah." : ROLE_DUTY[s.role]}>
          <Select id="sr" value={s.role} disabled={self} onChange={(e) => up({ role: e.target.value as Role })}>{ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</Select>
        </Field>
        <div className="flex flex-wrap gap-1.5" aria-label="Bagian yang bisa dibuka">
          {NAV.filter((n) => ACCESS[s.role][n.area as Area] && n.area !== "notifikasi" && n.area !== "ruang").map((n) => (
            <span key={n.area} className="inline-flex h-7 items-center gap-1.5 rounded-full bg-paper-2 px-2.5 text-[0.75rem] font-medium text-ink-2"><n.icon size={13} />{n.short || n.label}{ACCESS[s.role][n.area as Area] === "view" && <span className="text-ink-3">· lihat</span>}</span>
          ))}
        </div>
        {isNew && (
          <Field label="Kata sandi awal" required htmlFor="sw" error={err.pw} hint={err.pw ? undefined : "Sampaikan ke anggota secara pribadi. Ia bisa menggantinya nanti."}>
            <div className="flex gap-2">
              <Input id="sw" value={pw} onChange={(e) => { setPw(e.target.value); setErr({}); }} invalid={!!err.pw} className="font-mono" />
              <Button variant="secondary" icon={<Wand2 size={15} />} onClick={() => setPw(genPassword())}>Acak</Button>
            </div>
          </Field>
        )}
        {!isNew && !self && <Switch checked={s.active} onChange={(v) => up({ active: v })} label="Akun aktif" desc="Akun nonaktif tidak bisa masuk. Riwayat kerjanya tetap tersimpan." />}
        {err.form && <p role="alert" className="rounded-xl bg-bad-soft px-3.5 py-2.5 text-[0.875rem] text-bad">{err.form}</p>}
      </div>
    </Modal>
  );
}

function PasswordDialog({ staff, self, onClose }: { staff: Staff; self: boolean; onClose: () => void }) {
  const setPassword = useWs((s) => s.setPassword);
  const [cur, setCur] = useState("");
  const [pw, setPw] = useState(self ? "" : genPassword());
  const [pw2, setPw2] = useState("");
  const [err, setErr] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const save = async () => {
    const e: Record<string, string> = {};
    const p = pwProblem(pw); if (p) e.pw = p;
    if (self && !cur) e.cur = "Tulis kata sandi lamamu.";
    if (self && pw !== pw2) e.pw2 = "Kata sandi tidak sama.";
    setErr(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    const r = await setPassword(staff.id, pw, self ? cur : undefined);
    setBusy(false);
    if (!r.ok) { setErr({ form: r.error }); return; }
    toast({ tone: "good", title: self ? "Kata sandimu diganti" : `Kata sandi ${staff.name} diatur ulang`, body: self ? "Perangkat lain yang masih masuk akan diminta masuk lagi." : `Kata sandi baru: ${pw}. Sampaikan secara pribadi.` });
    onClose();
  };
  return (
    <Modal open onClose={onClose} size="sm" title={self ? "Ganti kata sandi" : "Atur ulang kata sandi"} desc={self ? undefined : `Untuk ${staff.name} (${staff.email || "tanpa email"}). Semua perangkat yang memakai akun ini akan keluar.`}
      footer={<><Button variant="ghost" onClick={onClose}>Batal</Button><Button onClick={save} loading={busy} icon={<KeyRound size={16} />}>Simpan kata sandi</Button></>}>
      <div className="grid gap-4">
        {self && <Field label="Kata sandi lama" required htmlFor="pc" error={err.cur}><Input id="pc" type="password" autoComplete="current-password" value={cur} onChange={(e) => { setCur(e.target.value); setErr({}); }} invalid={!!err.cur} /></Field>}
        <Field label="Kata sandi baru" required htmlFor="pn" error={err.pw} hint={err.pw ? undefined : "Min. 8 karakter, huruf & angka."}>
          <div className="flex gap-2">
            <Input id="pn" type={self ? "password" : "text"} autoComplete="new-password" value={pw} onChange={(e) => { setPw(e.target.value); setErr({}); }} invalid={!!err.pw} className={self ? "" : "font-mono"} />
            {!self && <Button variant="secondary" icon={<Wand2 size={15} />} onClick={() => setPw(genPassword())}>Acak</Button>}
          </div>
        </Field>
        {self && <Field label="Ulangi kata sandi baru" required htmlFor="p2" error={err.pw2}><Input id="p2" type="password" autoComplete="new-password" value={pw2} onChange={(e) => { setPw2(e.target.value); setErr({}); }} invalid={!!err.pw2} /></Field>}
        {err.form && <p role="alert" className="rounded-xl bg-bad-soft px-3.5 py-2.5 text-[0.875rem] text-bad">{err.form}</p>}
      </div>
    </Modal>
  );
}
