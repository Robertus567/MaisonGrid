import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import type { WorkspaceState } from "../domain/types";
import { publicView, type PublicView } from "../domain/public";
import { idFromSiteParam } from "../lib/links";
import { SitePageView, THEMES } from "./blocks";
import { Logo } from "../ui/Logo";
import { LuxLoader } from "../ui/LuxLoader";

type Load = { kind: "loading" } | { kind: "ok"; view: PublicView } | { kind: "error"; title: string; text: string };

/** Website publik restoran: /s/<slug>-<id>[/<halaman>]. Data diambil dari server; bila server tak terjangkau, dari data lokal perangkat ini. */
export default function PublicSite() {
  const { slug = "", page } = useParams();
  const id = idFromSiteParam(slug);
  const [st, setSt] = useState<Load>({ kind: "loading" });
  const [nav, setNav] = useState(false);

  useEffect(() => {
    let dead = false;
    const local = (): PublicView | null => {
      try { const raw = localStorage.getItem(`mg:state:${id}`); return raw ? publicView(JSON.parse(raw) as WorkspaceState) : null; } catch { return null; }
    };
    (async () => {
      try {
        const r = await fetch(`/api/site?id=${encodeURIComponent(id)}`);
        const j = await r.json().catch(() => ({}));
        if (r.ok && j.view) { if (!dead) setSt({ kind: "ok", view: j.view }); return; }
        if (r.status === 403) { if (!dead) setSt({ kind: "error", title: "Website belum diterbitkan", text: j.error || "Pemilik rumah makan belum menerbitkan website ini." }); return; }
        const l = local();
        if (!dead) setSt(l ? (l.site.published ? { kind: "ok", view: l } : { kind: "error", title: "Website belum diterbitkan", text: "Pemilik rumah makan belum menerbitkan website ini." }) : { kind: "error", title: "Website tidak ditemukan", text: "Periksa kembali tautannya. Mungkin ada huruf yang terlewat." });
      } catch {
        const l = local();
        if (!dead) setSt(l ? { kind: "ok", view: l } : { kind: "error", title: "Tidak bisa memuat website", text: "Periksa koneksi internet lalu muat ulang halaman." });
      }
    })();
    return () => { dead = true; };
  }, [id]);

  const view = st.kind === "ok" ? st.view : null;
  const pg = view ? view.site.pages.find((p) => p.slug === (page || "")) : null;

  useEffect(() => {
    if (!view) return;
    try { localStorage.setItem(`mg:sv:${id}`, JSON.stringify({ name: view.settings.name, logo: view.site.logo, theme: view.site.theme })); } catch { /* penuh */ }
    document.title = pg ? `${pg.slug ? pg.title + " · " : ""}${view.settings.name}` : view.settings.name;
    if (location.hash) setTimeout(() => document.getElementById(location.hash.slice(1))?.scrollIntoView(), 50);
    setNav(false);
  }, [view, pg]);

  if (st.kind === "loading") {
    // nama, logo & warna kunjungan sebelumnya supaya layar muat sudah terasa milik rumah makan ini
    let c: { name?: string; logo?: string; theme?: string } = {};
    try { c = JSON.parse(localStorage.getItem(`mg:sv:${id}`) || "{}"); } catch { /* kosong */ }
    const T = THEMES[(c.theme || "maison") as keyof typeof THEMES] || THEMES.maison;
    const dark = c.theme === "arang";
    return <LuxLoader title={c.name || "Selamat datang"} steps={["Menyiapkan meja Anda", "Menata menu hari ini", "Menyalakan lampu ruang makan"]} accent={T.vars.accent} tone={dark ? "dark" : "light"} bg={T.vars.bg} gold={dark ? "#ecc172" : T.vars.brass}
      mark={c.name ? (c.logo ? <img src={c.logo} alt="" className="size-full object-cover" /> : <span className="grid size-full place-items-center font-display text-[2.4rem] text-[#fbf1e2]" style={{ background: T.vars.grad }}>{c.name.charAt(0).toUpperCase()}</span>) : undefined} />;
  }
  if (st.kind === "error" || !pg) {
    const t = st.kind === "error" ? st : { title: "Halaman tidak ditemukan", text: "Halaman ini mungkin sudah dihapus atau namanya diganti." };
    return (
      <main className="grid min-h-dvh place-items-center bg-paper px-6 text-center">
        <div className="max-w-md">
          <Logo className="mx-auto mb-8" />
          <h1 className="font-display text-[2rem] leading-tight">{t.title}</h1>
          <p className="mt-3 text-ink-2">{t.text}</p>
          {view && <a href={`/s/${slug}`} className="mt-6 inline-block font-semibold text-brand underline underline-offset-4">Ke beranda restoran</a>}
        </div>
      </main>
    );
  }
  return <SitePageView view={view!} page={pg} c={{ view: view!, base: `/s/${slug}` }} mobileNav={nav} setMobileNav={setNav} />;
}
