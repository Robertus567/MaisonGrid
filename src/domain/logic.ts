import { DEFAULT_ING_CATS, DEFAULT_UNITS } from "./types.js";
import type {
  Bill, Booking, Ingredient, MenuItem, Order, OrderItem, Table, WorkspaceState, Floor, ItemStatus,
} from "./types.js";

/* ============ Stok & ketersediaan menu ============ */

/** Bahan yang sudah "dipesan" tapi belum dimasak: dicadangkan supaya tidak terjual dua kali. */
export function reservedMap(s: Pick<WorkspaceState, "orders" | "menu" | "bills">): Record<string, number> {
  const res: Record<string, number> = {};
  const menuById = new Map(s.menu.map((m) => [m.id, m]));
  const liveBills = new Set(s.bills.filter((b) => b.status !== "void" && b.status !== "paid").map((b) => b.id));
  for (const o of s.orders) {
    if (o.status === "rejected" || !liveBills.has(o.billId)) continue;
    for (const it of o.items) {
      if (it.status !== "queued") continue;
      const m = menuById.get(it.menuId);
      if (!m) continue;
      for (const r of m.recipe) res[r.ingredientId] = (res[r.ingredientId] || 0) + r.qty * it.qty;
    }
  }
  return res;
}

export type IngState = "ok" | "low" | "below" | "empty";

/** Status bahan: aman, menipis (≤ 1,5× batas aman), di bawah batas aman, habis. */
export function ingredientState(i: Ingredient): IngState {
  if (i.stock <= 0) return "empty";
  if (i.stock < i.safeMin) return "below";
  if (i.stock <= i.safeMin * 1.5) return "low";
  return "ok";
}
export const ING_STATE_LABEL: Record<IngState, string> = {
  ok: "Aman",
  low: "Menipis",
  below: "Di bawah batas aman",
  empty: "Habis",
};

export interface Availability {
  portions: number; // berapa porsi lagi bisa dibuat
  limiting?: { ingredient: Ingredient; need: number; free: number }; // bahan yang paling membatasi
  noRecipe: boolean;
}

export function availability(m: MenuItem, ings: Map<string, Ingredient>, reserved: Record<string, number>): Availability {
  if (!m.recipe.length) return { portions: 999, noRecipe: true };
  let best = Infinity;
  let limiting: Availability["limiting"];
  for (const r of m.recipe) {
    const ing = ings.get(r.ingredientId);
    if (!ing || r.qty <= 0) continue;
    const free = Math.max(0, ing.stock - (reserved[r.ingredientId] || 0));
    const p = Math.floor(free / r.qty + 1e-9);
    if (p < best) {
      best = p;
      limiting = { ingredient: ing, need: r.qty, free };
    }
  }
  return { portions: best === Infinity ? 999 : best, limiting, noRecipe: false };
}

export function availabilityAll(s: WorkspaceState) {
  const ings = new Map(s.ingredients.map((i) => [i.id, i]));
  const reserved = reservedMap(s);
  const out: Record<string, Availability> = {};
  for (const m of s.menu) out[m.id] = availability(m, ings, reserved);
  return out;
}

/** Biaya bahan (HPP) satu porsi menu. */
export function recipeCost(m: MenuItem, ings: Map<string, Ingredient> | Ingredient[]) {
  const map = Array.isArray(ings) ? new Map(ings.map((i) => [i.id, i])) : ings;
  return m.recipe.reduce((sum, r) => sum + (map.get(r.ingredientId)?.costPerUnit || 0) * r.qty, 0);
}

/* ============ Pesanan & tagihan ============ */

export const ITEM_LABEL: Record<ItemStatus, string> = {
  queued: "Menunggu dimasak",
  cooking: "Sedang dimasak",
  ready: "Siap diantar",
  served: "Sudah diantar",
  void: "Dibatalkan",
};
export const ITEM_LABEL_GUEST: Record<ItemStatus, string> = {
  queued: "Masuk antrean dapur",
  cooking: "Sedang dimasak",
  ready: "Siap, sedang diantar",
  served: "Sudah di meja",
  void: "Dibatalkan",
};

export const ordersOfBill = (s: WorkspaceState, billId: string) => s.orders.filter((o) => o.billId === billId);

export function billLines(s: WorkspaceState, billId: string) {
  const lines: (OrderItem & { orderId: string; orderNo: string; orderStatus: Order["status"] })[] = [];
  for (const o of ordersOfBill(s, billId)) for (const it of o.items) lines.push({ ...it, orderId: o.id, orderNo: o.no, orderStatus: o.status });
  return lines;
}

/** Item yang ditagih: bukan dari pesanan ditolak, dan bukan item dibatalkan. */
export function billableLines(s: WorkspaceState, billId: string) {
  return billLines(s, billId).filter((l) => l.orderStatus !== "rejected" && l.status !== "void");
}

/** Subtotal → layanan, pajak, total (aturan yang sama untuk tagihan dan pembayaran di muka). */
/** Batas diskon untuk kasir (persen dari subtotal). Di atas batas ini hanya pemilik atau wakil pemilik. */
export const CASHIER_DISC_MAX_PCT = 20;
export const discountCap = (subtotal: number, boss: boolean) => (boss ? subtotal : Math.floor((subtotal * CASHIER_DISC_MAX_PCT) / 100));

export function chargeOf(s: Pick<WorkspaceState, "settings">, subtotal: number, discount = 0) {
  const disc = Math.min(Math.max(0, Number.isFinite(discount) ? Math.round(discount) : 0), subtotal);
  const base = subtotal - disc;
  const service = Math.round((base * s.settings.servicePct) / 100);
  const tax = Math.round(((base + service) * s.settings.taxPct) / 100);
  return { subtotal, discount: disc, service, tax, total: base + service + tax };
}

/** Total tagihan. `paid` = sudah dibayar di muka (QRIS/debit dari HP tamu), `due` = sisa yang ditagih kasir,
    `refund` = kelebihan bayar yang dikembalikan (mis. item dibatalkan setelah dibayar). */
export function billTotals(s: WorkspaceState, bill: Bill, discount = 0) {
  const subtotal = billableLines(s, bill.id).reduce((a, l) => a + l.price * l.qty, 0);
  const t = chargeOf(s, subtotal, discount);
  const paid = (bill.prepayments || []).reduce((a, p) => a + p.amount, 0);
  const diff = t.total - paid;
  // selisih pembulatan ≤ Rp 2 dianggap lunas
  return { ...t, paid, due: diff > 2 ? diff : 0, refund: diff < -2 ? -diff : 0 };
}

/** Harga satu pesanan (untuk dibayar di muka): harga menu × jumlah, lalu layanan & pajak. */
export function linesCharge(s: Pick<WorkspaceState, "settings" | "menu">, lines: { menuId: string; qty: number }[]) {
  const sub = lines.reduce((a, l) => a + (s.menu.find((m) => m.id === l.menuId)?.price || 0) * l.qty, 0);
  return chargeOf(s, sub);
}

/** Status tagihan yang dibaca manusia, dari keadaan item-itemnya. */
export type BillStage = "empty" | "waiting-confirm" | "in-kitchen" | "to-serve" | "eating" | "requested" | "paid" | "void";
export function billStage(s: WorkspaceState, bill: Bill): BillStage {
  if (bill.status === "paid") return "paid";
  if (bill.status === "void") return "void";
  if (bill.status === "requested") return "requested";
  const orders = ordersOfBill(s, bill.id).filter((o) => o.status !== "rejected");
  if (!orders.length) return "empty";
  if (orders.some((o) => o.status === "pending")) return "waiting-confirm";
  const items = orders.flatMap((o) => o.items).filter((i) => i.status !== "void");
  if (!items.length) return "empty";
  if (items.some((i) => i.status === "ready")) return "to-serve";
  if (items.some((i) => i.status === "queued" || i.status === "cooking")) return "in-kitchen";
  return "eating";
}
export const BILL_STAGE_LABEL: Record<BillStage, string> = {
  empty: "Belum memesan",
  "waiting-confirm": "Pesanan menunggu dicek",
  "in-kitchen": "Pesanan di dapur",
  "to-serve": "Ada yang siap diantar",
  eating: "Sedang makan",
  requested: "Minta tagihan",
  paid: "Lunas",
  void: "Ditutup",
};

/** Hal yang masih menahan pembayaran — ditampilkan ke kasir dengan bahasa jelas. */
export function payBlockers(s: WorkspaceState, bill: Bill): string[] {
  const msgs: string[] = [];
  const orders = ordersOfBill(s, bill.id);
  const pend = orders.filter((o) => o.status === "pending").length;
  if (pend) msgs.push(`${pend} pesanan masih menunggu dicek pelayan.`);
  const items = orders.filter((o) => o.status === "confirmed").flatMap((o) => o.items);
  const notDone = items.filter((i) => i.status === "queued" || i.status === "cooking").length;
  const notServed = items.filter((i) => i.status === "ready").length;
  if (notDone) msgs.push(`${notDone} item belum selesai dimasak. Tunggu dapur atau batalkan item itu.`);
  if (notServed) msgs.push(`${notServed} item sudah siap tapi belum diserahkan ke tamu.`);
  if (!billableLines(s, bill.id).length) msgs.push("Tagihan ini belum berisi pesanan.");
  return msgs;
}

/* ============ Meja ============ */

export type TableState = "free" | "reserved" | "occupied" | "requested" | "paid" | "dirty";
export const TABLE_STATE_LABEL: Record<TableState, string> = {
  free: "Kosong",
  reserved: "Dipesan",
  occupied: "Terisi",
  requested: "Minta tagihan",
  paid: "Sudah bayar",
  dirty: "Perlu dibersihkan",
};

/** Rombongan yang masih duduk di meja: tagihan berjalan, atau sudah lunas tapi tamu belum ditandai pulang. */
export const isSeated = (b: Bill) => !!b.tableId && !b.leftAt && (b.status === "open" || b.status === "requested" || b.status === "paid");

/** Tagihan rombongan yang sedang menempati meja ini (termasuk yang sudah bayar tapi belum pulang). */
export function openBillOfTable(s: WorkspaceState, tableId: string) {
  return s.bills.find((b) => b.tableId === tableId && isSeated(b));
}
/** Tagihan yang masih bisa ditambah pesanan (belum lunas). */
export function activeBillOfTable(s: WorkspaceState, tableId: string) {
  return s.bills.find((b) => b.tableId === tableId && !b.leftAt && (b.status === "open" || b.status === "requested"));
}

/* ============ Booking ============ */
/** Lama satu booking menahan meja. */
export const BOOK_HOLD_MIN = 120;
/** Meja dianggap "dipesan" sejak 60 menit sebelum jam booking sampai 30 menit sesudahnya (tamu terlambat). */
export const BOOK_BEFORE_MIN = 60;
export const BOOK_GRACE_MIN = 30;
export const liveBookings = (s: Pick<WorkspaceState, "bookings">) => (s.bookings || []).filter((b) => b.status === "booked");
/** Booking yang sedang menahan meja ini sekarang (atau null).
 * Meja ditahan sejak 2 jam sebelum jam booking (tamu lain yang duduk sekarang belum tentu selesai tepat waktu)
 * sampai 30 menit sesudahnya. Selama itu tidak ada tamu lain yang boleh duduk, baik lewat HP maupun lewat staf. */
export function heldBooking(s: Pick<WorkspaceState, "bookings">, tableId: string, now = Date.now()): Booking | null {
  return liveBookings(s).find((b) => b.tableId === tableId && now >= b.at - BOOK_HOLD_MIN * 60000 && now <= b.at + BOOK_GRACE_MIN * 60000) || null;
}
/** Alasan meja tidak bisa dibooking untuk jam itu (atau null bila bisa). */
export function bookingBlocked(s: WorkspaceState, tableId: string, when: number, now = Date.now(), ignore?: string): string | null {
  const t = s.tables.find((x) => x.id === tableId);
  if (!t) return "Meja tidak ditemukan.";
  const clash = bookingClash(s, tableId, when, ignore);
  if (clash) return `Meja ${t.code} sudah dipesan pukul ${hhmmWib(clash.at)}. Pilih jam lain (beda minimal 2 jam) atau meja lain.`;
  // meja sedang dipakai tamu yang belum selesai: jam datang harus memberi waktu mereka selesai makan
  if (openBillOfTable(s, tableId) && when < now + BOOK_BEFORE_MIN * 60000) return `Meja ${t.code} sedang dipakai tamu. Pilih jam minimal 1 jam dari sekarang atau meja lain.`;
  return null;
}
const hhmmWib = (ms: number) => { const d = new Date(ms + 7 * 3600000); return `${String(d.getUTCHours()).padStart(2, "0")}.${String(d.getUTCMinutes()).padStart(2, "0")}`; };
/** Booking lain yang bentrok dengan jam ini di meja yang sama (jeda 2 jam). */
export function bookingClash(s: Pick<WorkspaceState, "bookings">, tableId: string, at: number, ignore?: string) {
  return liveBookings(s).find((b) => b.id !== ignore && b.tableId === tableId && Math.abs(b.at - at) < BOOK_HOLD_MIN * 60000) || null;
}
/** Booking mendatang meja ini (urut waktu). */
export const upcomingOf = (s: Pick<WorkspaceState, "bookings">, tableId: string, now = Date.now()) =>
  liveBookings(s).filter((b) => b.tableId === tableId && b.at + BOOK_GRACE_MIN * 60000 >= now).sort((a, b) => a.at - b.at);

export function tableState(s: WorkspaceState, t: Table, now = Date.now()): TableState {
  const b = openBillOfTable(s, t.id);
  if (b) return b.status === "requested" ? "requested" : b.status === "paid" ? "paid" : "occupied";
  if (t.needsCleaning) return "dirty";
  if (heldBooking(s, t.id, now)) return "reserved";
  return "free";
}

export const floorOf = (s: WorkspaceState, floorId: string): Floor | undefined => s.floors.find((f) => f.id === floorId);
export const tableLabel = (s: WorkspaceState, tableId: string | null) => {
  if (!tableId) return "Bungkus";
  const t = s.tables.find((x) => x.id === tableId);
  if (!t) return "Meja ?";
  const f = floorOf(s, t.floorId);
  return s.floors.length > 1 && f ? `Meja ${t.code} · Lt ${f.level}` : `Meja ${t.code}`;
};
export const billPlace = (s: WorkspaceState, b: Bill) => (b.type === "takeaway" ? `Bungkus · ${b.guestName || "tanpa nama"}` : tableLabel(s, b.tableId));

/* ============ Dapur ============ */

export interface KitchenTicket {
  order: Order;
  bill: Bill;
  items: OrderItem[];
}

export function kitchenTickets(s: WorkspaceState): KitchenTicket[] {
  const bills = new Map(s.bills.map((b) => [b.id, b]));
  const out: KitchenTicket[] = [];
  for (const o of s.orders) {
    if (o.status !== "confirmed") continue;
    const bill = bills.get(o.billId);
    if (!bill || bill.status === "void") continue;
    const items = o.items.filter((i) => i.status === "queued" || i.status === "cooking");
    if (items.length) out.push({ order: o, bill, items });
  }
  return out.sort((a, b) => (a.order.confirmedAt || a.order.createdAt) - (b.order.confirmedAt || b.order.createdAt));
}

export function readyToServe(s: WorkspaceState) {
  const bills = new Map(s.bills.map((b) => [b.id, b]));
  const out: { order: Order; bill: Bill; item: OrderItem }[] = [];
  for (const o of s.orders) {
    if (o.status !== "confirmed") continue;
    const bill = bills.get(o.billId);
    if (!bill || bill.status === "void" || bill.status === "paid") continue;
    for (const it of o.items) if (it.status === "ready") out.push({ order: o, bill, item: it });
  }
  return out.sort((a, b) => (a.item.at.ready || 0) - (b.item.at.ready || 0));
}

/* ============ Satuan & kategori bahan ============ */
export const unitsOf = (s: Pick<WorkspaceState, "settings" | "ingredients">) => {
  const all = [...DEFAULT_UNITS, ...(s.settings.units || [])] as string[];
  for (const i of s.ingredients) if (!all.includes(i.unit)) all.push(i.unit);
  return all;
};
export const ingCatsOf = (s: Pick<WorkspaceState, "settings" | "ingredients">) => {
  const all = [...DEFAULT_ING_CATS, ...(s.settings.ingCategories || [])] as string[];
  for (const i of s.ingredients) if (!all.includes(i.category)) all.push(i.category);
  return all;
};
export const isDefaultCat = (c: string) => (DEFAULT_ING_CATS as readonly string[]).includes(c);

/* ============ Lain-lain ============ */
export const activeStaff = (s: WorkspaceState) => s.staff.filter((x) => x.active && !x.removed);
export const teamOf = (s: WorkspaceState) => s.staff.filter((x) => !x.removed);
export const staffName = (s: WorkspaceState, id?: string) =>
  !id ? "—" : id === "guest" ? "Tamu" : id === "system" ? "Sistem" : s.staff.find((x) => x.id === id)?.name || "Staf";


/* ============ Angka penjualan & laba (satu sumber untuk Ringkasan dan Keuangan) ============ */
/** Penjualan bersih = uang masuk kategori Penjualan dikurangi pengembalian (uang keluar kategori Penjualan). */
export function salesNet(s: Pick<WorkspaceState, "finance">, from: number, to: number) {
  let v = 0;
  for (const f of s.finance) if (f.category === "Penjualan" && f.at >= from && f.at < to) v += f.type === "in" ? f.amount : -f.amount;
  return v;
}
/** Modal bahan (HPP) satu tagihan: porsi yang benar-benar disajikan × biaya resep. */
export function billCost(s: Pick<WorkspaceState, "orders" | "menu" | "ingredients">, billId: string) {
  const ings = new Map(s.ingredients.map((i) => [i.id, i]));
  let c = 0;
  for (const o of s.orders) if (o.billId === billId && o.status === "confirmed") for (const it of o.items) {
    if (it.status === "void") continue;
    const m = s.menu.find((x) => x.id === it.menuId);
    if (m) c += recipeCost(m, ings) * it.qty;
  }
  return Math.round(c);
}
/** Modal bahan dari penjualan dalam periode: tagihan yang lunas + rekap penjualan lama yang membawa angka modal. */
/** Penjualan yang dicatat manual (tanpa tagihan & tanpa data modal): tidak bisa dihitung labanya. */
export function uncostedSales(s: WorkspaceState, from: number, to: number) {
  let v = 0;
  for (const f of s.finance) if (f.type === "in" && f.category === "Penjualan" && !f.ref && !f.cost && f.at >= from && f.at < to) v += f.amount;
  return v;
}

export function cogs(s: WorkspaceState, from: number, to: number) {
  let c = 0;
  for (const b of s.bills) if (b.status === "paid" && b.payment && b.payment.paidAt >= from && b.payment.paidAt < to) c += b.payment.cost ?? billCost(s, b.id);
  for (const f of s.finance) if (f.type === "in" && f.category === "Penjualan" && f.cost && f.at >= from && f.at < to) c += f.cost;
  return c;
}
