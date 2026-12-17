import { neon } from "@neondatabase/serverless";

/* Penyimpanan workspace. Di Vercel memakai Neon Postgres; tanpa DATABASE_URL memakai memori (dev). */
export interface Store {
  get(id: string): Promise<{ v: number; data: any } | null>;
  create(id: string, data: any): Promise<void>;
  update(id: string, expectV: number, data: any): Promise<boolean>;
  aiBump(key: string, day: string): Promise<number>;
  aiCacheGet(hash: string): Promise<any | null>;
  aiCachePut(hash: string, result: any): Promise<void>;
}

const mem = (() => {
  const g = globalThis as any;
  g.__mgMem ||= { ws: new Map<string, { v: number; data: any }>(), ai: new Map<string, number>(), cache: new Map<string, any>() };
  return g.__mgMem as { ws: Map<string, { v: number; data: any }>; ai: Map<string, number>; cache: Map<string, any> };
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
};

function neonStore(url: string): Store {
  const sql = neon(url);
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
