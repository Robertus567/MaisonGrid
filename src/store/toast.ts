import { create } from "zustand";
import { play } from "../lib/sfx";

export type Toast = { id: number; tone: "good" | "bad" | "info" | "warn"; title: string; body?: string; action?: { label: string; href: string } };
let seq = 1;
export const useToasts = create<{ list: Toast[]; push: (t: Omit<Toast, "id">) => void; drop: (id: number) => void }>((set, get) => ({
  list: [],
  push: (t) => {
    const id = seq++;
    play(t.tone === "good" ? "success" : t.tone === "bad" ? "error" : "notify");
    set({ list: [...get().list.slice(-3), { ...t, id }] });
    setTimeout(() => get().drop(id), t.tone === "bad" ? 6500 : 4200);
  },
  drop: (id) => set({ list: get().list.filter((x) => x.id !== id) }),
}));
export const toast = (t: Omit<Toast, "id">) => useToasts.getState().push(t);
