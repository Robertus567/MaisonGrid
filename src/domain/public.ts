import type { MenuItem, WorkspaceState } from "./types.js";
import { availabilityAll } from "./logic.js";

/** Data yang boleh dilihat publik: tanpa resep, stok, keuangan, atau data staf. */
export type PublicMenu = MenuItem & { portions: number };
export interface PublicView { id: string; settings: WorkspaceState["settings"]; site: WorkspaceState["site"]; menu: PublicMenu[]; floors: WorkspaceState["floors"] }

export function publicView(s: WorkspaceState): PublicView {
  const avail = availabilityAll(s);
  return {
    id: s.id,
    settings: s.settings,
    site: s.site,
    menu: s.menu.filter((m) => m.active).map((m) => ({ ...m, recipe: [], steps: undefined, video: undefined, portions: Math.min(avail[m.id]?.portions ?? 0, 99) })),
    floors: s.floors,
  };
}
