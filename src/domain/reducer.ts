import { DEFAULT_ING_CATS, DEFAULT_UNITS } from "./types.js";
import type {
  Audience, Bill, FinanceCategory, FinanceEntry, Ingredient, MenuItem, Notice, NoticeKind, Order, OrderItem,
  PayMethod, PurchaseLine, Role, Settings, Site, Staff, StockMove, Table, WorkspaceState, Floor,
} from "./types.js";
import {
  availabilityAll, billTotals, ingredientState, openBillOfTable, payBlockers, tableLabel, billPlace, staffName,
  linesCharge, billCost, heldBooking, bookingClash, bookingBlocked, BOOK_GRACE_MIN, discountCap, CASHIER_DISC_MAX_PCT,
} from "./logic.js";
import type { Booking } from "./types.js";
import { money, qtyUnit } from "../lib/format.js";

/* Semua perubahan data lewat sini. Aksi membawa id & waktu sendiri sehingga hasilnya
   sama persis saat dijalankan di browser (langsung terasa) maupun di server (sumber kebenaran). */

/** Pelaku aksi. Tamu yang masuk lewat akun pelanggan membawa customerId (diisi server dari sesi masuknya). */
export type Actor = { staffId: string; role: Role } | { guest: true; billId?: string; customerId?: string; customer?: { name: string; phone: string; email: string } };

type Base = { id: string; at: number; actor: Actor };

export type Action = Base &
  (
    | { type: "bill/open"; billId: string; service: "dinein" | "takeaway"; tableId: string | null; guestName: string; guests: number }
    | { type: "bill/move"; billId: string; tableId: string }
    | { type: "bill/request"; billId: string }
    | { type: "bill/pay"; billId: string; method: PayMethod; discount: number; received: number }
    | { type: "bill/void"; billId: string; reason: string }
    | { type: "bill/leave"; billId: string }
    | { type: "order/place"; orderId: string; billId: string; lines: { menuId: string; qty: number; note: string }[]; note: string; prepay?: "qris" | "debit" }
    | { type: "booking/create"; bookingId: string; tableId: string; when: number; party: number; note: string; lines: { menuId: string; qty: number; note: string }[]; pay: "qris" | "debit" | "cash" }
    | { type: "booking/cancel"; bookingId: string; reason: string }
    | { type: "booking/arrive"; bookingId: string; billId: string; orderId: string }
    | { type: "booking/noshow"; bookingId: string }
    | { type: "order/confirm"; orderId: string }
    | { type: "order/reject"; orderId: string; reason: string }
    | { type: "item/start"; orderId: string; itemId: string }
    | { type: "item/ready"; orderId: string; itemId: string }
    | { type: "item/serve"; orderId: string; itemId: string }
    | { type: "item/void"; orderId: string; itemId: string; reason: string }
    | { type: "table/clean"; tableId: string }
    | { type: "table/add"; floorId: string; seats: number; count: number }
    | { type: "table/update"; tableId: string; seats: number; code: string }
    | { type: "table/remove"; tableId: string }
    | { type: "floor/add"; floorId: string; tables: number; seats: number }
    | { type: "floor/update"; floorId: string; label: string }
    | { type: "floor/remove"; floorId: string }
    | { type: "menu/save"; item: MenuItem }
    | { type: "menu/toggle"; menuId: string; active: boolean }
    | { type: "menu/delete"; menuId: string }
    | { type: "ing/save"; item: Ingredient; isNew: boolean }
    | { type: "ing/delete"; ingredientId: string }
    | { type: "stock/adjust"; ingredientId: string; mode: "waste" | "count"; qty: number; note: string }
    | { type: "purchase/record"; purchaseId: string; supplier: string; lines: PurchaseLine[]; method: PayMethod; via: "supermarket" | "manual" }
    | { type: "finance/add"; entryId: string; kind: "in" | "out"; category: FinanceCategory; amount: number; method: PayMethod; note: string }
    | { type: "finance/delete"; entryId: string }
    | { type: "staff/save"; staff: Staff }
    | { type: "staff/toggle"; staffId: string; active: boolean }
    | { type: "staff/remove"; staffId: string }
    | { type: "list/add"; list: "units" | "ingCategories"; value: string }
    | { type: "settings/save"; settings: Settings }
    | { type: "site/save"; site: Site }
    | { type: "site/publish"; published: boolean; site?: Site }
    | { type: "site/discard" }
    | { type: "notice/read"; ids: string[]; reader: string }
    | { type: "tick" }
  );

export type ActionInput = Action extends infer A ? (A extends Base ? Omit<A, keyof Base> : never) : never;

export class DomainError extends Error {}
const fail = (msg: string): never => {
  throw new DomainError(msg);
};

const ALL_STAFF: Role[] = ["owner", "deputy", "cashier", "chef", "waiter"];
const MGMT: Role[] = ["owner", "deputy"];

function isRole(a: Actor, ...roles: Role[]) {
  return "role" in a && roles.includes(a.role);
}
const actorId = (a: Actor) => ("staffId" in a ? a.staffId : "guest");

function need(a: Actor, roles: Role[], what: string) {
  if (!isRole(a, ...roles)) fail(`Peranmu tidak bisa ${what}.`);
}

export function reduce(prev: WorkspaceState, a: Action): WorkspaceState {
  // salinan dangkal per koleksi: cukup cepat dan aman untuk data sebesar rumah makan
  const s: WorkspaceState = {
    ...prev,
    staff: [...prev.staff],
    floors: [...prev.floors],
    tables: prev.tables.map((t) => ({ ...t })),
    ingredients: prev.ingredients.map((i) => ({ ...i })),
    menu: [...prev.menu],
    bills: prev.bills.map((b) => ({ ...b })),
    orders: prev.orders.map((o) => ({ ...o, items: o.items.map((i) => ({ ...i, at: { ...i.at } })) })),
    moves: [...prev.moves],
    purchases: [...prev.purchases],
    finance: [...prev.finance],
    notices: [...prev.notices],
    counters: { ...prev.counters },
    settings: prev.settings,
    site: prev.site,
  };
  let n = 0;
  const nid = () => `${a.id}-${n++}`;
  const by = actorId(a.actor);
  const notify = (kind: NoticeKind, tone: Notice["tone"], to: Audience[], title: string, body: string, extra: Partial<Notice> = {}) => {
    s.notices.unshift({ id: nid(), kind, tone, to, title, body, at: a.at, readBy: [], ...extra });
  };
  const bill = (id: string) => s.bills.find((b) => b.id === id) || fail("Tagihan tidak ditemukan. Mungkin sudah ditutup di perangkat lain.");
  const order = (id: string) => s.orders.find((o) => o.id === id) || fail("Pesanan tidak ditemukan. Muat ulang halaman ini.");
  const item = (o: Order, id: string) => o.items.find((i) => i.id === id) || fail("Item pesanan tidak ditemukan.");
  const ing = (id: string) => s.ingredients.find((i) => i.id === id) || fail("Bahan tidak ditemukan.");
  const menu = (id: string) => s.menu.find((m) => m.id === id);
  const move = (ingredient: Ingredient, type: StockMove["type"], delta: number, note: string, ref?: string) => {
    ingredient.stock = Math.max(0, Math.round((ingredient.stock + delta) * 100) / 100);
    s.moves.unshift({ id: nid(), ingredientId: ingredient.id, type, delta, balance: ingredient.stock, note, ref, at: a.at, by });
  };
  const fin = (e: Omit<FinanceEntry, "id" | "at" | "by">) => s.finance.unshift({ id: nid(), at: a.at, by, ...e });
  const guestA = "guest" in a.actor ? a.actor : null;
  /** tamu pemilik tagihan: lewat billId perangkat, atau akun pelanggan yang membuka kunjungan itu */
  const ownsBill = (b: Bill) => !!guestA && (guestA.billId === b.id || (!!b.customerId && b.customerId === guestA.customerId));
  s.bookings = (prev.bookings || []).map((x) => ({ ...x }));
  const booking = (id: string) => s.bookings!.find((x) => x.id === id) || fail("Booking tidak ditemukan.");
  /** pesan dari daftar menu: cek menu ada, dijual, dan cukup porsi */
  const checkLines = (lines: { menuId: string; qty: number }[]) => {
    const avail = availabilityAll(s);
    const want: Record<string, number> = {};
    for (const l of lines) want[l.menuId] = (want[l.menuId] || 0) + l.qty;
    for (const [mid, q] of Object.entries(want)) {
      const m = menu(mid) || fail("Ada menu yang sudah dihapus. Periksa keranjang lagi.");
      if (!m.active) fail(`${m.name} sedang tidak dijual.`);
      if (q < 1 || q > 50) fail(`Jumlah ${m.name} harus 1 sampai 50.`);
      const p = avail[mid]?.portions ?? 0;
      if (p <= 0) fail(`${m.name} sedang habis. Hapus dari keranjang atau pilih menu lain.`);
      if (q > p) fail(`${m.name} hanya tersisa ${p} porsi. Kurangi jumlahnya.`);
    }
  };
  /** buat pesanan baru di tagihan (dipakai tamu, staf, dan saat tamu booking datang) */
  const placeOrder = (orderId: string, b: Bill, lines: { menuId: string; qty: number; note: string }[], note: string, guest: boolean, prepaid?: Order["prepaid"]) => {
    const autoConfirm = !guest || !s.settings.guestOrderNeedsConfirm || !!prepaid;
    s.counters.order += 1;
    const no = `P-${String(s.counters.order).padStart(3, "0")}`;
    const items: OrderItem[] = lines.map((l, i) => {
      const m = menu(l.menuId)!;
      return { id: `${orderId}-${i}`, menuId: m.id, name: m.name, price: m.price, qty: l.qty, note: (l.note || "").trim().slice(0, 120), status: "queued", at: { queued: a.at } };
    });
    if (b.status === "requested") b.status = "open"; // tamu menambah pesanan setelah minta tagihan
    const o: Order = {
      id: orderId, no, billId: b.id, source: guest ? "guest" : "staff", createdBy: by, status: autoConfirm ? "confirmed" : "pending",
      createdAt: a.at, confirmedAt: autoConfirm ? a.at : undefined, confirmedBy: autoConfirm ? by : undefined, note: note.trim().slice(0, 200), items, prepaid,
    };
    s.orders.unshift(o);
    const count = items.reduce((x, i) => x + i.qty, 0);
    const place = billPlace(s, b);
    const paidTxt = prepaid ? ` Sudah dibayar ${PAY_LABEL[prepaid.method]} ${money(prepaid.amount)}.` : "";
    if (autoConfirm) {
      notify("kitchen-new", "info", ["chef"], `Pesanan baru ${no} · ${place}`, items.map((i) => `${i.qty}× ${i.name}${i.note ? ` (${i.note})` : ""}`).join(", "), { link: "/app/dapur" });
      if (guest) notify("order-new", "info", ["waiter", "cashier"], `${place} memesan sendiri (${no})`, `${count} item langsung masuk dapur.${paidTxt}`, { link: "/app/pesanan" });
      notify("order-confirmed", "good", ["guest"], `Pesanan ${no} diterima dapur`, `${count} item masuk antrean masak.${paidTxt} Kamu akan dikabari saat mulai dimasak.`, { billId: b.id, link: "/tamu/pesanan" });
    } else {
      notify("order-new", "warn", ["waiter", "cashier"], `Pesanan baru menunggu dicek · ${place}`, `${no}: ${count} item. Pastikan pesanan benar lalu teruskan ke dapur.`, { link: "/app/pesanan" });
      notify("order-new", "info", ["guest"], `Pesanan ${no} terkirim`, "Pelayan sedang mengecek pesananmu sebelum diteruskan ke dapur.", { billId: b.id, link: "/tamu/pesanan" });
    }
    return o;
  };

  switch (a.type) {
    /* ---------- Tagihan / meja ---------- */
    case "bill/open": {
      if (s.bills.some((b) => b.id === a.billId)) break; // aksi terkirim dua kali
      if (a.service === "dinein") {
        if (!a.tableId) fail("Pilih meja dulu.");
        const t = s.tables.find((x) => x.id === a.tableId) || fail("Meja tidak ditemukan.");
        if (openBillOfTable(s, t.id)) fail(`Meja ${t.code} sedang dipakai tamu lain. Pilih meja lain.`);
        if (t.needsCleaning && "guest" in a.actor) fail(`Meja ${t.code} sedang dibersihkan. Pilih meja lain atau tunggu sebentar.`);
        // meja yang dibooking tertahan untuk pemesannya: tamu lain tidak boleh duduk, lewat HP maupun lewat staf
        const hb = heldBooking(s, t.id, a.at);
        if (hb) {
          if (guestA && guestA.customerId === hb.customerId) fail(`Kamu punya booking ${hb.no} di meja ini. Ketuk “Saya sudah sampai” di halaman booking supaya pesanan di mukamu ikut masuk.`);
          if (guestA) fail(`Meja ${t.code} sudah dipesan untuk jam ${hhmm(hb.at)}. Pilih meja lain.`);
          fail(`Meja ${t.code} dibooking ${hb.name} pukul ${hhmm(hb.at)}. Bila ini tamunya, ketuk meja lalu “Tamu booking datang”; bila bukan, pilih meja lain.`);
        }
        if (a.guests > t.seats + 2) fail(`Meja ${t.code} hanya muat ${t.seats} orang. Pilih meja yang lebih besar.`);
        t.needsCleaning = false;
      } else if (!guestA) need(a.actor, ["owner", "deputy", "cashier", "waiter"], "membuat pesanan bungkus");
      if (guestA && !guestA.customerId) fail("Masuk atau daftar akun pelanggan dulu untuk memesan.");
      if (a.guests < 1) fail("Jumlah tamu minimal 1 orang.");
      s.counters.bill += 1;
      const no = `T-${String(s.counters.bill).padStart(4, "0")}`;
      s.bills.unshift({
        id: a.billId, no, type: a.service, tableId: a.service === "dinein" ? a.tableId : null, guestName: a.guestName.trim(),
        guests: a.guests, status: "open", openedAt: a.at, openedBy: by, customerId: guestA?.customerId,
      });
      if (guestA && a.tableId) {
        notify("order-new", "info", ["waiter"], `Tamu duduk di ${tableLabel(s, a.tableId)}`, `${a.guests} orang${a.guestName ? ` atas nama ${a.guestName}` : ""}. Sapa dan bantu bila perlu.`, { link: "/app/meja" });
      } else if (guestA) {
        notify("order-new", "info", ["cashier"], `Pesanan bungkus dari HP: ${a.guestName || "tamu"}`, "Tamu akan mengambil pesanan di kasir.", { link: "/app/pesanan" });
      }
      break;
    }
    case "bill/move": {
      need(a.actor, ["owner", "deputy", "cashier", "waiter"], "memindahkan meja");
      const b = bill(a.billId);
      if (b.status !== "open" && b.status !== "requested") fail("Tagihan ini sudah ditutup.");
      const t = s.tables.find((x) => x.id === a.tableId) || fail("Meja tujuan tidak ditemukan.");
      if (openBillOfTable(s, t.id)) fail(`Meja ${t.code} sedang terisi.`);
      const hbm = heldBooking(s, t.id, a.at);
      if (hbm && hbm.id !== b.bookingId) fail(`Meja ${t.code} dibooking ${hbm.name} pukul ${hhmm(hbm.at)}. Pilih meja lain.`);
      const from = b.tableId;
      b.tableId = t.id;
      b.type = "dinein";
      if (from) {
        const ft = s.tables.find((x) => x.id === from);
        if (ft) ft.needsCleaning = true;
      }
      notify("table-dirty", "info", ["waiter", "chef"], `Tamu pindah ke ${tableLabel(s, t.id)}`, `Tagihan ${b.no} sekarang di ${tableLabel(s, t.id)}. Antar pesanan berikutnya ke meja baru.`, { link: "/app/meja" });
      break;
    }
    case "bill/request": {
      const b = bill(a.billId);
      if (guestA && !ownsBill(b)) fail("Ini bukan tagihanmu.");
      if (b.status !== "open") break;
      b.status = "requested";
      b.requestedAt = a.at;
      const t = billTotals(s, b);
      notify("bill-requested", "warn", ["cashier", "waiter"], `${billPlace(s, b)} minta tagihan`, `Total sementara ${money(t.total)}. Siapkan pembayaran di kasir.`, { link: "/app/kasir" });
      notify("bill-requested", "info", ["guest"], "Tagihan sudah dikirim ke kasir", `Silakan menuju kasir. Total ${money(t.total)}.`, { billId: b.id, link: "/tamu/tagihan" });
      break;
    }
    case "bill/pay": {
      need(a.actor, ["owner", "deputy", "cashier"], "menerima pembayaran");
      const b = bill(a.billId);
      if (b.status === "paid") fail("Tagihan ini sudah lunas.");
      if (b.status === "void") fail("Tagihan ini sudah dibatalkan.");
      const blockers = payBlockers(s, b);
      if (blockers.length) fail(blockers[0]);
      const t = billTotals(s, b, a.discount);
      if (!Number.isFinite(a.discount) || a.discount < 0) fail("Diskon tidak valid.");
      if (a.discount > t.subtotal) fail("Diskon tidak boleh melebihi subtotal.");
      if (t.discount > discountCap(t.subtotal, isRole(a.actor, "owner", "deputy"))) fail(`Diskon di atas ${CASHIER_DISC_MAX_PCT}% (maks. ${money(discountCap(t.subtotal, false))}) hanya bisa diberikan pemilik atau wakil pemilik.`);
      if (a.method === "cash" && !Number.isFinite(a.received)) fail("Jumlah uang diterima tidak valid.");
      // yang ditagih kasir hanya sisa setelah pembayaran di muka dari HP tamu
      const due = Math.max(0, t.total - t.paid);
      if (a.method === "cash" && a.received < due) fail(`Uang diterima kurang ${money(due - a.received)}.`);
      const received = a.method === "cash" ? a.received : due;
      b.status = "paid";
      b.payment = { method: a.method, subtotal: t.subtotal, discount: t.discount, service: t.service, tax: t.tax, total: t.total, received, change: received - due, paidAt: a.at, cashierId: by, cost: billCost(s, b.id) };
      if (due > 0) fin({ type: "in", category: "Penjualan", amount: due, method: a.method, note: `${b.no} · ${billPlace(s, b)}${t.paid ? " (sisa setelah bayar di muka)" : ""}`, ref: b.id, auto: true });
      if (t.paid > t.total + 2) fin({ type: "out", category: "Penjualan", amount: t.paid - t.total, method: (b.prepayments?.[0]?.method || "qris"), note: `Pengembalian ke tamu ${b.no} (item dibatalkan setelah dibayar)`, ref: b.id, auto: true });
      if (!b.tableId) { b.leftAt = a.at; b.leftBy = by; } // bungkus: tamu langsung pergi
      else notify("bill-paid", "info", ["waiter", "cashier"], `${tableLabel(s, b.tableId)} sudah bayar`, "Tamu masih di meja. Tandai \"Tamu pulang\" saat mereka meninggalkan meja, lalu rapikan mejanya.", { link: "/app/meja" });
      const free = due === 0 && !t.paid;
      notify("bill-paid", "good", ["guest"], free ? "Tagihan ditutup. Terima kasih!" : "Pembayaran diterima. Terima kasih!", free ? `Tagihanmu digratiskan rumah makan (diskon ${money(t.discount)}).` : `Lunas ${money(t.total)}${due > 0 ? ` via ${PAY_LABEL[a.method]}` : " dari HP"}. Struk bisa dilihat di halaman tagihan.`, { billId: b.id, link: "/tamu/tagihan" });
      if (free) notify("income", "warn", MGMT, `Tagihan ${b.no} digratiskan`, `${billPlace(s, b)}: diskon penuh ${money(t.discount)} oleh ${staffName(s, by)}. Tidak ada uang masuk.`, { link: "/app/keuangan" });
      else if (due > 0) notify("income", "good", MGMT, `Pemasukan ${money(due)}`, `${b.no} · ${billPlace(s, b)} dibayar ${PAY_LABEL[a.method]} oleh ${staffName(s, by)}.${t.paid ? ` Sebelumnya ${money(Math.min(t.paid, t.total))} dibayar dari HP.` : ""}`, { link: "/app/keuangan" });
      break;
    }
    case "bill/void": {
      const b = bill(a.billId);
      if ("guest" in a.actor) fail("Hanya staf yang bisa menutup tagihan.");
      need(a.actor, ["owner", "deputy", "cashier", "waiter"], "menutup tagihan");
      if (b.status === "paid") fail("Tagihan yang sudah lunas tidak bisa dibatalkan.");
      const served = s.orders.filter((o) => o.billId === b.id && o.status === "confirmed").flatMap((o) => o.items).some((i) => i.status === "served" || i.status === "cooking" || i.status === "ready");
      if (served && !isRole(a.actor, "owner", "deputy")) fail("Ada makanan yang sudah dimasak/diantar. Hanya pemilik atau wakil yang bisa membatalkan tagihan ini.");
      if (!a.reason.trim()) fail("Tulis alasan pembatalan.");
      b.status = "void";
      b.voidReason = a.reason.trim();
      for (const o of s.orders.filter((o) => o.billId === b.id)) {
        for (const it of o.items) {
          if (it.status === "queued") { it.status = "void"; it.at.void = a.at; it.voidReason = "Tagihan ditutup"; }
          if (it.status === "cooking" || it.status === "ready") { it.status = "void"; it.wasted = true; it.at.void = a.at; it.voidReason = "Tagihan ditutup"; }
        }
      }
      // uang yang sudah dibayar dari HP tamu dikembalikan, supaya tidak tercatat sebagai penjualan
      const paidBefore = (b.prepayments || []).reduce((x, p) => x + p.amount, 0);
      if (paidBefore > 0) fin({ type: "out", category: "Penjualan", amount: paidBefore, method: b.prepayments![0].method, note: `Pengembalian ke tamu ${b.no} (tagihan dibatalkan)`, ref: b.id, auto: true });
      const backTxt = paidBefore > 0 ? ` Uang ${money(paidBefore)} dikembalikan lewat ${PAY_LABEL[b.prepayments![0].method]}.` : "";
      b.leftAt = a.at; b.leftBy = by;
      if (b.tableId) { const tb = s.tables.find((x) => x.id === b.tableId); if (tb) tb.needsCleaning = true; }
      notify("item-void", "warn", ["chef", ...MGMT], `Tagihan ${b.no} dibatalkan`, `${billPlace(s, b)}: ${b.voidReason.replace(/[.\s]+$/, "")}.${backTxt}`, { link: "/app/pesanan" });
      notify("order-rejected", "bad", ["guest"], "Kunjungan ditutup oleh staf", `${b.voidReason.replace(/[.\s]+$/, "")}.${backTxt}`, { billId: b.id });
      break;
    }

    case "bill/leave": {
      const b = bill(a.billId);
      // tamu yang sudah melunasi semua pesanan dari HP boleh menutup kunjungannya sendiri
      if (guestA) { if (!ownsBill(b)) fail("Ini bukan tagihanmu."); }
      else need(a.actor, ["owner", "deputy", "cashier", "waiter"], "menandai tamu pulang");
      if (b.leftAt) break;
      if (b.status === "open" || b.status === "requested") {
        const t = billTotals(s, b);
        // semua item yang dibayar di muka dibatalkan: tagihan boleh ditutup, uangnya dikembalikan penuh
        const blockers = payBlockers(s, b).filter((m) => !(t.paid > 0 && m === "Tagihan ini belum berisi pesanan."));
        // semua pesanan sudah dibayar di muka lewat HP: tutup otomatis tanpa ke kasir
        if (t.paid > 0 && t.due === 0 && !blockers.length) {
          b.status = "paid";
          b.payment = { method: b.prepayments![b.prepayments!.length - 1].method, subtotal: t.subtotal, discount: 0, service: t.service, tax: t.tax, total: t.total, received: t.paid, change: 0, paidAt: a.at, cashierId: by };
          if (t.refund) {
            fin({ type: "out", category: "Penjualan", amount: t.refund, method: b.payment.method, note: `Pengembalian ke tamu ${b.no} (item dibatalkan setelah dibayar)`, ref: b.id, auto: true });
            notify("bill-paid", "good", ["guest"], "Kunjungan selesai. Terima kasih!", `Uang ${money(t.refund)} untuk item yang dibatalkan dikembalikan lewat ${PAY_LABEL[b.payment.method]}.`, { billId: b.id, link: "/tamu/tagihan" });
          }
        } else fail(blockers.length && t.due === 0 ? blockers[0] : "Tagihan ini belum dibayar. Terima pembayaran dulu di kasir sebelum tamu pulang.");
      }
      b.leftAt = a.at;
      b.leftBy = by;
      if (b.tableId) {
        const tb = s.tables.find((x) => x.id === b.tableId);
        if (tb) tb.needsCleaning = true;
        notify("table-left", "info", ["waiter"], `${tableLabel(s, b.tableId)} perlu dibersihkan`, "Tamu sudah pulang. Rapikan meja agar bisa dipakai tamu berikutnya.", { link: "/app/meja" });
      }
      break;
    }

    /* ---------- Pesanan ---------- */
    case "order/place": {
      if (s.orders.some((o) => o.id === a.orderId)) break;
      const b = bill(a.billId);
      if (guestA && !ownsBill(b)) fail("Ini bukan tagihanmu.");
      if (b.status === "paid" || b.status === "void" || b.leftAt) fail("Tagihan ini sudah ditutup. Mulai kunjungan baru untuk memesan lagi.");
      if (!a.lines.length) fail("Keranjang masih kosong.");
      checkLines(a.lines);
      let prepaid: Order["prepaid"];
      if (a.prepay) {
        if (!guestA) need(a.actor, ["owner", "deputy", "cashier"], "menerima pembayaran");
        const c = linesCharge(s, a.lines);
        prepaid = { method: a.prepay, amount: c.total, at: a.at };
        b.prepayments = [...(b.prepayments || []), { method: a.prepay, amount: c.total, at: a.at, ref: a.orderId }];
      }
      const o = placeOrder(a.orderId, b, a.lines, a.note, !!guestA, prepaid);
      if (prepaid) {
        fin({ type: "in", category: "Penjualan", amount: prepaid.amount, method: prepaid.method, note: `${o.no} · ${billPlace(s, b)} (dibayar dari HP tamu)`, ref: b.id, auto: true });
        notify("income", "good", MGMT, `Pemasukan ${money(prepaid.amount)}`, `${o.no} · ${billPlace(s, b)} dibayar ${PAY_LABEL[prepaid.method]} dari HP tamu.`, { link: "/app/keuangan" });
      }
      break;
    }

    /* ---------- Booking meja dari website / HP pelanggan ---------- */
    case "booking/create": {
      if (s.bookings!.some((x) => x.id === a.bookingId)) break;
      if (!guestA?.customerId || !guestA.customer) fail("Masuk atau daftar akun pelanggan dulu untuk booking meja.");
      const cu = guestA!.customer!;
      const t = s.tables.find((x) => x.id === a.tableId) || fail("Meja tidak ditemukan.");
      if (a.party < 1) fail("Jumlah tamu minimal 1 orang.");
      if (a.party > t.seats + 2) fail(`Meja ${t.code} hanya muat ${t.seats} orang. Pilih meja yang lebih besar.`);
      if (a.when < a.at + 10 * 60000) fail("Pilih jam kedatangan minimal 10 menit dari sekarang.");
      if (a.when > a.at + 30 * 864e5) fail("Booking paling jauh 30 hari ke depan.");
      const d = wib(a.when);
      const day = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"][d.getUTCDay()];
      const h = s.settings.hours.find((x) => x.day === day);
      if (h) {
        if (h.closed) fail(`Rumah makan tutup hari ${day}. Pilih hari lain.`);
        const mins = d.getUTCHours() * 60 + d.getUTCMinutes();
        const toMin = (x: string) => { const [hh, mm] = x.split(":").map(Number); return hh * 60 + (mm || 0); };
        const last = toMin(h.close) - 60;
        if (mins < toMin(h.open) || mins > last) fail(`Booking hari ${day} bisa pukul ${h.open.replace(":", ".")}–${pad2(Math.floor(last / 60))}.${pad2(last % 60)} (tutup ${h.close.replace(":", ".")}).`);
      }
      const blocked = bookingBlocked(s, t.id, a.when, a.at);
      if (blocked) fail(blocked);
      if (a.lines.length) checkLines(a.lines);
      s.counters.booking = (s.counters.booking || 0) + 1;
      const no = `R-${String(s.counters.booking).padStart(3, "0")}`;
      const bk: Booking = {
        id: a.bookingId, no, customerId: guestA!.customerId!, name: cu.name, phone: cu.phone, email: cu.email, tableId: t.id, party: a.party,
        at: a.when, note: a.note.trim().slice(0, 200), status: "booked", createdAt: a.at, lines: a.lines, pay: a.lines.length ? a.pay : "cash",
      };
      if (a.lines.length && a.pay !== "cash") {
        const c = linesCharge(s, a.lines);
        bk.paid = { method: a.pay, amount: c.total, at: a.at };
        fin({ type: "in", category: "Penjualan", amount: c.total, method: a.pay, note: `Booking ${no} · ${tableLabel(s, t.id)} (pesanan dibayar di muka)`, ref: bk.id, auto: true });
      }
      s.bookings!.unshift(bk);
      const when = `${dayDate(a.when)} pukul ${hhmm(a.when)}`;
      const pre = a.lines.length ? ` Pesanan di muka: ${a.lines.reduce((x, l) => x + l.qty, 0)} item${bk.paid ? `, lunas ${PAY_LABEL[bk.paid.method]}` : ", bayar di kasir"}.` : "";
      notify("booking", "info", ["owner", "deputy", "cashier", "waiter"], `Booking baru ${no} · ${tableLabel(s, t.id)}`, `${cu.name} (${a.party} orang) ${when}.${pre}`, { link: "/app/meja" });
      notify("booking", "good", ["guest"], `Booking ${no} berhasil`, `${tableLabel(s, t.id)} untuk ${a.party} orang, ${when}. Tunjukkan halaman ini saat datang.`, { customerId: bk.customerId, link: "/tamu/booking" });
      break;
    }
    case "booking/cancel": {
      const bk = booking(a.bookingId);
      if (guestA) { if (guestA.customerId !== bk.customerId) fail("Ini bukan booking milikmu."); }
      else need(a.actor, ["owner", "deputy", "cashier", "waiter"], "membatalkan booking");
      if (bk.status !== "booked") fail("Booking ini sudah tidak aktif.");
      bk.status = "cancelled";
      bk.cancelReason = (a.reason || "").trim() || (guestA ? "Dibatalkan pelanggan" : "Dibatalkan rumah makan");
      if (bk.paid) {
        bk.refunded = bk.paid.amount;
        fin({ type: "out", category: "Penjualan", amount: bk.paid.amount, method: bk.paid.method, note: `Pengembalian booking ${bk.no}`, ref: bk.id, auto: true });
      }
      const refundTxt = bk.paid ? ` Uang ${money(bk.paid.amount)} dikembalikan lewat ${PAY_LABEL[bk.paid.method]}.` : "";
      if (guestA) notify("booking", "warn", ["owner", "deputy", "cashier", "waiter"], `Booking ${bk.no} dibatalkan tamu`, `${bk.name} · ${tableLabel(s, bk.tableId)} ${dayDate(bk.at)} ${hhmm(bk.at)}.${refundTxt}`, { link: "/app/meja" });
      notify("booking", guestA ? "info" : "warn", ["guest"], `Booking ${bk.no} dibatalkan`, `${bk.cancelReason}.${refundTxt}`, { customerId: bk.customerId, link: "/tamu/booking" });
      break;
    }
    case "booking/arrive": {
      const bk = booking(a.bookingId);
      if (guestA) { if (guestA.customerId !== bk.customerId) fail("Ini bukan booking milikmu."); }
      else need(a.actor, ["owner", "deputy", "cashier", "waiter"], "mendudukkan tamu booking");
      if (bk.status !== "booked") fail("Booking ini sudah tidak aktif.");
      if (a.at < bk.at - 60 * 60000) fail(`Booking ini untuk ${dayDate(bk.at)} pukul ${hhmm(bk.at)}. Check-in dibuka 1 jam sebelumnya.`);
      const t = s.tables.find((x) => x.id === bk.tableId) || fail("Meja booking sudah dihapus. Minta staf memilihkan meja lain.");
      const other = openBillOfTable(s, t.id);
      if (other) fail(`Meja ${t.code} masih dipakai tamu sebelumnya. Minta pelayan merapikan meja dulu.`);
      t.needsCleaning = false;
      s.counters.bill += 1;
      const b: Bill = {
        id: a.billId, no: `T-${String(s.counters.bill).padStart(4, "0")}`, type: "dinein", tableId: t.id, guestName: bk.name, guests: bk.party,
        status: "open", openedAt: a.at, openedBy: by, customerId: bk.customerId, bookingId: bk.id,
        prepayments: bk.paid ? [{ method: bk.paid.method, amount: bk.paid.amount, at: bk.paid.at, ref: bk.id }] : undefined,
      };
      s.bills.unshift(b);
      bk.status = "seated";
      bk.billId = b.id;
      // pesanan booking dimasak sekarang; bahan yang sudah habis dilewati dan dikabarkan
      const avail = availabilityAll(s);
      const ok = bk.lines.filter((l) => { const m = menu(l.menuId); return m && m.active && (avail[l.menuId]?.portions ?? 0) >= l.qty; });
      if (ok.length) placeOrder(a.orderId, b, ok, `Pesanan booking ${bk.no}`, true, bk.paid ? { method: bk.paid.method, amount: bk.paid.amount, at: bk.paid.at } : undefined);
      const skipped = bk.lines.length - ok.length;
      notify("order-new", "info", ["waiter"], `Tamu booking datang: ${tableLabel(s, t.id)}`, `${bk.name} (${bk.party} orang), booking ${bk.no}.${ok.length ? " Pesanan di muka sudah masuk dapur." : ""}`, { link: "/app/meja" });
      notify("booking", "good", ["guest"], `Selamat datang, ${bk.name.split(" ")[0]}`, `${tableLabel(s, t.id)} siap.${ok.length ? " Pesananmu sudah masuk dapur." : " Silakan pilih menu dari HP."}${skipped ? ` ${skipped} menu sedang habis dan tidak ikut dimasak; staf akan menawarkan pengganti.` : ""}`, { billId: b.id, customerId: bk.customerId, link: "/tamu/pesanan" });
      break;
    }
    case "booking/noshow": {
      need(a.actor, ["owner", "deputy", "cashier", "waiter"], "menandai tamu tidak datang");
      const bk = booking(a.bookingId);
      if (bk.status !== "booked") fail("Booking ini sudah tidak aktif.");
      if (a.at < bk.at + BOOK_GRACE_MIN * 60000) fail(`Tunggu sampai ${hhmm(bk.at + BOOK_GRACE_MIN * 60000)} (30 menit setelah jam booking) sebelum menandai tamu tidak datang.`);
      bk.status = "noshow";
      // pesanan di muka belum dimasak (baru dimasak saat tamu datang), jadi uangnya dikembalikan dan meja langsung bebas
      if (bk.paid && !bk.refunded) {
        bk.refunded = bk.paid.amount;
        fin({ type: "out", category: "Penjualan", amount: bk.paid.amount, method: bk.paid.method, note: `Pengembalian booking ${bk.no} (tamu tidak datang)`, ref: bk.id, auto: true });
      }
      notify("booking", "warn", ["guest"], `Booking ${bk.no} hangus`, `Kamu tidak datang sampai 30 menit setelah jam booking, jadi mejanya dilepas.${bk.paid ? ` Pesanan di muka belum dimasak, uang ${money(bk.paid.amount)} dikembalikan lewat ${PAY_LABEL[bk.paid.method]}.` : ""}`, { customerId: bk.customerId, link: "/tamu/booking" });
      break;
    }
    case "order/confirm": {
      need(a.actor, ["owner", "deputy", "cashier", "waiter"], "mengonfirmasi pesanan");
      const o = order(a.orderId);
      if (o.status !== "pending") break;
      o.status = "confirmed";
      o.confirmedAt = a.at;
      o.confirmedBy = by;
      const b = bill(o.billId);
      notify("kitchen-new", "info", ["chef"], `Pesanan baru ${o.no} · ${billPlace(s, b)}`, o.items.map((i) => `${i.qty}× ${i.name}${i.note ? ` (${i.note})` : ""}`).join(", "), { link: "/app/dapur" });
      notify("order-confirmed", "good", ["guest"], `Pesanan ${o.no} diteruskan ke dapur`, "Pesananmu sudah dicek dan masuk antrean masak.", { billId: b.id, link: "/tamu/pesanan" });
      break;
    }
    case "order/reject": {
      need(a.actor, ["owner", "deputy", "cashier", "waiter"], "menolak pesanan");
      const o = order(a.orderId);
      if (o.status !== "pending") fail("Pesanan yang sudah masuk dapur tidak bisa ditolak. Batalkan per item bila perlu.");
      if (!a.reason.trim()) fail("Tulis alasan agar tamu mengerti.");
      o.status = "rejected";
      o.rejectReason = a.reason.trim();
      for (const it of o.items) { it.status = "void"; it.at.void = a.at; it.voidReason = o.rejectReason; }
      notify("order-rejected", "bad", ["guest"], `Pesanan ${o.no} tidak diteruskan`, o.rejectReason, { billId: o.billId, link: "/tamu/pesanan" });
      break;
    }

    /* ---------- Dapur ---------- */
    case "item/start": {
      need(a.actor, ["chef", "owner", "deputy"], "memasak pesanan");
      const o = order(a.orderId);
      if (o.status !== "confirmed") fail("Pesanan ini belum dikonfirmasi.");
      const it = item(o, a.itemId);
      if (it.status !== "queued") break;
      const m = menu(it.menuId);
      if (m) {
        // cek stok fisik sebelum memotong
        for (const r of m.recipe) {
          const g = ing(r.ingredientId);
          const needQ = r.qty * it.qty;
          if (g.stock < needQ) fail(`Stok ${g.name} tidak cukup: perlu ${qtyUnit(needQ, g.unit)}, ada ${qtyUnit(g.stock, g.unit)}. Belanja dulu atau batalkan item ini.`);
        }
        for (const r of m.recipe) move(ing(r.ingredientId), "usage", -r.qty * it.qty, `${it.qty}× ${it.name} · ${o.no}`, o.id);
      }
      it.status = "cooking";
      it.chefId = by;
      it.at.cooking = a.at;
      notify("item-cooking", "info", ["guest"], `${it.name} sedang dimasak`, `Dimasak oleh ${staffName(s, by)}. Perkiraan ${m?.prepMin ?? 10} menit.`, { billId: o.billId, link: "/tamu/pesanan" });
      break;
    }
    case "item/ready": {
      need(a.actor, ["chef", "owner", "deputy"], "menandai masakan siap");
      const o = order(a.orderId);
      const it = item(o, a.itemId);
      if (it.status !== "cooking") break;
      it.status = "ready";
      it.at.ready = a.at;
      const b = bill(o.billId);
      const isTake = b.type === "takeaway";
      notify("item-ready", "good", isTake ? ["cashier", "waiter"] : ["waiter"], `Siap ${isTake ? "diserahkan" : "diantar"}: ${it.qty}× ${it.name}`, `${billPlace(s, b)} · ${o.no}. Ambil di konter saji.`, { link: "/app/meja" });
      notify("item-ready", "good", ["guest"], `${it.name} sudah siap`, isTake ? "Silakan ambil di kasir." : "Pelayan sedang mengantarnya ke mejamu.", { billId: b.id, link: "/tamu/pesanan" });
      break;
    }
    case "item/serve": {
      need(a.actor, ["waiter", "cashier", "owner", "deputy"], "mengantar pesanan");
      const o = order(a.orderId);
      const it = item(o, a.itemId);
      if (it.status !== "ready") break;
      it.status = "served";
      it.at.served = a.at;
      it.waiterId = by;
      {
        const b = bill(o.billId);
        const left = s.orders.filter((x) => x.billId === b.id && x.status !== "rejected").flatMap((x) => x.items).filter((x) => x.status !== "served" && x.status !== "void").length;
        const t = billTotals(s, b);
        const tail = left ? `${left} item lagi sedang disiapkan.` : t.paid > 0 && t.due === 0 ? "Semua pesanan sudah diantar dan lunas. Ketuk “Selesai makan” saat pulang." : "Semua pesanan sudah diantar. Minta tagihan bila sudah selesai.";
        notify("item-served", "good", ["guest"], `${it.name} sudah diantar`, `Selamat menikmati. ${tail}`, { billId: b.id, link: "/tamu/pesanan" });
      }
      break;
    }
    case "item/void": {
      if ("guest" in a.actor) {
        const o = order(a.orderId);
        if (!ownsBill(bill(o.billId))) fail("Ini bukan pesananmu.");
        const it = item(o, a.itemId);
        if (it.status !== "queued") fail("Item ini sudah mulai dimasak, jadi tidak bisa dibatalkan sendiri. Hubungi pelayan.");
        it.status = "void"; it.at.void = a.at; it.voidReason = "Dibatalkan tamu";
        notify("item-void", "warn", ["chef", "waiter"], `Tamu membatalkan ${it.qty}× ${it.name}`, `${o.no} · ${billPlace(s, bill(o.billId))}. Tidak perlu dimasak.`, { link: "/app/dapur" });
        break;
      }
      need(a.actor, ["owner", "deputy", "cashier", "waiter", "chef"], "membatalkan item");
      const o = order(a.orderId);
      const it = item(o, a.itemId);
      if (it.status === "void" || it.status === "served") fail(it.status === "served" ? "Item yang sudah diantar tidak bisa dibatalkan." : "Item ini sudah dibatalkan.");
      if (!a.reason.trim()) fail("Tulis alasan pembatalan.");
      const wasted = it.status === "cooking" || it.status === "ready";
      it.status = "void";
      it.at.void = a.at;
      it.voidReason = a.reason.trim();
      it.wasted = wasted;
      const b = bill(o.billId);
      notify("item-void", "warn", ["chef", "waiter", ...(wasted ? MGMT : [])], `${it.qty}× ${it.name} dibatalkan`, `${o.no} · ${billPlace(s, b)}. Alasan: ${it.voidReason}.${wasted ? " Bahan sudah terpakai dan tercatat sebagai terbuang." : ""}`, { link: "/app/pesanan" });
      notify("item-void", "warn", ["guest"], `${it.name} dibatalkan`, `${it.voidReason}. ${o.prepaid ? "Uangnya dikembalikan saat kamu selesai di kasir." : "Item ini tidak ditagihkan."}`, { billId: b.id, link: "/tamu/pesanan" });
      break;
    }
    case "table/clean": {
      need(a.actor, ["waiter", "owner", "deputy", "cashier"], "menandai meja bersih");
      const t = s.tables.find((x) => x.id === a.tableId) || fail("Meja tidak ditemukan.");
      t.needsCleaning = false;
      break;
    }

    /* ---------- Denah: lantai & meja ---------- */
    case "floor/add": {
      need(a.actor, ["owner"], "menambah lantai");
      if (a.tables < 0 || a.tables > 40) fail("Jumlah meja per lantai 0 sampai 40.");
      const level = s.floors.length + 1;
      s.floors.push({ id: a.floorId, level, name: `Lantai ${level}` });
      addTables(s, a.floorId, a.tables, a.seats, a.id);
      notify("floor", "info", ALL_STAFF, `Lantai ${level} ditambahkan`, `${a.tables} meja baru bisa dipakai tamu. Lift kini melayani ${level} lantai.`, { link: "/app/pengaturan" });
      break;
    }
    case "floor/update": {
      need(a.actor, ["owner"], "mengubah lantai");
      const i = s.floors.findIndex((f) => f.id === a.floorId);
      if (i < 0) fail("Lantai tidak ditemukan.");
      s.floors[i] = { ...s.floors[i], label: a.label.trim().slice(0, 40) };
      break;
    }
    case "floor/remove": {
      need(a.actor, ["owner"], "menghapus lantai");
      if (s.floors.length <= 1) fail("Rumah makan minimal punya 1 lantai.");
      const f = s.floors.find((x) => x.id === a.floorId) || fail("Lantai tidak ditemukan.");
      if (f.level !== s.floors.length) fail("Hapus lantai paling atas dulu supaya urutan lantai tetap rapi.");
      const busy = s.tables.filter((t) => t.floorId === f.id).find((t) => openBillOfTable(s, t.id));
      if (busy) fail(`Meja ${busy.code} di lantai ini masih ada tamu. Tutup tagihannya dulu.`);
      s.floors = s.floors.filter((x) => x.id !== f.id);
      s.tables = s.tables.filter((t) => t.floorId !== f.id);
      break;
    }
    case "table/add": {
      need(a.actor, ["owner", "deputy"], "menambah meja");
      if (!s.floors.some((f) => f.id === a.floorId)) fail("Lantai tidak ditemukan.");
      if (a.seats < 1 || a.seats > 12) fail("Kursi per meja 1 sampai 12.");
      if (s.tables.filter((t) => t.floorId === a.floorId).length + a.count > 40) fail("Satu lantai maksimal 40 meja.");
      addTables(s, a.floorId, a.count, a.seats, a.id);
      break;
    }
    case "table/update": {
      need(a.actor, ["owner", "deputy"], "mengubah meja");
      const t = s.tables.find((x) => x.id === a.tableId) || fail("Meja tidak ditemukan.");
      const code = a.code.trim().toUpperCase();
      if (!/^[A-Z0-9-]{1,6}$/.test(code)) fail("Kode meja 1–6 huruf/angka, misal A1.");
      if (s.tables.some((x) => x.id !== t.id && x.code === code)) fail(`Kode ${code} sudah dipakai meja lain.`);
      if (a.seats < 1 || a.seats > 12) fail("Kursi per meja 1 sampai 12.");
      t.code = code;
      t.seats = a.seats;
      break;
    }
    case "table/remove": {
      need(a.actor, ["owner", "deputy"], "menghapus meja");
      const t = s.tables.find((x) => x.id === a.tableId) || fail("Meja tidak ditemukan.");
      if (openBillOfTable(s, t.id)) fail(`Meja ${t.code} masih ada tamu.`);
      s.tables = s.tables.filter((x) => x.id !== t.id);
      break;
    }

    /* ---------- Menu ---------- */
    case "menu/save": {
      need(a.actor, ["owner", "deputy"], "mengubah menu");
      const m = a.item;
      if (!m.name.trim()) fail("Nama menu wajib diisi.");
      if (m.price < 500) fail("Harga minimal Rp 500.");
      if (s.menu.some((x) => x.id !== m.id && x.name.trim().toLowerCase() === m.name.trim().toLowerCase())) fail(`Menu bernama "${m.name}" sudah ada.`);
      for (const r of m.recipe) {
        if (!s.ingredients.some((i) => i.id === r.ingredientId)) fail("Ada bahan resep yang sudah dihapus.");
        if (!(r.qty > 0)) fail("Takaran setiap bahan resep harus lebih dari 0.");
      }
      if (m.video && (typeof m.video !== "string" || m.video.length > 500)) fail("Tautan video terlalu panjang.");
      const clean = { ...m, name: m.name.trim(), steps: (m.steps || []).filter((x) => typeof x === "string" && x.trim()).slice(0, 20).map((x) => x.trim().slice(0, 300)), video: m.video || undefined };
      const i = s.menu.findIndex((x) => x.id === m.id);
      if (i >= 0) s.menu[i] = clean;
      else s.menu.push(clean);
      break;
    }
    case "menu/toggle": {
      need(a.actor, ["owner", "deputy"], "mengubah menu");
      const i = s.menu.findIndex((x) => x.id === a.menuId);
      if (i < 0) fail("Menu tidak ditemukan.");
      s.menu[i] = { ...s.menu[i], active: a.active };
      break;
    }
    case "menu/delete": {
      need(a.actor, ["owner", "deputy"], "menghapus menu");
      const live = s.orders.some((o) => o.status !== "rejected" && o.items.some((it) => it.menuId === a.menuId && (it.status === "queued" || it.status === "cooking" || it.status === "ready")));
      if (live) fail("Menu ini masih ada di pesanan yang sedang berjalan. Sembunyikan saja dulu.");
      s.menu = s.menu.filter((m) => m.id !== a.menuId);
      break;
    }

    /* ---------- Bahan & stok ---------- */
    case "ing/save": {
      need(a.actor, ["owner", "deputy"], "mengubah data bahan");
      const it = a.item;
      if (!it.name.trim()) fail("Nama bahan wajib diisi.");
      if (!it.unit || !String(it.unit).trim()) fail("Pilih satuan bahan.");
      if (!it.category || !String(it.category).trim()) fail("Pilih kategori bahan.");
      if (it.safeMin < 0) fail("Batas aman tidak boleh negatif.");
      if (it.pack.size <= 0) fail("Isi kemasan harus lebih dari 0.");
      if (it.pack.price < 0) fail("Harga kemasan tidak boleh negatif.");
      if (s.ingredients.some((x) => x.id !== it.id && x.name.trim().toLowerCase() === it.name.trim().toLowerCase())) fail(`Bahan "${it.name}" sudah ada.`);
      const i = s.ingredients.findIndex((x) => x.id === it.id);
      if (i >= 0) {
        const old = s.ingredients[i];
        s.ingredients[i] = { ...it, stock: old.stock, name: it.name.trim() }; // stok hanya berubah lewat pergerakan stok
      } else {
        const fresh = { ...it, name: it.name.trim(), stock: 0 };
        s.ingredients.push(fresh);
        if (it.stock > 0) move(fresh, "adjust", it.stock, "Stok awal");
      }
      break;
    }
    case "ing/delete": {
      need(a.actor, ["owner", "deputy"], "menghapus bahan");
      const used = s.menu.filter((m) => m.recipe.some((r) => r.ingredientId === a.ingredientId));
      if (used.length) fail(`Bahan ini dipakai di resep ${used.slice(0, 3).map((m) => m.name).join(", ")}${used.length > 3 ? ", dll" : ""}. Ubah resepnya dulu.`);
      s.ingredients = s.ingredients.filter((i) => i.id !== a.ingredientId);
      break;
    }
    case "stock/adjust": {
      need(a.actor, ["owner", "deputy", "chef"], "mengubah stok");
      const g = ing(a.ingredientId);
      if (!a.note.trim()) fail("Tulis keterangan singkat, misal: busuk, tumpah, hasil hitung ulang.");
      if (a.mode === "waste") {
        if (!(a.qty > 0)) fail("Jumlah terbuang harus lebih dari 0.");
        if (a.qty > g.stock) fail(`Stok ${g.name} hanya ${qtyUnit(g.stock, g.unit)}.`);
        move(g, "waste", -a.qty, a.note.trim());
      } else {
        if (a.qty < 0) fail("Hasil hitung tidak boleh negatif.");
        const d = Math.round((a.qty - g.stock) * 100) / 100;
        if (d === 0) fail("Jumlahnya sama dengan stok tercatat.");
        move(g, "adjust", d, `Hitung ulang: ${a.note.trim()}`);
      }
      break;
    }
    case "purchase/record": {
      need(a.actor, ["owner", "deputy"], "mencatat belanja");
      const lines = a.lines.filter((l) => l.packs > 0);
      if (!lines.length) fail("Belum ada bahan di keranjang belanja.");
      if (lines.some((l) => !Number.isFinite(l.packs) || !(l.packSize > 0) || !(l.packPrice >= 0) || !s.ingredients.some((i) => i.id === l.ingredientId))) fail("Data belanja tidak valid. Muat ulang halaman lalu coba lagi.");
      s.counters.purchase += 1;
      const no = `B-${String(s.counters.purchase).padStart(4, "0")}`;
      let total = 0;
      for (const l of lines) {
        const g = ing(l.ingredientId);
        const qty = l.packs * l.packSize;
        total += l.packs * l.packPrice;
        g.costPerUnit = Math.round((l.packPrice / l.packSize) * 100) / 100;
        move(g, "purchase", qty, `Belanja ${no} di ${a.supplier}`, a.purchaseId);
      }
      s.purchases.unshift({ id: a.purchaseId, no, supplier: a.supplier, lines, total, method: a.method, at: a.at, by, via: a.via });
      fin({ type: "out", category: "Belanja bahan", amount: total, method: a.method, note: `${no} · ${a.supplier} · ${lines.length} bahan`, ref: a.purchaseId, auto: true });
      notify("purchase", "info", MGMT, `Belanja ${money(total)} tercatat`, `${no} di ${a.supplier}: ${lines.length} bahan masuk gudang oleh ${staffName(s, by)}.`, { link: "/app/keuangan" });
      notify("stock-in", "good", ["chef"], "Bahan baru masuk gudang", lines.map((l) => `${ing(l.ingredientId).name} +${qtyUnit(l.packs * l.packSize, ing(l.ingredientId).unit)}`).join(", "), { link: "/app/persediaan" });
      break;
    }

    /* ---------- Keuangan ---------- */
    case "finance/add": {
      need(a.actor, MGMT, "mencatat keuangan");
      if (!(a.amount > 0)) fail("Nominal harus lebih dari 0.");
      if (a.amount > 1e10) fail("Nominal terlalu besar.");
      if (!a.note.trim()) fail("Tulis keterangan, misal: token listrik Desember.");
      s.finance.unshift({ id: a.entryId, type: a.kind, category: a.category, amount: Math.round(a.amount), method: a.method, note: a.note.trim(), at: a.at, by, auto: false });
      if (a.kind === "out") notify("expense", "info", ["owner"], `Pengeluaran ${money(a.amount)}`, `${a.category}: ${a.note.trim()} · dicatat ${staffName(s, by)}.`, { link: "/app/keuangan" });
      else notify("income", "good", ["owner"], `Pemasukan lain ${money(a.amount)}`, `${a.category}: ${a.note.trim()}.`, { link: "/app/keuangan" });
      break;
    }
    case "finance/delete": {
      need(a.actor, ["owner"], "menghapus catatan keuangan");
      const e = s.finance.find((x) => x.id === a.entryId) || fail("Catatan tidak ditemukan.");
      if (e.auto) fail("Catatan otomatis dari kasir/belanja tidak bisa dihapus, supaya laporan tetap jujur.");
      s.finance = s.finance.filter((x) => x.id !== a.entryId);
      break;
    }

    /* ---------- Tim & pengaturan ---------- */
    case "staff/save": {
      need(a.actor, ["owner"], "mengatur tim");
      const st = { ...a.staff, name: a.staff.name.trim(), email: (a.staff.email || "").trim().toLowerCase(), phone: (a.staff.phone || "").replace(/[\s-]/g, "") };
      if (st.name.length < 2) fail("Nama minimal 2 huruf.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(st.email)) fail("Email tidak valid. Contoh: nama@rumahmakan.id");
      if (s.staff.some((x) => x.id !== st.id && !x.removed && (x.email || "").toLowerCase() === st.email)) fail(`Email ${st.email} sudah dipakai anggota tim lain.`);
      if (st.phone && !/^\+?\d{9,15}$/.test(st.phone)) fail("Nomor telepon tidak valid. Contoh: 0812 3456 7890.");
      const i = s.staff.findIndex((x) => x.id === st.id);
      if (i >= 0) {
        const owners = s.staff.filter((x) => x.role === "owner" && x.active && !x.removed);
        if (s.staff[i].role === "owner" && st.role !== "owner" && owners.length === 1) fail("Harus ada minimal satu pemilik.");
        if (st.id === by && st.role !== s.staff[i].role) fail("Kamu tidak bisa mengubah peranmu sendiri.");
        if (st.id === by && !st.active) fail("Kamu tidak bisa menonaktifkan akunmu sendiri.");
        s.staff[i] = { ...s.staff[i], ...st, removed: false };
      } else {
        s.staff.push(st);
        notify("staff", "info", MGMT, `${st.name.trim()} bergabung`, `Sebagai ${ROLE_TXT[st.role]}.`, { link: "/app/tim" });
      }
      break;
    }
    case "staff/toggle": {
      need(a.actor, ["owner"], "mengatur tim");
      const i = s.staff.findIndex((x) => x.id === a.staffId);
      if (i < 0) fail("Staf tidak ditemukan.");
      if (a.staffId === by && !a.active) fail("Kamu tidak bisa menonaktifkan akunmu sendiri.");
      if (s.staff[i].role === "owner" && !a.active && s.staff.filter((x) => x.role === "owner" && x.active && !x.removed).length === 1) fail("Harus ada minimal satu pemilik aktif.");
      s.staff[i] = { ...s.staff[i], active: a.active };
      break;
    }
    case "staff/remove": {
      need(a.actor, ["owner"], "mengatur tim");
      const i = s.staff.findIndex((x) => x.id === a.staffId);
      if (i < 0) fail("Staf tidak ditemukan.");
      if (a.staffId === by) fail("Kamu tidak bisa menghapus akunmu sendiri.");
      if (s.staff[i].role === "owner" && s.staff.filter((x) => x.role === "owner" && !x.removed).length === 1) fail("Harus ada minimal satu pemilik.");
      s.staff[i] = { ...s.staff[i], active: false, removed: true };
      break;
    }
    case "list/add": {
      need(a.actor, MGMT, "menambah pilihan");
      const v = a.value.trim().replace(/\s+/g, " ");
      if (v.length < 1 || v.length > (a.list === "units" ? 12 : 24)) fail(a.list === "units" ? "Satuan 1–12 huruf, misal: kaleng." : "Nama kategori 1–24 huruf.");
      const cur = s.settings[a.list] || [];
      const base = a.list === "units" ? DEFAULT_UNITS : DEFAULT_ING_CATS;
      if ([...base, ...cur].some((x) => x.toLowerCase() === v.toLowerCase())) break;
      s.settings = { ...s.settings, [a.list]: [...cur, v] };
      break;
    }
    case "settings/save": {
      need(a.actor, ["owner"], "mengubah pengaturan");
      const st = a.settings;
      if (st.name.trim().length < 3) fail("Nama rumah makan minimal 3 huruf.");
      if (st.taxPct < 0 || st.taxPct > 25) fail("Pajak 0–25%.");
      if (st.servicePct < 0 || st.servicePct > 20) fail("Biaya layanan 0–20%.");
      if (st.whatsapp && !/^\+?\d{9,15}$/.test(st.whatsapp.replace(/[\s-]/g, ""))) fail("Nomor WhatsApp tidak valid. Contoh: 0812 3456 7890.");
      s.settings = { ...st, name: st.name.trim(), units: s.settings.units, ingCategories: s.settings.ingCategories };
      break;
    }
    case "site/save": {
      need(a.actor, MGMT, "mengubah website");
      // simpan sebagai draf: website yang dilihat tamu tidak berubah sampai Terbitkan
      s.siteDraft = { ...a.site, published: s.site.published, publishedAt: s.site.publishedAt };
      break;
    }
    case "site/publish": {
      need(a.actor, MGMT, "menerbitkan website");
      if (a.published) {
        const first = !s.site.published;
        s.site = { ...(a.site || s.siteDraft || s.site), published: true, publishedAt: a.at };
        delete s.siteDraft;
        notify("site", "good", MGMT, first ? "Website restoran terbit" : "Perubahan website diterbitkan", first ? `Pelanggan bisa membuka website ${s.settings.name} sekarang.` : "Tamu sekarang melihat versi terbaru website.", { link: "/app/website" });
      } else {
        s.site = { ...s.site, published: false };
        if (s.siteDraft) s.siteDraft = { ...s.siteDraft, published: false };
      }
      break;
    }
    case "site/discard": {
      need(a.actor, MGMT, "mengubah website");
      delete s.siteDraft;
      break;
    }
    case "notice/read": {
      const ids = new Set(a.ids);
      s.notices = s.notices.map((x) => (ids.has(x.id) && !x.readBy.includes(a.reader) ? { ...x, readBy: [...x.readBy, a.reader] } : x));
      break;
    }
    case "tick": {
      // Pengingat berbasis waktu: masak terlambat & makanan siap yang belum diantar
      const bills = new Map(s.bills.map((b) => [b.id, b]));
      for (const o of s.orders) {
        if (o.status !== "confirmed") continue;
        const b = bills.get(o.billId);
        if (!b || b.status === "paid" || b.status === "void") continue;
        for (const it of o.items) {
          const m = menu(it.menuId);
          if (it.status === "cooking" && !it.lateFlag && it.at.cooking && m) {
            const lim = (m.prepMin + s.settings.lateAfterMin) * 60000;
            if (a.at - it.at.cooking > lim) {
              it.lateFlag = true;
              notify("item-late", "warn", ["chef", "deputy"], `${it.name} melewati target masak`, `${o.no} · ${billPlace(s, b)} sudah ${Math.round((a.at - it.at.cooking) / 60000)} menit (target ${m.prepMin} menit).`, { link: "/app/dapur" });
            }
          }
          if (it.status === "ready" && !it.waitFlag && it.at.ready && a.at - it.at.ready > 4 * 60000) {
            it.waitFlag = true;
            notify("item-ready", "warn", ["waiter"], `${it.name} menunggu diantar`, `Sudah ${Math.round((a.at - it.at.ready) / 60000)} menit di konter saji untuk ${billPlace(s, b)}. Makanan bisa dingin.`, { link: "/app/meja" });
          }
        }
      }
      // pengingat booking: 1 jam sebelum tamu datang, dan saat tamu terlambat 15 menit
      for (const bk of s.bookings || []) {
        if (bk.status !== "booked") continue;
        const r = bk.reminded || [];
        if (!r.includes("soon") && a.at >= bk.at - 60 * 60000 && a.at < bk.at) {
          bk.reminded = [...r, "soon"];
          const t = s.tables.find((x) => x.id === bk.tableId);
          const busy = t && openBillOfTable(s, t.id);
          notify("booking", busy ? "warn" : "info", ["owner", "deputy", "cashier", "waiter"], `Booking ${bk.no} datang ${hhmm(bk.at)}`, `${bk.name} (${bk.party} orang) di ${tableLabel(s, bk.tableId)}.${busy ? " Meja ini masih dipakai tamu lain, siapkan meja pengganti atau minta tamu sekarang segera selesai." : " Siapkan mejanya."}`, { link: "/app/meja" });
          notify("booking", "info", ["guest"], `Pengingat booking ${bk.no}`, `Mejamu siap pukul ${hhmm(bk.at)} di ${tableLabel(s, bk.tableId)}. Ketuk “Saya sudah sampai” saat tiba.`, { customerId: bk.customerId, link: "/tamu/booking" });
        } else if (!r.includes("late") && a.at >= bk.at + 15 * 60000) {
          bk.reminded = [...r, "late"];
          notify("booking", "warn", ["owner", "deputy", "cashier", "waiter"], `Tamu booking ${bk.no} belum datang`, `${bk.name} terlambat 15 menit. Hubungi ${bk.phone}. Meja ditahan sampai ${hhmm(bk.at + BOOK_GRACE_MIN * 60000)}.`, { link: "/app/meja" });
        }
      }
      break;
    }
  }

  stockAlerts(prev, s, notify);
  s.notices = s.notices.slice(0, 300);
  s.moves = s.moves.slice(0, 1500);
  s.v = prev.v + 1;
  return s;
}

/* Bandingkan sebelum/sesudah: kirim notifikasi hanya saat ambang terlewati (tidak berulang-ulang). */
function stockAlerts(prev: WorkspaceState, next: WorkspaceState, notify: (k: NoticeKind, t: Notice["tone"], to: Audience[], title: string, body: string, extra?: Partial<Notice>) => void) {
  const before = new Map(prev.ingredients.map((i) => [i.id, i]));
  for (const g of next.ingredients) {
    const p = before.get(g.id);
    if (!p) continue;
    const ps = ingredientState(p);
    const ns = ingredientState(g);
    if (ns === "empty" && ps !== "empty") {
      notify("stock-empty", "bad", ["owner", "deputy", "chef"], `${g.name} habis`, "Menu yang memakai bahan ini otomatis tidak bisa dipesan. Segera belanja.", { link: "/app/persediaan" });
    } else if (ns === "below" && (ps === "ok" || ps === "low")) {
      notify("stock-low", "warn", ["owner", "deputy", "chef"], `${g.name} di bawah batas aman`, `Tersisa ${qtyUnit(g.stock, g.unit)}, batas aman ${qtyUnit(g.safeMin, g.unit)}.`, { link: "/app/persediaan" });
    } else if (ns === "low" && ps === "ok") {
      notify("stock-low", "info", ["owner", "deputy", "chef"], `${g.name} mulai menipis`, `Tersisa ${qtyUnit(g.stock, g.unit)}. Masukkan ke daftar belanja berikutnya.`, { link: "/app/persediaan" });
    }
  }
  const pa = availabilityAll(prev);
  const na = availabilityAll(next);
  for (const m of next.menu) {
    if (!m.active) continue;
    const was = pa[m.id]?.portions ?? 0;
    const now = na[m.id]?.portions ?? 0;
    if (was > 0 && now <= 0) {
      const lim = na[m.id].limiting;
      const why = lim ? `Bahan kurang: ${lim.ingredient.name} (sisa ${qtyUnit(lim.free, lim.ingredient.unit)}, butuh ${qtyUnit(lim.need, lim.ingredient.unit)} per porsi).` : "Bahan tidak cukup.";
      notify("menu-soldout", "bad", ["owner", "deputy", "chef", "cashier", "waiter"], `${m.name} habis`, `${why} Menu ini otomatis ditandai habis di layar pelanggan.`, { link: "/app/menu" });
    } else if (was <= 0 && now > 0 && prev.menu.find((x) => x.id === m.id)?.active) {
      notify("menu-back", "good", ["cashier", "waiter", "chef"], `${m.name} bisa dipesan lagi`, `Bahan sudah cukup untuk ${now} porsi.`, { link: "/app/menu" });
    }
  }
}

function addTables(s: WorkspaceState, floorId: string, count: number, seats: number, seed: string) {
  const f = s.floors.find((x) => x.id === floorId)!;
  const letter = String.fromCharCode(64 + Math.min(26, f.level)); // Lantai 1 = A, Lantai 2 = B, ...
  const used = new Set(s.tables.map((t) => t.code));
  let k = 1;
  for (let i = 0; i < count; i++) {
    while (used.has(`${letter}${k}`)) k++;
    const code = `${letter}${k}`;
    used.add(code);
    s.tables.push({ id: `${seed}-t${i}`, floorId, code, seats });
  }
}

const pad2 = (n: number) => String(n).padStart(2, "0");
/** jam:menit dalam WIB supaya sama di server (UTC) dan di HP tamu */
function wib(ms: number) { return new Date(ms + 7 * 3600e3); }
export const hhmm = (ms: number) => { const d = wib(ms); return `${pad2(d.getUTCHours())}.${pad2(d.getUTCMinutes())}`; };
export const dayDate = (ms: number) => { const d = wib(ms); return `${["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"][d.getUTCDay()]}, ${d.getUTCDate()} ${["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"][d.getUTCMonth()]}`; };

export const PAY_LABEL: Record<PayMethod, string> = { cash: "Tunai", qris: "QRIS", debit: "Kartu debit", transfer: "Transfer bank" };
const ROLE_TXT: Record<Role, string> = { owner: "pemilik", deputy: "wakil pemilik", cashier: "kasir", chef: "koki", waiter: "pelayan" };

/** Siapa yang melihat notifikasi ini */
export function noticeFor(n: Notice, viewer: { role?: Role; billId?: string; billIds?: string[]; customerId?: string }) {
  if (viewer.billId || viewer.billIds || viewer.customerId) {
    if (!n.to.includes("guest")) return false;
    if (n.customerId && n.customerId === viewer.customerId) return true;
    return !!n.billId && (n.billId === viewer.billId || !!viewer.billIds?.includes(n.billId));
  }
  return !!viewer.role && n.to.includes(viewer.role);
}
