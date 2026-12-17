import { Box, LayoutDashboard, ClipboardList, ChefHat, Armchair, Wallet, UtensilsCrossed, Package, ShoppingBasket, Landmark, Users, Globe, Settings, Bell, type LucideIcon } from "lucide-react";
import type { Area } from "../domain/roles";
import type { Role } from "../domain/types";

export interface NavItem { area: Area; to: string; label: string; short?: string; icon: LucideIcon; group: "ruang" | "ops" | "usaha" | "lain"; hint: string }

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
