import { reduce, DomainError, type Action } from "../src/domain/reducer.js";
import { seedDemo, seedFresh } from "../src/domain/seed.js";
import { publicView } from "../src/domain/public.js";
import type { WorkspaceState } from "../src/domain/types.js";
import { store, storeKind, type Customer } from "./db.js";
import { runAi } from "./ai.js";
import { DEMO_PASSWORD, SESSION_DAYS, hashPassword, newToken, passwordProblem, tokenKey, verifyPassword } from "./auth.js";

/** Buat sesi baru untuk staf; kembalikan token mentah (hanya hash-nya yang disimpan). */
async function openSession(ws: string, staffId: string) {
  const token = newToken();
  await store().sessPut(tokenKey(token), ws, staffId, Date.now() + SESSION_DAYS * 864e5);
  return token;
}
/** Sesi yang masih berlaku untuk rumah makan ini, atau null. */
async function sessionOf(ws: string, token: unknown) {
  if (typeof token !== "string" || token.length < 20 || token.length > 100) return null;
  const sess = await store().sessGet(tokenKey(token));
  if (!sess || sess.ws !== ws || sess.expires < Date.now()) return null;
  return sess;
}

export type Res = { status: number; body?: any };
const ok = (body: any): Res => ({ status: 200, body });
const bad = (status: number, error: string): Res => ({ status, body: { error } });

const ID_RE = /^[a-z0-9]{8,24}$/;
const newId = () => Array.from({ length: 10 }, () => "abcdefghijkmnpqrstuvwxyz23456789"[Math.floor(Math.random() * 32)]).join("");

/** Bagian state yang aman dikirim ke halaman publik (tanpa keuangan, staf, dll). */
export async function handle(path: string, method: string, query: Record<string, string>, body: any): Promise<Res> {
  try {
    if (path === "/api/health") return ok({ ok: true, store: storeKind() });

    if (path === "/api/ws" && method === "POST") {
      const id = newId();
      let data: WorkspaceState;
      if (body?.kind === "fresh") {
        const o = body.opts || {};
        const name = String(o.name || "").trim();
        const ownerName = String(o.ownerName || "").trim();
        const ownerEmail = String(o.ownerEmail || "").trim().toLowerCase();
        if (name.length < 3) return bad(400, "Nama rumah makan minimal 3 huruf.");
        if (ownerName.length < 2) return bad(400, "Nama pemilik minimal 2 huruf.");
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(ownerEmail)) return bad(400, "Email pemilik tidak valid.");
        const pp = passwordProblem(o.password);
        if (pp) return bad(400, pp);
        const floors = Math.min(Math.max(1, Number(o.floors) || 1), 30);
        const tables = Math.min(Math.max(1, Number(o.tables) || 6), 40);
        data = seedFresh(id, { name, ownerName, ownerEmail, floors, tables, withSampleMenu: !!o.withSampleMenu });
        await store().create(id, data);
        await store().authSet(id, "s-owner", hashPassword(o.password));
        return ok({ state: data, token: await openSession(id, "s-owner"), staffId: "s-owner" });
      } else data = seedDemo(id);
      await store().create(id, data);
      return ok({ state: data });
    }

    if (path === "/api/ws" && method === "GET") {
      const id = query.id;
      if (!ID_RE.test(id || "")) return bad(400, "Kode rumah makan tidak valid.");
      const row = await store().get(id);
      if (!row) return bad(404, "Rumah makan tidak ditemukan. Mungkin sudah direset.");
      const since = Number(query.since || 0);
      if (since && row.v === since) return { status: 204 };
      return ok({ state: row.data });
    }

    if (path === "/api/act" && method === "POST") {
      const id = String(body?.id || "");
      const action = body?.action as Action;
      if (!ID_RE.test(id) || !action?.type) return bad(400, "Permintaan tidak lengkap.");
      if (JSON.stringify(action).length > 200_000) return bad(413, "Data terlalu besar.");
      const actor: any = action.actor;
      const asStaff = actor && typeof actor === "object" && "staffId" in actor;
      if (!asStaff && !(actor && actor.guest === true)) return bad(400, "Pelaku aksi tidak dikenal.");
      // aksi staf wajib membawa sesi masuk yang sah untuk staf yang sama
      const sess = body?.token ? await sessionOf(id, body?.token) : null;
      if (asStaff && (!sess || sess.staffId !== actor.staffId)) return bad(401, "Sesi masuk berakhir. Masuk lagi untuk melanjutkan.");
      // tamu: identitas pelanggan hanya dari sesi masuk pelanggan (bukan dari isian perangkat)
      let cust: Customer | null = null;
      if (!asStaff && sess?.staffId.startsWith("c:")) cust = await store().custGet(id, sess.staffId.slice(2));
      for (let attempt = 0; attempt < 6; attempt++) {
        const row = await store().get(id);
        if (!row) return bad(404, "Rumah makan tidak ditemukan.");
        if (asStaff) {
          // peran diambil dari data server, bukan dari perangkat
          const st = (row.data as WorkspaceState).staff.find((x) => x.id === actor.staffId);
          if (!st || !st.active || st.removed) return bad(401, "Akunmu sudah tidak aktif. Hubungi pemilik.");
          action.actor = { staffId: st.id, role: st.role };
        } else action.actor = {
          guest: true, billId: typeof actor.billId === "string" ? actor.billId : undefined,
          customerId: cust?.id, customer: cust ? { name: cust.name, phone: cust.phone, email: cust.email } : undefined,
        };
        // waktu dari server dipakai bila jam perangkat meleset jauh
        const at = Math.abs(Date.now() - Number(action.at)) > 5 * 60000 ? Date.now() : Number(action.at);
        let next: WorkspaceState;
        try {
          next = reduce(row.data, { ...action, at });
        } catch (e) {
          if (e instanceof DomainError) return { status: 409, body: { error: e.message, state: row.data } };
          throw e;
        }
        if (await store().update(id, row.v, next)) return ok({ state: next });
      }
      return bad(503, "Banyak perubahan bersamaan. Coba sekali lagi.");
    }

    if (path === "/api/site" && method === "GET") {
      const id = query.id;
      if (!ID_RE.test(id || "")) return bad(400, "Alamat website tidak valid.");
      const row = await store().get(id);
      if (!row) return bad(404, "Website tidak ditemukan.");
      if (!row.data.site.published) return bad(403, "Website ini belum diterbitkan oleh pemiliknya.");
      return ok({ view: publicView(row.data) });
    }

    if (path === "/api/auth" && method === "POST") {
      if (String(body?.op || "").startsWith("c-")) return await custAuth(body);
      return await auth(body);
    }

    if (path === "/api/dir" && method === "GET") {
      // direktori rumah makan: yang terdaftar sungguhan + rumah makan yang pernah dibuka perangkat ini
      // rumah makan contoh (mode coba) milik pengunjung lain tidak ikut tampil: itu yang membuat daftar penuh nama kembar
      const mine = new Set(String(query.ids || "").split(",").filter((x) => ID_RE.test(x)).slice(0, 5));
      const rows = (await store().list(120)).filter((r) => !r.data?.demo || mine.has(r.id)).slice(0, 60);
      const extra = [...mine].filter((x) => !rows.some((r) => r.id === x));
      for (const x of extra) { const r = await store().get(x); if (r) rows.unshift({ id: x, data: r.data }); }
      const list = rows.map(({ id, data }) => ({
        id, name: data.settings?.name || "Rumah makan", city: data.settings?.city || "", tagline: data.settings?.tagline || "", slug: data.settings?.slug || "",
        logoText: data.settings?.logoText || "", logo: data.site?.logo || "", theme: data.site?.theme || "maison", published: !!data.site?.published, demo: !!data.demo,
        tables: Array.isArray(data.tables) ? data.tables.length : Number(data.tables) || 0, floors: Array.isArray(data.floors) ? data.floors.length : Number(data.floors) || 0,
      }));
      return ok({ list });
    }

    if (path === "/api/ai" && method === "POST") return await runAi(body);

    return bad(404, "Alamat API tidak dikenal.");
  } catch (e: any) {
    console.error(e);
    return bad(500, "Server sedang bermasalah. Data di perangkatmu tetap aman, coba lagi sebentar.");
  }
}

/* ---------- Masuk, ganti kata sandi, keluar ---------- */
async function auth(body: any): Promise<Res> {
  const op = String(body?.op || "");
  const id = String(body?.id || "");
  if (!ID_RE.test(id)) return bad(400, "Kode rumah makan tidak valid.");
  const row = await store().get(id);
  if (!row) return bad(404, "Rumah makan tidak ditemukan. Periksa kode rumah makan.");
  const ws = row.data as WorkspaceState;

  if (op === "login") {
    const email = String(body?.email || "").trim().toLowerCase();
    const password = String(body?.password || "");
    if (!email || !password) return bad(400, "Isi email dan kata sandi.");
    const st = ws.staff.find((x) => !x.removed && (x.email || "").toLowerCase() === email);
    const fail = bad(401, "Email atau kata sandi salah.");
    if (!st) return fail;
    let hash = await store().authGet(id, st.id);
    if (!hash && ws.demo && password === DEMO_PASSWORD) {
      // akun contoh: kata sandi bawaan dibuat saat pertama kali masuk
      hash = hashPassword(DEMO_PASSWORD);
      await store().authSet(id, st.id, hash);
    }
    if (!hash) return bad(401, "Akun ini belum punya kata sandi. Minta pemilik mengatur kata sandi di menu Tim.");
    if (!verifyPassword(password, hash)) return fail;
    if (!st.active) return bad(403, "Akunmu sedang dinonaktifkan. Hubungi pemilik rumah makan.");
    return ok({ token: await openSession(id, st.id), staffId: st.id });
  }

  const sess = await sessionOf(id, body?.token);
  if (!sess) return bad(401, "Sesi masuk berakhir. Masuk lagi untuk melanjutkan.");
  const me = ws.staff.find((x) => x.id === sess.staffId && x.active && !x.removed);
  if (!me) return bad(401, "Akunmu sudah tidak aktif.");

  if (op === "logout") {
    await store().sessDel(tokenKey(String(body.token)));
    return ok({ ok: true });
  }

  if (op === "set") {
    const staffId = String(body?.staffId || "");
    const target = ws.staff.find((x) => x.id === staffId && !x.removed);
    if (!target) return bad(404, "Anggota tim tidak ditemukan.");
    const self = staffId === me.id;
    if (!self && me.role !== "owner") return bad(403, "Hanya pemilik yang bisa mengatur kata sandi anggota tim.");
    const pp = passwordProblem(body?.password);
    if (pp) return bad(400, pp);
    if (self) {
      const cur = await store().authGet(id, me.id);
      if (cur && !verifyPassword(String(body?.current || ""), cur)) return bad(400, "Kata sandi lama salah.");
    }
    await store().authSet(id, staffId, hashPassword(String(body.password)));
    // keluarkan perangkat lain yang masih memakai kata sandi lama
    await store().sessDropStaff(id, staffId, self ? tokenKey(String(body.token)) : undefined);
    return ok({ ok: true });
  }

  return bad(400, "Permintaan tidak dikenal.");
}

/* ---------- Akun pelanggan (per rumah makan) ---------- */
const pub = (c: Customer) => ({ id: c.id, name: c.name, email: c.email, phone: c.phone, since: c.since });
async function custAuth(body: any): Promise<Res> {
  const op = String(body?.op || "");
  const id = String(body?.id || "");
  if (!ID_RE.test(id)) return bad(400, "Kode rumah makan tidak valid.");
  if (!(await store().get(id))) return bad(404, "Rumah makan tidak ditemukan.");
  const email = String(body?.email || "").trim().toLowerCase();
  if (op === "c-register") {
    const name = String(body?.name || "").trim().slice(0, 60);
    const phone = String(body?.phone || "").replace(/[^\d+]/g, "").slice(0, 16);
    if (name.length < 2) return bad(400, "Tulis nama lengkap, minimal 2 huruf.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return bad(400, "Email tidak valid.");
    if (!/^(\+62|62|0)8\d{7,12}$/.test(phone)) return bad(400, "Nomor HP tidak valid. Contoh: 081234567890.");
    const pp = passwordProblem(body?.password);
    if (pp) return bad(400, pp);
    if (await store().custByEmail(id, email)) return bad(409, "Email ini sudah terdaftar. Silakan masuk.");
    const c: Customer = { id: newId(), name, email, phone, hash: hashPassword(body.password), since: Date.now() };
    await store().custPut(id, c);
    return ok({ token: await openSession(id, "c:" + c.id), customer: pub(c) });
  }
  if (op === "c-login") {
    const c = email ? await store().custByEmail(id, email) : null;
    if (!c || !verifyPassword(String(body?.password || ""), c.hash)) return bad(401, "Email atau kata sandi salah.");
    return ok({ token: await openSession(id, "c:" + c.id), customer: pub(c) });
  }
  const sess = await sessionOf(id, body?.token);
  if (!sess || !sess.staffId.startsWith("c:")) return bad(401, "Sesi berakhir. Silakan masuk lagi.");
  if (op === "c-me") {
    const c = await store().custGet(id, sess.staffId.slice(2));
    return c ? ok({ customer: pub(c) }) : bad(401, "Akun tidak ditemukan.");
  }
  if (op === "c-logout") { await store().sessDel(tokenKey(String(body.token))); return ok({ ok: true }); }
  return bad(400, "Permintaan tidak dikenal.");
}
