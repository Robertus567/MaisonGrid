import { reduce, DomainError, type Action } from "../src/domain/reducer";
import { seedDemo, seedFresh } from "../src/domain/seed";
import { availabilityAll } from "../src/domain/logic";
import type { WorkspaceState } from "../src/domain/types";
import { store, storeKind } from "./db";
import { runAi } from "./ai";

export type Res = { status: number; body?: any };
const ok = (body: any): Res => ({ status: 200, body });
const bad = (status: number, error: string): Res => ({ status, body: { error } });

const ID_RE = /^[a-z0-9]{8,24}$/;
const newId = () => Array.from({ length: 10 }, () => "abcdefghijkmnpqrstuvwxyz23456789"[Math.floor(Math.random() * 32)]).join("");

/** Bagian state yang aman dikirim ke halaman publik (tanpa keuangan, staf, dll). */
export function publicView(s: WorkspaceState) {
  const avail = availabilityAll(s);
  return {
    id: s.id,
    settings: s.settings,
    site: s.site,
    menu: s.menu.filter((m) => m.active).map((m) => ({ ...m, recipe: [], portions: Math.min(avail[m.id]?.portions ?? 0, 99) })),
    floors: s.floors,
  };
}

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
        if (name.length < 3) return bad(400, "Nama rumah makan minimal 3 huruf.");
        if (ownerName.length < 2) return bad(400, "Nama pemilik minimal 2 huruf.");
        const floors = Math.min(Math.max(1, Number(o.floors) || 1), 30);
        const tables = Math.min(Math.max(1, Number(o.tables) || 6), 40);
        data = seedFresh(id, { name, ownerName, floors, tables, withSampleMenu: !!o.withSampleMenu });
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
      for (let attempt = 0; attempt < 6; attempt++) {
        const row = await store().get(id);
        if (!row) return bad(404, "Rumah makan tidak ditemukan.");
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
      return ok({ view: publicView(row.data) });
    }

    if (path === "/api/ai" && method === "POST") return await runAi(body);

    return bad(404, "Alamat API tidak dikenal.");
  } catch (e: any) {
    console.error(e);
    return bad(500, "Server sedang bermasalah. Data di perangkatmu tetap aman, coba lagi sebentar.");
  }
}
