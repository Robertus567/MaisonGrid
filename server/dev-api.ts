import type { Plugin } from "vite";
import { readFileSync, existsSync } from "node:fs";

/** Saat `npm run dev`, alamat /api/* dilayani oleh kode yang sama dengan fungsi Vercel. */
export function devApi(): Plugin {
  return {
    name: "maisongrid-dev-api",
    configureServer(server) {
      if (existsSync(".env.local")) {
        for (const line of readFileSync(".env.local", "utf8").split("\n")) {
          const m = line.match(/^([A-Z_]+)=(.*)$/);
          if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
        }
      }
      if (process.env.MG_DEV_MEMORY) delete process.env.DATABASE_URL;
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith("/api/")) return next();
        const url = new URL(req.url, "http://x");
        let raw = "";
        for await (const c of req) raw += c;
        const { handle } = await server.ssrLoadModule("/server/core.ts");
        const out = await handle(url.pathname, req.method || "GET", Object.fromEntries(url.searchParams), raw ? JSON.parse(raw) : null);
        res.statusCode = out.status;
        res.setHeader("content-type", "application/json");
        res.end(out.body === undefined ? "" : JSON.stringify(out.body));
      });
    },
  };
}
