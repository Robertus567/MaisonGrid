import { createHash } from "node:crypto";
import { localFor, type AiTask } from "../src/domain/ai-shared.js";
import { store } from "./db.js";
import type { Res } from "./core.js";

const S = {
  obj: (properties: Record<string, unknown>) => ({ type: "OBJECT", properties, required: Object.keys(properties) }),
  str: () => ({ type: "STRING" }),
  int: () => ({ type: "INTEGER" }),
  arr: (items: unknown) => ({ type: "ARRAY", items }),
};

/* Prompt pendek + skema JSON: jawaban singkat, langsung bisa dipakai antarmuka. */
const TASKS: Record<AiTask, { system: string; schema: unknown; max: number; temp: number; prompt: (i: any) => string }> = {
  restock: {
    system: "Kamu asisten belanja dapur rumah makan Indonesia. Pilih bahan yang perlu dibeli dan jumlah kemasannya. Pertimbangkan keuangan: bila laba 7 hari negatif, beli hanya bahan kritis secukupnya; total belanja jangan melebihi anggaran. Gunakan hanya id yang diberikan. Alasan maksimal 12 kata. Catatan (note) 1-2 kalimat menyebut kondisi keuangan & total belanja. Bahasa Indonesia sehari-hari.",
    schema: S.obj({ picks: S.arr(S.obj({ id: S.str(), packs: S.int(), reason: S.str() })), note: S.str() }),
    max: 600, temp: 0.2,
    prompt: (i) => (i.money ? `Keuangan 7 hari: masuk ${i.money.in7}, keluar ${i.money.out7}, laba ${i.money.net7}; saldo bulan ini ${i.money.cashMonth}. Anggaran belanja maks ${Math.max(0, Math.round((i.money.in7 > 0 ? i.money.in7 * 0.4 : 0) + Math.max(0, i.money.net7) * 0.5))}.\n` : "") + `Target aman ${i.days} hari. Data: id|nama|stok|batas aman|terpakai 7 hari|isi kemasan|harga kemasan\n` +
      i.items.map((x: any) => `${x.id}|${x.name}|${x.stock} ${x.unit}|${x.safeMin}|${x.used7d}|${x.packSize} (${x.packLabel})|${x.packPrice}`).join("\n"),
  },
  daily: {
    system: "Kamu asisten pemilik rumah makan. Tulis ringkasan hari ini dalam bahasa Indonesia yang lugas dan hangat. Headline maksimal 16 kata, 3 poin maksimal 18 kata per poin, satu saran tindakan maksimal 16 kata. Pakai hanya data yang diberikan, jangan mengarang angka atau menafsirkan di luar keterangan tiap baris. Tulis uang dengan angka berformat Rupiah, misalnya Rp 341.000, bukan dengan huruf.",
    schema: S.obj({ headline: S.str(), points: S.arr(S.str()), action: S.str() }),
    max: 400, temp: 0.5,
    prompt: (i) => {
      const rp = (n: number) => "Rp " + Math.round(Number(n) || 0).toLocaleString("id-ID");
      const list = (a: unknown) => (Array.isArray(a) && a.length ? a.join(", ") : "tidak ada");
      return [
        `Rumah makan: ${i.restaurant}`,
        `Penjualan hari ini sampai sekarang: ${rp(i.sales)} dari ${i.bills} tagihan lunas (rata-rata ${rp(i.avgTicket)} per tagihan)`,
        `Penjualan kemarin pada jam yang sama: ${rp(i.salesYesterday)}`,
        `Menu paling laku hari ini: ${list(i.topMenus)}`,
        `Menu habis (bahan tidak cukup): ${list(i.soldOut)}`,
        `Bahan di bawah batas aman: ${list(i.lowStock)}`,
        `Rata-rata waktu masak: ${i.avgCookMin ? i.avgCookMin + " menit" : "belum ada data"}`,
        `Pesanan dapur yang sedang menunggu lebih lama dari batas waktu: ${i.lateCount} item (ini antrean masak, bukan keterlambatan karyawan)`,
        `Tamu yang masih makan dan belum membayar: ${i.openBills} tagihan`,
      ].join("\n");
    },
  },
  "menu-desc": {
    system: "Tulis deskripsi menu rumah makan Indonesia, 1 kalimat, 14–24 kata, menggugah selera tapi jujur. Jangan memakai kata 'lezat' atau 'nikmat'. Tanpa emoji.",
    schema: S.obj({ desc: S.str() }),
    max: 120, temp: 0.7,
    prompt: (i) => `Menu: ${i.name}. Kategori: ${i.category}. Bahan: ${i.ingredients.join(", ")}. Tingkat pedas 0-3: ${i.spicy}.`,
  },
  "site-copy": {
    system: "Tulis teks website rumah makan Indonesia: judul utama maks 10 kata, paragraf pembuka maks 28 kata, judul tentang maks 7 kata, paragraf tentang 40–60 kata. Bahasa hangat, spesifik, tanpa klise dan tanpa emoji.",
    schema: S.obj({ heroTitle: S.str(), heroText: S.str(), aboutTitle: S.str(), aboutText: S.str() }),
    max: 380, temp: 0.8,
    prompt: (i) => JSON.stringify(i),
  },
  "guest-assist": {
    system: "Kamu pelayan ramah rumah makan. Rekomendasikan maksimal 3 menu dari daftar (pakai id persis) sesuai permintaan tamu. Balasan maksimal 35 kata, sebut harga. Bila tak ada yang cocok, katakan jujur.",
    schema: S.obj({ reply: S.str(), picks: S.arr(S.str()) }),
    max: 220, temp: 0.5,
    prompt: (i) => `Permintaan tamu: "${String(i.question).slice(0, 200)}"\nMenu tersedia (id|nama|harga|kategori|pedas 0-3|deskripsi):\n` +
      i.menu.slice(0, 40).map((m: any) => `${m.id}|${m.name}|${m.price}|${m.category}|${m.spicy}|${String(m.desc).slice(0, 60)}`).join("\n"),
  },
};

const MODELS = () => (process.env.GEMINI_MODELS || "gemini-3.5-flash-lite,gemini-flash-lite-latest,gemini-3.5-flash").split(",").map((s) => s.trim()).filter(Boolean);

export async function runAi(body: any): Promise<Res> {
  const task = body?.task as AiTask;
  const input = body?.input;
  const key = String(body?.key || "anon").slice(0, 40);
  if (!TASKS[task] || !input) return { status: 400, body: { ok: false, error: "Permintaan AI tidak lengkap." } };
  const hemat = (message: string) => ({ status: 200, body: { ok: true, data: localFor(task, input), source: "hemat", message } });
  if (!process.env.GEMINI_API_KEY) return hemat("AI belum dipasang. Memakai Mode Hemat.");

  const cfg = TASKS[task];
  const prompt = cfg.prompt(input);
  if (prompt.length > 8000) return hemat("Data terlalu panjang untuk AI. Memakai Mode Hemat.");
  const hash = createHash("sha256").update(task + "|" + prompt).digest("hex");
  const db = store();
  try {
    const c = await db.aiCacheGet(hash);
    if (c) return { status: 200, body: { ok: true, data: c, source: "cache" } };
  } catch {}
  const day = new Date().toISOString().slice(0, 10);
  const limit = Number(process.env.AI_DAILY_LIMIT || 30);
  try {
    const used = await db.aiBump(key, day);
    if (used > limit) return hemat(`Jatah AI hari ini (${limit}×) sudah habis. Memakai Mode Hemat sampai besok.`);
  } catch {}

  let lastErr = "";
  for (const model of MODELS()) {
    for (const thin of [true, false]) {
      const gen: any = { responseMimeType: "application/json", responseSchema: cfg.schema, temperature: cfg.temp, maxOutputTokens: cfg.max };
      if (thin) gen.thinkingConfig = /2\.5/.test(model) ? { thinkingBudget: 0 } : { thinkingLevel: "minimal" };
      try {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: "POST",
          headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
          body: JSON.stringify({ systemInstruction: { parts: [{ text: cfg.system }] }, contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: gen }),
          signal: AbortSignal.timeout(20000),
        });
        const j: any = await r.json().catch(() => ({}));
        if (r.status === 400 && thin) continue;
        if (r.status !== 200) { lastErr = j?.error?.message || `HTTP ${r.status}`; break; }
        const text = (j.candidates?.[0]?.content?.parts || []).filter((p: any) => !p.thought).map((p: any) => p.text || "").join("");
        const data = JSON.parse(text);
        if (task === "restock") {
          const ids = new Set(input.items.map((x: any) => x.id));
          data.picks = (data.picks || []).filter((p: any) => ids.has(p.id) && p.packs > 0).map((p: any) => ({ ...p, packs: Math.min(20, Math.round(p.packs)) }));
        }
        if (task === "guest-assist") {
          const ids = new Set(input.menu.map((x: any) => x.id));
          data.picks = (data.picks || []).filter((p: string) => ids.has(p)).slice(0, 3);
        }
        try { await db.aiCachePut(hash, data); } catch {}
        return { status: 200, body: { ok: true, data, source: "ai" } };
      } catch (e: any) {
        lastErr = e?.message || "timeout";
        break;
      }
    }
  }
  return hemat(/quota|exhaust|429|rate/i.test(lastErr) ? "Kuota AI gratis sedang penuh. Memakai Mode Hemat." : "AI sedang tidak bisa dihubungi. Memakai Mode Hemat.");
}
