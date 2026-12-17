import type { WorkspaceState } from "../domain/types";
export const origin = () => (typeof location !== "undefined" ? location.origin : "");
export const siteUrl = (ws: Pick<WorkspaceState, "id" | "settings">) => `/s/${ws.settings.slug || "rumah-makan"}-${ws.id}`;
export const guestUrl = (wsId: string, tableId?: string) => `/tamu/${wsId}${tableId ? `?meja=${tableId}` : ""}`;
export const staffUrl = (wsId: string) => `/app/masuk?ws=${wsId}`;
/** "/s/lembayung-abc123xyz9" -> id workspace */
export const idFromSiteParam = (p: string) => p.slice(p.lastIndexOf("-") + 1);
