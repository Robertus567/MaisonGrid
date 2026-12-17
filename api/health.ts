import type { VercelRequest, VercelResponse } from "@vercel/node";
import { handle } from "../server/core.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const q = Object.fromEntries(Object.entries(req.query).map(([k, v]) => [k, Array.isArray(v) ? v[0] : String(v)]));
  const out = await handle("/api/health", req.method || "GET", q, req.body ?? null);
  res.setHeader("cache-control", "no-store");
  if (out.body === undefined) return res.status(out.status).end();
  res.status(out.status).json(out.body);
}
