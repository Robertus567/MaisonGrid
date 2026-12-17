import { create } from "zustand";

/* Efek suara mewah tanpa file audio: disintesis langsung dengan Web Audio
   (lonceng kristal, harpa, desir angin). Hemat data dan tetap terdengar halus.
   Bisa dimatikan; pilihan disimpan di perangkat. */
const KEY = "mg:sound";
export const useSound = create<{ on: boolean; toggle: () => void }>((set, get) => ({
  on: typeof localStorage === "undefined" ? true : localStorage.getItem(KEY) !== "0",
  toggle: () => { const on = !get().on; try { localStorage.setItem(KEY, on ? "1" : "0"); } catch {} set({ on }); if (on) play("open"); },
}));

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
function ac() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const C = window.AudioContext || (window as any).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
    master = ctx.createGain(); master.gain.value = 0.5;
    const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

/** Nada lonceng: sinus dasar + harmonik tak selaras yang meluruh cepat (kesan kristal). */
function bell(c: AudioContext, f: number, t: number, vol = 0.12, dur = 1.1) {
  const parts: [number, number][] = [[1, 1], [2.01, 0.35], [3.98, 0.12], [5.4, 0.05]];
  for (const [m, a] of parts) {
    const o = c.createOscillator(); const g = c.createGain();
    o.type = "sine"; o.frequency.value = f * m;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol * a, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur / m ** 0.4);
    o.connect(g); g.connect(master!); o.start(t); o.stop(t + dur + 0.05);
  }
}
/** Petikan harpa lembut: segitiga yang difilter. */
function pluck(c: AudioContext, f: number, t: number, vol = 0.08) {
  const o = c.createOscillator(); const g = c.createGain(); const lp = c.createBiquadFilter();
  o.type = "triangle"; o.frequency.value = f; lp.type = "lowpass"; lp.frequency.setValueAtTime(f * 6, t); lp.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.5);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
  o.connect(lp); lp.connect(g); g.connect(master!); o.start(t); o.stop(t + 1);
}
function whoosh(c: AudioContext, t: number, dur = 1.1, vol = 0.16) {
  const len = Math.floor(c.sampleRate * dur); const buf = c.createBuffer(1, len, c.sampleRate); const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const s = c.createBufferSource(); s.buffer = buf; const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 0.8;
  bp.frequency.setValueAtTime(300, t); bp.frequency.exponentialRampToValueAtTime(2400, t + dur * 0.55); bp.frequency.exponentialRampToValueAtTime(500, t + dur);
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.45); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(bp); bp.connect(g); g.connect(master!); s.start(t); s.stop(t + dur);
}

export type Sfx = "tap" | "open" | "close" | "success" | "error" | "notify" | "whoosh" | "step";
let last = 0;
export function play(kind: Sfx) {
  if (!useSound.getState().on) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + 0.01;
  if (kind === "tap") { if (t - last < 0.06) return; last = t; bell(c, 1760, t, 0.035, 0.35); return; }
  if (kind === "step") { pluck(c, 196 + Math.random() * 20, t, 0.025); return; }
  if (kind === "open") { [1046.5, 1318.5, 1568].forEach((f, i) => pluck(c, f, t + i * 0.055, 0.06)); bell(c, 2093, t + 0.17, 0.05, 0.9); return; }
  if (kind === "close") { [1568, 1174.7].forEach((f, i) => pluck(c, f, t + i * 0.06, 0.05)); return; }
  if (kind === "success") { [784, 987.8, 1174.7, 1568].forEach((f, i) => bell(c, f, t + i * 0.07, 0.07, 1.4)); return; }
  if (kind === "error") { bell(c, 392, t, 0.08, 0.6); bell(c, 370, t + 0.12, 0.07, 0.7); return; }
  if (kind === "notify") { bell(c, 1318.5, t, 0.08, 1); bell(c, 1975.5, t + 0.13, 0.07, 1.3); return; }
  if (kind === "whoosh") { whoosh(c, t); bell(c, 2637, t + 0.5, 0.03, 1.2); return; }
}

/** Ketukan halus untuk setiap tombol/tautan; dipasang sekali di akar aplikasi. */
export function installTapSound() {
  if (typeof window === "undefined") return;
  window.addEventListener("pointerdown", (e) => {
    const el = (e.target as HTMLElement | null)?.closest?.("button, a, [role=tab], [role=radio], summary, select");
    if (el && !(el as HTMLButtonElement).disabled && !el.closest("[data-silent]")) play("tap");
  }, { passive: true, capture: true });
}
