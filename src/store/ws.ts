import { create } from "zustand";
import type { CustomerProfile, Staff, WorkspaceState } from "../domain/types";
import { reduce, DomainError, type Action, type ActionInput, type Actor } from "../domain/reducer";
import { seedDemo, seedFresh, SEED_REV } from "../domain/seed";
import { uid } from "../lib/format";
import { toast } from "./toast";

/* Sumber data aplikasi:
   - "cloud": tersimpan di server (Neon) → bisa dibuka dari HP tamu, tablet dapur, laptop kasir.
   - "local": bila server tidak terjangkau, tetap jalan di browser ini (localStorage).
   Setiap aksi langsung diterapkan di layar, lalu dikirim ke server sebagai sumber kebenaran. */

type Mode = "cloud" | "local";
type Status = "idle" | "loading" | "ready" | "missing" | "error";

interface WsStore {
  ws: WorkspaceState | null;
  confirmed: WorkspaceState | null;
  queue: Action[];
  mode: Mode;
  status: Status;
  offline: boolean;
  who: string | null; // staffId yang sedang memakai perangkat ini
  guestBill: string | null; // tagihan milik tamu di perangkat ini
  /** akun pelanggan yang masuk di perangkat ini (untuk rumah makan yang sedang dimuat) */
  customer: CustomerProfile | null;
  custAuth: (op: "c-login" | "c-register", data: { email: string; password: string; name?: string; phone?: string }, wsId?: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  custLogout: () => Promise<void>;
  boot: (id?: string | null) => Promise<void>;
  createDemo: () => Promise<string>;
  createFresh: (opts: { name: string; ownerName: string; ownerEmail: string; password: string; floors: number; tables: number; withSampleMenu: boolean }) => Promise<string>;
  /** masuk dengan email & kata sandi ke rumah makan yang sedang dimuat */
  login: (email: string, password: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  logout: () => Promise<void>;
  /** ganti/atur ulang kata sandi (diri sendiri, atau anggota tim oleh pemilik) */
  setPassword: (staffId: string, password: string, current?: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  dispatch: (input: ActionInput, opts?: { asGuest?: boolean; silent?: boolean }) => { ok: true } | { ok: false; error: string };
  setWho: (staffId: string | null) => void;
  setGuest: (billId: string | null) => void;
  leave: () => void;
}

const K = {
  current: "mg:ws",
  mode: (id: string) => `mg:mode:${id}`,
  state: (id: string) => `mg:state:${id}`,
  who: (id: string) => `mg:who:${id}`,
  guest: (id: string) => `mg:guest:${id}`,
  token: (id: string) => `mg:tok:${id}`,
  ctoken: (id: string) => `mg:ctok:${id}`,
  cust: (id: string) => `mg:cust:${id}`,
  /** mode perangkat (tanpa server): hash kata sandi per staf */
  local: (id: string) => `mg:pw:${id}`,
};

/* Mode perangkat (tanpa server): kata sandi diperiksa di browser ini saja. */
async function sha(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
const localPw = {
  all(id: string): Record<string, string> { try { return JSON.parse(ls.get(K.local(id)) || "{}"); } catch { return {}; } },
  async set(id: string, staffId: string, pw: string) { const m = localPw.all(id); m[staffId] = await sha(`${id}|${staffId}|${pw}`); ls.set(K.local(id), JSON.stringify(m)); },
  async check(id: string, staffId: string, pw: string, demo: boolean) {
    const h = localPw.all(id)[staffId];
    if (!h) return demo && pw === DEMO_PASSWORD;
    return h === (await sha(`${id}|${staffId}|${pw}`));
  },
};
export const DEMO_PASSWORD = "demo1234";
const ls = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch {} },
  del: (k: string) => { try { localStorage.removeItem(k); } catch {} },
};

const bc = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("maisongrid") : null;

async function api(path: string, init?: RequestInit & { json?: any }) {
  const r = await fetch(path, {
    ...init,
    headers: { "content-type": "application/json" },
    body: init?.json !== undefined ? JSON.stringify(init.json) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  if (r.status === 204) return { status: 204, body: null };
  const body = await r.json().catch(() => null);
  return { status: r.status, body };
}

let pollTimer: any = null;
let flushing = false;

export const useWs = create<WsStore>((set, get) => {
  const persist = (s: WorkspaceState) => {
    const json = JSON.stringify(s);
    ls.set(K.state(s.id), json);
    bc?.postMessage({ type: "state", id: s.id, v: s.v, state: s });
  };

  const applyConfirmed = (server: WorkspaceState) => {
    const { queue } = get();
    let view = server;
    const left: Action[] = [];
    for (const a of queue) {
      try { view = reduce(view, a); left.push(a); } catch { /* aksi sudah tidak berlaku */ }
    }
    set({ confirmed: server, ws: view, queue: left });
    persist(view);
  };

  const flush = async () => {
    if (flushing || get().mode !== "cloud") return;
    flushing = true;
    try {
      while (get().queue.length) {
        const a = get().queue[0];
        const id = get().ws!.id;
        let res;
        try {
          const tok = "guest" in a.actor ? ls.get(K.ctoken(id)) : ls.get(K.token(id));
          res = await api("/api/act", { method: "POST", json: { id, action: a, token: tok } });
        } catch {
          set({ offline: true });
          setTimeout(flush, 4000);
          return;
        }
        set({ offline: false });
        set({ queue: get().queue.slice(1) });
        if (res.status === 200) applyConfirmed(res.body.state);
        else if (res.status === 409) {
          applyConfirmed(res.body.state);
          toast({ tone: "bad", title: "Perubahan tidak tersimpan", body: res.body.error });
        } else if (res.status === 404) {
          set({ status: "missing" });
          return;
        } else if (res.status === 401 && "guest" in a.actor) {
          ls.del(K.ctoken(id)); ls.del(K.cust(id));
          set({ queue: [], customer: null, ws: get().confirmed });
          toast({ tone: "bad", title: "Perlu masuk lagi", body: res.body?.error || "Sesi pelanggan berakhir." });
          return;
        } else if (res.status === 401) {
          // sesi habis / akun dinonaktifkan: buang antrean & minta masuk lagi
          ls.del(K.token(id));
          ls.del(K.who(id));
          set({ queue: [], who: null, ws: get().confirmed });
          toast({ tone: "bad", title: "Perlu masuk lagi", body: res.body?.error || "Sesi masuk berakhir." });
          return;
        } else {
          toast({ tone: "bad", title: "Belum tersimpan di server", body: res.body?.error || "Coba lagi sebentar." });
        }
      }
    } finally {
      flushing = false;
    }
  };

  const poll = async () => {
    const { ws, mode, queue, confirmed } = get();
    if (!ws || mode !== "cloud" || queue.length || flushing) return;
    if (typeof document !== "undefined" && document.hidden) return;
    try {
      const res = await api(`/api/ws?id=${ws.id}&since=${confirmed?.v || 0}`);
      set({ offline: false });
      if (res.status === 200 && res.body?.state && res.body.state.v !== get().confirmed?.v) applyConfirmed(res.body.state);
      if (res.status === 404) set({ status: "missing" });
    } catch {
      set({ offline: true });
    }
  };

  const startPolling = () => {
    clearInterval(pollTimer);
    pollTimer = setInterval(poll, 2500);
  };

  bc?.addEventListener("message", (e) => {
    const m = e.data;
    if (m?.type !== "state") return;
    const cur = get().ws;
    if (!cur || cur.id !== m.id || m.v <= cur.v) return;
    if (get().mode === "local") set({ ws: m.state, confirmed: m.state });
    else if (!get().queue.length) set({ ws: m.state, confirmed: m.state });
  });

  const load = (s: WorkspaceState, mode: Mode) => {
    ls.set(K.current, s.id);
    ls.set(K.mode(s.id), mode);
    persist(s);
    // di mode server, "siapa" hanya berlaku bila perangkat punya sesi masuk yang sah
    const who = mode === "local" || ls.get(K.token(s.id)) ? ls.get(K.who(s.id)) : null;
    let customer: CustomerProfile | null = null;
    try { customer = ls.get(K.ctoken(s.id)) ? JSON.parse(ls.get(K.cust(s.id)) || "null") : null; } catch {}
    set({ ws: s, confirmed: s, queue: [], mode, status: "ready", who, guestBill: ls.get(K.guest(s.id)), customer });
    if (mode === "cloud") startPolling();
  };

  return {
    ws: null, confirmed: null, queue: [], mode: "cloud", status: "idle", offline: false, who: null, guestBill: null, customer: null,

    async custAuth(op, data, wsId) {
      const id = wsId || get().ws?.id;
      if (!id) return { ok: false, error: "Rumah makan belum termuat." };
      if (get().mode === "local" && get().ws?.id === id) return { ok: false, error: "Akun pelanggan butuh koneksi ke server. Periksa internet lalu coba lagi." };
      try {
        const res = await api("/api/auth", { method: "POST", json: { op, id, ...data } });
        if (res.status !== 200) return { ok: false, error: res.body?.error || "Belum bisa masuk. Coba lagi." };
        ls.set(K.ctoken(id), res.body.token);
        ls.set(K.cust(id), JSON.stringify(res.body.customer));
        if (get().ws?.id === id) set({ customer: res.body.customer });
        return { ok: true };
      } catch {
        return { ok: false, error: "Server belum terjangkau. Periksa koneksi internet." };
      }
    },
    async custLogout() {
      const id = get().ws?.id;
      if (!id) return;
      const token = ls.get(K.ctoken(id));
      if (token) api("/api/auth", { method: "POST", json: { op: "c-logout", id, token } }).catch(() => {});
      ls.del(K.ctoken(id)); ls.del(K.cust(id)); ls.del(K.guest(id));
      set({ customer: null, guestBill: null });
    },

    async boot(id) {
      const wid = id || ls.get(K.current);
      if (!wid) { set({ status: "missing" }); return; }
      if (get().ws?.id === wid && get().status === "ready") return;
      const cachedRaw = ls.get(K.state(wid));
      const mode = (ls.get(K.mode(wid)) as Mode) || "cloud";
      if (cachedRaw) {
        try { load(JSON.parse(cachedRaw), mode); } catch {}
      } else set({ status: "loading" });
      if (mode === "local") { if (!cachedRaw) set({ status: "missing" }); return; }
      try {
        const res = await api(`/api/ws?id=${wid}`);
        if (res.status === 200) load(res.body.state, "cloud");
        else if (res.status === 404 && !cachedRaw) set({ status: "missing" });
        else if (res.status === 404 && cachedRaw) {
          // server direset: lanjutkan salinan di perangkat ini secara lokal
          const s = JSON.parse(cachedRaw);
          load(s, "local");
        }
      } catch {
        if (!cachedRaw) set({ status: "error" });
        else set({ offline: true });
      }
    },

    async createDemo() {
      try {
        const res = await api("/api/ws", { method: "POST", json: { kind: "demo" } });
        if (res.status !== 200) throw new Error(res.body?.error);
        load(res.body.state, "cloud");
        return res.body.state.id as string;
      } catch {
        const s = seedDemo("lokal" + uid().slice(0, 6));
        load(s, "local");
        toast({ tone: "info", title: "Memakai mode perangkat ini", body: "Server belum terjangkau, jadi data disimpan di browser ini saja." });
        return s.id;
      }
    },

    async createFresh(opts) {
      try {
        const res = await api("/api/ws", { method: "POST", json: { kind: "fresh", opts } });
        if (res.status === 400) throw new DomainError(res.body.error);
        if (res.status !== 200) throw new Error(res.body?.error);
        const s = res.body.state as WorkspaceState;
        load(s, "cloud");
        ls.set(K.token(s.id), res.body.token);
        get().setWho("s-owner");
        return s.id;
      } catch (e) {
        if (e instanceof DomainError) throw e;
        const s = seedFresh("lokal" + uid().slice(0, 6), opts);
        load(s, "local");
        await localPw.set(s.id, "s-owner", opts.password);
        get().setWho("s-owner");
        return s.id;
      }
    },

    async login(email, password) {
      const ws = get().ws;
      if (!ws) return { ok: false, error: "Rumah makan belum termuat." };
      const em = email.trim().toLowerCase();
      if (get().mode === "local") {
        const st = ws.staff.find((x) => !x.removed && (x.email || "").toLowerCase() === em);
        if (!st || !(await localPw.check(ws.id, st.id, password, !!ws.demo))) return { ok: false, error: "Email atau kata sandi salah." };
        if (!st.active) return { ok: false, error: "Akunmu sedang dinonaktifkan. Hubungi pemilik rumah makan." };
        get().setWho(st.id);
        return { ok: true };
      }
      try {
        const res = await api("/api/auth", { method: "POST", json: { op: "login", id: ws.id, email: em, password } });
        if (res.status !== 200) return { ok: false, error: res.body?.error || "Belum bisa masuk. Coba lagi." };
        ls.set(K.token(ws.id), res.body.token);
        get().setWho(res.body.staffId);
        return { ok: true };
      } catch {
        return { ok: false, error: "Server belum terjangkau. Periksa koneksi internet." };
      }
    },

    async logout() {
      const ws = get().ws;
      if (!ws) return;
      const token = ls.get(K.token(ws.id));
      if (token && get().mode === "cloud") api("/api/auth", { method: "POST", json: { op: "logout", id: ws.id, token } }).catch(() => {});
      ls.del(K.token(ws.id));
      get().setWho(null);
    },

    async setPassword(staffId, password, current) {
      const ws = get().ws;
      if (!ws) return { ok: false, error: "Rumah makan belum termuat." };
      if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) return { ok: false, error: "Kata sandi minimal 8 karakter, berisi huruf dan angka." };
      if (get().mode === "local") {
        if (staffId === get().who && current !== undefined && !(await localPw.check(ws.id, staffId, current, !!ws.demo))) return { ok: false, error: "Kata sandi lama salah." };
        await localPw.set(ws.id, staffId, password);
        return { ok: true };
      }
      try {
        const res = await api("/api/auth", { method: "POST", json: { op: "set", id: ws.id, token: ls.get(K.token(ws.id)), staffId, password, current } });
        if (res.status !== 200) return { ok: false, error: res.body?.error || "Kata sandi belum tersimpan." };
        return { ok: true };
      } catch {
        return { ok: false, error: "Server belum terjangkau. Periksa koneksi internet." };
      }
    },

    dispatch(input, opts) {
      const { ws, who, guestBill, mode } = get();
      if (!ws) return { ok: false, error: "Data rumah makan belum termuat." };
      let actor: Actor;
      if (opts?.asGuest) {
        const c = get().customer;
        actor = { guest: true, billId: guestBill || undefined, customerId: c?.id, customer: c ? { name: c.name, phone: c.phone, email: c.email } : undefined };
      }
      else {
        const st = ws.staff.find((s) => s.id === who);
        if (!st) return { ok: false, error: "Pilih dulu siapa yang memakai perangkat ini." };
        actor = { staffId: st.id, role: st.role };
      }
      const action = { ...input, id: uid("a"), at: Date.now(), actor } as Action;
      let next: WorkspaceState;
      try {
        next = reduce(ws, action);
      } catch (e) {
        const msg = e instanceof DomainError ? e.message : "Terjadi kesalahan tak terduga.";
        if (!opts?.silent) toast({ tone: "bad", title: "Belum bisa diproses", body: msg });
        return { ok: false, error: msg };
      }
      if (mode === "local") {
        set({ ws: next, confirmed: next });
        persist(next);
      } else {
        set({ ws: next, queue: [...get().queue, action] });
        persist(next);
        flush();
      }
      return { ok: true };
    },

    setWho(staffId) {
      const id = get().ws?.id;
      if (!id) return;
      if (staffId) ls.set(K.who(id), staffId); else ls.del(K.who(id));
      set({ who: staffId });
    },
    setGuest(billId) {
      const id = get().ws?.id;
      if (!id) return;
      if (billId) ls.set(K.guest(id), billId); else ls.del(K.guest(id));
      set({ guestBill: billId });
    },
    leave() {
      clearInterval(pollTimer);
      ls.del(K.current);
      set({ ws: null, confirmed: null, queue: [], status: "missing", who: null, guestBill: null });
    },
  };
});

/** Siapa yang sedang memakai perangkat ini (staf) */
export function useMe() {
  const ws = useWs((s) => s.ws);
  const who = useWs((s) => s.who);
  const me = ws?.staff.find((s) => s.id === who && s.active && !s.removed) || null;
  return me as (null | Staff);
}

export const getWs = () => useWs.getState().ws!;
export const act = (input: ActionInput, opts?: { asGuest?: boolean; silent?: boolean }) => useWs.getState().dispatch(input, opts);

/** Akun pelanggan tersimpan di perangkat ini untuk rumah makan tertentu (tanpa memuat seluruh data rumah makan). */
export function storedCustomer(wsId: string): CustomerProfile | null {
  try { return ls.get(K.ctoken(wsId)) ? JSON.parse(ls.get(K.cust(wsId)) || "null") : null; } catch { return null; }
}
export async function customerAuth(wsId: string, op: "c-login" | "c-register", data: { email: string; password: string; name?: string; phone?: string }) {
  try {
    const res = await api("/api/auth", { method: "POST", json: { op, id: wsId, ...data } });
    if (res.status !== 200) return { ok: false as const, error: (res.body?.error as string) || "Belum bisa masuk. Coba lagi." };
    ls.set(K.ctoken(wsId), res.body.token);
    ls.set(K.cust(wsId), JSON.stringify(res.body.customer));
    if (useWs.getState().ws?.id === wsId) useWs.setState({ customer: res.body.customer });
    window.dispatchEvent(new Event("mg:customer"));
    return { ok: true as const, customer: res.body.customer as CustomerProfile };
  } catch {
    return { ok: false as const, error: "Server belum terjangkau. Periksa koneksi internet." };
  }
}
export function customerLogout(wsId: string) {
  const token = ls.get(K.ctoken(wsId));
  if (token) api("/api/auth", { method: "POST", json: { op: "c-logout", id: wsId, token } }).catch(() => {});
  ls.del(K.ctoken(wsId)); ls.del(K.cust(wsId)); ls.del(K.guest(wsId));
  if (useWs.getState().ws?.id === wsId) useWs.setState({ customer: null, guestBill: null });
  window.dispatchEvent(new Event("mg:customer"));
}
/** Direktori rumah makan terdaftar (+ yang pernah dibuka perangkat ini). */
export interface DirEntry { id: string; name: string; city: string; tagline: string; slug: string; logoText: string; logo: string; theme: string; published: boolean; demo: boolean; tables: number; floors: number }
export async function fetchDirectory(): Promise<DirEntry[]> {
  const known = [ls.get(K.current), ls.get("mg:demo")].filter(Boolean) as string[];
  const res = await api(`/api/dir?ids=${[...new Set(known)].join(",")}`);
  if (res.status !== 200) throw new Error(res.body?.error || "Gagal memuat");
  return res.body.list as DirEntry[];
}

/** Rumah makan contoh: dipakai ulang di perangkat ini bila masih ada, selain itu dibuat baru. Mengembalikan id-nya. */
export async function ensureDemo(): Promise<string> {
  const st = useWs.getState();
  let id: string | null = null;
  try { id = localStorage.getItem("mg:demo"); } catch {}
  const fresh = () => { const w = useWs.getState(); return w.status === "ready" && !!w.ws?.demo && w.ws.id === id && w.ws.seedRev === SEED_REV && !!w.ws.staff.find((x) => x.id === "s-owner")?.email; };
  if (id) { await st.boot(id); if (!fresh()) id = null; }
  if (!id) { id = await st.createDemo(); try { localStorage.setItem("mg:demo", id); } catch {} }
  return id;
}
