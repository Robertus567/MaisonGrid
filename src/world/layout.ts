/* Denah rumah makan dalam meter. Satu sumber data untuk 3D, denah 2D, tabrakan mode jalan, dan sudut kamera per peran.
   Sumbu: x kiri→kanan, z belakang(-)→depan(+). Pintu masuk menghadap jalan di z = +H. */
import type { Floor, Table } from "../domain/types";
import type { Area } from "../domain/roles";
import type { TableState } from "../domain/logic";

export const TABLE_TONE: Record<TableState, string> = { free: "#d9c9ab", occupied: "#9cc3ad", requested: "#ecc777", dirty: "#b3a998" };
export const TABLE_DOT: Record<TableState, string> = { free: "#b7a88c", occupied: "#1f4a3a", requested: "#96620f", dirty: "#767b72" };

export const W = 12; // setengah lebar gedung
export const H = 8; // setengah kedalaman gedung
export const STOREY = 3.2; // tinggi satu lantai (untuk tampilan luar)

export type RoomKind = "dining" | "kitchen" | "storage" | "office" | "lift" | "wc-m" | "wc-f" | "mushola" | "lounge" | "hall";
export interface Room { id: string; kind: RoomKind; name: string; x0: number; x1: number; z0: number; z1: number; staffOnly: boolean; floor: string }
export interface Door { x: number; z: number; axis: "x" | "z"; w: number }
export interface Wall { x0: number; z0: number; x1: number; z1: number; h: number; glass?: boolean }
export interface Spot { id: string; area: Area | "lift" | "exit" | "toilet" | "mushola" | "wastafel"; label: string; x: number; z: number; y: number; staffOnly: boolean; desc: string; options?: Area[] }
export interface PlacedTable { table: Table; x: number; z: number; r: number; seats: number }

export interface FloorPlan {
  level: number;
  rooms: Room[];
  walls: Wall[];
  doors: Door[];
  spots: Spot[];
  tables: PlacedTable[];
  dining: { x0: number; x1: number; z0: number; z1: number };
}

const R = (id: string, kind: RoomKind, name: string, x0: number, x1: number, z0: number, z1: number, staffOnly = false, floor = "#d9cdb8"): Room => ({ id, kind, name, x0, x1, z0, z1, staffOnly, floor });

/** Dinding sebuah garis dengan celah pintu. */
function wallWithGaps(x0: number, z0: number, x1: number, z1: number, gaps: [number, number][], h = 2.6): Wall[] {
  const horiz = z0 === z1;
  const a = horiz ? x0 : z0, b = horiz ? x1 : z1;
  const out: Wall[] = [];
  let cur = a;
  for (const [g0, g1] of gaps.sort((p, q) => p[0] - q[0])) {
    if (g0 > cur) out.push(horiz ? { x0: cur, z0, x1: g0, z1, h } : { x0, z0: cur, x1, z1: g0, h });
    cur = g1;
  }
  if (cur < b) out.push(horiz ? { x0: cur, z0, x1: b, z1, h } : { x0, z0: cur, x1, z1: b, h });
  return out;
}

export function planFor(floor: Floor, tables: Table[]): FloorPlan {
  const ground = floor.level === 1;
  const rooms: Room[] = [];
  const walls: Wall[] = [];
  const doors: Door[] = [];
  const spots: Spot[] = [];
  const back = -2.5; // batas ruang belakang

  // ruang yang sama di semua lantai: lift, toilet pria & wanita, wastafel umum
  rooms.push(R("lift", "lift", "Lift", 3.5, 6, -H, -5.5, false, "#bfb6a8"));
  rooms.push(R("wcm", "wc-m", "Toilet pria", 6, 9, -H, back, false, "#d3dcde"));
  rooms.push(R("wcf", "wc-f", "Toilet wanita", 9, W, -H, back, false, "#e5d9d9"));
  spots.push({ id: "lift", area: "lift", label: "Lift", x: 4.75, z: -5.2, y: 1.4, staffOnly: false, desc: "Pindah lantai" });
  spots.push({ id: "wcm", area: "toilet", label: "Toilet pria", x: 7.5, z: -4.6, y: 2.2, staffOnly: false, desc: "Urinoir, bilik WC, dan wastafel" });
  spots.push({ id: "wcf", area: "toilet", label: "Toilet wanita", x: 10.5, z: -4.6, y: 2.2, staffOnly: false, desc: "Bilik WC duduk dan wastafel" });

  if (ground) {
    rooms.push(R("kitchen", "kitchen", "Dapur", -W, -4, -H, back, true, "#cfd3cf"));
    rooms.push(R("store", "storage", "Gudang bahan", -4, -0.5, -H, -4.5, true, "#cbbfa9"));
    rooms.push(R("office", "office", "Kantor pemilik", -0.5, 3.5, -H, -4.5, true, "#c9b79a"));
    rooms.push(R("hall", "hall", "Lorong", -4, 3.5, -4.5, back, false, "#d6cab4"));
    spots.push({ id: "dapur", area: "dapur", label: "Dapur", x: -9.4, z: -6.9, y: 1.9, staffOnly: true, desc: "Antrean masak" });
    spots.push({ id: "pesanan", area: "pesanan", label: "Konter saji", x: -7, z: -2.2, y: 1.7, staffOnly: true, desc: "Pesanan & makanan siap antar" });
    spots.push({ id: "gudang", area: "persediaan", label: "Gudang", x: -2.25, z: -7.0, y: 2.3, staffOnly: true, desc: "Stok bahan & belanja", options: ["persediaan", "belanja"] });
    spots.push({ id: "kantor", area: "ringkasan", label: "Kantor", x: 1.4, z: -6.6, y: 1.9, staffOnly: true, desc: "Ringkasan, keuangan, tim, website, pengaturan", options: ["ringkasan", "keuangan", "tim", "website", "pengaturan"] });
    spots.push({ id: "kasir", area: "kasir", label: "Kasir", x: -9, z: 5.6, y: 1.6, staffOnly: true, desc: "Pembayaran & bungkus" });
    spots.push({ id: "menu", area: "menu", label: "Papan menu", x: -11.85, z: 2.6, y: 2.2, staffOnly: false, desc: "Menu & harga" });
    spots.push({ id: "exit", area: "exit", label: "Pintu keluar", x: 0, z: 7.6, y: 2.4, staffOnly: false, desc: "Ke jalan & supermarket" });
    spots.push({ id: "wastafel", area: "wastafel", label: "Wastafel", x: 0, z: -4.2, y: 1.5, staffOnly: false, desc: "Cuci tangan sebelum makan" });
    // dinding dalam
    walls.push(...wallWithGaps(-W, back, -4, back, [[-8.6, -5.4], [-4.9, -4]])); // dapur depan: jendela saji + pintu
    walls.push(...wallWithGaps(-4, -H, -4, back, [[-3.9, -3.9]]));
    walls.push(...wallWithGaps(-4, -4.5, 3.5, -4.5, [[-3.2, -2.2], [2.0, 3.0]]));
    walls.push({ x0: -0.5, z0: -H, x1: -0.5, z1: -4.5, h: 2.6 });
    doors.push({ x: -4.45, z: back, axis: "x", w: 0.9 }, { x: -2.7, z: -4.5, axis: "x", w: 1 }, { x: 2.5, z: -4.5, axis: "x", w: 1 });
  } else {
    const mus = floor.level === 2;
    rooms.push(R("back", mus ? "mushola" : "lounge", mus ? "Mushola" : "Ruang keluarga", -W, -4, -H, back, false, mus ? "#c7d3c4" : "#d9cdb8"));
    rooms.push(R("hall", "hall", "Lorong", -4, 3.5, -H, back, false, "#d6cab4"));
    if (mus) spots.push({ id: "mushola", area: "mushola", label: "Mushola", x: -8, z: -5.6, y: 1.8, staffOnly: false, desc: "Tempat salat & wudu" });
    spots.push({ id: "wastafel", area: "wastafel", label: "Wastafel", x: 0, z: -7.2, y: 1.5, staffOnly: false, desc: "Cuci tangan" });
    walls.push(...wallWithGaps(-W, back, -4, back, [[-6.4, -5.2]]));
    walls.push({ x0: -4, z0: -H, x1: -4, z1: back, h: 2.6 });
    doors.push({ x: -5.8, z: back, axis: "x", w: 1.2 });
  }
  // lift & toilet (pintu toilet menghadap ruang makan)
  walls.push({ x0: 3.5, z0: -H, x1: 3.5, z1: -5.5, h: 2.6 }, { x0: 6, z0: -H, x1: 6, z1: back, h: 2.6 }, { x0: 9, z0: -H, x1: 9, z1: back, h: 2.6 });
  walls.push(...wallWithGaps(3.5, -5.5, 6, -5.5, [[4.0, 5.5]], 2.6));
  walls.push(...wallWithGaps(6, back, W, back, [[6.3, 7.2], [10.8, 11.7]]));
  doors.push({ x: 6.75, z: back, axis: "x", w: 0.9 }, { x: 11.25, z: back, axis: "x", w: 0.9 });
  // dinding luar
  walls.push({ x0: -W, z0: -H, x1: W, z1: -H, h: 3 }, { x0: -W, z0: -H, x1: -W, z1: H, h: 3 }, { x0: W, z0: -H, x1: W, z1: H, h: 3 });
  if (ground) walls.push(...wallWithGaps(-W, H, W, H, [[-1.1, 1.1]], 1).map((w) => ({ ...w, glass: true })));
  else walls.push({ x0: -W, z0: H, x1: W, z1: H, h: 1, glass: true });

  const dining = ground ? { x0: -6.5, x1: 11, z0: -1.4, z1: 6.8 } : { x0: -11, x1: 11, z0: -1.4, z1: 6.8 };
  rooms.push(R("dining", "dining", floor.label || "Ruang makan", -W, W, back, H, false, "#e4d6bf"));
  return { level: floor.level, rooms, walls, doors, spots, tables: placeTables(tables, dining), dining };
}

/** Susun meja di area makan; makin banyak meja, makin rapat (tetap ≥ 1,7 m antar pusat). */
export function placeTables(tables: Table[], d: { x0: number; x1: number; z0: number; z1: number }): PlacedTable[] {
  const n = tables.length;
  if (!n) return [];
  const w = d.x1 - d.x0, h = d.z1 - d.z0;
  let best = { cols: 1, rows: n, gap: 0 };
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const gap = Math.min(w / cols, h / rows);
    if (gap > best.gap) best = { cols, rows, gap };
  }
  const gx = w / best.cols, gz = h / best.rows;
  const r = Math.min(0.62, Math.min(gx, gz) * 0.28);
  return tables.map((t, i) => {
    const c = i % best.cols, row = Math.floor(i / best.cols);
    return { table: t, x: d.x0 + gx * (c + 0.5), z: d.z0 + gz * (row + 0.5), r, seats: t.seats };
  });
}

/** Benda/area yang dipakai tiap peran → dipakai untuk membingkai kamera supaya semua terlihat dalam satu sudut pandang. */
export const ROLE_FOCUS: Record<string, (Spot["area"])[]> = {
  owner: ["dapur", "persediaan", "ringkasan", "kasir", "menu", "meja", "pesanan", "exit"],
  deputy: ["dapur", "persediaan", "ringkasan", "kasir", "menu", "meja", "pesanan", "exit"],
  cashier: ["kasir", "meja", "pesanan", "menu", "exit"],
  chef: ["dapur", "pesanan", "persediaan", "menu"],
  waiter: ["meja", "pesanan", "menu", "kasir"],
  guest: ["meja", "toilet", "wastafel", "mushola", "lift", "menu"],
};

export interface Box2 { x0: number; x1: number; z0: number; z1: number }
export function focusBox(plan: FloorPlan, role: string): Box2 {
  // lantai atas tidak punya dapur/kantor: bingkai semua meja dan fasilitas di lantai itu
  const want = new Set(plan.level === 1 ? ROLE_FOCUS[role] || ROLE_FOCUS.owner : [...ROLE_FOCUS.guest]);
  const pts: [number, number][] = plan.spots.filter((s) => want.has(s.area)).map((s) => [s.x, s.z]);
  if (plan.level > 1) pts.push([-11, -7], [11, 7]);
  if (want.has("meja")) plan.tables.forEach((t) => pts.push([t.x, t.z]));
  if (!pts.length) return { x0: -W, x1: W, z0: -H, z1: H };
  const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
  const pad = 1.4;
  return { x0: Math.min(...xs) - pad, x1: Math.max(...xs) + pad, z0: Math.min(...zs) - pad, z1: Math.max(...zs) + pad };
}

/** Kotak tabrakan untuk mode jalan (dinding + perabot besar). */
export function colliders(plan: FloorPlan): Box2[] {
  const t = 0.12;
  const out: Box2[] = plan.walls.map((w) => ({ x0: Math.min(w.x0, w.x1) - t, x1: Math.max(w.x0, w.x1) + t, z0: Math.min(w.z0, w.z1) - t, z1: Math.max(w.z0, w.z1) + t }));
  plan.tables.forEach((p) => out.push({ x0: p.x - p.r, x1: p.x + p.r, z0: p.z - p.r, z1: p.z + p.r }));
  if (plan.level === 1) {
    out.push({ x0: -11, x1: -7, z0: 5.0, z1: 6.2 }); // meja kasir
    out.push({ x0: -11.8, x1: -5, z0: -8, z1: -7 }); // kompor & meja dapur
  }
  return out;
}
