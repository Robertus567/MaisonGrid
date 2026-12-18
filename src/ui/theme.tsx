import { create } from "zustand";
import { Moon, Sun } from "lucide-react";
import { useMood } from "../world/mood";
import { cx } from "../lib/format";

/** Tema tampilan terang/gelap. Disimpan di perangkat; kelas `dark` sudah dipasang di index.html sebelum React jalan (tanpa kedip). */
const KEY = "mg:theme";
function initial(): boolean {
  try {
    return localStorage.getItem(KEY) === "dark";
  } catch { return false; }
}
function apply(dark: boolean, animate: boolean) {
  const el = document.documentElement;
  if (animate) { el.classList.add("theme-anim"); setTimeout(() => el.classList.remove("theme-anim"), 450); }
  el.classList.toggle("dark", dark);
}

export const useTheme = create<{ dark: boolean; set: (dark: boolean) => void }>((set) => {
  const dark = initial();
  if (typeof document !== "undefined") apply(dark, false);
  return {
    dark,
    set: (d) => {
      set({ dark: d });
      apply(d, true);
      try { localStorage.setItem(KEY, d ? "dark" : "light"); } catch {}
      // ruang 3D ikut: gelap = suasana malam
      useMood.getState().set({ night: d });
    },
  };
});

/** Tombol bulan/matahari untuk navbar. */
export function ThemeToggle({ className, tone = "light" }: { className?: string; tone?: "light" | "glass" }) {
  const { dark, set } = useTheme();
  return (
    <button type="button" onClick={() => set(!dark)} aria-pressed={dark}
      aria-label={dark ? "Ganti ke mode terang" : "Ganti ke mode gelap"} title={dark ? "Mode gelap aktif · klik untuk mode terang" : "Mode terang aktif · klik untuk mode gelap"}
      className={cx("relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-full transition-colors",
        dark ? "bg-[#2a1a3a] text-[#f3d48a]" : tone === "glass" ? "text-white hover:bg-white/15" : "text-ink-2 hover:bg-[#f4e6d6]", className)}>
      <Sun size={17} className={cx("absolute transition-all duration-500", dark ? "translate-y-6 rotate-90 opacity-0" : "translate-y-0 rotate-0 opacity-100")} />
      <Moon size={17} className={cx("absolute transition-all duration-500", dark ? "translate-y-0 rotate-0 opacity-100" : "-translate-y-6 -rotate-90 opacity-0")} />
    </button>
  );
}
