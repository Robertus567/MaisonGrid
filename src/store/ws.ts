import { create } from "zustand";
import type { Role, WorkspaceState } from "../domain/types";
import { reduce, DomainError, type Action, type ActionInput, type Actor } from "../domain/reducer";
import { seedDemo, seedFresh } from "../domain/seed";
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
  boot: (id?: string | null) => Promise<void>;
  createDemo: () => Promise<string>;
  createFresh: (opts: { name: string; ownerName: string; floors: number; tables: number; withSampleMenu: boolean }) => Promise<string>;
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
};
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
          res = await api("/api/act", { method: "POST", json: { id, action: a } });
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
    set({ ws: s, confirmed: s, queue: [], mode, status: "ready", who: ls.get(K.who(s.id)), guestBill: ls.get(K.guest(s.id)) });
    if (mode === "cloud") startPolling();
  };

  return {
    ws: null, confirmed: null, queue: [], mode: "cloud", status: "idle", offline: false, who: null, guestBill: null,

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
        get().setWho("s-owner");
        return s.id;
      } catch (e) {
        if (e instanceof DomainError) throw e;
        const s = seedFresh("lokal" + uid().slice(0, 6), opts);
        load(s, "local");
        get().setWho("s-owner");
        return s.id;
      }
    },

    dispatch(input, opts) {
      const { ws, who, guestBill, mode } = get();
      if (!ws) return { ok: false, error: "Data rumah makan belum termuat." };
      let actor: Actor;
      if (opts?.asGuest) actor = { guest: true, billId: guestBill || undefined };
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
  const me = ws?.staff.find((s) => s.id === who && s.active) || null;
  return me as (null | { id: string; name: string; role: Role; active: boolean; since: number });
}

export const getWs = () => useWs.getState().ws!;
export const act = (input: ActionInput, opts?: { asGuest?: boolean; silent?: boolean }) => useWs.getState().dispatch(input, opts);
