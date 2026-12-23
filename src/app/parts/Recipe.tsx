import { useEffect, useState } from "react";
import { PlayCircle, MonitorSmartphone, ExternalLink, ListOrdered, Scale } from "lucide-react";
import type { Ingredient, MenuItem } from "../../domain/types";
import { getVideo, youtubeEmbed } from "../../lib/videoStore";
import { qtyUnit } from "../../lib/format";

/** Pemutar video tutorial: YouTube, file MP4, contoh demo, atau unggahan di perangkat ini. */
export function VideoPlayer({ src, title }: { src: string; title: string }) {
  const [local, setLocal] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    if (!src.startsWith("local:")) return;
    let url = "";
    getVideo(src.slice(6)).then((b) => { if (b) { url = URL.createObjectURL(b); setLocal(url); } else setMissing(true); });
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [src]);
  const yt = youtubeEmbed(src);
  const box = "aspect-video w-full overflow-hidden rounded-xl border border-[#d4a857]/40 bg-[#160b11] shadow-[0_18px_40px_-24px_rgba(74,15,36,.8)]";
  if (yt) return <iframe className={box} src={yt} title={`Video tutorial ${title}`} allow="accelerometer; encrypted-media; picture-in-picture" allowFullScreen loading="lazy" />;
  if (/^https:\/\/(drive\.google\.com|vimeo\.com)\//.test(src))
    return <a href={src} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-line bg-card px-4 py-3 font-semibold text-forest hover:border-forest"><ExternalLink size={16} />Buka video tutorial</a>;
  if (src.startsWith("local:")) {
    if (missing) return <p className="flex items-start gap-2 rounded-xl border border-dashed border-line-2 bg-paper px-4 py-3 text-[0.875rem] text-ink-2"><MonitorSmartphone size={16} className="mt-0.5 shrink-0" />Video ini diunggah dari perangkat lain dan hanya tersimpan di sana. Tambahkan tautan video agar bisa diputar di semua perangkat.</p>;
    if (!local) return <div className={box + " animate-pulse"} />;
    return <video className={box} src={local} controls playsInline preload="metadata" aria-label={`Video tutorial ${title}`} />;
  }
  return <video className={box} src={src} controls playsInline preload="metadata" aria-label={`Video tutorial ${title}`} />;
}

/** Isi resep: takaran per porsi, langkah memasak, dan video (bila ada). */
export function RecipeBody({ m, ings, qty = 1 }: { m: MenuItem; ings: Map<string, Ingredient>; qty?: number }) {
  return (
    <div className="grid gap-5">
      {m.video && (
        <section aria-label="Video tutorial" className="grid gap-2">
          <h3 className="flex items-center gap-2 font-sans text-[0.875rem] font-semibold tracking-normal"><PlayCircle size={16} className="text-[#a8772f]" />Video tutorial</h3>
          <VideoPlayer src={m.video} title={m.name} />
        </section>
      )}
      <section className="grid gap-2">
        <h3 className="flex items-center gap-2 font-sans text-[0.875rem] font-semibold tracking-normal"><Scale size={16} className="text-[#a8772f]" />{qty > 1 ? `Bahan untuk ${qty} porsi` : "Bahan per porsi"}</h3>
        <ul className="grid gap-x-4 rounded-xl border border-line bg-card sm:grid-cols-2">
          {m.recipe.map((r) => { const g = ings.get(r.ingredientId); return (
            <li key={r.ingredientId} className="flex items-baseline justify-between gap-3 border-b border-line px-3 py-2 text-[0.9rem] last:border-0 sm:[&:nth-last-child(2):nth-child(odd)]:border-0">
              <span className="min-w-0 truncate">{g?.name || "Bahan terhapus"}</span><span className="shrink-0 num text-ink-2">{g ? qtyUnit(r.qty * qty, g.unit) : r.qty}</span>
            </li>); })}
          {!m.recipe.length && <li className="px-3 py-3 text-[0.875rem] text-ink-3">Belum ada resep. Stok tidak akan terpotong untuk menu ini.</li>}
        </ul>
      </section>
      {!!m.steps?.length && (
        <section className="grid gap-2">
          <h3 className="flex items-center gap-2 font-sans text-[0.875rem] font-semibold tracking-normal"><ListOrdered size={16} className="text-[#a8772f]" />Cara memasak</h3>
          <ol className="grid gap-2">
            {m.steps.map((s, i) => (
              <li key={i} className="flex gap-3 rounded-xl bg-paper px-3 py-2.5 text-[0.9rem] leading-relaxed">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,#f6e7bf,#c09248)] text-[0.75rem] font-bold text-[#2a180c] num">{i + 1}</span>
                <span>{s}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
