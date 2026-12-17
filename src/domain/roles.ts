import type { Role } from "./types.js";

export const ROLE_LABEL: Record<Role, string> = {
  owner: "Pemilik",
  deputy: "Wakil pemilik",
  cashier: "Kasir",
  chef: "Koki",
  waiter: "Pelayan",
};

/** Kalimat singkat tentang tanggung jawab tiap peran — tampil saat memilih peran. */
export const ROLE_DUTY: Record<Role, string> = {
  owner: "Melihat semua bagian: penjualan, stok, keuangan, tim, dan website.",
  deputy: "Menjalankan operasional harian saat pemilik tidak di tempat.",
  cashier: "Menerima pembayaran, membuat pesanan bungkus, dan menutup tagihan.",
  chef: "Memasak pesanan sesuai antrean dan menjaga stok bahan dapur.",
  waiter: "Menyambut tamu, mencatat pesanan meja, dan mengantar makanan.",
};

export type Area =
  | "ruang" | "ringkasan" | "pesanan" | "dapur" | "meja" | "kasir" | "menu" | "persediaan"
  | "keuangan" | "tim" | "website" | "pengaturan" | "notifikasi";

/** Hak akses tiap peran: halaman apa yang terlihat, dan apakah boleh mengubah.
    - Koki: dapur, stok bahan (catat terbuang/hitung ulang), lihat pesanan & resep. Tidak melihat uang.
    - Kasir: kasir, pesanan, meja (tandai tamu pulang), lihat menu. Tidak melihat stok & keuangan.
    - Pelayan: meja & antar, pesanan, lihat dapur & menu. Tidak melihat uang & stok.
    - Wakil: semua operasional & usaha; tim dan pengaturan hanya lihat. */
export const ACCESS: Record<Role, Partial<Record<Area, "edit" | "view">>> = {
  owner: {
    ruang: "edit", ringkasan: "edit", pesanan: "edit", dapur: "edit", meja: "edit", kasir: "edit", menu: "edit",
    persediaan: "edit", keuangan: "edit", tim: "edit", website: "edit", pengaturan: "edit", notifikasi: "edit",
  },
  deputy: {
    ruang: "edit", ringkasan: "edit", pesanan: "edit", dapur: "edit", meja: "edit", kasir: "edit", menu: "edit",
    persediaan: "edit", keuangan: "edit", tim: "view", website: "edit", pengaturan: "view", notifikasi: "edit",
  },
  cashier: { ruang: "edit", kasir: "edit", pesanan: "edit", meja: "edit", menu: "view", notifikasi: "edit" },
  chef: { ruang: "edit", dapur: "edit", pesanan: "view", persediaan: "edit", menu: "view", notifikasi: "edit" },
  waiter: { ruang: "edit", meja: "edit", pesanan: "edit", dapur: "view", menu: "view", notifikasi: "edit" },
};

/** Siapa yang boleh berbelanja bahan (memakai uang usaha) */
export const canShop = (role: Role) => role === "owner" || role === "deputy";

export const can = (role: Role, area: Area) => !!ACCESS[role][area];
export const canEdit = (role: Role, area: Area) => ACCESS[role][area] === "edit";

/** Halaman pertama yang paling berguna untuk tiap peran (bukan menu yang sama untuk semua). */
export const HOME_OF: Record<Role, string> = {
  owner: "/app",
  deputy: "/app",
  cashier: "/app",
  chef: "/app",
  waiter: "/app",
};
