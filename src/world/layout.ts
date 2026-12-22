/* Denah rumah makan dalam meter. Satu sumber data untuk 3D, denah 2D, tabrakan mode jalan, dan kamera fitur.
   Sumbu: x kiri→kanan, z belakang(-)→depan(+). Pintu masuk menghadap jalan di z = +H.
   Ruang belakang (dapur, gudang, kantor, lift, toilet) tetap; ruang makan memanjang ke depan bila mejanya banyak. */
import type { Floor, Table } from "../domain/types";
import { can, type Area } from "../domain/roles";
import type { TableState } from "../domain/logic";

export const TABLE_TONE: Record<TableState, string> = { free: "#d9c9ab", reserved: "#d9c2e8", occupied: "#9cc3ad", requested: "#ecc777", paid: "#a9bfe0", dirty: "#b3a998" };
export const TABLE_DOT: Record<TableState, string> = { free: "#c9b48a", reserved: "#8b5cc8", occupied: "#d94a6a", requested: "#e0a22c", paid: "#4d6fd0", dirty: "#8a7f76" };

export const W = 12; // setengah lebar gedung
export const H = 11; // kedalaman ruang belakang (dinding belakang di z = -H)
export const FRONT_MIN = 8; // kedalaman minimal ruang makan ke depan
export const STOREY = 3.4; // tinggi satu lantai
export const BACK = -2.5; // batas ruang belakang

export type RoomKind = "dining" | "kitchen" | "storage" | "office" | "lift" | "wc-m" | "wc-f" | "lounge" | "hall";
export interface Room { id: string; kind: RoomKind; name: string; x0: number; x1: number; z0: number; z1: number; staffOnly: boolean }
/** kind: win = jendela kaca berkusen, hatch = jendela saji (konter), door = pintu (room = ruang yang dikunci pintu ini). */
export interface Wall { x0: number; z0: number; x1: number; z1: number; h: number; glass?: boolean; outer?: boolean; kind?: "win" | "hatch" | "door"; room?: string; swing?: 1 | -1 }
/** Pose kamera saat fitur dipilih: [posisi x,y,z, titik pandang x,y,z] (koordinat lantai). */
export type CamPose = [number, number, number, number, number, number];
export interface Spot { id: string; area: Area | "lift" | "exit" | "toilet" | "wastafel" | "kantor" | "akuarium"; label: string; x: number; z: number; y: number; staffOnly: boolean; desc: string; room: string; cam: CamPose; /** benda di dalam ruangan lain (labelnya disembunyikan saat tampilan menyeluruh) */ sub?: boolean }
export interface PlacedTable { table: Table; x: number; z: number; r: number; seats: number }

export interface FloorPlan {
  level: number;
  W: number;
  H: number; // kedalaman ke depan (z dari BACK sampai H adalah ruang makan)
  rooms: Room[];
  walls: Wall[];
  spots: Spot[];
  tables: PlacedTable[];
  dining: { x0: number; x1: number; z0: number; z1: number };
}

const R = (id: string, kind: RoomKind, name: string, x0: number, x1: number, z0: number, z1: number, staffOnly = false): Room => ({ id, kind, name, x0, x1, z0, z1, staffOnly });

type Seg = [number, number] | { a: number; b: number; kind: "win" | "hatch" | "door"; room?: string; swing?: 1 | -1 };
/** Dinding lurus dengan celah (tuple) atau bagian khusus: jendela, jendela saji, pintu. */
function wallRun(x0: number, z0: number, x1: number, z1: number, segs: Seg[], h = 2.9): Wall[] {
  const horiz = z0 === z1;
  const a = horiz ? x0 : z0, b = horiz ? x1 : z1;
  const norm = segs.map((g) => (Array.isArray(g) ? { a: g[0], b: g[1], kind: undefined as undefined } : g)).sort((p, q) => p.a - q.a);
  const piece = (p: number, q: number): Wall => (horiz ? { x0: p, z0, x1: q, z1, h } : { x0, z0: p, x1, z1: q, h });
  const out: Wall[] = [];
  let cur = a;
  for (const g of norm) {
    if (g.a > cur) out.push(piece(cur, g.a));
    if (g.kind) out.push({ ...piece(g.a, g.b), kind: g.kind, room: (g as any).room, swing: (g as any).swing });
    cur = g.b;
  }
  if (cur < b) out.push(piece(cur, b));
  return out;
}
const win = (a: number, b: number): Seg => ({ a, b, kind: "win" });
const door = (a: number, b: number, room: string, swing: 1 | -1 = 1): Seg => ({ a, b, kind: "door", room, swing });

const COL = 3.1; // jarak antar meja (x)
const ROW = 2.9; // jarak antar baris (z)
/** Kedalaman ruang makan menyesuaikan jumlah meja: 6 kolom per baris, minimal sampai z = 8. */
export function depthFor(n: number, ground: boolean) {
  const width = ground ? 17.2 : 22;
  const cols = Math.max(1, Math.floor(width / COL));
  const rows = Math.max(1, Math.ceil(n / cols));
  const need = BACK + 1.6 + rows * ROW + 1.9;
  return Math.max(FRONT_MIN, Math.ceil(need * 2) / 2);
}

/** Koordinat tetap ruang belakang (semua lantai). */
export const BK = -H;
export const X_LIFT: [number, number] = [4, 6.5];
export const X_WCM: [number, number] = [6.5, 9.25];
export const X_WCF: [number, number] = [9.25, W];

export function planFor(floor: Floor, tables: Table[]): FloorPlan {
  const ground = floor.level === 1;
  const HH = depthFor(tables.length, ground);
  const rooms: Room[] = [];
  const walls: Wall[] = [];
  const spots: Spot[] = [];
  const S = (s: Omit<Spot, "staffOnly"> & { staffOnly?: boolean }) => spots.push({ staffOnly: false, ...s });

  // ruang yang sama di semua lantai: lift, toilet pria & wanita (berpintu + sekat privasi)
  rooms.push(R("lift", "lift", "Lift", X_LIFT[0], X_LIFT[1], BK, -5.5));
  rooms.push(R("wcm", "wc-m", "Toilet pria", X_WCM[0], X_WCM[1], BK, BACK));
  rooms.push(R("wcf", "wc-f", "Toilet wanita", X_WCF[0], X_WCF[1], BK, BACK));
  S({ id: "lift", area: "lift", label: "Lift", x: 5.25, z: -5.3, y: 2.6, room: "lift", desc: "Pindah lantai", cam: [5.25, 2.2, -1.0, 5.25, 1.2, -5.8] });
  S({ id: "wcm", area: "toilet", label: "Toilet pria", x: 7.15, z: -2.3, y: 2.7, room: "wcm", desc: "Urinoir bersekat, bilik WC, dan wastafel", cam: [8.0, 2.6, -4.7, 7.5, 0.5, -10.0] });
  S({ id: "wcf", area: "toilet", label: "Toilet wanita", x: 11.4, z: -2.3, y: 2.7, room: "wcf", desc: "Dua bilik WC duduk dan meja rias", cam: [10.4, 2.6, -4.7, 10.8, 0.5, -10.0] });
  // toilet: pintu dari ruang makan, sekat di balik pintu agar bagian dalam tidak terlihat
  walls.push(...wallRun(X_WCM[0], BACK, W, BACK, [door(6.7, 7.6, "wcm"), door(11.0, 11.8, "wcf", -1)]));
  walls.push({ x0: X_WCM[0], z0: -4.1, x1: 8.4, z1: -4.1, h: 2.2 }, { x0: 10.0, z0: -4.1, x1: W, z1: -4.1, h: 2.2 });
  walls.push({ x0: X_WCM[1], z0: BK, x1: X_WCM[1], z1: BACK, h: 2.9 }, { x0: X_WCM[0], z0: BK, x1: X_WCM[0], z1: -5.5, h: 2.9 });
  // lift
  walls.push({ x0: X_LIFT[0], z0: BK, x1: X_LIFT[0], z1: -5.5, h: 2.9 });
  walls.push(...wallRun(X_LIFT[0], -5.5, X_LIFT[1], -5.5, [[4.4, 6.1]]));
  walls.push({ x0: X_WCM[0], z0: -5.5, x1: X_WCM[0], z1: BACK, h: 2.9 });

  if (ground) {
    rooms.push(R("kitchen", "kitchen", "Dapur", -W, -5, BK, BACK, true));
    rooms.push(R("store", "storage", "Persediaan", -5, -1, BK, -5.5, true));
    rooms.push(R("office", "office", "Keuangan", -1, X_LIFT[0], BK, -5.5, true));
    rooms.push(R("hall", "hall", "Lorong", -5, X_LIFT[1], -5.5, BACK));
    const office: [number, number, number] = [1.5, 2.55, -6.1];
    S({ id: "dapur", area: "dapur", label: "Dapur", x: -9.4, z: -9.6, y: 2.4, staffOnly: true, room: "kitchen", desc: "Kompor, antrean masak, dan video cara memasak", cam: [-7.2, 3.0, -3.6, -8.8, 0.8, -9.6] });
    S({ id: "pesanan", area: "pesanan", label: "Pesanan", x: -8, z: -2.2, y: 1.85, staffOnly: true, room: "dining", desc: "Konter saji: semua pesanan & makanan siap antar", cam: [-6.6, 2.4, 2.0, -8.0, 1.0, -2.6] });
    S({ id: "gudang", area: "persediaan", label: "Persediaan", x: -3.0, z: -9.6, y: 2.55, staffOnly: true, room: "store", desc: "Rak bahan, stok, batas aman, dan troli belanja", cam: [-3.0, 2.8, -6.0, -3.0, 0.8, -10.2] });
    S({ id: "belanja", sub: true, area: "persediaan", label: "Troli belanja", x: -2.0, z: -7.1, y: 1.3, staffOnly: true, room: "store", desc: "Belanja bahan ke supermarket", cam: [-4.0, 2.3, -6.0, -2.0, 0.5, -7.3] });
    S({ id: "kantor", area: "kantor", label: "Keuangan", x: 1.5, z: -8.4, y: 2.6, staffOnly: true, room: "office", desc: "Keuangan, ringkasan, tim, website, dan pengaturan", cam: [1.5, 2.85, -6.0, 1.5, 0.8, -9.8] });
    S({ id: "ringkasan", sub: true, area: "ringkasan", label: "Ringkasan", x: 1.5, z: -10.85, y: 2.45, staffOnly: true, room: "office", desc: "Layar ringkasan hari ini", cam: [...office, 1.5, 1.6, -10.9] });
    S({ sub: true, id: "website", area: "website", label: "Website", x: 0.35, z: -10.2, y: 1.55, staffOnly: true, room: "office", desc: "Komputer untuk menyusun website", cam: [...office, 0.4, 1.0, -10.3] });
    S({ sub: true, id: "keuangan", area: "keuangan", label: "Keuangan", x: 3.4, z: -10.5, y: 1.35, staffOnly: true, room: "office", desc: "Brankas & buku kas", cam: [...office, 3.4, 0.8, -10.5] });
    S({ sub: true, id: "tim", area: "tim", label: "Tim", x: 3.88, z: -8.4, y: 2.25, staffOnly: true, room: "office", desc: "Papan tim", cam: [1.0, 2.4, -7.2, 3.9, 1.6, -8.4] });
    S({ sub: true, id: "pengaturan", area: "pengaturan", label: "Pengaturan", x: -0.75, z: -8.0, y: 1.6, staffOnly: true, room: "office", desc: "Lemari arsip & pengaturan usaha", cam: [2.6, 2.3, -6.6, -0.75, 1.0, -8.0] });
    S({ id: "kasir", area: "kasir", label: "Kasir", x: -9, z: 5.6, y: 1.85, staffOnly: true, room: "dining", desc: "Mesin kasir & pembayaran", cam: [-6.2, 2.5, 2.9, -9.2, 1.0, 5.8] });
    S({ id: "menu", area: "menu", label: "Menu", x: -11.85, z: 2.6, y: 2.95, room: "dining", desc: "Papan menu & resep", cam: [-7.9, 2.05, 2.6, -11.9, 1.95, 2.6] });
    S({ id: "meja", area: "meja", label: "Meja & antar", x: 2, z: 0.9, y: 1.9, staffOnly: true, room: "dining", desc: "Status meja dan makanan siap antar", cam: [2.2, 6.4, HH + 1.5, 2.2, 0.4, (BACK + HH) / 2 - 0.5] });
    S({ id: "exit", area: "exit", label: "Pintu keluar", x: 0, z: HH - 0.3, y: 2.9, room: "dining", desc: "Ke jalan & supermarket", cam: [0, 2.2, HH - 4.2, 0, 1.4, HH + 2] });
    S({ id: "wastafel", area: "wastafel", label: "Wastafel", x: -1.0, z: -5.2, y: 2.05, room: "hall", desc: "Cuci tangan sebelum makan", cam: [-1.0, 2.0, -1.6, -1.0, 1.1, -5.4] });
    S({ id: "akuarium", area: "akuarium", label: "Akuarium", x: -11.6, z: -0.9, y: 2.3, room: "dining", desc: "Akuarium air laut dengan ikan hias", cam: [-8.4, 1.7, -0.9, -11.8, 1.2, -0.9] });
    // dapur: jendela saji ke ruang makan + pintu staf; jendela ke lorong
    walls.push(...wallRun(-W, BACK, -5, BACK, [{ a: -9.6, b: -6.4, kind: "hatch" }, door(-6.15, -5.25, "kitchen", -1)]));
    walls.push(...wallRun(-5, BK, -5, BACK, [win(-4.9, -3.2)]));
    walls.push(...wallRun(-W, BK, -W, BACK, [win(-10.4, -9.0)], 3.4).map((w) => ({ ...w, outer: true })));
    // gudang & kantor: pintu + jendela ke lorong
    walls.push(...wallRun(-5, -5.5, X_LIFT[0], -5.5, [door(-4.7, -3.8, "store"), win(-3.5, -2.0), win(0.0, 2.4), door(2.8, 3.7, "office", -1)]));
    walls.push({ x0: -1, z0: BK, x1: -1, z1: -5.5, h: 2.9 });
  } else {
    rooms.push(R("back", "lounge", "Ruang keluarga", -W, -5, BK, BACK));
    rooms.push(R("hall", "hall", "Lorong", -5, X_LIFT[1], BK, BACK));
    S({ id: "lounge", area: "wastafel", label: "Ruang keluarga", x: -8.5, z: -7.6, y: 1.9, room: "back", desc: "Sofa beludru & perapian untuk rombongan keluarga", cam: [-8.5, 3.6, -4.4, -8.5, 0.4, -9.4] });
    S({ id: "wastafel", area: "wastafel", label: "Wastafel", x: -3.0, z: -10.6, y: 2.05, room: "hall", desc: "Cuci tangan", cam: [-3.0, 2.0, -6.6, -3.0, 1.1, -10.8] });
    S({ id: "akuarium", area: "akuarium", label: "Akuarium", x: 1.0, z: -10.6, y: 2.3, room: "hall", desc: "Akuarium air laut dengan ikan hias", cam: [1.0, 1.7, -7.2, 1.0, 1.2, -10.8] });
    walls.push(...wallRun(-W, BACK, -5, BACK, [win(-11.4, -9.6), [-9.2, -7.6], win(-7.2, -5.4)]));
    walls.push({ x0: -5, z0: BK, x1: -5, z1: BACK, h: 2.9 });
  }
  // dinding luar: belakang & samping tinggi, depan kaca rendah agar ruang terlihat dari depan
  walls.push({ x0: -W, z0: BK, x1: W, z1: BK, h: 3.4, outer: true }, { x0: -W, z0: ground ? BACK : BK, x1: -W, z1: HH, h: 3.4, outer: true }, { x0: W, z0: BK, x1: W, z1: HH, h: 3.4, outer: true });
  if (ground) walls.push(...wallRun(-W, HH, W, HH, [[-1.1, 1.1]], 1.0).map((w) => ({ ...w, glass: true, outer: true })));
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
export function focusBox(plan: FloorPlan, _role: string): Box2 {
  // seluruh lantai selalu terbingkai (semua ruang terlihat), sedikit dipangkas di belakang agar meja tetap besar
  return { x0: -W + 0.4, x1: W - 0.4, z0: -H + 1.5, z1: plan.H - 0.4 };
}
export function focusBoxRole(plan: FloorPlan, role: string): Box2 {
  const want = new Set(plan.level === 1 ? ROLE_FOCUS[role] || ROLE_FOCUS.owner : [...ROLE_FOCUS.guest]);
  const pts: [number, number][] = plan.spots.filter((s) => want.has(s.area)).map((s) => [s.x, s.z]);
  if (plan.level > 1) pts.push([-11, -7], [11, plan.H - 1]);
  if (want.has("meja")) plan.tables.forEach((t) => pts.push([t.x, t.z]));
  if (!pts.length) return { x0: -W, x1: W, z0: -H, z1: plan.H };
  const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
  const pad = 1.2;
  return { x0: Math.min(...xs) - pad, x1: Math.max(...xs) + pad, z0: Math.min(...zs) - pad, z1: Math.max(...zs) + pad };
}

/** Ruang berpintu → area fitur yang membukanya. */
export const ROOM_AREA: Record<string, Area[]> = {
  kitchen: ["dapur"], store: ["persediaan"], office: ["ringkasan", "keuangan", "website", "tim", "pengaturan"],
};
/** Ruang yang pintunya tertutup untuk peran ini (tamu: semua ruang staf). */
export function lockedRooms(plan: FloorPlan, viewer: string, can: (a: Area) => boolean): Set<string> {
  const out = new Set<string>();
  for (const r of plan.rooms) {
    if (!r.staffOnly) continue;
    if (viewer === "guest" || !(ROOM_AREA[r.id] || []).some(can)) out.add(r.id);
  }
  return out;
}

/** Kotak tabrakan untuk mode jalan (dinding + perabot besar). Pintu yang terkunci ikut menghalangi. */
export function colliders(plan: FloorPlan, locked: Set<string> = new Set()): Box2[] {
  const t = 0.12;
  const out: Box2[] = plan.walls.filter((w) => w.kind !== "door" || locked.has(w.room || "")).map((w) => ({ x0: Math.min(w.x0, w.x1) - t, x1: Math.max(w.x0, w.x1) + t, z0: Math.min(w.z0, w.z1) - t, z1: Math.max(w.z0, w.z1) + t }));
  out.push({ x0: 11.25, x1: 12, z0: -1.7, z1: plan.H - 0.5 }); // sofa panjang dinding kanan
  plan.tables.forEach((p) => out.push({ x0: p.x - 1.05, x1: p.x + 1.05, z0: p.z - 1.05, z1: p.z + 1.05 }));
  out.push({ x0: 7.75, x1: 10.95, z0: -2.5, z1: -1.95 }); // rak anggur
  out.push({ x0: 6.5, x1: 7.0, z0: -9.0, z1: -6.3 }, { x0: 7.6, x1: 9.25, z0: -11, z1: -9.3 }, { x0: 9.25, x1: 12, z0: -11, z1: -9.3 }); // urinoir & bilik
  if (plan.level === 1) {
    out.push({ x0: -11, x1: -7, z0: 5.1, z1: 6.1 }); // meja kasir
    out.push({ x0: -11.9, x1: -5.1, z0: -11, z1: -10.1 }); // kompor & meja dapur
    out.push({ x0: -9.8, x1: -7.0, z0: -8.1, z1: -7.1 }); // meja racik tengah
    out.push({ x0: -9.75, x1: -6.25, z0: -2.85, z1: -2.15 }); // konter saji
    out.push({ x0: -12, x1: -11.2, z0: -2.1, z1: 0.3 }); // akuarium
    out.push({ x0: -11.0, x1: -7.0, z0: 7.0, z1: 8.0 }); // rak belakang kasir
    out.push({ x0: -0.3, x1: 1.4, z0: -10.7, z1: -9.6 }); // meja kantor
  } else {
    out.push({ x0: -10.2, x1: -6.8, z0: -11, z1: -10.2 }, { x0: -9.6, x1: -7.4, z0: -9.4, z1: -8.2 }, { x0: 0, x1: 2, z0: -11, z1: -10.2 });
  }
  return out;
}

/** Boleh berinteraksi dengan benda ini? Tamu: hanya area umum. Staf: sesuai hak akses perannya. */
export function spotAllowed(s: Spot, viewer: string) {
  if (viewer === "guest") return !s.staffOnly;
  if (s.area === "kantor") return ROOM_AREA.office.some((a) => can(viewer as any, a));
  if (["lift", "exit", "toilet", "wastafel", "akuarium"].includes(s.area)) return true;
  return can(viewer as any, s.area as Area);
}
export const lockedFor = (plan: FloorPlan, viewer: string) => lockedRooms(plan, viewer, (a) => viewer !== "guest" && can(viewer as any, a));
