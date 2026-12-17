export function hasWebGL() {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; }
}
export const isMobile = () => typeof window !== "undefined" && (matchMedia("(pointer: coarse)").matches || window.innerWidth < 760);
