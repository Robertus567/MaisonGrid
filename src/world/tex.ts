import { useEffect, useMemo } from "react";
import * as THREE from "three";

/** Tekstur dari kanvas 2D, digambar ulang saat font siap. */
export function useCanvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, deps: unknown[]) {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [w, h]);
  useEffect(() => {
    const g = (tex.image as HTMLCanvasElement).getContext("2d")!;
    const paint = () => { g.clearRect(0, 0, w, h); draw(g); tex.needsUpdate = true; };
    paint();
    let live = true;
    document.fonts?.ready.then(() => live && paint());
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tex, ...deps]);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}
export const SERIF = '"Newsreader Variable", Georgia, serif';
export const SANS = '"Instrument Sans Variable", system-ui, sans-serif';

export { hasWebGL, isMobile } from "./env";
