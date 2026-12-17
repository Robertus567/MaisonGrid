import { useNavigate } from "react-router-dom";
import { ArrowRight, Smartphone } from "lucide-react";
import { useWs } from "../../store/ws";
import { ROLE_DUTY, ROLE_LABEL } from "../../domain/roles";
import type { Role } from "../../domain/types";
import { Logo } from "../../ui/Logo";
import { Avatar } from "../Shell";
import { Link } from "react-router-dom";

const ORDER: Role[] = ["owner", "deputy", "cashier", "chef", "waiter"];

/* Satu perangkat bisa dipakai bergantian (misal tablet di kasir). Tidak ada kata sandi di versi demo:
   pemilih peran ini juga yang memudahkan juri berpindah sudut pandang. */
export default function Who() {
  const ws = useWs((s) => s.ws)!;
  const setWho = useWs((s) => s.setWho);
  const leave = useWs((s) => s.leave);
  const nav = useNavigate();
  const pick = (id: string) => { setWho(id); nav("/app"); };
  return (
    <div className="min-h-dvh bg-paper">
      <header className="mx-auto flex h-16 max-w-[1100px] items-center justify-between px-5">
        <Link to="/" aria-label="Beranda MaisonGrid"><Logo /></Link>
        <button type="button" onClick={() => { leave(); nav("/mulai"); }} className="text-[0.875rem] font-semibold text-ink-2 hover:text-ink">Ganti rumah makan</button>
      </header>
      <main className="mx-auto max-w-[1100px] px-5 pt-4 pb-16 md:pt-10">
        <p className="text-[0.75rem] font-bold tracking-[0.14em] uppercase text-brass">{ws.settings.name}</p>
        <h1 className="mt-1 text-[2.1rem] leading-tight font-semibold md:text-[2.75rem]">Siapa yang memakai perangkat ini?</h1>
        <p className="mt-2 max-w-[60ch] text-ink-2">Setiap peran melihat ruang dan menu yang berbeda, sesuai pekerjaannya. Kamu bisa berganti kapan saja lewat foto profil.</p>
        <div className="mt-8 grid gap-6">
          {ORDER.map((role) => {
            const people = ws.staff.filter((s) => s.role === role && s.active);
            if (!people.length) return null;
            return (
              <section key={role} aria-labelledby={`r-${role}`}>
                <div className="mb-2 flex flex-wrap items-baseline gap-x-3">
                  <h2 id={`r-${role}`} className="font-sans text-[1rem] font-semibold tracking-normal">{ROLE_LABEL[role]}</h2>
                  <p className="text-[0.8125rem] text-ink-3">{ROLE_DUTY[role]}</p>
                </div>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {people.map((p) => (
                    <button key={p.id} type="button" onClick={() => pick(p.id)} className="group card flex items-center gap-3 p-3.5 text-left transition hover:border-forest">
                      <Avatar name={p.name} size={40} />
                      <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{p.name}</span><span className="block text-[0.8125rem] text-ink-3">{ROLE_LABEL[p.role]}</span></span>
                      <ArrowRight size={18} className="text-ink-3 transition group-hover:translate-x-0.5 group-hover:text-forest" />
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
          <section className="rounded-lg border border-dashed border-line-2 bg-card/60 p-4 md:p-5">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-md bg-brass-soft text-brass"><Smartphone size={20} /></span>
                <div>
                  <h2 className="font-sans text-[1rem] font-semibold tracking-normal">Saya tamu</h2>
                  <p className="text-[0.875rem] text-ink-2">Lihat ruangan, pilih meja, pesan dari HP, lalu bayar di kasir. Tamu tidak melihat dapur, gudang, atau keuangan.</p>
                </div>
              </div>
              <Link to={`/tamu/${ws.id}`} className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-md border border-line-2 bg-card px-4 font-semibold hover:border-ink-3">Masuk sebagai tamu<ArrowRight size={16} /></Link>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
