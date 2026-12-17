import { neon } from "@neondatabase/serverless";

/* Penyimpanan workspace. Di Vercel memakai Neon Postgres; tanpa DATABASE_URL memakai memori (dev). */
export interface Store {
  get(id: string): Promise<{ v: number; data: any } | null>;
  create(id: string, data: any): Promise<void>;
  update(id: string, expectV: number, data: any): Promise<boolean>;
  aiBump(key: string, day: string): Promise<number>;
  aiCacheGet(hash: string): Promise<any | null>;
  aiCachePut(hash: string, result: any): Promise<void>;
  authGet(ws: string, staffId: string): Promise<string | null>;
  authSet(ws: string, staffId: string, hash: string): Promise<void>;
  sessPut(key: string, ws: string, staffId: string, expires: number): Promise<void>;
  sessGet(key: string): Promise<{ ws: string; staffId: string; expires: number } | null>;
  sessDel(key: string): Promise<void>;
  /** keluarkan semua sesi staf ini (setelah kata sandi diganti / akun dinonaktifkan) */
  sessDropStaff(ws: string, staffId: string, keep?: string): Promise<void>;
}

const mem = (() => {
  const g = globalThis as any;
  g.__mgMem ||= { ws: new Map(), ai: new Map(), cache: new Map() };
  g.__mgMem.auth ||= new Map();
  g.__mgMem.sess ||= new Map();
  return g.__mgMem as {
    ws: Map<string, { v: number; data: any }>; ai: Map<string, number>; cache: Map<string, any>;
    auth: Map<string, string>; sess: Map<string, { ws: string; staffId: string; expires: number }>;
  };
})();

const memoryStore: Store = {
  async get(id) { return mem.ws.get(id) ?? null; },
  async create(id, data) { mem.ws.set(id, { v: data.v, data }); },
  async update(id, expectV, data) {
    const cur = mem.ws.get(id);
    if (!cur || cur.v !== expectV) return false;
    mem.ws.set(id, { v: data.v, data });
    return true;
  },
  async aiBump(key, day) { const k = `${key}|${day}`; const n = (mem.ai.get(k) || 0) + 1; mem.ai.set(k, n); return n; },
  async aiCacheGet(h) { return mem.cache.get(h) ?? null; },
  async aiCachePut(h, r) { mem.cache.set(h, r); },
  async authGet(ws, st) { return mem.auth.get(`${ws}|${st}`) ?? null; },
  async authSet(ws, st, h) { mem.auth.set(`${ws}|${st}`, h); },
  async sessPut(k, ws, staffId, expires) { mem.sess.set(k, { ws, staffId, expires }); },
  async sessGet(k) { return mem.sess.get(k) ?? null; },
  async sessDel(k) { mem.sess.delete(k); },
  async sessDropStaff(ws, st, keep) { for (const [k, v] of mem.sess) if (v.ws === ws && v.staffId === st && k !== keep) mem.sess.delete(k); },
};

function neonStore(url: string): Store {
  const sql = neon(url);
  let ready: Promise<unknown> | null = null;
  const schema = () => (ready ||= Promise.all([
    sql`create table if not exists staff_auth (ws_id text not null, staff_id text not null, hash text not null, updated_at timestamptz not null default now(), primary key (ws_id, staff_id))`,
    sql`create table if not exists sessions (token text primary key, ws_id text not null, staff_id text not null, expires_at timestamptz not null)`,
  ]).catch((e) => { ready = null; throw e; }));
  return {
    async get(id) {
      const rows = (await sql`select v, data from workspaces where id = ${id}`) as any[];
      return rows[0] ? { v: rows[0].v, data: rows[0].data } : null;
    },
    async create(id, data) {
      await sql`insert into workspaces (id, v, data) values (${id}, ${data.v}, ${JSON.stringify(data)}::jsonb)`;
    },
    async update(id, expectV, data) {
      const rows = (await sql`update workspaces set v = ${data.v}, data = ${JSON.stringify(data)}::jsonb, updated_at = now()
        where id = ${id} and v = ${expectV} returning id`) as any[];
      return rows.length > 0;
    },
    async aiBump(key, day) {
      const rows = (await sql`insert into ai_usage (key, day, count) values (${key}, ${day}, 1)
        on conflict (key, day) do update set count = ai_usage.count + 1 returning count`) as any[];
      return rows[0]?.count ?? 1;
    },
    async aiCacheGet(h) {
      const rows = (await sql`select result from ai_cache where hash = ${h}`) as any[];
      return rows[0]?.result ?? null;
    },
    async aiCachePut(h, r) {
      await sql`insert into ai_cache (hash, result) values (${h}, ${JSON.stringify(r)}::jsonb) on conflict (hash) do nothing`;
    },
    async authGet(ws, st) {
      await schema();
      const rows = (await sql`select hash from staff_auth where ws_id = ${ws} and staff_id = ${st}`) as any[];
      return rows[0]?.hash ?? null;
    },
    async authSet(ws, st, h) {
      await schema();
      await sql`insert into staff_auth (ws_id, staff_id, hash) values (${ws}, ${st}, ${h})
        on conflict (ws_id, staff_id) do update set hash = excluded.hash, updated_at = now()`;
    },
    async sessPut(k, ws, st, exp) {
      await schema();
      await sql`insert into sessions (token, ws_id, staff_id, expires_at) values (${k}, ${ws}, ${st}, ${new Date(exp).toISOString()})`;
    },
    async sessGet(k) {
      await schema();
      const rows = (await sql`select ws_id, staff_id, expires_at from sessions where token = ${k}`) as any[];
      return rows[0] ? { ws: rows[0].ws_id, staffId: rows[0].staff_id, expires: new Date(rows[0].expires_at).getTime() } : null;
    },
    async sessDel(k) { await schema(); await sql`delete from sessions where token = ${k}`; },
    async sessDropStaff(ws, st, keep) {
      await schema();
      await sql`delete from sessions where ws_id = ${ws} and staff_id = ${st} and token <> ${keep || ""}`;
    },
  };
}

let cached: Store | null = null;
export function store(): Store {
  if (cached) return cached;
  const url = process.env.DATABASE_URL;
  cached = url ? neonStore(url) : memoryStore;
  return cached;
}
export const storeKind = () => (process.env.DATABASE_URL ? "neon" : "memory");
