import type { Site } from "./types.js";

/** Website awal yang langsung layak terbit: teks sudah bermakna, tinggal disesuaikan pemilik. */
export function defaultSite(name: string): Site {
  return {
    theme: "maison",
    published: true,
    navCta: { label: "Pesan sekarang", to: { kind: "order" } },
    pages: [
      {
        id: "pg-home", title: "Beranda", slug: "", inNav: true,
        blocks: [
          { id: "b-ann", type: "announce", props: { text: "Buka setiap hari. Pesan dari meja lewat HP, tanpa menunggu pelayan.", cta: { label: "Lihat menu", to: { kind: "page", pageId: "pg-menu" } } } },
          { id: "b-hero", type: "hero", props: {
            eyebrow: "Masakan rumahan sejak 2011",
            title: `Makan siang yang rasanya seperti pulang ke rumah.`,
            text: `${name} memasak rendang, ayam kremes, dan sayur segar setiap pagi. Pesan dari meja, bayar di kasir, tanpa antre panjang.`,
            primary: { label: "Lihat menu", to: { kind: "page", pageId: "pg-menu" } },
            secondary: { label: "Pesan untuk dibawa pulang", to: { kind: "whatsapp", text: "Halo, saya mau pesan untuk dibawa pulang." } },
            art: "rice-plate",
          } },
          { id: "b-sig", type: "signature", props: { eyebrow: "Paling sering dipesan", title: "Hidangan andalan dapur kami", mode: "auto", ids: [], count: 3, cta: { label: "Semua menu", to: { kind: "page", pageId: "pg-menu" } } } },
          { id: "b-fac", type: "facilities", props: { title: "Nyaman untuk keluarga", items: [{ t: "Toilet pria & wanita", icon: "toilet" }, { t: "Lift ke lantai 2", icon: "lift" }, { t: "Parkir motor & mobil", icon: "parkir" }, { t: "Ruang ber-AC", icon: "ac" }, { t: "Akuarium & ruang keluarga", icon: "akuarium" }, { t: "Bayar QRIS & kartu", icon: "kartu" }] } },
          { id: "b-virt", type: "virtual", props: { eyebrow: "Intip dari rumah", title: "Jalan-jalan di rumah makan kami", text: "Meja kosong dan terisi tampil langsung dari kasir. Ketuk meja untuk melihat isinya, atau tekan Jalan-jalan untuk berkeliling." } },
          { id: "b-rev", type: "reviews", props: { title: "Kata mereka yang sudah mampir", items: [
            { name: "Andini, Tembalang", rating: 5, text: "Rendangnya empuk dan tidak terlalu manis. Pesan dari meja juga cepat, makanan datang belum 15 menit." },
            { name: "Pak Joko, pegawai kantor", rating: 5, text: "Langganan makan siang. Harga jelas di menu, struknya rapi, jadi gampang untuk reimburse." },
            { name: "Keluarga Siregar", rating: 4, text: "Anak-anak suka ayam kremesnya. Ada ruang keluarga di lantai atas dan toiletnya bersih, itu penting buat kami." },
          ] } },
          { id: "b-hours", type: "hours", props: { eyebrow: "Datang kapan saja", title: "Jam buka", mode: "auto", rows: [], note: "" } },
          { id: "b-cta", type: "cta", props: { title: "Datang rombongan lebih dari 10 orang?", text: "Kabari kami sehari sebelumnya supaya meja dan masakan disiapkan lebih dulu.", button: { label: "Hubungi via WhatsApp", to: { kind: "whatsapp", text: "Halo, saya mau pesan tempat untuk rombongan." } } } },
        ],
      },
      {
        id: "pg-menu", title: "Menu", slug: "menu", inNav: true,
        blocks: [
          { id: "b-mhead", type: "text", props: { eyebrow: "Menu", title: "Semua yang kami masak hari ini", text: "Setiap menu menulis apakah sudah termasuk nasi. Untuk yang belum, tambahkan Nasi Putih (Rp 6.000). Menu bertanda habis sedang menunggu bahan baru dari pasar." } },
          { id: "b-menu", type: "menu", props: { mode: "auto", ids: [], showSoldOut: true, showOrderBar: true } },
        ],
      },
      {
        id: "pg-about", title: "Tentang", slug: "tentang", inNav: true,
        blocks: [
          { id: "b-about", type: "about", props: { eyebrow: "Cerita kami", title: "Dari dapur rumah ke meja tamu", text: "Kami mulai dari etalase kecil di depan rumah dengan tiga lauk. Resep rendang datang dari nenek di Bukittinggi, sementara sambal dan sayurnya mengikuti selera Semarang. Sampai sekarang kami tetap memasak dalam porsi kecil berkali-kali sehari, supaya yang sampai di meja selalu hangat.", stat1: "2011", stat1Label: "Mulai berjualan", stat2: "18", stat2Label: "Menu tetap", stat3: "6 jam", stat3Label: "Waktu masak rendang" } },
          { id: "b-gal", type: "gallery", props: { title: "Suasana rumah makan" } },
        ],
      },
      {
        id: "pg-contact", title: "Kontak", slug: "kontak", inNav: true,
        blocks: [
          { id: "b-loc", type: "location", props: { eyebrow: "Mampir ke rumah", title: "Lokasi dan kontak", note: "Lima menit dari Simpang Lima, sebelah apotek. Parkir mobil tersedia di halaman depan.", items: [
            { platform: "lokasi", text: "", to: { kind: "maps" } },
            { platform: "whatsapp", text: "", to: { kind: "whatsapp", text: "Halo, saya mau tanya menu hari ini." } },
            { platform: "instagram", text: "@maisonceleste.smg", to: { kind: "url", url: "https://instagram.com/maisonceleste.smg" } },
            { platform: "tiktok", text: "@maisonceleste.kitchen", to: { kind: "url", url: "https://www.tiktok.com/@maisonceleste.kitchen" } },
          ] } },
          { id: "b-faq", type: "faq", props: { title: "Pertanyaan yang sering ditanyakan", items: [
            { q: "Apakah bisa pesan antar?", a: "Bisa lewat ojek online atau pesan via WhatsApp lalu diambil sendiri." },
            { q: "Apakah menerima QRIS?", a: "Ya. Kami menerima tunai, QRIS, kartu debit, dan transfer bank." },
            { q: "Apakah semua menu halal?", a: "Ya. Kami tidak memakai babi dan alkohol dalam masakan apa pun." },
          ] } },
        ],
      },
    ],
  };
}
