import type { Ingredient, MenuItem, WorkspaceState, Staff, Floor, Table, Bill, Order, FinanceEntry, Purchase, Settings, Site, PayMethod } from "./types.js";
import { defaultSite } from "./site-default.js";

const H = 3600000, M = 60000, D = 86400000;

export const DEMO_NAME = "Maison Céleste";
export const DEMO_DOMAIN = "maisonceleste.id";
/** Versi data contoh. Naikkan bila isi contoh berubah, supaya demo lama di perangkat diganti yang baru. */
export const SEED_REV = 3;
/** Awal hari dalam WIB (UTC+7), dalam milidetik UTC: sama di server (UTC) maupun di HP. */
const wibDayStart = (t: number) => t - ((t + 7 * 3_600_000) % 86_400_000);

export function defaultSettings(name = DEMO_NAME): Settings {
  return {
    name,
    slug: "maison-celeste",
    tagline: "Bistro Nusantara bersentuhan Prancis, dimasak setiap pagi.",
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
    logoText: "M",
  };
}

const ING: [string, string, Ingredient["unit"], Ingredient["category"], number, number, number, number, string, number][] = [
  // id, nama, satuan, kategori, stok, batas aman, harga/satuan, isi kemasan, label kemasan, harga kemasan
  ["beras", "Beras pulen", "g", "Bahan pokok", 18000, 5000, 14, 5000, "Karung 5 kg", 70000],
  ["ayam", "Daging ayam", "g", "Protein", 6200, 2500, 38, 1000, "1 kg potong", 38000],
  ["sapi", "Daging sapi sandung lamur", "g", "Protein", 2400, 1500, 140, 1000, "1 kg", 140000],
  ["gurame", "Ikan gurame", "pcs", "Protein", 3, 4, 32000, 2, "2 ekor segar", 64000],
  ["telur", "Telur ayam", "butir", "Protein", 54, 20, 2200, 30, "1 tray (30 butir)", 66000],
  ["tahu", "Tahu putih", "pcs", "Protein", 36, 15, 700, 10, "10 potong", 7000],
  ["tempe", "Tempe", "g", "Protein", 1800, 800, 16, 500, "Papan 500 g", 8000],
  ["kaldu", "Tulang ayam (kaldu)", "g", "Protein", 3000, 1000, 12, 1000, "1 kg", 12000],
  ["mie", "Mie telur kering", "g", "Bahan pokok", 2600, 1000, 28, 1000, "1 kg", 28000],
  ["soun", "Soun", "g", "Bahan pokok", 700, 250, 40, 250, "250 g", 10000],
  ["kangkung", "Kangkung", "ikat", "Sayur & buah", 12, 6, 4000, 5, "5 ikat", 20000],
  ["kol", "Kol", "g", "Sayur & buah", 1600, 500, 10, 1000, "1 kg", 10000],
  ["tomat", "Tomat merah", "g", "Sayur & buah", 1200, 500, 16, 1000, "1 kg", 16000],
  ["timun", "Mentimun", "g", "Sayur & buah", 1500, 600, 12, 1000, "1 kg", 12000],
  ["kemangi", "Kemangi", "ikat", "Sayur & buah", 8, 4, 3000, 5, "5 ikat", 15000],
  ["dbawang", "Daun bawang & seledri", "g", "Sayur & buah", 450, 150, 30, 250, "250 g", 7500],
  ["jnipis", "Jeruk nipis", "pcs", "Sayur & buah", 30, 10, 700, 20, "½ kg (±20 buah)", 14000],
  ["pisang", "Pisang kepok", "pcs", "Sayur & buah", 18, 8, 2000, 12, "1 sisir (±12)", 24000],
  ["jeruk", "Jeruk peras", "pcs", "Sayur & buah", 26, 15, 1500, 20, "1 kg (±20 buah)", 30000],
  ["alpukat", "Alpukat mentega", "pcs", "Sayur & buah", 0, 4, 6000, 5, "5 buah", 30000],
  ["bmerah", "Bawang merah", "g", "Bumbu & rempah", 1400, 500, 45, 500, "500 g", 22500],
  ["bputih", "Bawang putih", "g", "Bumbu & rempah", 1100, 400, 40, 500, "500 g", 20000],
  ["cabai", "Cabai rawit", "g", "Bumbu & rempah", 220, 250, 80, 250, "250 g", 20000],
  ["cmerah", "Cabai merah keriting", "g", "Bumbu & rempah", 900, 400, 60, 500, "500 g", 30000],
  ["lengkuas", "Lengkuas", "g", "Bumbu & rempah", 600, 200, 30, 250, "250 g", 7500],
  ["jahe", "Jahe", "g", "Bumbu & rempah", 500, 200, 32, 250, "250 g", 8000],
  ["kunyit", "Kunyit", "g", "Bumbu & rempah", 420, 150, 30, 250, "250 g", 7500],
  ["serai", "Serai", "batang", "Bumbu & rempah", 40, 15, 500, 10, "1 ikat (10 batang)", 5000],
  ["djeruk", "Daun jeruk", "lembar", "Bumbu & rempah", 120, 40, 50, 50, "1 pak (50 lembar)", 2500],
  ["salam", "Daun salam", "lembar", "Bumbu & rempah", 100, 30, 40, 50, "1 pak (50 lembar)", 2000],
  ["pandan", "Daun pandan", "lembar", "Bumbu & rempah", 40, 15, 300, 10, "1 ikat (10 lembar)", 3000],
  ["kemiri", "Kemiri sangrai", "g", "Bumbu & rempah", 350, 150, 120, 250, "250 g", 30000],
  ["ketumbar", "Ketumbar bubuk", "g", "Bumbu & rempah", 300, 100, 80, 100, "100 g", 8000],
  ["merica", "Merica putih bubuk", "g", "Bumbu & rempah", 200, 80, 150, 100, "100 g", 15000],
  ["kmanis", "Kayu manis & cengkih", "g", "Bumbu & rempah", 150, 50, 120, 50, "50 g", 6000],
  ["asam", "Asam jawa", "g", "Bumbu & rempah", 300, 100, 40, 250, "250 g", 10000],
  ["terasi", "Terasi bakar", "g", "Bumbu & rempah", 250, 80, 120, 100, "100 g", 12000],
  ["garam", "Garam dapur", "g", "Bumbu & rempah", 2500, 500, 10, 500, "500 g", 5000],
  ["kecap", "Kecap manis", "ml", "Bumbu & rempah", 1500, 500, 30, 600, "Botol 600 ml", 18000],
  ["bgoreng", "Bawang goreng", "g", "Bumbu & rempah", 500, 200, 120, 250, "250 g", 30000],
  ["kacang", "Kacang tanah", "g", "Bahan pokok", 1500, 500, 32, 1000, "1 kg", 32000],
  ["kelapa", "Kelapa parut", "g", "Bahan pokok", 800, 400, 20, 500, "500 g", 10000],
  ["santan", "Santan kelapa", "ml", "Bahan pokok", 2800, 1000, 25, 1000, "1 liter", 25000],
  ["minyak", "Minyak goreng", "ml", "Bahan pokok", 7600, 3000, 18, 2000, "Pouch 2 liter", 36000],
  ["tepung", "Tepung terigu", "g", "Bahan pokok", 1900, 600, 14, 1000, "1 kg", 14000],
  ["tberas", "Tepung beras", "g", "Bahan pokok", 1500, 500, 14, 500, "500 g", 7000],
  ["gula", "Gula pasir", "g", "Bahan pokok", 3900, 1500, 17, 1000, "1 kg", 17000],
  ["gmerah", "Gula merah aren", "g", "Bahan pokok", 1200, 400, 28, 500, "500 g", 14000],
  ["kerupuk", "Kerupuk udang", "pcs", "Bahan pokok", 70, 30, 500, 50, "50 keping", 25000],
  ["teh", "Teh tubruk melati", "g", "Minuman", 480, 150, 60, 250, "250 g", 15000],
  ["kopi", "Kopi robusta Temanggung", "g", "Minuman", 720, 300, 150, 250, "250 g", 37500],
  ["skm", "Susu kental manis cokelat", "ml", "Minuman", 1300, 400, 32, 370, "Kaleng 370 g", 12000],
  ["es", "Es batu kristal", "g", "Minuman", 14000, 5000, 2, 5000, "Kantong 5 kg", 10000],
  // kategori kustom → rak "Lainnya" di supermarket 3D
  ["sabun", "Sabun cuci piring", "ml", "Kebersihan", 1600, 800, 20, 800, "Pouch 800 ml", 16000],
  ["tisu", "Tisu makan", "bungkus", "Kebersihan", 6, 4, 9000, 6, "1 bal (6 pak)", 54000],
  ["lap", "Lap microfiber", "pcs", "Kebersihan", 3, 6, 8000, 6, "6 lembar", 48000],
];

export function seedIngredients(): Ingredient[] {
  return ING.map(([id, name, unit, category, stock, safeMin, cost, size, label, price]) => ({
    id: `i-${id}`, name, unit, category, stock, safeMin, costPerUnit: cost, pack: { size, label, price },
  }));
}

const r = (pairs: [string, number][]) => pairs.map(([k, q]) => ({ ingredientId: `i-${k}`, qty: q }));

/** Video contoh (dibuat sendiri untuk data demo, bukan rekaman asli). */
export const DEMO_VIDEO = "/video/tutorial-contoh.mp4";

export function seedMenu(): MenuItem[] {
  const list: Omit<MenuItem, "id">[] = [
    { name: "Nasi Rendang Sapi", category: "Makanan utama", price: 38000, art: "rice-plate", prepMin: 6, spicy: 2, featured: true, active: true, video: DEMO_VIDEO,
      desc: "Rendang Minang dimasak ±4 jam sampai bumbu kering dan legit, dengan nasi hangat dan sambal lado mudo. Sudah termasuk nasi.",
      recipe: r([["beras", 150], ["sapi", 125], ["santan", 120], ["cmerah", 20], ["bmerah", 15], ["bputih", 8], ["jahe", 4], ["lengkuas", 6], ["kunyit", 2], ["serai", 0.5], ["djeruk", 1], ["salam", 1], ["kelapa", 10], ["kmanis", 1], ["garam", 2]]),
      steps: [
        "Haluskan cabai merah, bawang merah, bawang putih, jahe, kunyit; memarkan lengkuas dan serai.",
        "Sangrai kelapa parut sampai cokelat tua lalu tumbuk menjadi kerisik.",
        "Rebus santan bersama bumbu halus, serai, lengkuas, daun jeruk, daun salam, kayu manis, dan cengkih sambil terus diaduk agar santan tidak pecah.",
        "Masukkan potongan sapi setelah santan mendidih; masak api kecil ±3 jam sampai kuah menyusut dan berminyak.",
        "Tambahkan kerisik dan garam, aduk terus ±1 jam sampai rendang kering kecokelatan.",
        "Saat pesanan masuk: hangatkan satu porsi rendang (125 g), sajikan dengan 150 g nasi dan sambal hijau.",
      ] },
    { name: "Nasi Goreng Kampung", category: "Makanan utama", price: 25000, art: "fried-rice", prepMin: 10, spicy: 1, featured: true, active: true, video: DEMO_VIDEO,
      desc: "Digoreng dengan terasi dan cabai rawit, telur mata sapi di atasnya, kerupuk dan acar di samping. Sudah termasuk nasi.",
      recipe: r([["beras", 180], ["telur", 1], ["bmerah", 15], ["bputih", 8], ["cabai", 6], ["cmerah", 5], ["terasi", 2], ["kecap", 12], ["garam", 1.5], ["minyak", 25], ["timun", 30], ["bgoreng", 3], ["kerupuk", 1]]),
      steps: [
        "Ulek kasar bawang merah, bawang putih, cabai rawit, cabai merah, dan terasi bakar.",
        "Panaskan 15 ml minyak di wajan sampai berasap tipis, tumis bumbu ±1 menit hingga harum.",
        "Masukkan nasi dingin (nasi kemarin lebih bagus), aduk dengan api besar sampai butirannya terpisah.",
        "Tambahkan kecap manis dan garam, aduk rata sampai sedikit gosong di dasar wajan untuk aroma smokey.",
        "Goreng telur mata sapi dengan sisa minyak, pinggirannya renyah.",
        "Tata nasi, telur di atasnya, taburi bawang goreng; beri irisan timun dan kerupuk.",
      ] },
    { name: "Mie Goreng Jawa", category: "Makanan utama", price: 24000, art: "noodle", prepMin: 10, spicy: 1, active: true,
      desc: "Mie telur dimasak di atas arang dengan kecap dan telur orak-arik, aroma smokey khas angkringan.",
      recipe: r([["mie", 120], ["telur", 1], ["ayam", 40], ["kol", 40], ["tomat", 20], ["dbawang", 8], ["bmerah", 10], ["bputih", 8], ["kemiri", 4], ["merica", 0.5], ["kecap", 20], ["garam", 1], ["minyak", 20], ["bgoreng", 3]]),
      steps: [
        "Rebus mie telur 3 menit, tiriskan dan beri sedikit minyak agar tidak lengket.",
        "Haluskan bawang merah, bawang putih, kemiri, dan merica.",
        "Tumis bumbu halus di anglo/wajan panas, masukkan suwiran ayam dan telur, orak-arik.",
        "Masukkan kol dan tomat, lalu mie; tuang kecap manis, garam, dan 2 sdm kaldu.",
        "Aduk cepat dengan api besar sampai kecap karamel; tambahkan daun bawang & seledri.",
        "Sajikan dengan taburan bawang goreng dan acar.",
      ] },
    { name: "Ayam Goreng Kremes", category: "Makanan utama", price: 30000, art: "fried-chicken", prepMin: 14, spicy: 0, featured: true, active: true, video: DEMO_VIDEO,
      desc: "Ayam ungkep bumbu kuning, digoreng renyah dengan kremesan, sambal bawang, dan lalapan. Sudah termasuk nasi.",
      recipe: r([["ayam", 220], ["kunyit", 4], ["bputih", 8], ["bmerah", 8], ["ketumbar", 2], ["lengkuas", 5], ["serai", 0.5], ["salam", 1], ["garam", 2], ["tberas", 25], ["minyak", 70], ["beras", 150], ["timun", 30], ["kemangi", 0.1], ["cabai", 5]]),
      steps: [
        "Haluskan kunyit, bawang putih, bawang merah, dan ketumbar.",
        "Ungkep ayam dengan bumbu halus, lengkuas, serai, daun salam, garam, dan 300 ml air sampai air menyusut (±30 menit).",
        "Sisihkan 150 ml air ungkepan, campur dengan tepung beras sampai encer untuk adonan kremes.",
        "Goreng ayam dalam minyak panas sampai kecokelatan; angkat.",
        "Tuang adonan kremes dari ketinggian ke minyak panas, lipat dengan sutil sampai berbentuk sarang dan renyah.",
        "Sajikan ayam, kremesan, nasi, sambal bawang, timun, dan kemangi.",
      ] },
    { name: "Ayam Bakar Kecap", category: "Makanan utama", price: 32000, art: "grill", prepMin: 16, spicy: 1, active: true,
      desc: "Diungkep bumbu bawang lalu dibakar sambil dioles kecap sampai karamel, dengan sambal terasi. Sudah termasuk nasi.",
      recipe: r([["ayam", 220], ["kecap", 30], ["bmerah", 12], ["bputih", 8], ["kemiri", 4], ["ketumbar", 1], ["lengkuas", 5], ["salam", 1], ["gmerah", 8], ["garam", 1.5], ["minyak", 10], ["beras", 150], ["cabai", 5], ["terasi", 2], ["tomat", 20]]),
      steps: [
        "Haluskan bawang merah, bawang putih, kemiri, dan ketumbar; tumis sampai harum.",
        "Ungkep ayam dengan bumbu, lengkuas, daun salam, gula merah, garam, dan 250 ml air sampai bumbu meresap.",
        "Campur sisa bumbu ungkep dengan kecap manis dan sedikit minyak untuk olesan.",
        "Bakar ayam di atas arang sedang, balik dan oles 3–4 kali sampai permukaan karamel.",
        "Ulek cabai rawit, tomat, dan terasi bakar dengan garam untuk sambal.",
        "Sajikan dengan nasi hangat dan lalapan.",
      ] },
    { name: "Soto Ayam Bening", category: "Makanan utama", price: 22000, art: "soup", prepMin: 7, spicy: 0, active: true,
      desc: "Kuah kaldu bening, suwiran ayam kampung, soun, telur rebus, koya, dan jeruk nipis. Belum termasuk nasi.",
      recipe: r([["kaldu", 150], ["ayam", 80], ["soun", 20], ["kol", 25], ["telur", 0.5], ["bputih", 6], ["bmerah", 6], ["kunyit", 2], ["jahe", 2], ["serai", 0.5], ["djeruk", 1], ["dbawang", 5], ["bgoreng", 3], ["jnipis", 0.5], ["garam", 2], ["beras", 120]]),
      steps: [
        "Rebus tulang ayam dan daging dengan api kecil ±1 jam, buang buih agar kuah bening; suwir dagingnya.",
        "Haluskan bawang putih, bawang merah, kunyit, dan jahe; tumis bersama serai dan daun jeruk.",
        "Masukkan tumisan ke kaldu, beri garam, didihkan 10 menit.",
        "Seduh soun dengan air panas; iris kol tipis; belah telur rebus.",
        "Saat pesanan masuk: tata soun, kol, suwiran ayam, dan telur di mangkuk, siram kuah mendidih.",
        "Taburi daun bawang, seledri, bawang goreng; sajikan dengan nasi dan jeruk nipis.",
      ] },
    { name: "Gurame Bakar", category: "Lauk", price: 65000, art: "fish", prepMin: 22, spicy: 1, active: true,
      desc: "Satu ekor gurame (±600 g) dibakar bumbu kecap dan sambal dabu-dabu, cukup untuk dua sampai tiga orang. Belum termasuk nasi.",
      recipe: r([["gurame", 1], ["jnipis", 1], ["garam", 3], ["kecap", 35], ["bmerah", 20], ["bputih", 10], ["kemiri", 6], ["kunyit", 3], ["jahe", 3], ["minyak", 15], ["cabai", 10], ["tomat", 40], ["kemangi", 0.2]]),
      steps: [
        "Bersihkan gurame, kerat badannya, lumuri air jeruk nipis dan garam; diamkan 15 menit.",
        "Haluskan bawang merah, bawang putih, kemiri, kunyit, dan jahe; tumis sampai matang.",
        "Campur separuh bumbu dengan kecap manis untuk olesan; lumuri ikan dengan sisanya.",
        "Bakar di atas arang sedang ±15 menit, balik dua kali sambil dioles bumbu kecap.",
        "Iris cabai rawit, tomat, bawang merah; siram 1 sdm minyak panas untuk dabu-dabu.",
        "Sajikan utuh di piring panjang dengan dabu-dabu dan kemangi.",
      ] },
    { name: "Sate Ayam (10 tusuk)", category: "Lauk", price: 28000, art: "satay", prepMin: 12, spicy: 0, active: true,
      desc: "Daging paha ayam, bumbu kacang kasar, kecap, bawang goreng, dan irisan cabai. Belum termasuk nasi.",
      recipe: r([["ayam", 180], ["kecap", 25], ["bputih", 5], ["ketumbar", 1], ["garam", 1], ["kacang", 50], ["bmerah", 8], ["cmerah", 5], ["gmerah", 8], ["jnipis", 0.3], ["minyak", 10], ["bgoreng", 3]]),
      steps: [
        "Potong dadu paha ayam, marinasi dengan bawang putih, ketumbar, garam, dan 1 sdm kecap 30 menit; tusuk 10 tusuk.",
        "Goreng kacang tanah, ulek kasar bersama bawang merah, cabai merah, dan gula merah.",
        "Masak bumbu kacang dengan 100 ml air sampai mengental dan berminyak.",
        "Bakar sate sambil dioles campuran kecap dan minyak sampai berkaramel.",
        "Sajikan dengan bumbu kacang, kecap, perasan jeruk nipis, dan bawang goreng.",
      ] },
    { name: "Telur Dadar Padang", category: "Lauk", price: 10000, art: "omelette", prepMin: 6, spicy: 1, active: true,
      desc: "Dadar tebal dan berpori dengan daun bawang, cabai, dan kelapa parut, digoreng dalam minyak panas. Belum termasuk nasi.",
      recipe: r([["telur", 2], ["bmerah", 10], ["cmerah", 6], ["dbawang", 6], ["kelapa", 10], ["tepung", 5], ["garam", 1], ["minyak", 30]]),
      steps: [
        "Haluskan bawang merah dan cabai merah, iris daun bawang.",
        "Kocok telur dengan bumbu, kelapa parut, tepung, dan garam sampai berbusa.",
        "Panaskan minyak dalam wajan cekung sampai sangat panas.",
        "Tuang adonan, biarkan mengembang tebal; tutup wajan 2 menit.",
        "Balik, goreng sampai pinggiran kering dan berpori; tiriskan lalu potong empat.",
      ] },
    { name: "Tumis Kangkung Terasi", category: "Sayur", price: 15000, art: "veggie", prepMin: 6, spicy: 1, active: true,
      desc: "Kangkung segar ditumis cepat dengan bawang putih, terasi, dan cabai — tetap hijau dan renyah.",
      recipe: r([["kangkung", 1], ["bputih", 8], ["bmerah", 8], ["cabai", 5], ["terasi", 2], ["tomat", 15], ["garam", 1], ["gula", 2], ["minyak", 15]]),
      steps: [
        "Petik kangkung, cuci, tiriskan; iris bawang, cabai, dan tomat.",
        "Tumis bawang dan terasi di api besar sampai harum.",
        "Masukkan cabai, tomat, lalu kangkung; aduk cepat 1–2 menit.",
        "Bumbui garam dan gula; angkat selagi masih hijau.",
      ] },
    { name: "Tahu Tempe Goreng", category: "Camilan", price: 12000, art: "fritter", prepMin: 6, spicy: 0, active: true,
      desc: "Tahu dan tempe direndam bumbu bawang-ketumbar lalu digoreng tepung, dengan cabai rawit dan kecap.",
      recipe: r([["tahu", 2], ["tempe", 100], ["bputih", 5], ["ketumbar", 1], ["garam", 1.5], ["tepung", 25], ["tberas", 10], ["minyak", 45], ["cabai", 3]]),
      steps: [
        "Potong tahu dan tempe, rendam dalam air bumbu (bawang putih, ketumbar, garam) 10 menit.",
        "Buat adonan tepung terigu dan tepung beras yang agak kental.",
        "Celup tahu-tempe ke adonan, goreng sampai kuning keemasan.",
        "Sajikan hangat dengan cabai rawit dan kecap.",
      ] },
    { name: "Pisang Goreng Kremes", category: "Camilan", price: 14000, art: "fritter", prepMin: 7, spicy: 0, active: true,
      desc: "Pisang kepok matang dengan adonan tepung beras, kremes di luar dan legit di dalam.",
      recipe: r([["pisang", 2], ["tberas", 25], ["tepung", 10], ["gula", 10], ["garam", 0.5], ["minyak", 40]]),
      steps: [
        "Belah pisang menjadi kipas.",
        "Campur tepung beras, terigu, gula, garam, dan air dingin sampai encer.",
        "Celup pisang, goreng; teteskan sisa adonan di sekitarnya agar menempel jadi kremes.",
        "Goreng sampai kering keemasan, tiriskan.",
      ] },
    { name: "Kolak Pisang Santan", category: "Penutup", price: 12000, art: "dessert", prepMin: 4, spicy: 0, active: true,
      desc: "Pisang kepok dalam kuah santan gula aren dan pandan, disajikan hangat atau dingin.",
      recipe: r([["pisang", 2], ["santan", 120], ["gmerah", 30], ["gula", 5], ["pandan", 1], ["garam", 0.5]]),
      steps: [
        "Rebus gula merah dengan 100 ml air dan daun pandan sampai larut, saring.",
        "Masukkan potongan pisang, masak sampai empuk.",
        "Tuang santan dan garam, aduk terus dengan api kecil sampai hampir mendidih.",
        "Sajikan hangat, atau dinginkan dan beri es batu.",
      ] },
    { name: "Es Teh Manis", category: "Minuman", price: 6000, art: "tea", prepMin: 2, spicy: 0, featured: true, active: true,
      desc: "Teh tubruk melati diseduh pekat setiap pagi, gula bisa dikurangi.",
      recipe: r([["teh", 5], ["gula", 20], ["es", 150]]),
      steps: ["Seduh teh tubruk dengan air mendidih, diamkan 5 menit lalu saring (stok pagi).", "Larutkan gula dalam 60 ml teh panas.", "Tambahkan es batu dan teh dingin sampai penuh."] },
    { name: "Es Jeruk Peras", category: "Minuman", price: 9000, art: "juice", prepMin: 3, spicy: 0, active: true,
      desc: "Dua jeruk diperas langsung saat dipesan, tanpa sirup.",
      recipe: r([["jeruk", 2], ["gula", 15], ["es", 150]]),
      steps: ["Belah dan peras dua jeruk, saring bijinya.", "Larutkan gula dengan 30 ml air hangat.", "Campur, beri es batu dan sedikit air dingin."] },
    { name: "Kopi Tubruk", category: "Minuman", price: 10000, art: "coffee", prepMin: 3, spicy: 0, active: true,
      desc: "Robusta Temanggung diseduh langsung di gelas, ampasnya mengendap.",
      recipe: r([["kopi", 15], ["gula", 15]]),
      steps: ["Masukkan kopi dan gula ke gelas.", "Tuang air 92–96 °C, aduk sekali.", "Diamkan 3 menit sampai ampas turun; sajikan dengan lepek."] },
    { name: "Jus Alpukat", category: "Minuman", price: 16000, art: "juice", prepMin: 4, spicy: 0, active: true,
      desc: "Satu buah alpukat mentega diblender dengan es, disiram susu kental manis cokelat.",
      recipe: r([["alpukat", 1], ["gula", 15], ["skm", 30], ["es", 120]]),
      steps: ["Keruk daging alpukat.", "Blender dengan gula, es, dan 80 ml air sampai kental.", "Oles gelas dengan susu kental manis cokelat, tuang jus."] },
    { name: "Nasi Putih", category: "Makanan utama", price: 6000, art: "rice-bowl", prepMin: 1, spicy: 0, active: true,
      desc: "Satu piring nasi pulen hangat, untuk menu yang belum termasuk nasi.",
      recipe: r([["beras", 150]]),
      steps: ["Cuci beras 2–3 kali, masak dengan perbandingan air 1 : 1,2 (stok pagi).", "Simpan di penghangat; ambil 150 g per porsi."] },
  ];
  const slugs = ["rendang", "nasgor", "migor", "kremes", "bakar", "soto", "gurame", "sate", "dadar", "kangkung", "tahutempe", "pisgor", "kolak", "esteh", "esjeruk", "kopi", "alpukat", "nasi"];
  return list.map((m, i) => ({ ...m, id: `m-${slugs[i]}` }));
}

export function seedStaff(now: number): Staff[] {
  const S = (id: string, name: string, role: Staff["role"], phone: string, mail?: string): Staff => ({
    id, name, role, active: true, since: now - 400 * D, email: `${mail || name.split(" ")[0].toLowerCase()}@${DEMO_DOMAIN}`, phone,
  });
  return [
    S("s-owner", "Jap Robertus", "owner", "081211110001", "robertus"),
    S("s-deputy", "Rafael Santoso", "deputy", "081211110002"),
    S("s-cashier", "Kevin Hartono", "cashier", "081211110003"),
    S("s-chef", "Caren Angelica", "chef", "081211110004"),
    S("s-chef2", "Benaya Putra", "chef", "081211110005"),
    S("s-waiter", "Kenneth Wijaya", "waiter", "081211110006"),
    S("s-waiter2", "Jessica Natalia", "waiter", "081211110007"),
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

  // Pola jam ramai (WIB): makan siang dan makan malam. Dipakai untuk rekap kemarin per jam dan tagihan hari ini,
  // supaya "dibanding jam yang sama kemarin" membandingkan hal yang setara.
  const HOURS: [number, number][] = [[10, 0.5], [11, 1.1], [12, 1.6], [13, 1.2], [14, 0.6], [15, 0.5], [16, 0.6], [17, 0.9], [18, 1.5], [19, 1.6], [20, 1.1], [21, 0.4]];
  const WSUM = HOURS.reduce((a, [, w]) => a + w, 0);
  const isWeekend = (d: number) => [0, 6].includes(new Date(wibDayStart(now) - d * D + 19 * H).getUTCDay());
  const daySales = (d: number) => Math.round((isWeekend(d) ? 3_600_000 : 2_300_000) * (0.85 + ((d * 37) % 30) / 100) / 1000) * 1000;
  const costRate = (d: number) => 0.31 + ((d * 7) % 6) / 100;
  const yAmts = (() => { let left = daySales(1); return HOURS.map(([, w], i) => { const a = i === HOURS.length - 1 ? left : Math.round((daySales(1) * w) / WSUM / 1000) * 1000; left -= a; return a; }); })();
  // tiap jam kemarin dicatat dua rekap (menit 15 & 45) supaya perbandingan per jam halus
  const yAt = (hr: number, half: number) => wibDayStart(now) - D + hr * H + (half ? 45 : 15) * M;
  const yPart = (i: number, half: number) => (half ? yAmts[i] - Math.round(yAmts[i] / 2000) * 1000 : Math.round(yAmts[i] / 2000) * 1000);
  /** penjualan kemarin s.d. jam t (t = waktu hari ini) */
  const yCum = (t: number) => HOURS.reduce((a, [hr], i) => a + (yAt(hr, 0) + D <= t ? yPart(i, 0) : 0) + (yAt(hr, 1) + D <= t ? yPart(i, 1) : 0), 0);
  const B5_SUB = price("m-migor") * 2 + price("m-sate") + price("m-esteh") * 3, B5_TOTAL = B5_SUB + B5_SUB / 10;

  // Hari ini: tagihan lunas sejak buka jam 10.00 WIB sampai ±20 menit lalu, sedikit di atas kemarin pada jam yang sama
  {
    const t0 = wibDayStart(now);
    const MAINS = ["m-rendang", "m-nasgor", "m-migor", "m-kremes", "m-bakar", "m-soto", "m-sate", "m-rendang", "m-kremes", "m-nasgor"];
    const SIDES = ["m-dadar", "m-kangkung", "m-tahutempe", "m-pisgor", "m-kolak", "m-nasi"];
    const DRINKS = ["m-esteh", "m-esjeruk", "m-kopi", "m-esteh"];
    const NAMES = ["Bu Rina", "Pak Dodi", "Mbak Sari", "Keluarga Yusuf", "Kevin", "Bu Ani", "Pak Hari", "Nadia", "Rombongan kantor", "Pak Budi", "Laras", "Om Tjahjo"];
    const TABLES = ["t-A3", "t-A4", "t-A5", "t-A6", "t-B1", "t-B2", "t-B4", "t-B6", "t-A1", "t-B3"];
    const METHODS: PayMethod[] = ["cash", "qris", "qris", "debit", "cash", "transfer", "qris"];
    let k = 0, got = 0;
    for (const [hr, w] of HOURS) {
      const n = Math.max(2, Math.round((daySales(1) * w) / WSUM / 80_000));
      for (let i = 0; i < n; i++) {
        const paidAt = t0 + hr * H + Math.round(((i + 0.7) / n) * 55) * M;
        if (paidAt > now - 20 * M) break;
        const budget = yCum(Math.min(paidAt + 20 * M, now)) * 1.03 + 30_000;
        k++;
        const guests = 1 + ((k * 5) % 4);
        const lines: [string, number][] = [];
        const add = (mid: string, q: number) => { const e = lines.find((l) => l[0] === mid); if (e) e[1] += q; else lines.push([mid, q]); };
        for (let g = 0; g < guests; g++) { add(MAINS[(k * 3 + g * 7) % MAINS.length], 1); add(DRINKS[(k + g * 3) % DRINKS.length], 1); }
        if (k % 2 === 0) add(SIDES[(k * 5) % SIDES.length], 1);
        const subtotal = lines.reduce((a, [mid, q]) => a + price(mid) * q, 0);
        const tax = Math.round(subtotal * 0.1), total = subtotal + tax;
        if (got + total > budget) { k--; continue; }
        const method = METHODS[k % METHODS.length];
        const takeaway = k % 6 === 0;
        const opened = paidAt - (takeaway ? 25 : 55) * M;
        const id = `b-h${k}`, oid = `o-h${k}`, no = `T-${String(++billNo).padStart(4, "0")}`;
        const tableId = takeaway ? null : TABLES[k % TABLES.length];
        const received = method === "cash" ? Math.ceil(total / 10_000) * 10_000 : total;
        bills.push({ id, no, type: takeaway ? "takeaway" : "dinein", tableId, guestName: takeaway ? `Bungkus · ${NAMES[k % NAMES.length]}` : NAMES[k % NAMES.length], guests, status: "paid", openedAt: opened, openedBy: takeaway ? "s-cashier" : "s-waiter",
          payment: { method, subtotal, discount: 0, service: 0, tax, total, received, change: received - total, paidAt, cashierId: "s-cashier" }, ...(takeaway ? {} : { leftAt: paidAt + 6 * M, leftBy: "s-waiter" }) });
        orders.push({ id: oid, no: `P-${++orderNo}`, billId: id, source: k % 3 === 0 ? "guest" : "staff", createdBy: k % 3 === 0 ? "guest" : takeaway ? "s-cashier" : "s-waiter", status: "confirmed", createdAt: opened + 2 * M, confirmedAt: opened + 2 * M, note: "",
          items: lines.map(([mid, q], j) => mkItem(oid, j, mid, q, "served", opened + 2 * M, { chefId: j % 2 ? "s-chef2" : "s-chef", ...(takeaway ? {} : { waiterId: "s-waiter" }) })) });
        finance.push({ id: `f-h${k}`, type: "in", category: "Penjualan", amount: total, method, note: `${no} · ${takeaway ? "Bungkus" : tableId!.replace("t-", "Meja ")}`, ref: id, at: paidAt, by: "s-cashier", auto: true });
        got += total;
      }
    }
  }

  // Meja A2: sedang makan, satu item masih dimasak
  bills.push({ id: "b-a2", no: `T-${String(++billNo).padStart(4, "0")}`, type: "dinein", tableId: "t-A2", guestName: "Keluarga Hendra", guests: 4, status: "open", openedAt: now - 28 * M, openedBy: "s-waiter" });
  orders.push({ id: "o-a2", no: `P-${++orderNo}`, billId: "b-a2", source: "staff", createdBy: "s-waiter", status: "confirmed", createdAt: now - 26 * M, confirmedAt: now - 26 * M, note: "",
    items: [mkItem("o-a2", 0, "m-rendang", 2, "served", now - 26 * M, { chefId: "s-chef", waiterId: "s-waiter" }), mkItem("o-a2", 1, "m-esteh", 4, "served", now - 26 * M, { chefId: "s-chef2", waiterId: "s-waiter" }), mkItem("o-a2", 2, "m-gurame", 1, "cooking", now - 26 * M, { chefId: "s-chef" })] });
  // Meja A5: pesanan baru dari tamu (self-order), masih antre
  bills.push({ id: "b-a5", no: `T-${String(++billNo).padStart(4, "0")}`, type: "dinein", tableId: "t-A5", guestName: "Nathania", guests: 2, status: "open", openedAt: now - 6 * M, openedBy: "guest" });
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
    // tengah hari WIB pada hari ke-d sebelum hari ini (bukan jam server, supaya rekap tidak bergeser ke hari berikutnya)
    const day = new Date(wibDayStart(now) - d * D + 12 * H);
    const weekend = isWeekend(d);
    const sales = daySales(d);
    if (d === 1) {
      // kemarin: rekap per jam, supaya bisa dibandingkan dengan jam yang sama hari ini
      HOURS.forEach(([hr], i) => [0, 1].forEach((half) => {
        const amt = yPart(i, half);
        finance.push({ id: `f-s1-${hr}-${half}`, type: "in", category: "Penjualan", amount: amt, method: "cash", note: `Rekap penjualan jam ${hr}.${half ? "30" : "00"}–${half ? hr + 1 : hr}.${half ? "00" : "30"} (${Math.max(1, Math.round(amt / 52000))} tagihan)`, at: yAt(hr, half), by: "s-cashier", auto: true, cost: Math.round(amt * costRate(d)) });
      }));
    } else finance.push({ id: `f-s${d}`, type: "in", category: "Penjualan", amount: sales, method: "cash", note: `Rekap penjualan ${weekend ? "akhir pekan" : "harian"} (${Math.round(sales / 52000)} tagihan)`, at: day.getTime() + 9 * H, by: "s-cashier", auto: true, cost: Math.round(sales * costRate(d)) });
    if (d % 3 === 0) {
      const total = 640_000 + ((d * 53) % 9) * 45_000;
      purchases.push({ id: `pu-${d}`, no: `B-${String(++purchaseNo).padStart(4, "0")}`, supplier: "Grand Pangan Market", lines: [{ ingredientId: "i-ayam", packs: 6, packSize: 1000, packPrice: 38000 }, { ingredientId: "i-beras", packs: 2, packSize: 5000, packPrice: 70000 }], total, method: "transfer", at: day.getTime() - 3 * H, by: "s-owner", via: "supermarket" });
      finance.push({ id: `f-p${d}`, type: "out", category: "Belanja bahan", amount: total, method: "transfer", note: `B-${String(purchaseNo).padStart(4, "0")} · Grand Pangan Market`, ref: `pu-${d}`, at: day.getTime() - 3 * H, by: "s-owner", auto: true });
    }
    if (d === 10) finance.push({ id: "f-listrik", type: "out", category: "Listrik & air", amount: 1_250_000, method: "transfer", note: "Token listrik dan PDAM bulan ini", at: day.getTime(), by: "s-owner", auto: false });
    if (d === 7) finance.push({ id: "f-gas", type: "out", category: "Gas", amount: 420_000, method: "cash", note: "Isi ulang 2 tabung gas 12 kg", at: day.getTime(), by: "s-deputy", auto: false });
  }
  // Meja B5: baru saja lunas, tamu masih di meja (tinggal ditandai pulang)
  bills.push({ id: "b-b5", no: `T-${String(++billNo).padStart(4, "0")}`, type: "dinein", tableId: "t-B5", guestName: "Clarissa", guests: 3, status: "paid", openedAt: now - 64 * M, openedBy: "s-waiter2",
    payment: { method: "debit", subtotal: B5_SUB, discount: 0, service: 0, tax: B5_SUB / 10, total: B5_TOTAL, received: B5_TOTAL, change: 0, paidAt: now - 3 * M, cashierId: "s-cashier" } });
  orders.push({ id: "o-b5", no: `P-${++orderNo}`, billId: "b-b5", source: "guest", createdBy: "guest", status: "confirmed", createdAt: now - 62 * M, confirmedAt: now - 62 * M, note: "",
    items: [mkItem("o-b5", 0, "m-migor", 2, "served", now - 62 * M, { chefId: "s-chef2", waiterId: "s-waiter2" }), mkItem("o-b5", 1, "m-sate", 1, "served", now - 62 * M, { chefId: "s-chef", waiterId: "s-waiter2" }), mkItem("o-b5", 2, "m-esteh", 3, "served", now - 62 * M, { chefId: "s-chef2", waiterId: "s-waiter2" })] });
  finance.push({ id: "f-today2", type: "in", category: "Penjualan", amount: B5_TOTAL, method: "debit", note: `T-${String(billNo).padStart(4, "0")} · Meja B5`, ref: "b-b5", at: now - 3 * M, by: "s-cashier", auto: true });

  const s: WorkspaceState = {
    demo: true, seedRev: SEED_REV,
    v: 1, id, createdAt: now,
    settings: { ...defaultSettings(), ingCategories: ["Kebersihan"] },
    staff, floors, tables: tables.map((t) => (t.id === "t-A4" ? { ...t, needsCleaning: true } : t)),
    ingredients, menu, bills, orders, moves: [], purchases, finance: finance.sort((a, b) => b.at - a.at),
    notices: [], site: defaultSite(DEMO_NAME),
    counters: { order: orderNo, bill: billNo, purchase: purchaseNo },
  };
  s.notices = [
    { id: "n-seed1", kind: "menu-soldout", tone: "bad", to: ["owner", "deputy", "chef", "cashier", "waiter"], title: "Jus Alpukat habis", body: "Bahan kurang: Alpukat mentega (sisa 0 pcs, butuh 1 pcs per porsi). Menu ini otomatis ditandai habis di layar pelanggan.", link: "/app/menu", at: now - 70 * M, readBy: [] },
    { id: "n-seed2", kind: "stock-low", tone: "warn", to: ["owner", "deputy", "chef"], title: "Cabai rawit di bawah batas aman", body: "Tersisa 220 g, batas aman 250 g.", link: "/app/persediaan", at: now - 40 * M, readBy: [] },
    { id: "n-seed3", kind: "stock-low", tone: "warn", to: ["owner", "deputy", "chef"], title: "Ikan gurame di bawah batas aman", body: "Tersisa 3 pcs, batas aman 4 pcs.", link: "/app/persediaan", at: now - 35 * M, readBy: [] },
    { id: "n-seed4", kind: "kitchen-new", tone: "info", to: ["chef"], title: "Pesanan baru P-122 · Meja A5", body: "1× Nasi Goreng Kampung (tidak pedas), 1× Ayam Goreng Kremes, 2× Es Jeruk Peras", link: "/app/dapur", at: now - 4 * M, readBy: [] },
    { id: "n-seed5", kind: "bill-requested", tone: "warn", to: ["cashier", "waiter"], title: "Meja B3 · Lt 2 minta tagihan", body: "Total sementara Rp 92.400. Siapkan pembayaran di kasir.", link: "/app/kasir", at: now - 2 * M, readBy: [] },
    { id: "n-seed6", kind: "item-ready", tone: "good", to: ["waiter"], title: "Siap diantar: 2× Es Jeruk Peras", body: "Meja A5 · P-122. Ambil di konter saji.", link: "/app/meja", at: now - M, readBy: [] },
    { id: "n-seed7", kind: "income", tone: "good", to: ["owner", "deputy"], title: `Pemasukan Rp ${B5_TOTAL.toLocaleString("id-ID")}`, body: "Meja B5 · Lt 2 dibayar Kartu debit oleh Kevin Hartono.", link: "/app/keuangan", at: now - 3 * M, readBy: [] },
  ];
  return s;
}

/** Rumah makan baru dari nol: 1 lantai, menu & bahan contoh boleh dipakai atau dikosongkan. */
export function seedFresh(id: string, opts: { name: string; ownerName: string; ownerEmail?: string; floors: number; tables: number; withSampleMenu: boolean }, now = Date.now()): WorkspaceState {
  const { floors, tables } = seedFloors(Math.max(1, opts.floors), Array(Math.max(1, opts.floors)).fill(opts.tables));
  const settings = { ...defaultSettings(opts.name), slug: "", tagline: "", address: "", phone: "", whatsapp: "", logoText: opts.name.replace(/^(rumah makan|rm|warung|depot|resto)\s+/i, "").charAt(0).toUpperCase() || "R" };
  return {
    v: 1, id, createdAt: now, settings,
    staff: [{ id: "s-owner", name: opts.ownerName, role: "owner", active: true, since: now, email: (opts.ownerEmail || "").toLowerCase() }],
    floors, tables,
    ingredients: opts.withSampleMenu ? seedIngredients() : [],
    menu: opts.withSampleMenu ? seedMenu() : [],
    bills: [], orders: [], moves: [], purchases: [], finance: [], notices: [],
    site: defaultSite(opts.name),
    counters: { order: 0, bill: 0, purchase: 0 },
  };
}
export type { Site };
