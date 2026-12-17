import { create } from "zustand";

/** Suasana ruang 3D: siang/malam dan dekorasi Natal. Disimpan di perangkat. */
export type Mood = { night: boolean; xmas: boolean };
const KEY = "mg:mood";
function initial(): Mood {
  try { const s = localStorage.getItem(KEY); if (s) return JSON.parse(s); } catch {}
  const d = new Date();
  return { night: d.getHours() >= 18 || d.getHours() < 6, xmas: d.getMonth() === 11 };
}
export const useMood = create<Mood & { set: (m: Partial<Mood>) => void }>((set, get) => ({
  ...initial(),
  set: (m) => { set(m); try { const { night, xmas } = get(); localStorage.setItem(KEY, JSON.stringify({ night, xmas })); } catch {} },
}));
