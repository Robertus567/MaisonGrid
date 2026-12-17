/* Fitur AI MaisonGrid. Input dikirim ringkas (angka & nama saja) supaya hemat token.
   Setiap fitur punya "Mode Hemat": aturan lokal yang tetap memberi hasil berguna tanpa AI. */

export type AiTask = "restock" | "daily" | "menu-desc" | "site-copy" | "guest-assist";

export interface RestockInput {
  items: { id: string; name: string; unit: string; stock: number; safeMin: number; used7d: number; packSize: number; packLabel: string; packPrice: number }[];
  days: number; // ingin aman untuk berapa hari
  /** kondisi keuangan 7 hari: pemasukan, pengeluaran, laba bersih, dan saldo kas berjalan bulan ini */
  money?: { in7: number; out7: number; net7: number; cashMonth: number };
}
export interface RestockOutput { picks: { id: string; packs: number; reason: string }[]; note: string }

export interface DailyInput {
  restaurant: string;
  sales: number; salesYesterday: number; bills: number; avgTicket: number;
  topMenus: string[]; soldOut: string[]; lowStock: string[]; avgCookMin: number; lateCount: number; openBills: number;
}
export interface DailyOutput { headline: string; points: string[]; action: string }

export interface MenuDescInput { name: string; category: string; ingredients: string[]; spicy: number }
export interface MenuDescOutput { desc: string }

export interface SiteCopyInput { name: string; city: string; tagline: string; dishes: string[]; facilities: string[] }
export interface SiteCopyOutput { heroTitle: string; heroText: string; aboutTitle: string; aboutText: string }

export interface GuestAssistInput {
  question: string;
  menu: { id: string; name: string; price: number; category: string; spicy: number; desc: string }[];
}
export interface GuestAssistOutput { reply: string; picks: string[] }

export type AiResponse<T> = { ok: true; data: T; source: "ai" | "cache" | "hemat"; message?: string } | { ok: false; error: string };

const rp = (n: number) => "Rp " + Math.round(n).toLocaleString("id-ID");

export function localRestock(i: RestockInput): RestockOutput {
  const picks: RestockOutput["picks"] = [];
  const m = i.money;
  // anggaran belanja: bila 7 hari terakhir rugi, belanja dibatasi ke bahan yang benar-benar kritis
  const tight = !!m && m.net7 < 0;
  const budget = m ? Math.max(0, Math.round((m.in7 > 0 ? m.in7 * 0.4 : 0) + Math.max(0, m.net7) * 0.5)) : Infinity;
  for (const it of i.items) {
    const perDay = it.used7d / 7;
    const critical = it.stock < it.safeMin;
    if (tight && !critical) continue;
    const target = tight ? it.safeMin * 1.2 + perDay * Math.min(2, i.days) : Math.max(it.safeMin * 1.6, perDay * i.days + it.safeMin);
    const gap = target - it.stock;
    if (gap <= 0) continue;
    const packs = Math.max(1, Math.ceil(gap / it.packSize));
    const reason = critical
      ? `Stok di bawah batas aman (${Math.round(it.stock)} dari ${it.safeMin} ${it.unit}).`
      : perDay > 0 ? `Terpakai ±${Math.round(perDay)} ${it.unit}/hari; cukup untuk ${i.days} hari.` : "Menjaga stok di atas batas aman.";
    picks.push({ id: it.id, packs: Math.min(packs, 20), reason });
  }
  picks.sort((a, b) => {
    const A = i.items.find((x) => x.id === a.id)!, B = i.items.find((x) => x.id === b.id)!;
    return A.stock / Math.max(1, A.safeMin) - B.stock / Math.max(1, B.safeMin);
  });
  // potong sesuai anggaran (bahan paling kritis didahulukan)
  let spent = 0; const kept: typeof picks = [];
  for (const p of picks) {
    const it = i.items.find((x) => x.id === p.id)!;
    const cost = p.packs * it.packPrice;
    if (kept.length && spent + cost > budget) { const n = Math.floor((budget - spent) / Math.max(1, it.packPrice)); if (n >= 1) { kept.push({ ...p, packs: n, reason: p.reason + " Dikurangi agar sesuai kas." }); spent += n * it.packPrice; } continue; }
    kept.push(p); spent += cost;
  }
  const fin = m ? ` Laba 7 hari ${m.net7 >= 0 ? "+" : "−"}${rp(Math.abs(m.net7))}; total saran ${rp(spent)}${Number.isFinite(budget) ? ` dari anggaran ±${rp(budget)}` : ""}.` : "";
  const note = !kept.length ? "Semua bahan masih aman untuk beberapa hari ke depan." + fin
    : tight ? `Usaha sedang rugi 7 hari terakhir, jadi hanya bahan kritis yang disarankan, secukupnya.${fin}`
    : `Dihitung dari pemakaian 7 hari terakhir agar aman ${i.days} hari ke depan.${fin}`;
  return { picks: kept, note };
}

export function localDaily(d: DailyInput): DailyOutput {
  const diff = d.salesYesterday ? Math.round(((d.sales - d.salesYesterday) / d.salesYesterday) * 100) : 0;
  const headline = d.sales
    ? `Penjualan hari ini ${rp(d.sales)}${d.salesYesterday ? `, ${diff >= 0 ? "naik" : "turun"} ${Math.abs(diff)}% dari kemarin` : ""}.`
    : "Belum ada penjualan yang lunas hari ini.";
  const points: string[] = [];
  if (d.bills) points.push(`${d.bills} tagihan lunas, rata-rata ${rp(d.avgTicket)} per tagihan.`);
  if (d.topMenus.length) points.push(`Paling laku: ${d.topMenus.slice(0, 3).join(", ")}.`);
  if (d.soldOut.length) points.push(`Sedang habis: ${d.soldOut.join(", ")}.`);
  if (d.lowStock.length) points.push(`Bahan perlu dibeli: ${d.lowStock.slice(0, 4).join(", ")}.`);
  if (d.avgCookMin) points.push(`Rata-rata masak ${d.avgCookMin} menit${d.lateCount ? `, ${d.lateCount} item melewati target` : ""}.`);
  const action = d.soldOut.length || d.lowStock.length ? "Belanja bahan yang menipis sebelum jam makan malam." : d.openBills ? `Pantau ${d.openBills} meja yang masih makan.` : "Operasional aman. Cek ulang stok sebelum tutup.";
  return { headline, points: points.slice(0, 4), action };
}

export function localMenuDesc(m: MenuDescInput): MenuDescOutput {
  const main = m.ingredients.slice(0, 3).join(", ").toLowerCase();
  const heat = ["", " dengan sedikit pedas", " dengan pedas sedang", " yang pedasnya nendang"][m.spicy] || "";
  return { desc: `${m.name} dimasak saat dipesan${main ? ` dari ${main}` : ""}${heat}.` };
}

export function localSiteCopy(s: SiteCopyInput): SiteCopyOutput {
  const dish = s.dishes[0] || "masakan rumahan";
  return {
    heroTitle: s.tagline || `${dish} hangat, setiap hari di ${s.city || "kota kita"}.`,
    heroText: `${s.name} menyajikan ${s.dishes.slice(0, 3).join(", ").toLowerCase() || "masakan rumahan"}. Pesan dari meja, bayar di kasir.`,
    aboutTitle: "Tentang dapur kami",
    aboutText: `Kami memasak dalam porsi kecil berkali-kali sehari supaya setiap piring sampai hangat.${s.facilities.length ? ` Tersedia ${s.facilities.slice(0, 3).join(", ").toLowerCase()}.` : ""}`,
  };
}

export function localGuestAssist(g: GuestAssistInput): GuestAssistOutput {
  const q = g.question.toLowerCase();
  let list = [...g.menu];
  const budget = q.match(/(\d{2,3})\s*(rb|ribu|k)/);
  if (budget) list = list.filter((m) => m.price <= Number(budget[1]) * 1000);
  if (/(tidak|gak|nggak|ga|tanpa|anti)\s*pedas/.test(q)) list = list.filter((m) => m.spicy === 0);
  else if (/pedas/.test(q)) list = list.filter((m) => m.spicy >= 1);
  if (/minum|haus|segar|dingin/.test(q)) list = list.filter((m) => m.category === "Minuman");
  else if (/manis|penutup|dessert/.test(q)) list = list.filter((m) => m.category === "Penutup" || m.category === "Camilan");
  else if (/kenyang|lapar|makan berat|nasi/.test(q)) list = list.filter((m) => m.category === "Makanan utama");
  if (/ayam/.test(q)) list = list.filter((m) => /ayam/i.test(m.name + m.desc));
  if (/sapi|daging/.test(q)) list = list.filter((m) => /sapi|daging|rendang/i.test(m.name + m.desc));
  if (/ikan/.test(q)) list = list.filter((m) => /ikan|gurame/i.test(m.name + m.desc));
  const picks = list.slice(0, 3).map((m) => m.id);
  return {
    reply: picks.length ? `Coba ${list.slice(0, 3).map((m) => `${m.name} (${rp(m.price)})`).join(", ")}. Semua sedang tersedia.` : "Belum ada menu yang cocok dengan permintaan itu. Coba sebut jenis makanan atau kisaran harga.",
    picks,
  };
}

export function localFor(task: AiTask, input: any): any {
  switch (task) {
    case "restock": return localRestock(input);
    case "daily": return localDaily(input);
    case "menu-desc": return localMenuDesc(input);
    case "site-copy": return localSiteCopy(input);
    case "guest-assist": return localGuestAssist(input);
  }
}
