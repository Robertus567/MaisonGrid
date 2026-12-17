import { useMemo } from "react";
import type { WorkspaceState } from "../domain/types";
import { tableState, TABLE_STATE_LABEL } from "../domain/logic";
import { planFor, W, H, TABLE_TONE, TABLE_DOT, type PlacedTable, type Spot } from "./layout";


/** Denah 2D (SVG) dari data yang sama dengan 3D. Ringan, tajam, dan bisa dipakai dengan papan ketik. */
export function Plan2D({ ws, floorId, viewer, onSpot, onTable, badges = {}, pickTable }: { ws: WorkspaceState; floorId: string; viewer: string; onSpot?: (s: Spot) => void; onTable?: (t: PlacedTable) => void; badges?: Partial<Record<string, number>>; pickTable?: string | null }) {
  const floor = ws.floors.find((f) => f.id === floorId) || ws.floors[0];
  const plan = useMemo(() => planFor(floor, ws.tables.filter((t) => t.floorId === floor.id)), [floor, ws.tables]);
  const guest = viewer === "guest";
  const pad = 0.6;
  const key = (fn: () => void) => (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(); } };
  return (
    <svg viewBox={`${-W - pad} ${-H - pad} ${2 * W + 2 * pad} ${2 * H + 2 * pad}`} className="h-full w-full" role="group" aria-label={`Denah ${floor.name}`}>
      <rect x={-W} y={-H} width={2 * W} height={2 * H} fill="#efe6d6" />
      {plan.rooms.filter((r) => r.kind !== "dining").map((r) => {
        const closed = guest && r.staffOnly;
        return (
          <g key={r.id}>
            <rect x={r.x0} y={r.z0} width={r.x1 - r.x0} height={r.z1 - r.z0} fill={closed ? "#8d877b" : r.floor} />
            <text x={(r.x0 + r.x1) / 2} y={r.z0 + 0.75} textAnchor="middle" fontSize={0.5} fontWeight={600} fill={closed ? "#f4efe5" : "#4a4f47"} fontFamily="Instrument Sans Variable, sans-serif">{r.name}{closed ? " · staf" : ""}</text>
          </g>
        );
      })}
      {plan.walls.map((w, i) => <line key={i} x1={w.x0} y1={w.z0} x2={w.x1} y2={w.z1} stroke={w.glass ? "#8fb3b6" : "#3b3a36"} strokeWidth={w.h >= 3 ? 0.22 : 0.14} strokeLinecap="square" />)}
      {plan.doors.map((d, i) => <line key={"d" + i} x1={d.axis === "x" ? d.x - d.w / 2 : d.x} y1={d.axis === "x" ? d.z : d.z - d.w / 2} x2={d.axis === "x" ? d.x + d.w / 2 : d.x} y2={d.axis === "x" ? d.z : d.z + d.w / 2} stroke="#efe6d6" strokeWidth={0.2} />)}
      {plan.level === 1 && <><rect x={-10.9} y={5.25} width={3.8} height={0.75} rx={0.1} fill="#1f4a3a" /><rect x={-8.6} y={-2.78} width={3.2} height={0.55} fill="#5b3a22" /></>}
      {plan.tables.map((pt) => {
        const st = tableState(ws, pt.table);
        const chosen = pickTable === pt.table.id;
        const canPick = !!onTable && (!guest || st === "free" || chosen);
        const s = pt.r * 2.1;
        const fill = chosen ? "#c4974b" : guest ? (st === "free" ? "#cfe0c9" : "#d6d0c4") : TABLE_TONE[st];
        return (
          <g key={pt.table.id} transform={`translate(${pt.x} ${pt.z})`} role={canPick ? "button" : undefined} tabIndex={canPick ? 0 : -1} aria-label={`Meja ${pt.table.code}, ${pt.seats} kursi, ${guest ? (st === "free" ? "kosong" : "terisi") : TABLE_STATE_LABEL[st]}`}
            onClick={() => canPick && onTable?.(pt)} onKeyDown={key(() => canPick && onTable?.(pt))} className={canPick ? "cursor-pointer outline-none [&:focus-visible>rect]:stroke-brass [&:focus-visible>rect]:stroke-[0.12]" : ""}>
            <rect x={-s / 2} y={-s / 2} width={s} height={s} rx={0.18} fill={fill} stroke={guest ? "#9a9387" : TABLE_DOT[st]} strokeWidth={0.06} strokeDasharray={st === "dirty" && !guest ? "0.15 0.1" : undefined} />
            <text y={0.16} textAnchor="middle" fontSize={Math.min(0.48, s * 0.42)} fontWeight={700} fill="#1b1e1a" fontFamily="Instrument Sans Variable, sans-serif">{pt.table.code}</text>
          </g>
        );
      })}
      {plan.spots.filter((s) => !(guest && s.staffOnly)).map((s) => {
        const b = badges[s.area];
        const wpx = s.label.length * 0.27 + 0.9;
        return (
          <g key={s.id} transform={`translate(${s.x} ${s.z})`} role={onSpot ? "button" : undefined} tabIndex={onSpot ? 0 : -1} aria-label={`${s.label}: ${s.desc}`} onClick={() => onSpot?.(s)} onKeyDown={key(() => onSpot?.(s))} className={onSpot ? "cursor-pointer outline-none [&:focus-visible>rect]:stroke-brass-2 [&:focus-visible>rect]:stroke-[0.1]" : ""}>
            <rect x={-wpx / 2} y={-0.36} width={wpx} height={0.72} rx={0.36} fill="#133126" />
            <text y={0.17} textAnchor="middle" fontSize={0.44} fontWeight={600} fill="#fff" fontFamily="Instrument Sans Variable, sans-serif">{s.label}</text>
            {!!b && <g transform={`translate(${wpx / 2} -0.36)`}><circle r={0.3} fill="#b0392a" /><text y={0.12} textAnchor="middle" fontSize={0.34} fontWeight={700} fill="#fff">{b}</text></g>}
          </g>
        );
      })}
      <text x={0} y={H + 0.45} textAnchor="middle" fontSize={0.42} fill="#767b72" fontFamily="Instrument Sans Variable, sans-serif">{plan.level === 1 ? "▲ Pintu masuk dari jalan" : "Depan gedung (jendela kaca)"}</text>
    </svg>
  );
}
