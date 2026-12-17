import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Store, Sparkles, Building2, LogIn } from "lucide-react";
import { useWs, DEMO_PASSWORD } from "../../store/ws";
import { Button, Field, Input, Stepper, Switch } from "../../ui/kit";
import { Logo } from "../../ui/Logo";
import { DomainError } from "../../domain/reducer";

export default function Start() {
  const nav = useNavigate();
  const createDemo = useWs((s) => s.createDemo);
  const createFresh = useWs((s) => s.createFresh);
  const [busy, setBusy] = useState<"demo" | "fresh" | null>(null);
  const [step, setStep] = useState<"choose" | "form" | "join">("choose");
  const [f, setF] = useState({ name: "", ownerName: "", ownerEmail: "", password: "", password2: "", floors: 1, tables: 6, withSampleMenu: true });
  const [code, setCode] = useState("");
  const boot = useWs((s) => s.boot);
  const join = async (e: React.FormEvent) => {
    e.preventDefault();
    const c = code.trim().toLowerCase().replace(/^.*[?&]ws=/, "").replace(/[^a-z0-9]/g, "");
    if (c.length < 8) { setErr({ code: "Kode rumah makan 8–24 huruf/angka. Lihat di Pengaturan › Perangkat milik pemilik." }); return; }
    setBusy("fresh");
    await boot(c);
    setBusy(null);
    if (useWs.getState().ws?.id === c) nav("/app/masuk");
    else setErr({ code: "Rumah makan dengan kode ini tidak ditemukan." });
  };
  const [err, setErr] = useState<Record<string, string>>({});

  const demo = async () => {
    setBusy("demo");
    await createDemo();
    nav("/app/masuk");
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (f.name.trim().length < 3) er.name = "Tulis nama rumah makan, minimal 3 huruf.";
    if (f.ownerName.trim().length < 2) er.ownerName = "Tulis nama pemilik, minimal 2 huruf.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.ownerEmail.trim())) er.ownerEmail = "Tulis email yang valid, misal nama@gmail.com.";
    if (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) er.password = "Minimal 8 karakter, berisi huruf dan angka.";
    else if (f.password !== f.password2) er.password2 = "Kata sandi tidak sama.";
    setErr(er);
    if (Object.keys(er).length) return;
    setBusy("fresh");
    try {
      await createFresh({ name: f.name, ownerName: f.ownerName, ownerEmail: f.ownerEmail, password: f.password, floors: f.floors, tables: f.tables, withSampleMenu: f.withSampleMenu });
      nav("/app");
    } catch (e) {
      if (e instanceof DomainError) setErr({ name: e.message });
      setBusy(null);
    }
  };

  return (
    <div className="min-h-dvh bg-paper">
      <header className="mx-auto flex h-16 max-w-[1100px] items-center justify-between px-5">
        <Link to="/" aria-label="Beranda MaisonGrid"><Logo /></Link>
        <Link to="/" className="text-[0.875rem] font-semibold text-ink-2 hover:text-ink">Kembali ke beranda</Link>
      </header>
      <main className="mx-auto max-w-[1100px] px-5 pt-6 pb-16 md:pt-12">
        {step === "choose" ? (
          <>
            <p className="text-[0.75rem] font-bold tracking-[0.14em] uppercase text-brass">Mulai</p>
            <h1 className="mt-1 max-w-[18ch] text-[2.25rem] leading-[1.05] font-semibold md:text-[3rem]">Masuk ke rumah makanmu.</h1>
            <p className="mt-3 max-w-[56ch] text-[1.0625rem] text-ink-2">Coba rumah makan contoh tanpa mendaftar, buat milikmu sendiri dalam satu menit, atau masuk ke rumah makan tempatmu bekerja.</p>
            <div className="mt-8 grid gap-4 md:grid-cols-2">
              <button type="button" onClick={demo} disabled={!!busy} className="group card flex flex-col p-6 text-left transition hover:border-forest hover:shadow-[var(--shadow-2)] md:p-7">
                <span className="grid size-11 place-items-center rounded-md bg-forest text-brass-2"><Store size={22} /></span>
                <span className="mt-5 font-display text-[1.6rem] font-semibold leading-tight">Coba Maison Céleste</span>
                <span className="mt-2 text-[0.9375rem] text-ink-2">Rumah makan contoh yang sedang buka: ada tamu makan, pesanan di dapur, satu menu habis, dan riwayat penjualan 14 hari. Cocok untuk mencoba alur dari pesan sampai bayar.</span>
                <span className="mt-4 flex flex-wrap gap-2 text-[0.75rem] font-semibold text-ink-2">
                  {["2 lantai · 12 meja", "18 menu dengan resep", "7 staf, 5 peran"].map((t) => <span key={t} className="rounded-full bg-paper-2 px-2.5 py-1">{t}</span>)}
                </span>
                <span className="mt-6 inline-flex items-center gap-2 font-semibold text-forest">{busy === "demo" ? "Menyiapkan…" : "Masuk ke rumah makan contoh"}<ArrowRight size={18} className="transition group-hover:translate-x-1" /></span>
              </button>
              <button type="button" onClick={() => setStep("form")} disabled={!!busy} className="group card flex flex-col p-6 text-left transition hover:border-forest hover:shadow-[var(--shadow-2)] md:p-7">
                <span className="grid size-11 place-items-center rounded-md bg-brass-soft text-brass"><Building2 size={22} /></span>
                <span className="mt-5 font-display text-[1.6rem] font-semibold leading-tight">Buat rumah makan sendiri</span>
                <span className="mt-2 text-[0.9375rem] text-ink-2">Mulai dari 1 lantai. Lantai, meja, menu, dan bahan bisa ditambah kapan saja dari Pengaturan, bahkan sampai puluhan lantai.</span>
                <span className="mt-auto pt-6 inline-flex items-center gap-2 font-semibold text-forest">Isi data usaha<ArrowRight size={18} className="transition group-hover:translate-x-1" /></span>
              </button>
            </div>
            <button type="button" onClick={() => setStep("join")} className="group card mt-4 flex w-full items-center gap-4 p-4 text-left transition hover:border-forest md:p-5">
              <span className="grid size-11 shrink-0 place-items-center rounded-md bg-paper-2 text-forest"><LogIn size={20} /></span>
              <span className="min-w-0 flex-1"><span className="block font-semibold">Saya staf, masuk ke rumah makan</span><span className="block text-[0.875rem] text-ink-2">Pakai kode rumah makan dari pemilik, lalu email dan kata sandimu.</span></span>
              <ArrowRight size={18} className="text-ink-3 transition group-hover:translate-x-1 group-hover:text-forest" />
            </button>
            <p className="mt-6 text-[0.8125rem] text-ink-3">Data tersimpan di server MaisonGrid sehingga bisa dibuka dari HP tamu, tablet dapur, dan laptop kasir sekaligus. Kode rumah makan ada di Pengaturan → Perangkat.</p>
          </>
        ) : step === "join" ? (
          <form onSubmit={join} noValidate className="mx-auto max-w-[480px]">
            <button type="button" onClick={() => setStep("choose")} className="mb-5 inline-flex items-center gap-1.5 text-[0.875rem] font-semibold text-ink-2 hover:text-ink"><ArrowLeft size={16} />Pilihan lain</button>
            <h1 className="text-[2rem] leading-tight font-semibold">Masuk ke rumah makan</h1>
            <p className="mt-2 text-ink-2">Tempel kode atau tautan staf dari pemilik. Setelah itu kamu masuk dengan email dan kata sandi.</p>
            <div className="card mt-6 grid gap-5 p-5">
              <Field label="Kode rumah makan" required htmlFor="cd" error={err.code}>
                <Input id="cd" value={code} invalid={!!err.code} onChange={(e) => { setCode(e.target.value); setErr({}); }} placeholder="Contoh: k3x9p2m7qa" autoCapitalize="none" />
              </Field>
            </div>
            <Button type="submit" size="lg" className="mt-6" block loading={busy === "fresh"} icon={<ArrowRight size={18} />}>Lanjut</Button>
          </form>
        ) : (
          <form onSubmit={submit} noValidate className="mx-auto max-w-[560px]">
            <button type="button" onClick={() => setStep("choose")} className="mb-5 inline-flex items-center gap-1.5 text-[0.875rem] font-semibold text-ink-2 hover:text-ink"><ArrowLeft size={16} />Pilihan lain</button>
            <h1 className="text-[2rem] leading-tight font-semibold md:text-[2.5rem]">Data rumah makanmu</h1>
            <p className="mt-2 text-ink-2">Cukup data dasar dan akun pemilik. Sisanya bisa dilengkapi nanti.</p>
            <div className="card mt-6 grid gap-5 p-5 md:p-6">
              <Field label="Nama rumah makan" required htmlFor="nm" error={err.name} hint="Tampil di struk, layar tamu, dan website.">
                <Input id="nm" value={f.name} onChange={(e) => { setF({ ...f, name: e.target.value }); setErr({ ...err, name: "" }); }} placeholder="Contoh: Warung Bu Sri" invalid={!!err.name} maxLength={60} />
              </Field>
              <Field label="Nama pemilik" required htmlFor="ow" error={err.ownerName} hint="Kamu masuk sebagai pemilik. Staf lain bisa ditambah di menu Tim.">
                <Input id="ow" value={f.ownerName} onChange={(e) => { setF({ ...f, ownerName: e.target.value }); setErr({ ...err, ownerName: "" }); }} placeholder="Contoh: Sri Wahyuni" invalid={!!err.ownerName} maxLength={40} />
              </Field>
              <Field label="Email pemilik" required htmlFor="oe" error={err.ownerEmail} hint="Dipakai untuk masuk.">
                <Input id="oe" type="email" autoComplete="email" value={f.ownerEmail} onChange={(e) => { setF({ ...f, ownerEmail: e.target.value }); setErr({ ...err, ownerEmail: "" }); }} placeholder="nama@gmail.com" invalid={!!err.ownerEmail} />
              </Field>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Kata sandi" required htmlFor="p1" error={err.password} hint={err.password ? undefined : "Min. 8 karakter, huruf & angka."}>
                  <Input id="p1" type="password" autoComplete="new-password" value={f.password} onChange={(e) => { setF({ ...f, password: e.target.value }); setErr({ ...err, password: "" }); }} invalid={!!err.password} />
                </Field>
                <Field label="Ulangi kata sandi" required htmlFor="p2" error={err.password2}>
                  <Input id="p2" type="password" autoComplete="new-password" value={f.password2} onChange={(e) => { setF({ ...f, password2: e.target.value }); setErr({ ...err, password2: "" }); }} invalid={!!err.password2} />
                </Field>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Jumlah lantai" hint="Lift otomatis tersedia bila lebih dari 1.">
                  <Stepper label="jumlah lantai" value={f.floors} min={1} max={20} onChange={(n) => setF({ ...f, floors: n })} />
                </Field>
                <Field label="Meja per lantai" hint="Kode meja dibuat otomatis: A1, A2, …">
                  <Stepper label="meja per lantai" value={f.tables} min={1} max={40} onChange={(n) => setF({ ...f, tables: n })} />
                </Field>
              </div>
              <div className="rounded-md border border-line bg-paper p-4">
                <Switch checked={f.withSampleMenu} onChange={(v) => setF({ ...f, withSampleMenu: v })} label="Isi dengan menu & bahan contoh" desc="18 menu masakan rumahan lengkap dengan resep dan 26 bahan. Bisa diubah atau dihapus nanti." />
              </div>
            </div>
            <Button type="submit" size="lg" className="mt-6" block loading={busy === "fresh"} icon={<Sparkles size={18} />}>Buka rumah makan</Button>
          </form>
        )}
      </main>
    </div>
  );
}

/** Mode coba: membuka rumah makan contoh (dipakai ulang di perangkat ini) lalu langsung masuk sebagai pemilik,
    atau ke layar pilih peran untuk mencoba sebagai karyawan. Tidak perlu mendaftar. */
export function TryDemo({ staff }: { staff?: boolean }) {
  const nav = useNavigate();
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      const st = useWs.getState();
      let id: string | null = null;
      try { id = localStorage.getItem("mg:demo"); } catch {}
      const fresh = () => { const w = useWs.getState(); return w.status === "ready" && !!w.ws?.demo && !!w.ws.staff.find((x) => x.id === "s-owner")?.email; };
      if (id) { await st.boot(id); if (!fresh()) id = null; }
      if (!id) { id = await st.createDemo(); try { localStorage.setItem("mg:demo", id); } catch {} }
      if (staff) { await useWs.getState().logout(); nav("/app/masuk", { replace: true }); return; }
      const owner = useWs.getState().ws?.staff.find((x) => x.id === "s-owner");
      const r = owner?.email ? await useWs.getState().login(owner.email, DEMO_PASSWORD) : { ok: false };
      nav(r.ok ? "/app" : "/app/masuk", { replace: true });
    })();
  }, [nav, staff]);
  return (
    <div className="grid min-h-dvh place-items-center bg-night text-[#f7ead9]">
      <div className="anim-rise text-center">
        <span className="mx-auto block w-fit anim-pulse"><Logo invert /></span>
        <p className="mt-6 font-display text-[1.6rem] italic">Menyiapkan rumah makan contoh…</p>
        <p className="mt-2 text-[0.9375rem] text-[#d4bfae]">{staff ? "Sebentar lagi kamu memilih akun karyawan." : "Kamu akan masuk sebagai pemilik, Kenneth Wijaya."}</p>
      </div>
    </div>
  );
}
