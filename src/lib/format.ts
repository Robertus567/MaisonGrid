const rp = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });
export const money = (n: number) => rp.format(Math.round(n)).replace(/\u00a0/g, " ");
export const moneyShort = (n: number) => {
  const a = Math.abs(n);
  if (a >= 1e9) return `Rp ${(n / 1e9).toFixed(1).replace(".", ",")} M`;
  if (a >= 1e6) return `Rp ${(n / 1e6).toFixed(1).replace(".", ",").replace(",0", "")} jt`;
  if (a >= 1e3) return `Rp ${Math.round(n / 1e3)} rb`;
  return money(n);
};
export const num = (n: number, d = 0) => new Intl.NumberFormat("id-ID", { maximumFractionDigits: d }).format(n);

/** Tampilkan jumlah bahan dengan satuan yang wajar: 1500 g -> 1,5 kg */
export function qtyUnit(q: number, unit: string) {
  if (unit === "g" && Math.abs(q) >= 1000) return `${num(q / 1000, 2)} kg`;
  if (unit === "ml" && Math.abs(q) >= 1000) return `${num(q / 1000, 2)} liter`;
  return `${num(q, 1)} ${unit}`;
}

const hhmm = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit" });
const dShort = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short" });
const dLong = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
export const time = (t: number) => hhmm.format(t).replace(".", ":");
export const dateShort = (t: number) => dShort.format(t);
export const dateLong = (t: number) => dLong.format(t);

export function ago(t: number, now = Date.now()) {
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 45) return "baru saja";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} menit lalu`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} jam lalu`;
  const d = Math.round(h / 24);
  return d === 1 ? "kemarin" : `${d} hari lalu`;
}
export function minutesSince(t: number, now = Date.now()) {
  return Math.max(0, Math.floor((now - t) / 60000));
}
export const startOfDay = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
export const DAY = 86400000;

export const uid = (p = "") => p + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "rumah-makan";
export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
