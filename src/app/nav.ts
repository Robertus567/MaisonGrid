import { Box, LayoutDashboard, ClipboardList, ChefHat, Armchair, Wallet, UtensilsCrossed, Package, ShoppingBasket, Landmark, Users, Globe, Settings, Bell, type LucideIcon } from "lucide-react";
import type { Area } from "../domain/roles";
import type { Role } from "../domain/types";

export interface NavItem { area: Area; to: string; label: string; short?: string; icon: LucideIcon; group: "ruang" | "ops" | "usaha" | "lain"; hint: string }

/** Warna ubin ikon per bagian: [latar lembut, warna ikon, gradasi saat aktif]. Satu warna per bagian agar mudah dikenali. */
export const TONE: Record<Area, [string, string, string]> = {
  ruang: ["#f6e5e7", "#7a1f3a", "linear-gradient(135deg,#a6354f,#5e1429)"],
  ringkasan: ["#fbefd6", "#94692a", "linear-gradient(135deg,#d6a956,#8c6420)"],
  pesanan: ["#e8edfb", "#3b58a8", "linear-gradient(135deg,#5b78c9,#2f4a95)"],
  dapur: ["#fde6da", "#b5482a", "linear-gradient(135deg,#e0683f,#a33a1c)"],
  meja: ["#e2f3eb", "#24715a", "linear-gradient(135deg,#3f9a7d,#1f6450)"],
  kasir: ["#fbe3e9", "#a6354f", "linear-gradient(135deg,#c2486a,#7a1f3a)"],
  menu: ["#fdf0d8", "#a66a14", "linear-gradient(135deg,#e2a23c,#a66a14)"],
  persediaan: ["#e4f1ee", "#2b7a72", "linear-gradient(135deg,#46a89b,#226a62)"],
  belanja: ["#eaf5df", "#4a7f26", "linear-gradient(135deg,#78b04a,#3f7020)"],
  keuangan: ["#e6ecfa", "#2f4a95", "linear-gradient(135deg,#4d6fd0,#263f86)"],
  tim: ["#efe6f8", "#6a3d96", "linear-gradient(135deg,#9a62c4,#5f3388)"],
  website: ["#e4eefa", "#2a68a8", "linear-gradient(135deg,#4a92d6,#225a94)"],
  pengaturan: ["#eeeae6", "#5d5149", "linear-gradient(135deg,#8a7b70,#4f433c)"],
  notifikasi: ["#fde4e4", "#b8323a", "linear-gradient(135deg,#e0525a,#a12630)"],
} as Record<Area, [string, string, string]>;

/** Halaman awal tampilan 2D untuk tiap peran */
export const HOME_2D: Record<Role, string> = { owner: "/app/ringkasan", deputy: "/app/ringkasan", cashier: "/app/kasir", chef: "/app/dapur", waiter: "/app/meja" };

export const NAV: NavItem[] = [
  { area: "ruang", to: "/app", label: "Ruang rumah makan", short: "Ruang", icon: Box, group: "ruang", hint: "Denah 3D/2D: klik benda untuk membuka bagiannya." },
  { area: "ringkasan", to: "/app/ringkasan", label: "Ringkasan hari ini", short: "Ringkasan", icon: LayoutDashboard, group: "ruang", hint: "Penjualan, stok kritis, dan kondisi meja dalam satu layar." },
  { area: "pesanan", to: "/app/pesanan", label: "Pesanan", icon: ClipboardList, group: "ops", hint: "Semua pesanan dan statusnya, dari dicek sampai lunas." },
  { area: "dapur", to: "/app/dapur", label: "Dapur", icon: ChefHat, group: "ops", hint: "Antrean masak: mulai masak, tandai siap." },
  { area: "meja", to: "/app/meja", label: "Meja & antar", short: "Meja", icon: Armchair, group: "ops", hint: "Status meja, tamu baru, dan makanan yang siap diantar." },
  { area: "kasir", to: "/app/kasir", label: "Kasir", icon: Wallet, group: "ops", hint: "Terima pembayaran dan buat pesanan bungkus." },
  { area: "menu", to: "/app/menu", label: "Menu & resep", short: "Menu", icon: UtensilsCrossed, group: "usaha", hint: "Daftar menu, harga, dan takaran bahan per porsi." },
  { area: "persediaan", to: "/app/persediaan", label: "Persediaan bahan", short: "Stok", icon: Package, group: "usaha", hint: "Stok bahan, batas aman, dan riwayat keluar-masuk." },
  { area: "belanja", to: "/app/belanja", label: "Belanja bahan", short: "Belanja", icon: ShoppingBasket, group: "usaha", hint: "Daftar belanja ke supermarket; otomatis menambah stok." },
  { area: "keuangan", to: "/app/keuangan", label: "Keuangan", icon: Landmark, group: "usaha", hint: "Pemasukan, pengeluaran, dan laba kotor." },
  { area: "tim", to: "/app/tim", label: "Tim", icon: Users, group: "lain", hint: "Staf, peran, dan hak akses." },
  { area: "website", to: "/app/website", label: "Website restoran", short: "Website", icon: Globe, group: "lain", hint: "Susun website rumah makan tanpa coding." },
  { area: "pengaturan", to: "/app/pengaturan", label: "Pengaturan", icon: Settings, group: "lain", hint: "Profil usaha, lantai & meja, pajak, perangkat." },
  { area: "notifikasi", to: "/app/notifikasi", label: "Notifikasi", icon: Bell, group: "lain", hint: "Semua kabar penting untuk peranmu." },
];

export const GROUP_LABEL = { ruang: "", ops: "Operasional", usaha: "Usaha", lain: "Lainnya" } as const;

/** Tab bawah di HP: 4 jalan pintas paling sering dipakai per peran + "Lainnya" */
export const MOBILE_TABS: Record<Role, Area[]> = {
  owner: ["ruang", "ringkasan", "pesanan", "persediaan"],
  deputy: ["ruang", "pesanan", "kasir", "persediaan"],
  cashier: ["ruang", "kasir", "pesanan", "menu"],
  chef: ["ruang", "dapur", "persediaan", "menu"],
  waiter: ["ruang", "meja", "pesanan", "menu"],
};
