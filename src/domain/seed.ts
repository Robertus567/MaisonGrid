import type { Ingredient, MenuItem, WorkspaceState, Staff, Floor, Table, Bill, Order, FinanceEntry, Purchase, Settings, Site } from "./types.js";
import { defaultSite } from "./site-default.js";

const H = 3600000, M = 60000, D = 86400000;

export function defaultSettings(name = "Rumah Makan Lembayung"): Settings {
  return {
    name,
    slug: "lembayung",
    tagline: "Masakan rumahan Jawa–Minang, dimasak setiap pagi.",
    address: "Jl. Kenari Raya No. 18",
    city: "Semarang",
    phone: "024 7650 1182",
    whatsapp: "081234567890",
    hours: [
      { day: "Senin", open: "09:00", close: "21:00" },
      { day: "Selasa", open: "09:00", close: "21:00" },
      { day: "Rabu", open: "09:00", close: "21:00" },
      { day: "Kamis", open: "09:00", close: "21:00" },
      { day: "Jumat", open: "13:00", close: "21:30" },
      { day: "Sabtu", open: "08:00", close: "22:00" },
      { day: "Minggu", open: "08:00", close: "22:00" },
    ],
    taxPct: 10,
    servicePct: 0,
    guestOrderNeedsConfirm: false,
    lateAfterMin: 5,
    logoText: "L",
  };
}

const ING: [string, string, Ingredient["unit"], Ingredient["category"], number, number, number, number, string, number][] = [
  // id, nama, satuan, kategori, stok, batas aman, harga/satuan, isi kemasan, label kemasan, harga kemasan
  ["beras", "Beras pulen", "g", "Bahan pokok", 18000, 5000, 14, 5000, "Karung 5 kg", 70000],
  ["ayam", "Daging ayam", "g", "Protein", 6200, 2500, 38, 1000, "1 kg potong", 38000],
  ["sapi", "Daging sapi", "g", "Protein", 2400, 1500, 140, 1000, "1 kg has dalam", 140000],
  ["gurame", "Ikan gurame", "pcs", "Protein", 3, 4, 32000, 2, "2 ekor segar", 64000],
  ["telur", "Telur ayam", "butir", "Protein", 54, 20, 2200, 30, "1 tray (30 butir)", 66000],
  ["tahu", "Tahu putih", "pcs", "Protein", 36, 15, 700, 10, "10 potong", 7000],
  ["tempe", "Tempe", "g", "Protein", 1800, 800, 16, 500, "Papan 500 g", 8000],
  ["mie", "Mie telur kering", "g", "Bahan pokok", 2600, 1000, 28, 1000, "1 kg", 28000],
  ["kangkung", "Kangkung", "ikat", "Sayur & buah", 12, 6, 4000, 5, "5 ikat", 20000],
  ["bmerah", "Bawang merah", "g", "Bumbu & rempah", 1400, 500, 45, 500, "500 g", 22500],
  ["bputih", "Bawang putih", "g", "Bumbu & rempah", 1100, 400, 40, 500, "500 g", 20000],
  ["cabai", "Cabai rawit", "g", "Bumbu & rempah", 220, 250, 80, 250, "250 g", 20000],
  ["rendang", "Bumbu rendang", "g", "Bumbu & rempah", 760, 300, 90, 250, "250 g", 22500],
  ["santan", "Santan kelapa", "ml", "Bahan pokok", 2800, 1000, 25, 1000, "1 liter", 25000],
  ["minyak", "Minyak goreng", "ml", "Bahan pokok", 7600, 3000, 18, 2000, "Pouch 2 liter", 36000],
  ["kecap", "Kecap manis", "ml", "Bumbu & rempah", 1500, 500, 30, 600, "Botol 600 ml", 18000],
  ["tepung", "Tepung bumbu", "g", "Bahan pokok", 1900, 600, 24, 1000, "1 kg", 24000],
  ["pisang", "Pisang kepok", "pcs", "Sayur & buah", 18, 8, 2000, 12, "1 sisir (±12)", 24000],
  ["teh", "Teh tubruk", "g", "Minuman", 480, 150, 60, 250, "250 g", 15000],
  ["kopi", "Kopi bubuk robusta", "g", "Minuman", 720, 300, 150, 250, "250 g", 37500],
  ["gula", "Gula pasir", "g", "Bahan pokok", 3900, 1500, 17, 1000, "1 kg", 17000],
  ["jeruk", "Jeruk peras", "pcs", "Sayur & buah", 26, 15, 1500, 20, "1 kg (±20 buah)", 30000],
  ["alpukat", "Alpukat mentega", "pcs", "Sayur & buah", 0, 4, 6000, 5, "5 buah", 30000],
  ["skm", "Susu kental manis", "ml", "Minuman", 1300, 400, 32, 370, "Kaleng 370 g", 12000],
  ["es", "Es batu kristal", "g", "Minuman", 14000, 5000, 2, 5000, "Kantong 5 kg", 10000],
  ["kerupuk", "Kerupuk udang", "pcs", "Bahan pokok", 70, 30, 500, 50, "50 keping", 25000],
];

export function seedIngredients(): Ingredient[] {
  return ING.map(([id, name, unit, category, stock, safeMin, cost, size, label, price]) => ({
    id: `i-${id}`, name, unit, category, stock, safeMin, costPerUnit: cost, pack: { size, label, price },
  }));
}

const r = (pairs: [string, number][]) => pairs.map(([k, q]) => ({ ingredientId: `i-${k}`, qty: q }));

export function seedMenu(): MenuItem[] {
  const list: Omit<MenuItem, "id">[] = [
    { name: "Nasi Rendang Sapi", category: "Makanan utama", price: 38000, art: "rice-plate", prepMin: 6, spicy: 2, featured: true, active: true,
      desc: "Rendang dimasak 6 jam sampai bumbunya kering dan legit, disajikan dengan nasi hangat dan sambal hijau.",
      recipe: r([["beras", 150], ["sapi", 120], ["rendang", 30], ["santan", 80], ["cabai", 5]]) },
    { name: "Nasi Goreng Kampung", category: "Makanan utama", price: 25000, art: "fried-rice", prepMin: 10, spicy: 1, featured: true, active: true,
      desc: "Digoreng dengan terasi dan cabai rawit, telur mata sapi di atasnya, kerupuk di samping.",
      recipe: r([["beras", 180], ["telur", 1], ["bmerah", 15], ["bputih", 10], ["cabai", 8], ["kecap", 15], ["minyak", 20], ["kerupuk", 1]]) },
    { name: "Mie Goreng Jawa", category: "Makanan utama", price: 24000, art: "noodle", prepMin: 10, spicy: 1, active: true,
      desc: "Mie telur dimasak di atas arang dengan kecap dan telur orak-arik, aroma smokey khas angkringan.",
      recipe: r([["mie", 150], ["telur", 1], ["bputih", 10], ["kecap", 20], ["minyak", 20]]) },
    { name: "Ayam Goreng Kremes", category: "Makanan utama", price: 30000, art: "fried-chicken", prepMin: 14, spicy: 0, featured: true, active: true,
      desc: "Ayam ungkep bumbu kuning, digoreng renyah dengan kremesan, nasi, dan lalapan.",
      recipe: r([["ayam", 220], ["tepung", 40], ["minyak", 60], ["beras", 150], ["bputih", 8]]) },
    { name: "Ayam Bakar Kecap", category: "Makanan utama", price: 32000, art: "grill", prepMin: 16, spicy: 1, active: true,
      desc: "Diolesi kecap dan bumbu bawang, dibakar perlahan sampai karamel, dengan nasi dan sambal.",
      recipe: r([["ayam", 220], ["kecap", 30], ["bmerah", 15], ["bputih", 10], ["beras", 150], ["cabai", 5]]) },
    { name: "Soto Ayam Bening", category: "Makanan utama", price: 22000, art: "soup", prepMin: 7, spicy: 0, active: true,
      desc: "Kuah kaldu bening, suwiran ayam kampung, soun, telur rebus, dan koya gurih.",
      recipe: r([["ayam", 100], ["beras", 120], ["telur", 1], ["bputih", 8]]) },
    { name: "Gurame Bakar", category: "Lauk", price: 65000, art: "fish", prepMin: 22, spicy: 1, active: true,
      desc: "Satu ekor gurame (±600 g) dibakar bumbu kecap, cocok dimakan berdua atau bertiga.",
      recipe: r([["gurame", 1], ["kecap", 30], ["bmerah", 20], ["cabai", 10], ["minyak", 15]]) },
    { name: "Sate Ayam (10 tusuk)", category: "Lauk", price: 28000, art: "satay", prepMin: 12, spicy: 0, active: true,
      desc: "Daging paha ayam, bumbu kacang kasar, bawang goreng, dan irisan cabai.",
      recipe: r([["ayam", 180], ["kecap", 25], ["bmerah", 10]]) },
    { name: "Telur Dadar Padang", category: "Lauk", price: 10000, art: "omelette", prepMin: 6, spicy: 1, active: true,
      desc: "Dadar tebal dan berpori dengan daun bawang dan cabai, digoreng dalam minyak panas.",
      recipe: r([["telur", 2], ["bmerah", 10], ["cabai", 3], ["minyak", 25]]) },
    { name: "Tumis Kangkung", category: "Sayur", price: 15000, art: "veggie", prepMin: 6, spicy: 1, active: true,
      desc: "Kangkung segar ditumis cepat dengan bawang putih dan cabai, tetap renyah.",
      recipe: r([["kangkung", 1], ["bputih", 10], ["cabai", 5], ["minyak", 15]]) },
    { name: "Tahu Tempe Goreng", category: "Camilan", price: 12000, art: "fritter", prepMin: 6, spicy: 0, active: true,
      desc: "Dua tahu dan tempe tepung, disajikan dengan cabai rawit dan kecap.",
      recipe: r([["tahu", 2], ["tempe", 100], ["minyak", 40], ["tepung", 20]]) },
    { name: "Pisang Goreng Kremes", category: "Camilan", price: 14000, art: "fritter", prepMin: 7, spicy: 0, active: true,
      desc: "Pisang kepok matang dengan adonan tepung beras, kremes di luar dan legit di dalam.",
      recipe: r([["pisang", 2], ["tepung", 30], ["minyak", 40], ["gula", 10]]) },
    { name: "Kolak Pisang Santan", category: "Penutup", price: 12000, art: "dessert", prepMin: 4, spicy: 0, active: true,
      desc: "Pisang kepok dalam kuah santan dan gula, disajikan hangat atau dingin.",
      recipe: r([["pisang", 2], ["santan", 120], ["gula", 30]]) },
    { name: "Es Teh Manis", category: "Minuman", price: 6000, art: "tea", prepMin: 2, spicy: 0, featured: true, active: true,
      desc: "Teh tubruk diseduh pekat setiap pagi, gula bisa dikurangi.",
      recipe: r([["teh", 5], ["gula", 20], ["es", 150]]) },
    { name: "Es Jeruk Peras", category: "Minuman", price: 9000, art: "juice", prepMin: 3, spicy: 0, active: true,
      desc: "Dua jeruk diperas langsung saat dipesan, tanpa sirup.",
      recipe: r([["jeruk", 2], ["gula", 15], ["es", 150]]) },
    { name: "Kopi Tubruk", category: "Minuman", price: 10000, art: "coffee", prepMin: 3, spicy: 0, active: true,
      desc: "Robusta Temanggung diseduh langsung di gelas, ampasnya mengendap.",
      recipe: r([["kopi", 15], ["gula", 15]]) },
    { name: "Jus Alpukat", category: "Minuman", price: 16000, art: "juice", prepMin: 4, spicy: 0, active: true,
      desc: "Satu buah alpukat mentega dengan susu kental manis cokelat.",
      recipe: r([["alpukat", 1], ["gula", 20], ["skm", 30], ["es", 120]]) },
    { name: "Nasi Putih", category: "Makanan utama", price: 6000, art: "rice-bowl", prepMin: 1, spicy: 0, active: true,
      desc: "Satu piring nasi pulen hangat.",
      recipe: r([["beras", 150]]) },
  ];
  const slugs = ["rendang", "nasgor", "migor", "kremes", "bakar", "soto", "gurame", "sate", "dadar", "kangkung", "tahutempe", "pisgor", "kolak", "esteh", "esjeruk", "kopi", "alpukat", "nasi"];
  return list.map((m, i) => ({ ...m, id: `m-${slugs[i]}` }));
}

export function seedStaff(now: number): Staff[] {
  const S = (id: string, name: string, role: Staff["role"]): Staff => ({ id, name, role, active: true, since: now - 400 * D });
  return [
    S("s-owner", "Bu Ratna Lestari", "owner"),
    S("s-deputy", "Mas Dimas Pratama", "deputy"),
    S("s-cashier", "Nadia Putri", "cashier"),
    S("s-chef", "Pak Yusuf Hidayat", "chef"),
    S("s-chef2", "Sekar Ayuningtyas", "chef"),
    S("s-waiter", "Bayu Saputra", "waiter"),
    S("s-waiter2", "Rina Kurniasih", "waiter"),
  ];
}

export function seedFloors(count: number, tablesPerFloor: number[]): { floors: Floor[]; tables: Table[] } {
  const floors: Floor[] = [];
  const tables: Table[] = [];
  for (let l = 1; l <= count; l++) {
    const fid = `f-${l}`;
    floors.push({ id: fid, level: l, name: `Lantai ${l}`, label: l === 1 ? "Ruang makan utama" : l === 2 ? "Ruang keluarga" : undefined });
    const letter = String.fromCharCode(64 + l);
    const n = tablesPerFloor[l - 1] ?? 6;
    for (let i = 1; i <= n; i++) tables.push({ id: `t-${letter}${i}`, floorId: fid, code: `${letter}${i}`, seats: i % 3 === 0 ? 2 : i % 4 === 0 ? 6 : 4 });
  }
  return { floors, tables };
}

/** Rumah makan contoh yang "sedang buka": ada tamu makan, pesanan di dapur, dan riwayat 14 hari. */
export function seedDemo(id: string, now = Date.now()): WorkspaceState {
  const ingredients = seedIngredients();
  const menu = seedMenu();
  const staff = seedStaff(now);
  const { floors, tables } = seedFloors(2, [6, 6]);
  const price = (mid: string) => menu.find((m) => m.id === mid)!.price;
  const name = (mid: string) => menu.find((m) => m.id === mid)!.name;

  const bills: Bill[] = [];
  const orders: Order[] = [];
  const finance: FinanceEntry[] = [];
  const purchases: Purchase[] = [];
  let billNo = 40, orderNo = 120, purchaseNo = 18;

  const mkItem = (oid: string, k: number, mid: string, qty: number, status: Order["items"][0]["status"], t0: number, extra: Partial<Order["items"][0]> = {}) => ({
    id: `${oid}-${k}`, menuId: mid, name: name(mid), price: price(mid), qty, note: "", status,
    at: { queued: t0, ...(status !== "queued" ? { cooking: t0 + 2 * M } : {}), ...(status === "ready" || status === "served" ? { ready: t0 + 12 * M } : {}), ...(status === "served" ? { served: t0 + 14 * M } : {}) },
    ...extra,
  });

  // Meja A2: sedang makan, satu item masih dimasak
  bills.push({ id: "b-a2", no: `T-${String(++billNo).padStart(4, "0")}`, type: "dinein", tableId: "t-A2", guestName: "Keluarga Hendra", guests: 4, status: "open", openedAt: now - 28 * M, openedBy: "s-waiter" });
  orders.push({ id: "o-a2", no: `P-${++orderNo}`, billId: "b-a2", source: "staff", createdBy: "s-waiter", status: "confirmed", createdAt: now - 26 * M, confirmedAt: now - 26 * M, note: "",
    items: [mkItem("o-a2", 0, "m-rendang", 2, "served", now - 26 * M, { chefId: "s-chef", waiterId: "s-waiter" }), mkItem("o-a2", 1, "m-esteh", 4, "served", now - 26 * M, { chefId: "s-chef2", waiterId: "s-waiter" }), mkItem("o-a2", 2, "m-gurame", 1, "cooking", now - 26 * M, { chefId: "s-chef" })] });
  // Meja A5: pesanan baru dari tamu (self-order), masih antre
  bills.push({ id: "b-a5", no: `T-${String(++billNo).padStart(4, "0")}`, type: "dinein", tableId: "t-A5", guestName: "Dewi", guests: 2, status: "open", openedAt: now - 6 * M, openedBy: "guest" });
  orders.push({ id: "o-a5", no: `P-${++orderNo}`, billId: "b-a5", source: "guest", createdBy: "guest", status: "confirmed", createdAt: now - 4 * M, confirmedAt: now - 4 * M, note: "",
    items: [mkItem("o-a5", 0, "m-nasgor", 1, "queued", now - 4 * M, { note: "tidak pedas" }), mkItem("o-a5", 1, "m-kremes", 1, "queued", now - 4 * M), mkItem("o-a5", 2, "m-esjeruk", 2, "ready", now - 4 * M, { chefId: "s-chef2" })] });
  // Meja B3: minta tagihan
  bills.push({ id: "b-b3", no: `T-${String(++billNo).padStart(4, "0")}`, type: "dinein", tableId: "t-B3", guestName: "Pak Arif", guests: 2, status: "requested", openedAt: now - 52 * M, openedBy: "s-waiter2", requestedAt: now - 2 * M });
  orders.push({ id: "o-b3", no: `P-${++orderNo}`, billId: "b-b3", source: "staff", createdBy: "s-waiter2", status: "confirmed", createdAt: now - 50 * M, confirmedAt: now - 50 * M, note: "",
    items: [mkItem("o-b3", 0, "m-soto", 2, "served", now - 50 * M, { chefId: "s-chef", waiterId: "s-waiter2" }), mkItem("o-b3", 1, "m-kopi", 2, "served", now - 50 * M, { chefId: "s-chef2", waiterId: "s-waiter2" }), mkItem("o-b3", 2, "m-pisgor", 1, "served", now - 40 * M, { chefId: "s-chef2", waiterId: "s-waiter2" })] });
  // Bungkus: sedang dimasak
  bills.push({ id: "b-tk", no: `T-${String(++billNo).padStart(4, "0")}`, type: "takeaway", tableId: null, guestName: "Ojol · Sinta", guests: 1, status: "open", openedAt: now - 9 * M, openedBy: "s-cashier" });
  orders.push({ id: "o-tk", no: `P-${++orderNo}`, billId: "b-tk", source: "staff", createdBy: "s-cashier", status: "confirmed", createdAt: now - 9 * M, confirmedAt: now - 9 * M, note: "Sambal dipisah",
    items: [mkItem("o-tk", 0, "m-bakar", 2, "cooking", now - 9 * M, { chefId: "s-chef2" }), mkItem("o-tk", 1, "m-kangkung", 1, "queued", now - 9 * M)] });

  // Riwayat 14 hari: penjualan per tagihan (dirangkum) + belanja
  for (let d = 14; d >= 1; d--) {
    const day = new Date(now - d * D); day.setHours(12, 0, 0, 0);
    const weekend = [0, 6].includes(day.getDay());
    const sales = Math.round((weekend ? 3_600_000 : 2_300_000) * (0.85 + ((d * 37) % 30) / 100) / 1000) * 1000;
    finance.push({ id: `f-s${d}`, type: "in", category: "Penjualan", amount: sales, method: "cash", note: `Rekap penjualan ${weekend ? "akhir pekan" : "harian"} (${Math.round(sales / 52000)} tagihan)`, at: day.getTime() + 9 * H, by: "s-cashier", auto: true });
    if (d % 3 === 0) {
      const total = 640_000 + ((d * 53) % 9) * 45_000;
      purchases.push({ id: `pu-${d}`, no: `B-${String(++purchaseNo).padStart(4, "0")}`, supplier: "Grand Pangan Market", lines: [{ ingredientId: "i-ayam", packs: 6, packSize: 1000, packPrice: 38000 }, { ingredientId: "i-beras", packs: 2, packSize: 5000, packPrice: 70000 }], total, method: "transfer", at: day.getTime() - 3 * H, by: "s-owner", via: "supermarket" });
      finance.push({ id: `f-p${d}`, type: "out", category: "Belanja bahan", amount: total, method: "transfer", note: `B-${String(purchaseNo).padStart(4, "0")} · Grand Pangan Market`, ref: `pu-${d}`, at: day.getTime() - 3 * H, by: "s-owner", auto: true });
    }
    if (d === 10) finance.push({ id: "f-listrik", type: "out", category: "Listrik & air", amount: 1_250_000, method: "transfer", note: "Token listrik dan PDAM bulan ini", at: day.getTime(), by: "s-owner", auto: false });
    if (d === 7) finance.push({ id: "f-gas", type: "out", category: "Gas", amount: 420_000, method: "cash", note: "Isi ulang 2 tabung gas 12 kg", at: day.getTime(), by: "s-deputy", auto: false });
  }
  // pagi ini: dua tagihan lunas
  const today = new Date(now); today.setHours(0, 0, 0, 0);
  const t0 = Math.max(today.getTime() + 9 * H, now - 3 * H);
  bills.push({ id: "b-p1", no: `T-${String(++billNo).padStart(4, "0")}`, type: "dinein", tableId: "t-A1", guestName: "Bu Wati", guests: 3, status: "paid", openedAt: t0, openedBy: "s-waiter",
    payment: { method: "qris", subtotal: 101000, discount: 0, service: 0, tax: 10100, total: 111100, received: 111100, change: 0, paidAt: t0 + 50 * M, cashierId: "s-cashier" } });
  orders.push({ id: "o-p1", no: `P-${++orderNo}`, billId: "b-p1", source: "staff", createdBy: "s-waiter", status: "confirmed", createdAt: t0 + M, confirmedAt: t0 + M, note: "",
    items: [mkItem("o-p1", 0, "m-kremes", 2, "served", t0 + M, { chefId: "s-chef", waiterId: "s-waiter" }), mkItem("o-p1", 1, "m-esteh", 3, "served", t0 + M, { chefId: "s-chef2", waiterId: "s-waiter" }), mkItem("o-p1", 2, "m-kangkung", 1, "served", t0 + M, { chefId: "s-chef", waiterId: "s-waiter" })] });
  finance.push({ id: "f-today1", type: "in", category: "Penjualan", amount: 111100, method: "qris", note: `T-${String(billNo).padStart(4, "0")} · Meja A1`, ref: "b-p1", at: t0 + 50 * M, by: "s-cashier", auto: true });

  const s: WorkspaceState = {
    v: 1, id, createdAt: now,
    settings: defaultSettings(),
    staff, floors, tables: tables.map((t) => (t.id === "t-A4" ? { ...t, needsCleaning: true } : t)),
    ingredients, menu, bills, orders, moves: [], purchases, finance: finance.sort((a, b) => b.at - a.at),
    notices: [], site: defaultSite("Rumah Makan Lembayung"),
    counters: { order: orderNo, bill: billNo, purchase: purchaseNo },
  };
  s.notices = [
    { id: "n-seed1", kind: "menu-soldout", tone: "bad", to: ["owner", "deputy", "chef", "cashier", "waiter"], title: "Jus Alpukat habis", body: "Bahan kurang: Alpukat mentega (sisa 0 pcs, butuh 1 pcs per porsi). Menu ini otomatis ditandai habis di layar pelanggan.", link: "/app/menu", at: now - 70 * M, readBy: [] },
    { id: "n-seed2", kind: "stock-low", tone: "warn", to: ["owner", "deputy", "chef"], title: "Cabai rawit di bawah batas aman", body: "Tersisa 220 g, batas aman 250 g.", link: "/app/persediaan", at: now - 40 * M, readBy: [] },
    { id: "n-seed3", kind: "stock-low", tone: "warn", to: ["owner", "deputy", "chef"], title: "Ikan gurame di bawah batas aman", body: "Tersisa 3 pcs, batas aman 4 pcs.", link: "/app/persediaan", at: now - 35 * M, readBy: [] },
    { id: "n-seed4", kind: "kitchen-new", tone: "info", to: ["chef"], title: "Pesanan baru P-122 · Meja A5", body: "1× Nasi Goreng Kampung (tidak pedas), 1× Ayam Goreng Kremes, 2× Es Jeruk Peras", link: "/app/dapur", at: now - 4 * M, readBy: [] },
    { id: "n-seed5", kind: "bill-requested", tone: "warn", to: ["cashier", "waiter"], title: "Meja B3 · Lt 2 minta tagihan", body: "Total sementara Rp 92.400. Siapkan pembayaran di kasir.", link: "/app/kasir", at: now - 2 * M, readBy: [] },
    { id: "n-seed6", kind: "item-ready", tone: "good", to: ["waiter"], title: "Siap diantar: 2× Es Jeruk Peras", body: "Meja A5 · P-122. Ambil di konter saji.", link: "/app/meja", at: now - M, readBy: [] },
    { id: "n-seed7", kind: "income", tone: "good", to: ["owner", "deputy"], title: "Pemasukan Rp 111.100", body: "Meja A1 dibayar QRIS oleh Nadia Putri.", link: "/app/keuangan", at: t0 + 50 * M, readBy: [] },
  ];
  return s;
}

/** Rumah makan baru dari nol: 1 lantai, menu & bahan contoh boleh dipakai atau dikosongkan. */
export function seedFresh(id: string, opts: { name: string; ownerName: string; floors: number; tables: number; withSampleMenu: boolean }, now = Date.now()): WorkspaceState {
  const { floors, tables } = seedFloors(Math.max(1, opts.floors), Array(Math.max(1, opts.floors)).fill(opts.tables));
  const settings = { ...defaultSettings(opts.name), slug: "", tagline: "", address: "", phone: "", whatsapp: "", logoText: opts.name.replace(/^(rumah makan|rm|warung|depot|resto)\s+/i, "").charAt(0).toUpperCase() || "R" };
  return {
    demo: true,
    v: 1, id, createdAt: now, settings,
    staff: [{ id: "s-owner", name: opts.ownerName, role: "owner", active: true, since: now }],
    floors, tables,
    ingredients: opts.withSampleMenu ? seedIngredients() : [],
    menu: opts.withSampleMenu ? seedMenu() : [],
    bills: [], orders: [], moves: [], purchases: [], finance: [], notices: [],
    site: defaultSite(opts.name),
    counters: { order: 0, bill: 0, purchase: 0 },
  };
}
export type { Site };
