import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, LogIn, Smartphone, KeyRound } from "lucide-react";
import { useWs, DEMO_PASSWORD } from "../../store/ws";
import { ROLE_LABEL } from "../../domain/roles";
import type { Role } from "../../domain/types";
import { Logo } from "../../ui/Logo";
import { Avatar } from "../Shell";
import { Button, Field, Input } from "../../ui/kit";

const ORDER: Role[] = ["owner", "deputy", "cashier", "chef", "waiter"];

/* Halaman masuk staf: email + kata sandi. Akses tiap orang mengikuti perannya di menu Tim.
   Di rumah makan contoh tersedia daftar akun contoh supaya juri bisa berpindah peran dengan satu klik. */
export default function Who() {
  const ws = useWs((s) => s.ws)!;
  const login = useWs((s) => s.login);
  const leave = useWs((s) => s.leave);
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState<{ email?: string; pw?: string; form?: string }>({});
  const [busy, setBusy] = useState<string | null>(null);

  const go = async (em: string, p: string, key: string) => {
    setBusy(key);
    const r = await login(em, p);
    setBusy(null);
    if (r.ok) nav("/app", { replace: true });
    else setErr({ form: r.error });
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: typeof err = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) er.email = "Tulis email yang terdaftar, misal nama@rumahmakan.id.";
    if (!pw) er.pw = "Tulis kata sandimu.";
    setErr(er);
    if (!er.email && !er.pw) go(email, pw, "form");
  };
  const demoPeople = ws.demo ? ORDER.flatMap((r) => ws.staff.filter((s) => s.role === r && s.active && !s.removed && s.email)) : [];

  return (
    <div className="min-h-dvh bg-paper lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      {/* Panel merek */}
      <aside className="relative hidden overflow-hidden bg-[radial-gradient(120%_90%_at_20%_10%,#5e1429,#2a0d18_60%,#160b11)] p-10 text-[#f6ecdd] lg:flex lg:flex-col">
        <Link to="/" aria-label="Beranda MaisonGrid"><Logo invert /></Link>
        <div className="mt-auto">
          <p className="text-[0.75rem] font-semibold tracking-[0.24em] uppercase text-[#d4a857]">Ruang kerja</p>
          <h1 className="mt-3 font-display text-[3rem] leading-[1.02] font-medium text-[#fffaf3]">{ws.settings.name}</h1>
          <p className="mt-4 max-w-[40ch] text-[1rem] leading-relaxed text-[#e8d7c0]">Masuk dengan akunmu. Setiap peran langsung melihat ruangan dan pekerjaannya sendiri: koki ke dapur, kasir ke meja kasir, pelayan ke ruang makan.</p>
        </div>
        <div aria-hidden className="pointer-events-none absolute -right-24 -bottom-24 size-[420px] rounded-full border border-[#d4a857]/20" />
        <div aria-hidden className="pointer-events-none absolute -right-8 -bottom-8 size-[260px] rounded-full border border-[#d4a857]/25" />
      </aside>

      <main className="mx-auto flex w-full max-w-[560px] flex-col px-5 py-6 md:py-10 lg:justify-center">
        <div className="mb-8 flex items-center justify-between lg:hidden">
          <Link to="/" aria-label="Beranda MaisonGrid"><Logo /></Link>
        </div>
        <p className="text-[0.75rem] font-semibold tracking-[0.2em] uppercase text-brass lg:hidden">{ws.settings.name}</p>
        <h2 className="mt-1 font-display text-[2.25rem] leading-tight font-medium">Masuk</h2>
        <p className="mt-1.5 text-ink-2">Pakai email dan kata sandi yang diberikan pemilik rumah makan.</p>

        <form onSubmit={submit} noValidate className="mt-6 grid gap-4">
          <Field label="Email" htmlFor="em" error={err.email}>
            <Input id="em" type="email" autoComplete="username" value={email} invalid={!!err.email} onChange={(e) => { setEmail(e.target.value); setErr({}); }} placeholder="nama@rumahmakan.id" />
          </Field>
          <Field label="Kata sandi" htmlFor="pw" error={err.pw}>
            <div className="relative">
              <Input id="pw" type={show ? "text" : "password"} autoComplete="current-password" value={pw} invalid={!!err.pw} onChange={(e) => { setPw(e.target.value); setErr({}); }} className="pr-12" />
              <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} className="absolute inset-y-0 right-1 my-auto grid size-10 place-items-center rounded-full text-ink-3 hover:text-ink">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
            </div>
          </Field>
          {err.form && <p role="alert" className="rounded-xl border border-bad/30 bg-bad-soft px-3.5 py-2.5 text-[0.875rem] text-bad">{err.form}</p>}
          <Button type="submit" size="lg" block loading={busy === "form"} icon={<LogIn size={18} />}>Masuk</Button>
          <p className="text-[0.8125rem] text-ink-3">Lupa kata sandi? Minta pemilik mengatur ulang dari menu <b className="font-semibold text-ink-2">Tim</b>.</p>
        </form>

        {demoPeople.length > 0 && (
          <section aria-labelledby="demo-h" className="mt-8 rounded-2xl border border-line bg-card p-4 md:p-5">
            <div className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brass-soft text-brass"><KeyRound size={17} /></span>
              <div>
                <h3 id="demo-h" className="font-sans text-[0.95rem] font-semibold">Akun contoh</h3>
                <p className="text-[0.8125rem] text-ink-2">Semua akun memakai kata sandi <code className="rounded bg-paper-2 px-1.5 py-0.5 font-mono text-[0.8rem] text-ink">{DEMO_PASSWORD}</code>. Klik untuk masuk langsung.</p>
              </div>
            </div>
            <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
              {demoPeople.map((p) => (
                <li key={p.id}>
                  <button type="button" disabled={!!busy} onClick={() => { setEmail(p.email!); setPw(DEMO_PASSWORD); go(p.email!, DEMO_PASSWORD, p.id); }}
                    className="group flex w-full items-center gap-2.5 rounded-xl border border-transparent px-2.5 py-2 text-left transition hover:border-line hover:bg-paper disabled:opacity-60">
                    <Avatar name={p.name} size={32} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[0.875rem] font-semibold">{p.name}</span>
                      <span className="block truncate text-[0.75rem] text-ink-3">{ROLE_LABEL[p.role]} · {p.email}</span>
                    </span>
                    {busy === p.id ? <span className="size-4 animate-spin rounded-full border-2 border-forest border-t-transparent" /> : <ArrowRight size={16} className="text-ink-3 transition group-hover:translate-x-0.5 group-hover:text-forest" />}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-6 flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
          <Link to={`/tamu/${ws.id}`} className="inline-flex items-center gap-2 text-[0.9rem] font-semibold text-forest hover:underline"><Smartphone size={17} />Saya tamu, ingin memesan</Link>
          <button type="button" onClick={() => { leave(); nav("/mulai"); }} className="text-[0.875rem] font-semibold text-ink-3 hover:text-ink">Ganti rumah makan</button>
        </div>
      </main>
    </div>
  );
}
