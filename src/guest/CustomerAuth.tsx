import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Eye, EyeOff, LogIn, UserPlus, X } from "lucide-react";
import { customerAuth } from "../store/ws";
import type { CustomerProfile } from "../domain/types";
import { Button, Field, Input } from "../ui/kit";
import { cx } from "../lib/format";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Masuk / daftar akun pelanggan sebuah rumah makan. Dipakai di halaman pesan tamu dan di website rumah makan. */
export function CustomerAuthForm({ wsId, restoName, reason, onDone, initial = "masuk" }: { wsId: string; restoName: string; reason?: string; onDone: (c: CustomerProfile) => void; initial?: "masuk" | "daftar" }) {
  const [mode, setMode] = useState<"masuk" | "daftar">(initial);
  const [f, setF] = useState({ name: "", email: "", phone: "", password: "" });
  const [show, setShow] = useState(false);
  const [err, setErr] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const upd = (k: keyof typeof f, v: string) => { setF({ ...f, [k]: v }); setErr({ ...err, [k]: "", form: "" }); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (mode === "daftar" && f.name.trim().length < 2) er.name = "Tulis nama lengkap, minimal 2 huruf.";
    if (!EMAIL_RE.test(f.email.trim())) er.email = "Tulis email yang valid, misalnya nama@gmail.com.";
    if (mode === "daftar" && !/^(\+62|62|0)8\d{7,12}$/.test(f.phone.replace(/[^\d+]/g, ""))) er.phone = "Nomor HP tidak valid. Contoh: 081234567890.";
    if (mode === "daftar" ? f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/\d/.test(f.password) : !f.password) er.password = mode === "daftar" ? "Minimal 8 karakter, berisi huruf dan angka." : "Tulis kata sandimu.";
    setErr(er);
    if (Object.values(er).some(Boolean)) return;
    setBusy(true);
    const r = await customerAuth(wsId, mode === "daftar" ? "c-register" : "c-login", { email: f.email.trim(), password: f.password, name: f.name.trim(), phone: f.phone });
    setBusy(false);
    if (r.ok) onDone(r.customer);
    else setErr({ form: r.error });
  };

  return (
    <div>
      <div role="tablist" aria-label="Masuk atau daftar" className="relative grid h-11 grid-cols-2 rounded-full border border-line bg-paper-2 p-1">
        <span aria-hidden className="absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-[linear-gradient(135deg,#5a1428,#8c2443)] shadow-[0_8px_18px_-8px_rgba(122,31,58,.7)] transition-transform duration-300" style={{ transform: `translateX(${mode === "daftar" ? 100 : 0}%)` }} />
        {(["masuk", "daftar"] as const).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setErr({}); }}
            className={cx("relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full text-[0.9375rem] font-semibold transition-colors", mode === m ? "text-[#fff7ec]" : "text-ink-2 hover:text-ink")}>
            {m === "masuk" ? <LogIn size={16} /> : <UserPlus size={16} />}{m === "masuk" ? "Masuk" : "Daftar"}
          </button>
        ))}
      </div>
      <p className="mt-4 text-[0.9rem] text-ink-2">{reason || (mode === "masuk" ? `Masuk dengan akun pelanggan ${restoName}.` : `Buat akun pelanggan ${restoName} untuk booking meja dan memesan dari HP.`)}</p>
      <form onSubmit={submit} noValidate className="mt-4 grid gap-3.5">
        {mode === "daftar" && (
          <Field label="Nama lengkap" htmlFor="c-name" error={err.name}>
            <Input id="c-name" autoComplete="name" value={f.name} invalid={!!err.name} onChange={(e) => upd("name", e.target.value)} placeholder="contoh: Dewi Lestari" />
          </Field>
        )}
        <Field label="Email" htmlFor="c-email" error={err.email}>
          <Input id="c-email" type="email" autoComplete="email" value={f.email} invalid={!!err.email} onChange={(e) => upd("email", e.target.value)} placeholder="nama@gmail.com" />
        </Field>
        {mode === "daftar" && (
          <Field label="Nomor HP / WhatsApp" htmlFor="c-phone" error={err.phone} hint={!err.phone ? "Dipakai rumah makan untuk menghubungi soal booking." : undefined}>
            <Input id="c-phone" type="tel" inputMode="tel" autoComplete="tel" value={f.phone} invalid={!!err.phone} onChange={(e) => upd("phone", e.target.value)} placeholder="081234567890" />
          </Field>
        )}
        <Field label="Kata sandi" htmlFor="c-pw" error={err.password}>
          <div className="relative">
            <Input id="c-pw" type={show ? "text" : "password"} autoComplete={mode === "daftar" ? "new-password" : "current-password"} value={f.password} invalid={!!err.password} onChange={(e) => upd("password", e.target.value)} className="pr-12" />
            <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} className="absolute inset-y-0 right-1 my-auto grid size-10 place-items-center rounded-full text-ink-3 hover:text-ink">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </div>
        </Field>
        {err.form && <p role="alert" className="rounded-xl border border-bad/30 bg-bad-soft px-3.5 py-2.5 text-[0.875rem] text-bad">{err.form}</p>}
        <Button type="submit" size="lg" block loading={busy} icon={mode === "masuk" ? <LogIn size={18} /> : <UserPlus size={18} />}>{mode === "masuk" ? "Masuk" : "Buat akun"}</Button>
        <p className="text-center text-[0.8125rem] text-ink-3">{mode === "masuk" ? "Belum punya akun? " : "Sudah punya akun? "}
          <button type="button" onClick={() => { setMode(mode === "masuk" ? "daftar" : "masuk"); setErr({}); }} className="font-semibold text-forest hover:underline">{mode === "masuk" ? "Daftar" : "Masuk"}</button></p>
      </form>
    </div>
  );
}

/** Jendela masuk/daftar pelanggan (website rumah makan). Memakai gaya aplikasi, di atas tema website apa pun. */
export function CustomerAuthModal({ open, onClose, ...rest }: { open: boolean; onClose: () => void } & Parameters<typeof CustomerAuthForm>[0]) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", k);
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", k); document.body.style.overflow = prev; };
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-end justify-center bg-[#160a10]/55 backdrop-blur-sm sm:items-center sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal aria-label="Akun pelanggan" className="anim-rise max-h-[92dvh] w-full overflow-y-auto rounded-t-[28px] bg-paper p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-ink shadow-[var(--shadow-3)] sm:max-w-[440px] sm:rounded-[28px] sm:p-7">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-[0.72rem] font-semibold tracking-[0.18em] text-brass uppercase">{rest.restoName}</p>
            <h2 className="font-display text-[1.75rem] leading-tight">Akun pelanggan</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Tutup" className="grid size-10 shrink-0 place-items-center rounded-full text-ink-2 transition hover:bg-paper-2 hover:text-ink"><X size={19} /></button>
        </div>
        <CustomerAuthForm {...rest} />
      </div>
    </div>,
    document.body,
  );
}
