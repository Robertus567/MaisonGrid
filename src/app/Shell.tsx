import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Bell, LogOut, MoreHorizontal, CloudOff, Cloud, HardDrive, X, ChevronRight } from "lucide-react";
import { useWs, useMe, act } from "../store/ws";
import { NAV, GROUP_LABEL, MOBILE_TABS, type NavItem } from "./nav";
import { can, ROLE_LABEL, type Area } from "../domain/roles";
import { Logo, LogoMark } from "../ui/Logo";
import { cx } from "../lib/format";
import { NoticePanel, useMyNotices, useNoticeToasts } from "./notices";
import { Button, Skeleton } from "../ui/kit";
import { kitchenTickets, readyToServe } from "../domain/logic";

/* Gerbang: memuat rumah makan & memastikan perangkat tahu siapa penggunanya */
export function AppGate() {
  const [sp] = useSearchParams();
  const status = useWs((s) => s.status);
  const boot = useWs((s) => s.boot);
  const loc = useLocation();
  const me = useMe();
  useEffect(() => { boot(sp.get("ws")); }, [sp.get("ws")]);
  if (status === "missing") return <Navigate to="/mulai" replace />;
  if (status === "error") return <Centered title="Server belum terjangkau" desc="Periksa koneksi internet, lalu muat ulang halaman ini." action={<Button onClick={() => location.reload()}>Muat ulang</Button>} />;
  if (status !== "ready") return <Loading />;
  if (!me && !loc.pathname.startsWith("/app/masuk")) return <Navigate to="/app/masuk" replace />;
  return <Outlet />;
}

export function Loading() {
  return (
    <div className="grid min-h-dvh place-items-center bg-paper">
      <div className="flex flex-col items-center gap-4">
        <LogoMark size={44} className="anim-pulse" />
        <p className="text-[0.9rem] text-ink-3">Menyiapkan rumah makan…</p>
      </div>
    </div>
  );
}
export function Centered({ title, desc, action }: { title: string; desc?: string; action?: ReactNode }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-paper px-6 text-center">
      <div className="max-w-md">
        <LogoMark size={40} className="mx-auto mb-5" />
        <h1 className="text-[1.75rem] font-semibold">{title}</h1>
        {desc && <p className="mt-2 text-ink-2">{desc}</p>}
        {action && <div className="mt-5">{action}</div>}
      </div>
    </div>
  );
}

/** Bagian yang hanya boleh dibuka peran tertentu */
export function Guard({ area, children }: { area: Area; children: ReactNode }) {
  const me = useMe();
  if (!me) return null;
  if (!can(me.role, area))
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <h1 className="text-[1.75rem] font-semibold">Bagian ini bukan untuk {ROLE_LABEL[me.role].toLowerCase()}</h1>
        <p className="mt-2 text-ink-2">Supaya layarmu tetap ringkas, MaisonGrid hanya menampilkan bagian yang kamu perlukan. Minta pemilik bila butuh akses.</p>
        <Link to="/app" className="mt-5 inline-flex h-11 items-center rounded-md bg-forest px-4 font-semibold text-white">Kembali ke ruang</Link>
      </div>
    );
  return <>{children}</>;
}

function SyncDot() {
  const mode = useWs((s) => s.mode);
  const offline = useWs((s) => s.offline);
  const queue = useWs((s) => s.queue.length);
  const [label, Icon, color] = mode === "local"
    ? ["Tersimpan di perangkat ini", HardDrive, "text-ink-3"]
    : offline ? ["Offline · disimpan sementara", CloudOff, "text-warn"]
    : queue ? ["Menyimpan…", Cloud, "text-ink-3"] : ["Tersinkron", Cloud, "text-ok"];
  return <span title={label} className={cx("inline-flex items-center gap-1.5 text-[0.75rem] font-medium", color)}><Icon size={14} /><span className="hidden xl:inline">{label}</span></span>;
}

/** Hitungan kecil di samping menu: berapa hal yang menunggu peran ini */
export function useBadges() {
  const ws = useWs((s) => s.ws)!;
  return useMemo(() => {
    const tickets = kitchenTickets(ws);
    return {
      pesanan: ws.orders.filter((o) => o.status === "pending").length,
      dapur: tickets.reduce((a, t) => a + t.items.filter((i) => i.status === "queued").length, 0),
      meja: readyToServe(ws).length + ws.tables.filter((t) => t.needsCleaning).length,
      kasir: ws.bills.filter((b) => b.status === "requested").length,
      persediaan: ws.ingredients.filter((i) => i.stock < i.safeMin).length,
    } as Partial<Record<Area, number>>;
  }, [ws]);
}

export function Shell() {
  const ws = useWs((s) => s.ws)!;
  const me = useMe()!;
  const nav = useNavigate();
  const loc = useLocation();
  const [bell, setBell] = useState(false);
  const [more, setMore] = useState(false);
  const viewer = { role: me.role, reader: me.id };
  const { unread } = useMyNotices(viewer);
  useNoticeToasts(viewer);
  const badges = useBadges();
  const items = NAV.filter((n) => can(me.role, n.area));
  const tabs = MOBILE_TABS[me.role].map((a) => items.find((i) => i.area === a)!).filter(Boolean);
  const current = items.slice().sort((a, b) => b.to.length - a.to.length).find((i) => loc.pathname === i.to || loc.pathname.startsWith(i.to + "/"));
  const immersive = loc.pathname === "/app";

  // Pengingat berbasis waktu (masak terlambat, makanan menunggu diantar) — dicek tiap 30 detik
  useEffect(() => {
    const t = setInterval(() => {
      const s = useWs.getState().ws;
      if (!s) return;
      const now = Date.now();
      const due = s.orders.some((o) => o.status === "confirmed" && o.items.some((it) => {
        const m = s.menu.find((x) => x.id === it.menuId);
        return (it.status === "cooking" && !it.lateFlag && it.at.cooking && m && now - it.at.cooking > (m.prepMin + s.settings.lateAfterMin) * 60000) ||
          (it.status === "ready" && !it.waitFlag && it.at.ready && now - it.at.ready > 4 * 60000);
      }));
      if (due) act({ type: "tick" } as any, { silent: true });
    }, 30000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => { setMore(false); setBell(false); }, [loc.pathname]);

  return (
    <div className="min-h-dvh bg-paper">
      <a href="#isi" className="skip-link">Lompat ke isi halaman</a>
      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[256px] flex-col border-r border-line bg-card lg:flex">
        <div className="px-5 pt-5 pb-4">
          <Link to="/app" aria-label="MaisonGrid, ke ruang rumah makan"><Logo size={30} /></Link>
          <p className="mt-3 truncate font-display text-[1.05rem] font-semibold text-ink" title={ws.settings.name}>{ws.settings.name}</p>
          <p className="text-[0.75rem] text-ink-3">{ws.floors.length} lantai · {ws.tables.length} meja</p>
        </div>
        <nav aria-label="Menu utama" className="flex-1 overflow-y-auto px-3 pb-4 scroll-thin">
          {(["ruang", "ops", "usaha", "lain"] as const).map((g) => {
            const list = items.filter((i) => i.group === g && i.area !== "notifikasi");
            if (!list.length) return null;
            return (
              <div key={g} className="mb-3">
                {GROUP_LABEL[g] && <p className="px-2 pt-3 pb-1.5 text-[0.6875rem] font-bold tracking-[0.14em] uppercase text-ink-3">{GROUP_LABEL[g]}</p>}
                {list.map((i) => <SideLink key={i.to} item={i} badge={badges[i.area]} />)}
              </div>
            );
          })}
        </nav>
        <div className="border-t border-line p-3">
          <div className="flex items-center gap-3 rounded-md px-2 py-2">
            <Avatar name={me.name} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[0.875rem] font-semibold">{me.name}</p>
              <p className="text-[0.75rem] text-ink-3">{ROLE_LABEL[me.role]}</p>
            </div>
            <button type="button" onClick={() => nav("/app/masuk")} title="Ganti pengguna" aria-label="Ganti pengguna" className="grid size-9 place-items-center rounded-md text-ink-3 hover:bg-paper-2 hover:text-ink"><LogOut size={17} /></button>
          </div>
        </div>
      </aside>

      <div className="lg:pl-[256px]">
        {/* Bilah atas */}
        <header className={cx("sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur-md pt-safe", immersive && "lg:border-transparent lg:bg-transparent lg:backdrop-blur-none")}>
          <div className="relative flex h-14 items-center gap-3 px-3 md:px-6">
            <Link to="/app" className="lg:hidden" aria-label="Ke ruang rumah makan"><LogoMark size={30} /></Link>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[0.95rem] font-semibold lg:hidden">{current?.label || "MaisonGrid"}</p>
              <p className="hidden truncate text-[0.8125rem] text-ink-3 lg:block">{current?.hint}</p>
            </div>
            <SyncDot />
            <div className="relative">
              <button data-bell type="button" onClick={() => setBell((b) => !b)} aria-label={`Notifikasi${unread ? `, ${unread} belum dibaca` : ""}`} aria-expanded={bell}
                className="relative grid size-10 place-items-center rounded-md text-ink-2 hover:bg-paper-2 hover:text-ink">
                <Bell size={20} />
                {!!unread && <span className="absolute top-1 right-1 min-w-[18px] h-[18px] rounded-full bg-chili px-1 text-center text-[11px] font-bold leading-[18px] text-white num">{unread > 99 ? "99+" : unread}</span>}
              </button>
              <NoticePanel open={bell} onClose={() => setBell(false)} viewer={viewer} />
            </div>
            <button type="button" onClick={() => nav("/app/masuk")} className="lg:hidden" aria-label={`${me.name}, ganti pengguna`}><Avatar name={me.name} /></button>
          </div>
        </header>

        <main id="isi" tabIndex={-1} className={cx(immersive ? "" : "mx-auto w-full max-w-[1280px] px-4 pt-5 pb-28 md:px-6 md:pt-7 lg:pb-12")}>
          <Outlet />
        </main>
      </div>

      {/* Tab bawah HP/tablet */}
      <nav aria-label="Menu cepat" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/95 backdrop-blur-md pb-safe lg:hidden">
        <div className="mx-auto grid max-w-xl grid-cols-5">
          {tabs.map((i) => (
            <NavLink key={i.to} to={i.to} end={i.to === "/app"} className={({ isActive }) => cx("relative flex flex-col items-center gap-0.5 pt-2 pb-1.5 text-[0.6875rem] font-semibold", isActive ? "text-forest" : "text-ink-3")}>
              {({ isActive }) => (<>
                <span className={cx("grid h-7 w-12 place-items-center rounded-full transition-colors", isActive && "bg-forest-soft")}><i.icon size={19} /></span>
                {i.short || i.label}
                {!!badges[i.area] && <span className="absolute top-1 left-1/2 ml-2.5 min-w-[16px] rounded-full bg-chili px-1 text-[10px] leading-4 text-white num">{badges[i.area]}</span>}
              </>)}
            </NavLink>
          ))}
          <button type="button" onClick={() => setMore(true)} className="flex flex-col items-center gap-0.5 pt-2 pb-1.5 text-[0.6875rem] font-semibold text-ink-3">
            <span className="grid h-7 w-12 place-items-center"><MoreHorizontal size={20} /></span>Lainnya
          </button>
        </div>
      </nav>

      {more && (
        <div className="fixed inset-0 z-[96] lg:hidden" role="dialog" aria-modal="true" aria-label="Semua bagian">
          <div className="absolute inset-0 bg-[#141a16]/45 anim-fade" onClick={() => setMore(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-xl bg-card pb-safe anim-sheet">
            <div className="sticky top-0 flex items-center justify-between border-b border-line bg-card px-5 py-3">
              <div className="flex items-center gap-3"><Avatar name={me.name} /><div><p className="text-[0.9rem] font-semibold">{me.name}</p><p className="text-[0.75rem] text-ink-3">{ROLE_LABEL[me.role]} · {ws.settings.name}</p></div></div>
              <button type="button" onClick={() => setMore(false)} aria-label="Tutup" className="grid size-10 place-items-center rounded-md hover:bg-paper-2"><X size={20} /></button>
            </div>
            <ul className="p-2">
              {items.map((i) => (
                <li key={i.to}>
                  <Link to={i.to} className="flex items-center gap-3 rounded-md px-3 py-3 hover:bg-paper">
                    <span className="grid size-9 place-items-center rounded-md bg-paper-2 text-ink-2"><i.icon size={18} /></span>
                    <span className="min-w-0 flex-1"><span className="block text-[0.9375rem] font-semibold">{i.label}</span><span className="block truncate text-[0.8125rem] text-ink-3">{i.hint}</span></span>
                    {!!badges[i.area] && <span className="rounded-full bg-chili px-2 text-[11px] font-bold leading-5 text-white num">{badges[i.area]}</span>}
                    <ChevronRight size={16} className="text-ink-3" />
                  </Link>
                </li>
              ))}
              <li><Link to="/app/masuk" className="flex items-center gap-3 rounded-md px-3 py-3 text-bad hover:bg-bad-soft"><span className="grid size-9 place-items-center rounded-md bg-bad-soft"><LogOut size={18} /></span><span className="text-[0.9375rem] font-semibold">Ganti pengguna</span></Link></li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

function SideLink({ item, badge }: { item: NavItem; badge?: number }) {
  return (
    <NavLink to={item.to} end={item.to === "/app"} className={({ isActive }) => cx("group flex items-center gap-3 rounded-md px-2.5 py-2 text-[0.9rem] font-medium transition-colors", isActive ? "bg-forest text-[#fffdf9]" : "text-ink-2 hover:bg-paper-2 hover:text-ink")}>
      {({ isActive }) => (<>
        <item.icon size={18} className={isActive ? "text-brass-2" : "text-ink-3 group-hover:text-ink-2"} />
        <span className="flex-1 truncate">{item.label}</span>
        {!!badge && <span className={cx("min-w-[20px] rounded-full px-1.5 text-center text-[11px] font-bold leading-5 num", isActive ? "bg-[#fffdf9] text-forest" : "bg-chili text-white")}>{badge}</span>}
      </>)}
    </NavLink>
  );
}

export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const init = name.replace(/^(bu|pak|mas|mbak)\s+/i, "").split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  const hue = [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % 5;
  const bg = ["#1F4A3A", "#A8792E", "#2D5B86", "#B0392A", "#5B4E3A"][hue];
  return <span className="grid shrink-0 place-items-center rounded-full font-semibold text-white" style={{ width: size, height: size, background: bg, fontSize: size * 0.36 }} aria-hidden>{init}</span>;
}

export function PageSkeleton() {
  return <div className="grid gap-4"><Skeleton className="h-10 w-64" /><Skeleton className="h-40" /><Skeleton className="h-64" /></div>;
}
