import type { MenuItem, WorkspaceState } from "./types.js";
import { availabilityAll } from "./logic.js";

/** Data yang boleh dilihat publik: tanpa resep, stok, keuangan, atau data staf. */
export type PublicMenu = MenuItem & { portions: number };
/** Kondisi ruang makan langsung untuk widget restoran virtual 3D: hanya meja, jumlah tamu, dan status makan (tanpa nama/harga). */
export interface PublicLive { tables: WorkspaceState["tables"]; bills: WorkspaceState["bills"]; orders: WorkspaceState["orders"]; bookings?: NonNullable<WorkspaceState["bookings"]>; at: number }
export interface PublicView { id: string; settings: WorkspaceState["settings"]; site: WorkspaceState["site"]; menu: PublicMenu[]; floors: WorkspaceState["floors"]; live?: PublicLive }

export function publicLive(s: WorkspaceState, now = Date.now()): PublicLive {
  const bills = s.bills
    .filter((b) => b.type === "dinein" && b.tableId && b.status !== "void" && (!b.leftAt || now - b.leftAt < 45000))
    .map((b) => ({ id: b.id, no: "", type: b.type, tableId: b.tableId, guestName: "", guests: b.guests, status: b.status, openedAt: b.openedAt, openedBy: "", leftAt: b.leftAt }));
  const ids = new Set(bills.map((b) => b.id));
  const orders = s.orders.filter((o) => ids.has(o.billId) && o.status !== "rejected").map((o) => ({
    id: o.id, no: "", billId: o.billId, source: o.source, createdBy: "", status: o.status, createdAt: o.createdAt, note: "",
    items: o.items.map((i) => ({ id: i.id, menuId: i.menuId, name: i.name, price: 0, qty: i.qty, note: "", status: i.status, at: { queued: i.at.queued } })),
  }));
  // booking aktif: hanya meja, jam, dan jumlah tamu (tanpa nama/kontak) supaya meja yang dipesan tampil "Dipesan"
  const bookings = (s.bookings || []).filter((b) => b.status === "booked" && b.at > now - 2 * 3600e3).map((b) => ({
    id: b.id, no: "", customerId: "", name: "", phone: "", email: "", tableId: b.tableId, party: b.party, at: b.at, note: "", status: b.status, createdAt: 0, lines: [], pay: b.pay,
  }));
  return { tables: s.tables.map((t) => ({ ...t })), bills, orders, bookings, at: now };
}

export function publicView(s: WorkspaceState): PublicView {
  const avail = availabilityAll(s);
  return {
    id: s.id,
    settings: s.settings,
    site: s.site,
    menu: s.menu.filter((m) => m.active).map((m) => ({ ...m, recipe: [], steps: undefined, video: undefined, portions: Math.min(avail[m.id]?.portions ?? 0, 99) })),
    floors: s.floors,
    live: publicLive(s),
  };
}
