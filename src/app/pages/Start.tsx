import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useWs, DEMO_PASSWORD, ensureDemo } from "../../store/ws";
import { Logo } from "../../ui/Logo";

/** Mode coba: membuka rumah makan contoh (dipakai ulang di perangkat ini) lalu langsung masuk sebagai pemilik,
    atau ke layar pilih peran untuk mencoba sebagai karyawan. Tidak perlu mendaftar. */
export function TryDemo({ staff }: { staff?: boolean }) {
  const nav = useNavigate();
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      await ensureDemo();
      if (staff) { await useWs.getState().logout(); nav(`/masuk?ws=${useWs.getState().ws?.id}`, { replace: true }); return; }
      const owner = useWs.getState().ws?.staff.find((x) => x.id === "s-owner");
      const r = owner?.email ? await useWs.getState().login(owner.email, DEMO_PASSWORD) : { ok: false };
      nav(r.ok ? "/app" : `/masuk?ws=${useWs.getState().ws?.id}`, { replace: true });
    })();
  }, [nav, staff]);
  return (
    <div className="grid min-h-dvh place-items-center bg-night text-[#f7ead9]">
      <div className="anim-rise text-center">
        <span className="mx-auto block w-fit anim-pulse"><Logo invert /></span>
        <p className="mt-6 font-display text-[1.6rem] italic">Menyiapkan rumah makan contoh…</p>
        <p className="mt-2 text-[0.9375rem] text-[#d4bfae]">{staff ? "Sebentar lagi kamu memilih akun karyawan." : "Kamu akan masuk sebagai pemilik, Jap Robertus."}</p>
      </div>
    </div>
  );
}
