import { useEffect } from "react";
import { CloudOff } from "lucide-react";
import { useWs } from "../store/ws";

/** Pita kecil saat koneksi ke server putus. Perubahan tetap disimpan sementara di perangkat
 *  dan terkirim otomatis begitu online lagi; menutup tab sebelum itu memunculkan peringatan. */
export function OfflineBar() {
  const offline = useWs((s) => s.offline && s.mode === "cloud");
  const waiting = useWs((s) => s.queue.length);

  useEffect(() => {
    if (!waiting) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [waiting]);

  if (!offline) return null;
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+12px)] z-[110] flex justify-center px-3 md:top-[14px]">
      <p className="flex max-w-full items-center gap-2 rounded-full bg-[#3a2a10] px-4 py-2 text-[0.8125rem] font-semibold text-[#ffe7b3] shadow-[var(--shadow-2)]">
        <CloudOff size={15} className="shrink-0" />
        <span className="truncate">{waiting ? `Offline · ${waiting} perubahan menunggu dikirim` : "Offline · menunggu koneksi"}</span>
      </p>
    </div>
  );
}
