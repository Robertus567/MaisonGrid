import { useState } from "react";
import { moneyShort, money, cx } from "../lib/format";

/** Grafik batang ringan (SVG). Palet tervalidasi: masuk #1f7f5c, keluar #b5562a; identitas juga lewat legenda + tooltip + tabel. */
export const SERIES = { in: "#1f7f5c", out: "#b5562a" };
export interface BarDatum { label: string; full: string; values: number[] }

export function Bars({ data, series, height = 200, highlightLast }: { data: BarDatum[]; series: { name: string; color: string }[]; height?: number; highlightLast?: boolean }) {
  const [hover, setHover] = useState<number | null>(null);
  // belum ada transaksi: pakai skala Rp 100 rb supaya label sumbu tidak dobel (0 · 1 · 1)
  const max = Math.max(0, ...data.flatMap((d) => d.values)) || 100_000;
  const nice = niceMax(max);
  const W = 100 / data.length;
  const ticks = [0, 0.5, 1].map((k) => nice * k);
  return (
    <figure className="m-0">
      {series.length > 1 && (
        <figcaption className="mb-2 flex flex-wrap gap-4 text-[0.8125rem] text-ink-2">
          {series.map((s) => <span key={s.name} className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: s.color }} />{s.name}</span>)}
        </figcaption>
      )}
      <div className="relative flex gap-2" style={{ height }}>
        <div className="flex w-12 shrink-0 flex-col-reverse justify-between pb-6 text-right text-[0.6875rem] text-ink-3 num">{ticks.map((t) => <span key={t} className="-mb-1.5">{moneyShort(t).replace("Rp ", "")}</span>)}</div>
        <div className="relative flex-1">
          <div className="absolute inset-x-0 top-0 bottom-6">
            {ticks.map((t) => <div key={t} className="absolute inset-x-0 border-t border-line" style={{ bottom: `${(t / nice) * 100}%` }} />)}
            <div className="absolute inset-0 flex">
              {data.map((d, i) => (
                <div key={i} className="relative flex h-full items-end justify-center gap-[2px]" style={{ width: `${W}%` }}
                  onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} tabIndex={0}
                  aria-label={`${d.full}: ${series.map((s, k) => `${s.name} ${money(d.values[k])}`).join(", ")}`}>
                  {hover === i && <div className="absolute inset-y-0 inset-x-[8%] rounded-sm bg-ink/[0.04]" />}
                  {d.values.map((v, k) => (
                    <div key={k} className="relative w-full max-w-[22px] rounded-t-[4px] transition-[height] duration-500"
                      style={{ height: `${(v / nice) * 100}%`, minHeight: v > 0 ? 2 : 0, background: series[k].color, opacity: highlightLast && i !== data.length - 1 && hover !== i ? 0.55 : 1 }} />
                  ))}
                  {hover === i && (
                    <div role="tooltip" className={cx("pointer-events-none absolute bottom-full z-10 mb-2 w-max rounded-md bg-ink px-3 py-2 text-[0.75rem] text-white shadow-lg", i > data.length / 2 ? "right-0" : "left-0")}>
                      <p className="font-semibold">{d.full}</p>
                      {series.map((s, k) => <p key={k} className="flex items-center gap-1.5 num"><span className="size-2 rounded-sm" style={{ background: s.color }} />{s.name}: {money(d.values[k])}</p>)}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
          <div className="absolute inset-x-0 bottom-0 flex h-5 text-[0.6875rem] text-ink-3">
            {data.map((d, i) => <span key={i} className="truncate text-center" style={{ width: `${W}%` }}>{data.length > 10 && i % 2 && i !== data.length - 1 ? "" : d.label}</span>)}
          </div>
        </div>
      </div>
    </figure>
  );
}
function niceMax(m: number) {
  const p = Math.pow(10, Math.floor(Math.log10(m)));
  for (const k of [1, 2, 2.5, 5, 10]) if (k * p >= m) return k * p;
  return 10 * p;
}
