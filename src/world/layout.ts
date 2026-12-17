/* Denah rumah makan dalam meter. Satu sumber data untuk 3D, denah 2D, tabrakan mode jalan, dan kamera fitur.
   Sumbu: x kiri→kanan, z belakang(-)→depan(+). Pintu masuk menghadap jalan di z = +H.
   Ruang belakang (dapur, gudang, kantor, lift, toilet) tetap; ruang makan memanjang ke depan bila mejanya banyak. */
import type { Floor, Table } from "../domain/types";
import type { Area } from "../domain/roles";
import type { TableState } from "../domain/logic";

export const TABLE_TONE: Record<TableState, string> = { free: "#d9c9ab", occupied: "#9cc3ad", requested: "#ecc777", dirty: "#b3a998" };
export const TABLE_DOT: Record<TableState, string> = { free: "#c9b48a", occupied: "#d94a6a", requested: "#e0a22c", dirty: "#8a7f76" };

export const W = 12; // setengah lebar gedung
export const H = 8; // setengah kedalaman bawaan
export const STOREY = 3.4; // tinggi satu lantai
export const BACK = -2.5; // batas ruang belakang

export type RoomKind = "dining" | "kitchen" | "storage" | "office" | "lift" | "wc-m" | "wc-f" | "lounge" | "hall";
export interface Room { id: string; kind: RoomKind; name: string; x0: number; x1: number; z0: number; z1: number; staffOnly: boolean }
export interface Wall { x0: number; z0: number; x1: number; z1: number; h: number; glass?: boolean; outer?: boolean }
/** Pose kamera saat fitur dipilih: [posisi x,y,z, titik pandang x,y,z] (koordinat lantai). */
export type CamPose = [number, number, number, number, number, number];
export interface Spot { id: string; area: Area | "lift" | "exit" | "toilet" | "wastafel" | "kantor"; label: string; x: number; z: number; y: number; staffOnly: boolean; desc: string; room: string; cam: CamPose; /** benda di dalam ruangan lain (labelnya disembunyikan saat tampilan menyeluruh) */ sub?: boolean }
export interface PlacedTable { table: Table; x: number; z: number; r: number; seats: number }

export interface FloorPlan {
  level: number;
  W: number;
  H: number; // setengah kedalaman (z dari BACK sampai H adalah ruang makan)
  rooms: Room[];
  walls: Wall[];
  spots: Spot[];
  tables: PlacedTable[];
  dining: { x0: number; x1: number; z0: number; z1: number };
}

const R = (id: string, kind: RoomKind, name: string, x0: number, x1: number, z0: number, z1: number, staffOnly = false): Room => ({ id, kind, name, x0, x1, z0, z1, staffOnly });

function wallWithGaps(x0: number, z0: number, x1: number, z1: number, gaps: [number, number][], h = 2.9): Wall[] {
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

const COL = 3.1; // jarak antar meja (x)
const ROW = 2.9; // jarak antar baris (z)
/** Kedalaman ruang makan menyesuaikan jumlah meja: 6 kolom per baris, minimal sampai z = 8. */
export function depthFor(n: number, ground: boolean) {
  const width = ground ? 17.2 : 22;
  const cols = Math.max(1, Math.floor(width / COL));
  const rows = Math.max(1, Math.ceil(n / cols));
  const need = BACK + 1.6 + rows * ROW + 1.9;
  return Math.max(H, Math.ceil(need * 2) / 2);
}

export function planFor(floor: Floor, tables: Table[]): FloorPlan {
  const ground = floor.level === 1;
  const HH = depthFor(tables.length, ground);
  const rooms: Room[] = [];
  const walls: Wall[] = [];
  const spots: Spot[] = [];
  const S = (s: Omit<Spot, "staffOnly"> & { staffOnly?: boolean }) => spots.push({ staffOnly: false, ...s });

  // ruang yang sama di semua lantai: lift, toilet pria & wanita, wastafel umum
  rooms.push(R("lift", "lift", "Lift", 3.5, 6, -H, -5.5));
  rooms.push(R("wcm", "wc-m", "Toilet pria", 6, 9, -H, BACK));
  rooms.push(R("wcf", "wc-f", "Toilet wanita", 9, W, -H, BACK));
  S({ id: "lift", area: "lift", label: "Lift", x: 4.75, z: -5.3, y: 2.5, room: "lift", desc: "Pindah lantai", cam: [4.75, 2.2, -1.2, 4.75, 1.2, -5.8] });
  S({ id: "wcm", area: "toilet", label: "Toilet pria", x: 7.5, z: -3.0, y: 2.6, room: "wcm", desc: "Urinoir, bilik WC, dan wastafel", cam: [7.5, 2.55, -2.8, 7.3, 0.7, -7.4] });
  S({ id: "wcf", area: "toilet", label: "Toilet wanita", x: 10.5, z: -3.0, y: 2.6, room: "wcf", desc: "Bilik WC duduk dan meja rias", cam: [10.5, 2.55, -2.8, 10.6, 0.7, -7.4] });

  if (ground) {
    rooms.push(R("kitchen", "kitchen", "Dapur", -W, -4, -H, BACK, true));
    rooms.push(R("store", "storage", "Gudang bahan", -4, -0.5, -H, -4.5, true));
    rooms.push(R("office", "office", "Kantor pemilik", -0.5, 3.5, -H, -4.5, true));
    rooms.push(R("hall", "hall", "Lorong", -4, 3.5, -4.5, BACK));
    const office: [number, number, number] = [1.5, 2.5, -4.75];
    S({ id: "dapur", area: "dapur", label: "Dapur", x: -9.4, z: -7.3, y: 2.0, staffOnly: true, room: "kitchen", desc: "Kompor, antrean masak, dan video cara memasak", cam: [-7.0, 2.85, -2.3, -9.2, 0.9, -7.4] });
    S({ id: "pesanan", area: "pesanan", label: "Konter saji", x: -7, z: -2.5, y: 1.75, staffOnly: true, room: "dining", desc: "Semua pesanan & makanan siap antar", cam: [-5.6, 2.3, 1.9, -7.0, 1.0, -2.5] });
    S({ id: "gudang", area: "persediaan", label: "Gudang", x: -2.6, z: -7.4, y: 2.45, staffOnly: true, room: "store", desc: "Rak bahan, stok, dan batas aman", cam: [-1.4, 2.45, -4.8, -2.6, 1.0, -7.6] });
    S({ id: "belanja", area: "belanja", label: "Belanja", x: -1.2, z: -5.6, y: 1.25, staffOnly: true, room: "store", desc: "Troli belanja ke supermarket", cam: [-3.0, 2.2, -4.85, -1.2, 0.5, -5.8] });
    S({ id: "kantor", area: "kantor", label: "Kantor", x: 1.5, z: -6.2, y: 2.5, staffOnly: true, room: "office", desc: "Ringkasan, keuangan, tim, website, dan pengaturan", cam: [1.6, 3.0, -3.9, 1.4, 0.9, -7.0] });
    S({ id: "ringkasan", sub: true, area: "ringkasan", label: "Ringkasan", x: 1.5, z: -7.85, y: 2.45, staffOnly: true, room: "office", desc: "Layar ringkasan hari ini", cam: [...office, 1.5, 1.6, -7.9] });
    S({ sub: true, id: "website", area: "website", label: "Website", x: 0.35, z: -7.2, y: 1.55, staffOnly: true, room: "office", desc: "Komputer untuk menyusun website", cam: [...office, 0.4, 1.0, -7.3] });
    S({ sub: true, id: "keuangan", area: "keuangan", label: "Keuangan", x: 3.0, z: -7.4, y: 1.35, staffOnly: true, room: "office", desc: "Brankas & buku kas", cam: [...office, 3.0, 0.8, -7.4] });
    S({ sub: true, id: "tim", area: "tim", label: "Tim", x: 3.38, z: -6.0, y: 2.25, staffOnly: true, room: "office", desc: "Papan jadwal tim", cam: [1.2, 2.4, -5.0, 3.4, 1.6, -6.0] });
    S({ sub: true, id: "pengaturan", area: "pengaturan", label: "Pengaturan", x: -0.2, z: -5.3, y: 1.6, staffOnly: true, room: "office", desc: "Lemari arsip & pengaturan usaha", cam: [2.2, 2.3, -4.9, -0.2, 1.0, -5.4] });
    S({ id: "kasir", area: "kasir", label: "Kasir", x: -9, z: 5.6, y: 1.75, staffOnly: true, room: "dining", desc: "Mesin kasir & pembayaran", cam: [-6.2, 2.5, 2.9, -9.2, 1.0, 5.8] });
    S({ id: "menu", area: "menu", label: "Papan menu", x: -11.85, z: 2.0, y: 2.75, room: "dining", desc: "Menu & resep", cam: [-7.9, 2.05, 2.0, -11.9, 1.95, 2.0] });
    S({ id: "meja", area: "meja", label: "Meja & antar", x: 2, z: 0.9, y: 1.9, staffOnly: true, room: "dining", desc: "Status meja dan makanan siap antar", cam: [2.2, 6.4, HH + 1.5, 2.2, 0.4, (BACK + HH) / 2 - 0.5] });
    S({ id: "exit", area: "exit", label: "Pintu keluar", x: 0, z: HH - 0.3, y: 2.7, room: "dining", desc: "Ke jalan & supermarket", cam: [0, 2.2, HH - 4.2, 0, 1.4, HH + 2] });
    S({ id: "wastafel", area: "wastafel", label: "Wastafel", x: -0.15, z: -4.25, y: 1.95, room: "hall", desc: "Cuci tangan sebelum makan", cam: [-0.15, 2.0, -1.0, -0.15, 1.1, -4.4] });
    walls.push(...wallWithGaps(-W, BACK, -4, BACK, [[-8.6, -5.4], [-4.9, -4]]));
    walls.push(...wallWithGaps(-4, -H, -4, BACK, [[-3.9, -3.9]]));
    walls.push(...wallWithGaps(-4, -4.5, 3.5, -4.5, [[-3.2, -2.2], [2.0, 3.0]]));
    walls.push({ x0: -0.5, z0: -H, x1: -0.5, z1: -4.5, h: 2.9 });
  } else {
    rooms.push(R("back", "lounge", "Ruang keluarga", -W, -4, -H, BACK));
    rooms.push(R("hall", "hall", "Lorong", -4, 3.5, -H, BACK));
    S({ id: "lounge", area: "wastafel", label: "Ruang keluarga", x: -8, z: -5.4, y: 1.6, room: "back", desc: "Sofa beludru untuk rombongan keluarga", cam: [-8, 2.6, -2.9, -8, 0.6, -6.6] });
    S({ id: "wastafel", area: "wastafel", label: "Wastafel", x: -0.15, z: -7.4, y: 1.95, room: "hall", desc: "Cuci tangan", cam: [-0.15, 2.0, -3.5, -0.15, 1.1, -7.6] });
    walls.push(...wallWithGaps(-W, BACK, -4, BACK, [[-6.4, -5.2]]));
    walls.push({ x0: -4, z0: -H, x1: -4, z1: BACK, h: 2.9 });
  }
  walls.push({ x0: 3.5, z0: -H, x1: 3.5, z1: -5.5, h: 2.9 }, { x0: 6, z0: -H, x1: 6, z1: BACK, h: 2.9 }, { x0: 9, z0: -H, x1: 9, z1: BACK, h: 2.9 });
  walls.push(...wallWithGaps(3.5, -5.5, 6, -5.5, [[4.0, 5.5]], 2.9));
  walls.push(...wallWithGaps(6, BACK, W, BACK, [[6.3, 7.2], [10.8, 11.7]]));
  // dinding luar: belakang & samping tinggi, depan kaca rendah agar ruang terlihat dari depan
  walls.push({ x0: -W, z0: -H, x1: W, z1: -H, h: 3.4, outer: true }, { x0: -W, z0: -H, x1: -W, z1: HH, h: 3.4, outer: true }, { x0: W, z0: -H, x1: W, z1: HH, h: 3.4, outer: true });
  if (ground) walls.push(...wallWithGaps(-W, HH, W, HH, [[-1.1, 1.1]], 1.0).map((w) => ({ ...w, glass: true, outer: true })));
  else walls.push({ x0: -W, z0: HH, x1: W, z1: HH, h: 1.0, glass: true, outer: true });

  const dining = ground ? { x0: -6.4, x1: 10.8, z0: BACK + 1.2, z1: HH - 1.4 } : { x0: -11, x1: 11, z0: BACK + 1.2, z1: HH - 1.0 };
  rooms.push(R("dining", "dining", floor.label || "Ruang makan", -W, W, BACK, HH));
  return { level: floor.level, W, H: HH, rooms, walls, spots, tables: placeTables(tables, dining), dining };
}

/** Susun meja di area makan dalam baris & kolom yang rapi. */
export function placeTables(tables: Table[], d: { x0: number; x1: number; z0: number; z1: number }): PlacedTable[] {
  const n = tables.length;
  if (!n) return [];
  const w = d.x1 - d.x0, h = d.z1 - d.z0;
  const cols = Math.max(1, Math.min(n, Math.floor(w / COL)));
  const rows = Math.ceil(n / cols);
  const gx = w / cols, gz = Math.min(ROW + 0.4, h / rows);
  const z0 = d.z0 + (h - gz * rows) / 2;
  const r = 0.62;
  return tables.map((t, i) => {
    const row = Math.floor(i / cols);
    const inRow = row === rows - 1 ? n - row * cols : cols;
    const c = i % cols;
    const off = (cols - inRow) * gx / 2;
    return { table: t, x: d.x0 + off + gx * (c + 0.5), z: z0 + gz * (row + 0.5), r, seats: t.seats };
  });
}

/** Area yang dipakai tiap peran → kamera awal membingkai bagian ini. */
export const ROLE_FOCUS: Record<string, (Spot["area"])[]> = {
  owner: ["dapur", "persediaan", "ringkasan", "kasir", "menu", "meja", "pesanan", "exit"],
  deputy: ["dapur", "persediaan", "ringkasan", "kasir", "menu", "meja", "pesanan", "exit"],
  cashier: ["kasir", "meja", "pesanan", "menu", "exit"],
  chef: ["dapur", "pesanan", "persediaan", "menu"],
  waiter: ["meja", "pesanan", "menu", "kasir"],
  guest: ["meja", "toilet", "wastafel", "lift", "menu"],
};

export interface Box2 { x0: number; x1: number; z0: number; z1: number }
export function focusBox(plan: FloorPlan, role: string): Box2 {
  const want = new Set(plan.level === 1 ? ROLE_FOCUS[role] || ROLE_FOCUS.owner : [...ROLE_FOCUS.guest]);
  const pts: [number, number][] = plan.spots.filter((s) => want.has(s.area)).map((s) => [s.x, s.z]);
  if (plan.level > 1) pts.push([-11, -7], [11, plan.H - 1]);
  if (want.has("meja")) plan.tables.forEach((t) => pts.push([t.x, t.z]));
  if (!pts.length) return { x0: -W, x1: W, z0: -H, z1: plan.H };
  const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
  const pad = 1.2;
  return { x0: Math.min(...xs) - pad, x1: Math.max(...xs) + pad, z0: Math.min(...zs) - pad, z1: Math.max(...zs) + pad };
}

/** Kotak tabrakan untuk mode jalan (dinding + perabot besar). */
export function colliders(plan: FloorPlan): Box2[] {
  const t = 0.12;
  const out: Box2[] = plan.walls.map((w) => ({ x0: Math.min(w.x0, w.x1) - t, x1: Math.max(w.x0, w.x1) + t, z0: Math.min(w.z0, w.z1) - t, z1: Math.max(w.z0, w.z1) + t }));
  out.push({ x0: 11.25, x1: 12, z0: -1.7, z1: plan.H - 0.5 }); // sofa panjang dinding kanan
  plan.tables.forEach((p) => out.push({ x0: p.x - 1.05, x1: p.x + 1.05, z0: p.z - 1.05, z1: p.z + 1.05 }));
  if (plan.level === 1) {
    out.push({ x0: -11, x1: -7, z0: 5.1, z1: 6.1 }); // meja kasir
    out.push({ x0: -11.9, x1: -4.1, z0: -8, z1: -6.9 }); // kompor & meja dapur
    out.push({ x0: -9.6, x1: -6.8, z0: -5.5, z1: -4.7 }); // meja racik tengah
    out.push({ x0: -8.6, x1: -5.4, z0: -2.85, z1: -2.15 }); // konter saji
    out.push({ x0: -11.95, x1: -11.0, z0: -2.0, z1: 0.2 }); // bangku tunggu
    out.push({ x0: -11.0, x1: -7.0, z0: 7.0, z1: 8.0 }); // rak belakang kasir
    out.push({ x0: 7.3, x1: 10.7, z0: -2.5, z1: -1.95 }); // rak anggur
  } else {
    out.push({ x0: -10.2, x1: -5.8, z0: -8, z1: -6.8 }, { x0: -9.2, x1: -6.8, z0: -6.0, z1: -4.8 });
  }
  return out;
}
