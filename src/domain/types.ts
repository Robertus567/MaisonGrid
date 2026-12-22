/* ===== Model data MaisonGrid =====
   Satu "workspace" = satu rumah makan. Semua perubahan lewat aksi (lihat reducer.ts)
   sehingga logika yang sama berjalan di browser dan di server. */

export type Role = "owner" | "deputy" | "cashier" | "chef" | "waiter";
export type Viewer = { kind: "staff"; staffId: string; role: Role } | { kind: "guest"; billId: string };

export interface Staff {
  id: string;
  name: string;
  role: Role;
  active: boolean;
  since: number;
  /** email untuk masuk (unik di satu rumah makan) */
  email?: string;
  phone?: string;
  /** dihapus dari tim: tidak tampil & tidak bisa masuk, tapi namanya tetap terbaca di riwayat */
  removed?: boolean;
}

export interface Floor {
  id: string;
  level: number; // 1 = lantai dasar
  name: string; // "Lantai 1"
  label?: string; // "Ruang keluarga"
}

export interface Table {
  id: string;
  floorId: string;
  code: string; // "A1"
  seats: number;
  needsCleaning?: boolean;
}

/** Satuan bahan: bawaan ada di DEFAULT_UNITS, sisanya ditambah pemilik (Settings.units). */
export type Unit = string;
export const DEFAULT_UNITS = ["g", "kg", "ml", "liter", "butir", "pcs", "ekor", "lembar", "ikat", "bungkus", "batang", "siung", "sdm", "sdt"] as const;

/** Kategori bawaan punya rak sendiri di supermarket 3D; kategori tambahan pemilik masuk rak "Lainnya". */
export type IngredientCategory = string;
export const DEFAULT_ING_CATS = ["Protein", "Sayur & buah", "Bumbu & rempah", "Bahan pokok", "Minuman", "Kemasan"] as const;

export interface Ingredient {
  id: string;
  name: string;
  unit: Unit;
  category: IngredientCategory;
  stock: number;
  safeMin: number; // batas aman: di bawah ini = peringatan
  costPerUnit: number; // rupiah per satuan (dari pembelian terakhir)
  pack: { size: number; label: string; price: number }; // kemasan di supermarket
}

export type MenuCategory = "Makanan utama" | "Lauk" | "Sayur" | "Camilan" | "Minuman" | "Penutup";

export type ArtKey =
  | "rice-plate" | "fried-rice" | "noodle" | "soup" | "satay" | "fried-chicken" | "fish"
  | "veggie" | "fritter" | "grill" | "omelette" | "tea" | "coffee" | "juice" | "dessert" | "rice-bowl";

export interface RecipeLine { ingredientId: string; qty: number }

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  price: number;
  desc: string;
  art: ArtKey;
  photo?: string; // data URL opsional
  recipe: RecipeLine[];
  /** langkah memasak, berurutan */
  steps?: string[];
  /** video tutorial opsional: tautan (YouTube/MP4), "/video/..." contoh, atau "local:<id>" (tersimpan di perangkat) */
  video?: string;
  active: boolean; // dijual atau disembunyikan
  prepMin: number; // target waktu masak
  spicy: 0 | 1 | 2 | 3;
  featured?: boolean;
}

export type ItemStatus = "queued" | "cooking" | "ready" | "served" | "void";
export type OrderStatus = "pending" | "confirmed" | "rejected";
export type ServiceType = "dinein" | "takeaway";

export interface OrderItem {
  id: string;
  menuId: string;
  name: string;
  price: number; // harga saat dipesan (tidak ikut berubah bila menu diubah)
  qty: number;
  note: string;
  status: ItemStatus;
  chefId?: string;
  waiterId?: string;
  at: { queued: number; cooking?: number; ready?: number; served?: number; void?: number };
  voidReason?: string;
  wasted?: boolean; // dibatalkan setelah dimasak: bahan sudah terpakai
  lateFlag?: boolean; // sudah diberi peringatan "masak terlambat"
  waitFlag?: boolean; // sudah diberi peringatan "siap tapi belum diantar"
}

export interface Order {
  id: string;
  no: string; // "P-014"
  billId: string;
  source: "guest" | "staff";
  createdBy: string; // staffId atau "guest"
  status: OrderStatus;
  createdAt: number;
  confirmedAt?: number;
  confirmedBy?: string;
  rejectReason?: string;
  note: string;
  items: OrderItem[];
  /** dibayar tamu langsung saat memesan (QRIS / kartu debit) */
  prepaid?: { method: PayMethod; amount: number; at: number };
}

export type PayMethod = "cash" | "qris" | "debit" | "transfer";

export interface Payment {
  method: PayMethod;
  subtotal: number;
  discount: number;
  service: number;
  tax: number;
  total: number;
  received: number;
  change: number;
  paidAt: number;
  cashierId: string;
  /** modal bahan (HPP) dari menu di tagihan ini, dihitung dari resep saat dibayar */
  cost?: number;
}

export type BillStatus = "open" | "requested" | "paid" | "void";

export interface Bill {
  id: string;
  no: string; // "T-0031"
  type: ServiceType;
  tableId: string | null;
  guestName: string;
  guests: number;
  status: BillStatus;
  openedAt: number;
  openedBy: string; // staffId atau "guest"
  requestedAt?: number;
  payment?: Payment;
  /** tamu sudah meninggalkan meja (ditandai kasir/pelayan setelah bayar) */
  leftAt?: number;
  leftBy?: string;
  voidReason?: string;
  /** akun pelanggan pemilik kunjungan ini (bila dibuka dari website/HP tamu) */
  customerId?: string;
  /** kunjungan ini berasal dari booking */
  bookingId?: string;
  /** pembayaran di muka dari tamu (per pesanan atau uang booking) */
  prepayments?: { method: PayMethod; amount: number; at: number; ref: string }[];
}

/* ===== Booking meja oleh pelanggan ===== */
export type BookingStatus = "booked" | "seated" | "cancelled" | "noshow";
export interface Booking {
  id: string;
  no: string; // "R-007"
  customerId: string;
  name: string;
  phone: string;
  email: string;
  tableId: string;
  party: number;
  /** jam kedatangan (ms) */
  at: number;
  note: string;
  status: BookingStatus;
  createdAt: number;
  /** pesanan yang dipilih saat booking, dimasak saat tamu datang */
  lines: { menuId: string; qty: number; note: string }[];
  /** cara bayar pesanan di muka; "cash" = bayar di kasir */
  pay: "qris" | "debit" | "cash";
  paid?: { method: PayMethod; amount: number; at: number };
  billId?: string;
  cancelReason?: string;
  refunded?: number;
  /** pengingat yang sudah dikirim: "soon" = 1 jam sebelum, "late" = tamu terlambat */
  reminded?: ("soon" | "late")[];
}

/** Profil pelanggan yang boleh dilihat perangkat (tanpa kata sandi). */
export interface CustomerProfile { id: string; name: string; email: string; phone: string; since: number }

export type MoveType = "purchase" | "usage" | "waste" | "adjust";

export interface StockMove {
  id: string;
  ingredientId: string;
  type: MoveType;
  delta: number;
  balance: number;
  note: string;
  ref?: string;
  at: number;
  by: string;
}

export interface PurchaseLine { ingredientId: string; packs: number; packSize: number; packPrice: number }

export interface Purchase {
  id: string;
  no: string; // "B-0007"
  supplier: string;
  lines: PurchaseLine[];
  total: number;
  method: PayMethod;
  at: number;
  by: string;
  via: "supermarket" | "manual";
}

export type FinanceCategory = "Penjualan" | "Belanja bahan" | "Gaji" | "Listrik & air" | "Sewa" | "Gas" | "Perawatan" | "Lainnya";

export interface FinanceEntry {
  id: string;
  type: "in" | "out";
  category: FinanceCategory;
  amount: number;
  method: PayMethod;
  note: string;
  ref?: string;
  at: number;
  by: string;
  auto: boolean; // dicatat otomatis oleh sistem
  /** khusus rekap penjualan tanpa rincian tagihan: modal bahan dari penjualan itu */
  cost?: number;
}

export type NoticeKind =
  | "order-new" | "order-confirmed" | "order-rejected" | "kitchen-new" | "item-cooking" | "item-ready"
  | "item-served" | "item-void" | "item-late" | "bill-requested" | "bill-paid" | "table-dirty"
  | "menu-soldout" | "menu-back" | "stock-low" | "stock-empty" | "stock-in" | "purchase" | "expense"
  | "income" | "staff" | "site" | "floor" | "table-left" | "booking";

export type Audience = Role | "guest";

export interface Notice {
  id: string;
  kind: NoticeKind;
  tone: "info" | "good" | "warn" | "bad";
  title: string;
  body: string;
  to: Audience[];
  billId?: string; // untuk pelanggan: hanya pemilik tagihan ini yang melihat
  customerId?: string; // untuk pelanggan: pemilik akun ini (booking)
  link?: string;
  at: number;
  readBy: string[];
}

/* ===== Website restoran ===== */
export type LinkTarget =
  | { kind: "page"; pageId: string }
  | { kind: "section"; pageId: string; blockId: string }
  | { kind: "order" }
  | { kind: "whatsapp"; text?: string }
  | { kind: "phone" }
  | { kind: "maps" }
  | { kind: "url"; url: string }
  | { kind: "none" };

export interface Cta { label: string; to: LinkTarget }

export type BlockType =
  | "hero" | "announce" | "about" | "signature" | "menu" | "hours" | "location" | "facilities"
  | "gallery" | "reviews" | "cta" | "faq" | "text" | "virtual";

export interface Block {
  id: string;
  type: BlockType;
  props: Record<string, any>;
  hidden?: boolean;
}

export interface SitePage { id: string; title: string; slug: string; blocks: Block[]; inNav: boolean }

export type SiteTheme = "maison" | "anggrek" | "kenanga" | "arang" | "pesisir" | "kunyit";

export type ContactPlatform = "lokasi" | "whatsapp" | "telepon" | "instagram" | "facebook" | "tiktok" | "youtube" | "x";
export interface ContactItem { platform: ContactPlatform; text: string; to: LinkTarget }

export type SiteFont = "klasik" | "modern" | "anggun" | "hangat" | "bersih";

export interface Site {
  theme: SiteTheme;
  /** pasangan huruf judul & isi */
  font?: SiteFont;
  /** ukuran & ketebalan judul */
  headScale?: "s" | "m" | "l";
  headWeight?: "light" | "regular" | "bold";
  /** logo gambar (data URL kecil); kosong = huruf pertama nama */
  logo?: string;
  published: boolean;
  publishedAt?: number;
  pages: SitePage[];
  navCta: Cta;
}

export interface Settings {
  name: string;
  slug: string;
  tagline: string;
  address: string;
  city: string;
  phone: string;
  whatsapp: string;
  hours: { day: string; open: string; close: string; closed?: boolean }[];
  taxPct: number; // PB1 / pajak restoran
  servicePct: number;
  guestOrderNeedsConfirm: boolean;
  lateAfterMin: number; // ambang "terlambat" di dapur (tambahan dari target menu)
  logoText: string;
  /** satuan & kategori bahan tambahan buatan pemilik */
  units?: string[];
  ingCategories?: string[];
}

export interface Counters { order: number; bill: number; purchase: number; booking?: number }

export interface WorkspaceState {
  v: number; // versi state (naik setiap aksi)
  id: string;
  createdAt: number;
  settings: Settings;
  staff: Staff[];
  floors: Floor[];
  tables: Table[];
  ingredients: Ingredient[];
  menu: MenuItem[];
  bills: Bill[];
  orders: Order[];
  moves: StockMove[];
  purchases: Purchase[];
  finance: FinanceEntry[];
  notices: Notice[];
  /** booking meja dari pelanggan (data lama mungkin belum punya) */
  bookings?: Booking[];
  site: Site;
  /** draf website yang sedang disunting; tamu tetap melihat `site` sampai pemilik menekan Terbitkan */
  siteDraft?: Site;
  /** versi data contoh (hanya rumah makan demo) */
  seedRev?: number;
  counters: Counters;
  /** true bila ini rumah makan contoh untuk mode coba */
  demo?: boolean;
}
