import { useState } from "react";
import { Plus, Pencil, Check, Minus } from "lucide-react";
import { useWs, act, useMe } from "../../store/ws";
import type { Role, Staff } from "../../domain/types";
import { ROLE_LABEL, ROLE_DUTY, ACCESS, canEdit, type Area } from "../../domain/roles";
import { NAV } from "../nav";
import { Badge, Button, Card, CardHead, Field, Input, Modal, PageHead, Select, Switch } from "../../ui/kit";
import { cx, dateShort, uid } from "../../lib/format";
import { Avatar } from "../Shell";
import { toast } from "../../store/toast";

const ROLES: Role[] = ["owner", "deputy", "cashier", "chef", "waiter"];

export default function Team() {
  const ws = useWs((s) => s.ws)!;
  const me = useMe()!;
  const edit = canEdit(me.role, "tim");
  const [draft, setDraft] = useState<Staff | null>(null);
  const isNew = draft ? !ws.staff.some((s) => s.id === draft.id) : false;
  return (
    <div>
      <PageHead eyebrow="Lainnya" title="Tim" desc="Setiap orang memilih namanya sendiri di perangkat yang dipakai. Peran menentukan bagian yang tampil, supaya layar tidak penuh hal yang tidak perlu."
        actions={edit && <Button icon={<Plus size={17} />} onClick={() => setDraft({ id: uid("s"), name: "", role: "waiter", active: true, since: Date.now() })}>Tambah staf</Button>} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="grid content-start gap-3">
          {ROLES.map((r) => {
            const list = ws.staff.filter((s) => s.role === r);
            if (!list.length) return null;
            return (
              <Card key={r} pad={false}>
                <div className="border-b border-line px-4 py-3"><p className="font-semibold">{ROLE_LABEL[r]}</p><p className="text-[0.8125rem] text-ink-3">{ROLE_DUTY[r]}</p></div>
                <ul className="divide-y divide-line">
                  {list.map((s) => (
                    <li key={s.id} className={cx("flex items-center gap-3 px-4 py-3", !s.active && "opacity-60")}>
                      <Avatar name={s.name} />
                      <div className="min-w-0 flex-1"><p className="font-semibold">{s.name}{s.id === me.id && <span className="ml-2 text-[0.8125rem] font-normal text-ink-3">(kamu)</span>}</p><p className="text-[0.8125rem] text-ink-3">Sejak {dateShort(s.since)}</p></div>
                      {!s.active && <Badge>Nonaktif</Badge>}
                      {edit && <Button size="sm" variant="ghost" icon={<Pencil size={14} />} onClick={() => setDraft({ ...s })}>Ubah</Button>}
                    </li>
                  ))}
                </ul>
              </Card>
            );
          })}
        </div>
        <Card className="self-start">
          <CardHead title="Siapa melihat apa" desc="Bagian yang tampil untuk tiap peran. Lihat saja = bisa membuka, tidak bisa mengubah." />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-[0.8125rem]">
              <thead><tr className="text-left text-ink-3"><th className="py-2 pr-2 font-semibold">Bagian</th>{ROLES.map((r) => <th key={r} className="px-1 py-2 text-center font-semibold">{ROLE_LABEL[r]}</th>)}</tr></thead>
              <tbody className="divide-y divide-line">
                {NAV.map((n) => (
                  <tr key={n.area}><td className="py-2 pr-2">{n.label}</td>{ROLES.map((r) => { const a = ACCESS[r][n.area as Area]; return <td key={r} className="px-1 py-2 text-center">{a === "edit" ? <Check size={15} className="mx-auto text-ok" aria-label="Bisa mengubah" /> : a === "view" ? <span className="text-ink-2">lihat</span> : <Minus size={14} className="mx-auto text-line-2" aria-label="Tidak tampil" />}</td>; })}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
      {draft && <StaffDialog staff={draft} isNew={isNew} onClose={() => setDraft(null)} self={draft.id === me.id} />}
    </div>
  );
}

function StaffDialog({ staff, isNew, onClose, self }: { staff: Staff; isNew: boolean; onClose: () => void; self: boolean }) {
  const [s, setS] = useState(staff);
  const [err, setErr] = useState("");
  const save = () => {
    if (s.name.trim().length < 2) return setErr("Nama minimal 2 huruf.");
    const r = act({ type: "staff/save", staff: { ...s, name: s.name.trim() } } as any);
    if (r.ok) {
      if (!isNew && s.active !== staff.active) act({ type: "staff/toggle", staffId: s.id, active: s.active } as any);
      toast({ tone: "good", title: isNew ? "Staf ditambahkan" : "Perubahan disimpan", body: isNew ? `${s.name} bisa memilih namanya di layar masuk.` : s.name });
      onClose();
    } else setErr(r.error || "");
  };
  return (
    <Modal open onClose={onClose} size="sm" title={isNew ? "Tambah staf" : `Ubah ${staff.name}`} footer={<><Button variant="ghost" onClick={onClose}>Batal</Button><Button onClick={save}>Simpan</Button></>}>
      <div className="grid gap-4">
        <Field label="Nama panggilan" required error={err}><Input autoFocus value={s.name} onChange={(e) => { setS({ ...s, name: e.target.value }); setErr(""); }} maxLength={30} placeholder="Contoh: Mas Andi" invalid={!!err} /></Field>
        <Field label="Peran" hint={ROLE_DUTY[s.role]}><Select value={s.role} disabled={self} onChange={(e) => setS({ ...s, role: e.target.value as Role })}>{ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</Select></Field>
        {!isNew && s.role !== "owner" && !self && <Switch checked={s.active} onChange={(v) => setS({ ...s, active: v })} label="Aktif" desc="Staf nonaktif tidak muncul di layar masuk. Riwayat kerjanya tetap tersimpan." />}
      </div>
    </Modal>
  );
}
