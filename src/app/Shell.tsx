import { LuxLoader } from "../ui/LuxLoader";
import { Suspense, lazy, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ThemeToggle } from "../ui/theme";
import { LangToggle } from "../ui/lang";
import { Bell, LogOut, MoreHorizontal, CloudOff, Cloud, HardDrive, X, ChevronRight, PanelLeftClose, Pin, PinOff, Crown, Sparkles, Box, Square, Sun, Moon, TreePine } from "lucide-react";
import { create } from "zustand";
import { useMood } from "../world/mood";
import { hasWebGL } from "../world/env";
import { SoundToggle } from "../site/Chrome";
import { useWs, useMe, act } from "../store/ws";
import { NAV, GROUP_LABEL, MOBILE_TABS, TONE, HOME_2D, type NavItem } from "./nav";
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
  if (status === "missing") return <Navigate to="/masuk" replace />;
  if (status === "error") return <Centered title="Server belum terjangkau" desc="Periksa koneksi internet, lalu muat ulang halaman ini." action={<Button onClick={() => location.reload()}>Muat ulang</Button>} />;
  if (status !== "ready") return <Loading />;
  if (!me && !loc.pathname.startsWith("/app/masuk")) return <Navigate to={`/masuk?ws=${useWs.getState().ws!.id}`} replace />;
  return <Outlet />;
}

export function Loading() {
  return <LuxLoader />;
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
        <Link to="/app" className="btn-shine mt-5 inline-flex h-11 items-center rounded-full bg-forest px-5 font-semibold text-[#fff7ec]">Kembali ke ruang</Link>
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
  return <span title={label} role="img" aria-label={label} className={cx("hidden size-9 place-items-center sm:grid", color)}><Icon size={16} /></span>;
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

const SIDE_KEY = "mg:side-pin";
/** open = menu samping disematkan (selalu lebar). Bila tidak, menu tampil sebagai deretan ikon
 *  dan melebar otomatis saat kursor berada di logo / menu, lalu menyempit lagi saat kursor pergi. */
export const useSide = create<{ open: boolean; set: (o: boolean) => void }>((set) => ({
  open: (() => { try { return localStorage.getItem(SIDE_KEY) === "1"; } catch { return false; } })(),
  set: (open) => { try { localStorage.setItem(SIDE_KEY, open ? "1" : "0"); } catch {} set({ open }); },
}));
const LAST_KEY = "mg:last2d";
const VIEW_KEY = "mg:view";
/** Mode tampilan: 3D = ruang 3D selalu di belakang, halaman fitur terbuka sebagai panel di atasnya; 2D = halaman kerja biasa. */
export const useView = create<{ view: "3d" | "2d"; set: (v: "3d" | "2d") => void }>((set) => ({
  view: (() => { try { return localStorage.getItem(VIEW_KEY) === "2d" ? "2d" : "3d"; } catch { return "3d"; } })(),
  set: (view) => { try { localStorage.setItem(VIEW_KEY, view); } catch {} set({ view }); },
}));
const Room = lazy(() => import("./pages/Room"));

/** Halaman indeks /app: di mode 2D langsung ke halaman kerja terakhir. */
export function AppIndex() {
  const view = useView((s) => s.view);
  const me = useMe()!;
  const gl = useMemo(hasWebGL, []);
  if (view === "3d" && gl) return null; // ruang 3D digambar oleh Shell
  if (!gl) return <Suspense fallback={null}><Room /></Suspense>;
  let last = HOME_2D[me.role];
  try { last = localStorage.getItem(LAST_KEY) || last; } catch {}
  return <Navigate to={last} replace />;
}

/** Ubin ikon berwarna (warna khas tiap bagian). */
export function IconTile({ area, icon: I, active, size = 34 }: { area: Area; icon: NavItem["icon"]; active?: boolean; size?: number }) {
  const [soft, ink, grad] = TONE[area] || TONE.ruang;
  return (
    <span className={cx("icon-tile grid shrink-0 place-items-center rounded-[10px] transition-all duration-300", active && "is-on shadow-[0_6px_14px_-6px_rgba(74,15,36,.55)]")}
      style={{ width: size, height: size, background: active ? grad : soft, color: active ? "#fff" : ink, ["--tile-soft" as any]: soft, ["--tile-ink" as any]: ink }}>
      <I size={Math.round(size * 0.5)} strokeWidth={2.1} />
    </span>
  );
}

export function Shell() {
  const ws = useWs((s) => s.ws)!;
  const me = useMe()!;
  const nav = useNavigate();
  const loc = useLocation();
  const [bell, setBell] = useState(false);
  const [more, setMore] = useState(false);
  const side = useSide();
  const viewer = { role: me.role, reader: me.id };
  const { unread } = useMyNotices(viewer);
  useNoticeToasts(viewer);
  const badges = useBadges();
  const items = NAV.filter((n) => can(me.role, n.area));
  const tabs = MOBILE_TABS[me.role].map((a) => items.find((i) => i.area === a)!).filter(Boolean);
  const current = items.slice().sort((a, b) => b.to.length - a.to.length).find((i) => loc.pathname === i.to || loc.pathname.startsWith(i.to + "/"));
  const gl = useMemo(hasWebGL, []);
  const view = useView((s) => s.view);
  const setView = useView((s) => s.set);
  const view3d = gl && view === "3d";
  const panel = view3d && loc.pathname !== "/app";
  const immersive = view3d;
  const home2d = HOME_2D[me.role];
  const logout = useWs((s) => s.logout);
  const signOut = async () => { const id = useWs.getState().ws?.id; await logout(); nav(`/masuk${id ? `?ws=${id}` : ""}`, { replace: true }); };

  // ingat halaman fitur terakhir supaya tombol 2D kembali ke sana
  useEffect(() => { if (loc.pathname !== "/app") try { localStorage.setItem(LAST_KEY, loc.pathname); } catch {} }, [loc.pathname]);
  const go2d = () => { setView("2d"); if (loc.pathname === "/app") { let last = home2d; try { last = localStorage.getItem(LAST_KEY) || home2d; } catch {} const fokus = new URLSearchParams(loc.search).get("fokus"); const f = fokus && items.find((i) => i.area === fokus); nav(f && f.to !== "/app" ? f.to : last); } };
  // kembali ke 3D: halaman yang sedang dibuka tetap terbuka sebagai panel di atas ruang 3D (kamera tidak melompat)
  const go3d = () => { setView("3d"); };
  /** "Ruang rumah makan" selalu membuka tampilan 3D; bagian lain terbuka sebagai panel bila sedang 3D. */
  const pick = (i: NavItem) => (e: React.MouseEvent) => {
    if (i.area !== "ruang" || e.metaKey || e.ctrlKey) return;
    if (gl) setView("3d");
  };
  const closePanel = () => nav("/app");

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
      const bk = (s.bookings || []).some((b) => b.status === "booked" && ((!(b.reminded || []).includes("soon") && now >= b.at - 3600e3 && now < b.at) || (!(b.reminded || []).includes("late") && now >= b.at + 15 * 60000)));
      if (due || bk) act({ type: "tick" } as any, { silent: true });
    }, 30000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => { setMore(false); setBell(false); }, [loc.pathname]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "\\" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); side.set(!side.open); } };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [side]);

  const sideOpen = side.open;
  // melebar saat kursor di logo (langsung) atau di deretan ikon (setelah jeda singkat), menyempit saat kursor pergi
  const [hover, setHover] = useState(false);
  const hoverT = useRef<number>(0);
  const hoverIn = (delay: number) => { clearTimeout(hoverT.current); if (delay) hoverT.current = window.setTimeout(() => setHover(true), delay); else setHover(true); };
  const hoverOut = () => { clearTimeout(hoverT.current); hoverT.current = window.setTimeout(() => setHover(false), 220); };
  useEffect(() => () => clearTimeout(hoverT.current), []);
  useEffect(() => { setHover(false); }, [loc.pathname]);
  const wide = sideOpen || hover;
  return (
    <div className="min-h-dvh bg-paper">
      <a href="#isi" className="skip-link">Lompat ke isi halaman</a>
      {/* Sidebar desktop: deretan ikon yang melebar saat kursor di logo / menu, atau disematkan */}
      <aside aria-label="Menu samping" onMouseEnter={() => hoverIn(380)} onMouseLeave={hoverOut} onFocus={() => hoverIn(0)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) hoverOut(); }}
        className={cx("side-rail fixed inset-y-0 left-0 z-40 hidden flex-col overflow-hidden border-r border-line bg-[linear-gradient(180deg,var(--color-card),var(--color-paper-2))] transition-[width,box-shadow] duration-[420ms] ease-[cubic-bezier(.22,1,.36,1)] lg:flex",
          wide ? "w-[272px]" : "w-[76px]", wide && !sideOpen && "shadow-[24px_0_60px_-30px_rgba(40,8,20,.55)]")} data-wide={wide || undefined}>
        <div className="side-head flex h-[68px] shrink-0 items-center justify-between pr-3 pl-[21px]" onMouseEnter={() => hoverIn(0)}>
          <Link to="/app" aria-label="MaisonGrid, ke ruang rumah makan" className="flex shrink-0 items-center gap-2.5"><LogoMark size={34} />
            <span aria-hidden className={cx("flex items-center font-display text-[1.6rem] leading-none font-semibold tracking-[-0.012em] whitespace-nowrap text-forest transition-[opacity,transform] duration-300", wide ? "opacity-100" : "-translate-x-2 opacity-0")}>Maison<span className="font-medium text-[#a87a35] italic">Grid</span></span></Link>
          <button type="button" onClick={() => side.set(!sideOpen)} tabIndex={wide ? 0 : -1} title={sideOpen ? "Lepas sematan: menu menyempit saat kursor pergi (Ctrl+\\)" : "Sematkan menu agar selalu terbuka (Ctrl+\\)"} aria-label={sideOpen ? "Lepas sematan menu samping" : "Sematkan menu samping"} aria-pressed={sideOpen}
            className={cx("grid size-9 shrink-0 place-items-center rounded-full text-ink-3 transition-[opacity,background-color,color] duration-300 hover:bg-paper-2 hover:text-forest", wide ? "opacity-100" : "pointer-events-none opacity-0")}>{sideOpen ? <PinOff size={17} /> : <Pin size={17} />}</button>
        </div>
        <div className={cx("grid transition-[grid-template-rows,opacity] duration-[420ms] ease-[cubic-bezier(.22,1,.36,1)]", wide ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")} aria-hidden={!wide}>
          <div className="min-h-0 overflow-hidden">
            <div className="mx-4 mt-1 mb-2 w-[240px] rounded-2xl border border-line bg-forest-soft p-4">
              <p className="truncate font-display text-[1.15rem] font-medium" title={ws.settings.name}>{ws.settings.name}</p>
              <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[0.75rem] text-ink-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#fff7ec] px-2 py-0.5 font-semibold text-[#94692a] ring-1 ring-[#efdcb6]"><Crown size={11} />{ROLE_LABEL[me.role]}</span>
                {ws.floors.length} lantai · {ws.tables.length} meja
              </p>
              {ws.demo && <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-forest px-2.5 py-0.5 text-[0.6875rem] font-semibold tracking-wide text-[#fff7ec]"><Sparkles size={11} />Mode coba · data contoh</p>}
            </div>
          </div>
        </div>
        <nav aria-label="Menu utama" className="side-nav min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-3 pt-2 pb-4 scroll-thin">
          {(["ruang", "ops", "usaha", "lain"] as const).map((g, gi) => {
            const list = items.filter((i) => i.group === g && i.area !== "notifikasi");
            if (!list.length) return null;
            return (
              <div key={g} className="mb-1.5">
                {gi > 0 && <div className="side-sep relative h-8">
                  <span aria-hidden className={cx("absolute top-1/2 left-3 h-px w-7 bg-line-2 transition-opacity duration-300", wide ? "opacity-0" : "opacity-100")} />
                  {GROUP_LABEL[g] && <p className={cx("absolute bottom-1 left-3 text-[0.66rem] font-semibold tracking-[0.2em] whitespace-nowrap uppercase text-ink-3 transition-opacity duration-300", wide ? "opacity-100" : "opacity-0")}>{GROUP_LABEL[g]}</p>}
                </div>}
                <div className="grid gap-0.5">{list.map((i) => <SideLink key={i.to} item={i} badge={badges[i.area]} onClick={pick(i)} wide={wide} focused={immersive && new URLSearchParams(loc.search).get("fokus") === i.area} />)}</div>
              </div>
            );
          })}
        </nav>
        <div className="side-foot border-t border-line px-3 py-3">
          <div className="flex w-[248px] items-center gap-3 rounded-xl px-1 py-1">
            <span title={wide ? undefined : `${me.name} · ${ROLE_LABEL[me.role]}`}><Avatar name={me.name} /></span>
            <div className={cx("min-w-0 flex-1 transition-opacity duration-300", wide ? "opacity-100" : "opacity-0")}>
              <p className="truncate text-[0.875rem] font-semibold">{me.name}</p>
              <p className="text-[0.75rem] text-ink-3">{ROLE_LABEL[me.role]}</p>
            </div>
            <button type="button" onClick={signOut} tabIndex={wide ? 0 : -1} title="Keluar" aria-label="Keluar dari akun" className="grid size-9 place-items-center rounded-full text-ink-3 hover:bg-paper-2 hover:text-ink"><LogOut size={17} /></button>
          </div>
        </div>
      </aside>

      <div className={cx("transition-[padding] duration-[420ms] ease-[cubic-bezier(.22,1,.36,1)]", sideOpen ? "lg:pl-[272px]" : "lg:pl-[76px]")}>
        {/* Bilah atas */}
        <header className={cx("z-30 pt-safe", immersive ? "absolute inset-x-0 top-0 lg:pointer-events-none" : "sticky top-0 border-b border-[#ead9c4]/80 bg-paper/85 backdrop-blur-xl")} style={immersive && sideOpen ? undefined : undefined}>
          <div className={cx("relative flex h-16 items-center gap-2 px-3 md:px-5", immersive && "lg:pt-2")}>
            <Link to="/app" className="lg:hidden" aria-label="Ke ruang rumah makan"><LogoMark size={30} /></Link>
            <div className="min-w-0 flex-1">
              {!immersive && <p className="hidden truncate text-[0.95rem] font-semibold min-[420px]:block lg:hidden">{current?.label || "MaisonGrid"}</p>}
              {!immersive && <p className="hidden truncate text-[0.8125rem] text-ink-3 lg:block">{current?.hint}</p>}
            </div>
            <div className={cx("pointer-events-auto flex items-center gap-1 rounded-full p-1", immersive ? "border border-[#ead9c4] bg-[#fffaf3]/92 shadow-[0_10px_30px_-16px_rgba(74,15,36,.6)] backdrop-blur-xl" : "")}>
              <ViewSwitch is3d={immersive} on3d={go3d} on2d={go2d} />
              <span className="mx-1 hidden h-6 w-px bg-[#e6d3bb] sm:block" />
              <MoodButtons />
              <SoundToggle className="hidden size-9 sm:grid" />
              <div className="relative">
                <button data-bell type="button" onClick={() => setBell((b) => !b)} aria-label={`Notifikasi${unread ? `, ${unread} belum dibaca` : ""}`} aria-expanded={bell}
                  className="relative grid size-9 place-items-center rounded-full text-ink-2 transition-colors hover:bg-[#f4e6d6] hover:text-[#4a0f24]">
                  <Bell size={18} />
                  {!!unread && <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] rounded-full bg-chili px-1 text-center text-[11px] font-bold leading-[18px] text-white num">{unread > 99 ? "99+" : unread}</span>}
                </button>
                <NoticePanel open={bell} onClose={() => setBell(false)} viewer={viewer} />
              </div>
              <button type="button" onClick={() => setMore(true)} className="lg:hidden" aria-label={`${me.name}, menu akun`}><Avatar name={me.name} size={32} /></button>
            </div>
          </div>
        </header>

        {view3d ? (
          <>
            <div className="anim-fade"><Suspense fallback={<div className="h-dvh" />}><Room panel={panel} /></Suspense></div>
            {panel && <FeaturePanel item={current} side={sideOpen} onClose={closePanel}><Outlet /></FeaturePanel>}
            {!panel && <Outlet />}
          </>
        ) : (
          <main id="isi" tabIndex={-1} className="page-in mx-auto w-full max-w-[1280px] px-4 pt-5 pb-28 md:px-6 md:pt-7 lg:pb-12">
            <Outlet />
          </main>
        )}
      </div>

      {/* Tab bawah HP/tablet */}
      <nav aria-label="Menu cepat" className="fixed inset-x-0 bottom-0 z-40 border-t border-[#ead9c4] bg-[#fffaf3]/95 backdrop-blur-md pb-safe lg:hidden">
        <div className="mx-auto grid max-w-xl grid-cols-5">
          {tabs.map((i) => (
            <NavLink key={i.to} to={i.to} end={i.to === "/app"} onClick={pick(i)} className={({ isActive }) => cx("relative flex flex-col items-center gap-0.5 pt-2 pb-1.5 text-[0.6875rem] font-semibold", isActive ? "text-[#4a0f24]" : "text-ink-3")}>
              {({ isActive }) => (<>
                <IconTile area={i.area} icon={i.icon} active={isActive} size={30} />
                {i.short || i.label}
                {!!badges[i.area] && <span className="absolute top-1 left-1/2 ml-2.5 min-w-[16px] rounded-full bg-chili px-1 text-[10px] leading-4 text-white num">{badges[i.area]}</span>}
              </>)}
            </NavLink>
          ))}
          <button type="button" onClick={() => setMore(true)} className="flex flex-col items-center gap-0.5 pt-2 pb-1.5 text-[0.6875rem] font-semibold text-ink-3">
            <span className="grid size-[30px] place-items-center rounded-[10px] bg-[#f1e7da]"><MoreHorizontal size={18} /></span>Lainnya
          </button>
        </div>
      </nav>

      {more && (
        <div className="fixed inset-0 z-[96] lg:hidden" role="dialog" aria-modal="true" aria-label="Semua bagian">
          <div className="absolute inset-0 bg-[#1d1418]/45 anim-fade" onClick={() => setMore(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-3xl bg-[#fffaf3] pb-safe anim-sheet">
            <div className="sticky top-0 flex items-center justify-between border-b border-line bg-[#fffaf3] px-5 py-3">
              <div className="flex items-center gap-3"><Avatar name={me.name} /><div><p className="text-[0.9rem] font-semibold">{me.name}</p><p className="text-[0.75rem] text-ink-3">{ROLE_LABEL[me.role]} · {ws.settings.name}</p></div></div>
              <div className="flex items-center gap-1"><LangToggle /><button type="button" onClick={() => setMore(false)} aria-label="Tutup" className="grid size-10 place-items-center rounded-full hover:bg-paper-2"><X size={20} /></button></div>
            </div>
            <ul className="grid grid-cols-1 gap-1 p-2">
              {items.map((i) => (
                <li key={i.to}>
                  <Link to={i.to} onClick={pick(i)} className="flex items-center gap-3 rounded-2xl px-3 py-2.5 hover:bg-paper">
                    <IconTile area={i.area} icon={i.icon} size={38} />
                    <span className="min-w-0 flex-1"><span className="block text-[0.9375rem] font-semibold">{i.label}</span><span className="block truncate text-[0.8125rem] text-ink-3">{i.hint}</span></span>
                    {!!badges[i.area] && <span className="rounded-full bg-chili px-2 text-[11px] font-bold leading-5 text-white num">{badges[i.area]}</span>}
                    <ChevronRight size={16} className="text-ink-3" />
                  </Link>
                </li>
              ))}
              <li><button type="button" onClick={signOut} className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-bad hover:bg-bad-soft"><span className="grid size-[38px] place-items-center rounded-[10px] bg-bad-soft"><LogOut size={18} /></span><span className="text-[0.9375rem] font-semibold">Keluar</span></button></li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

/** Panel halaman fitur di atas ruang 3D: ruang tetap hidup di belakang (termasuk mode jalan). Esc / ✕ untuk menutup. */
function FeaturePanel({ item, side, onClose, children }: { item?: NavItem; side: boolean; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector("[role=dialog][aria-modal=true]")) onClose(); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <section aria-label={item?.label || "Panel"} style={{ ["--side" as any]: side ? "272px" : "76px" }} className="fixed inset-x-0 top-[64px] bottom-[64px] z-[35] flex flex-col overflow-hidden border-t border-line bg-paper shadow-[0_30px_90px_-30px_rgba(22,11,17,.75)] anim-panel lg:top-[72px] lg:right-3 lg:bottom-3 lg:left-[calc(var(--side)+12px)] lg:rounded-[24px] lg:border lg:transition-[left] lg:duration-[420ms] lg:ease-[cubic-bezier(.22,1,.36,1)]">
      <div className="flex shrink-0 items-center gap-3 border-b border-[#ead9c4] bg-[linear-gradient(180deg,#fffaf3,#fbf2e6)] px-4 py-2.5 md:px-6">
        {item && <IconTile area={item.area} icon={item.icon} active size={32} />}
        <div className="min-w-0 flex-1"><p className="truncate font-display text-[1.15rem] leading-tight italic">{item?.label}</p><p className="hidden truncate text-[0.75rem] text-ink-3 sm:block">Ruang 3D tetap berjalan di belakang · Esc untuk menutup</p></div>
        <button type="button" onClick={onClose} aria-label="Tutup panel, kembali ke ruang 3D" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line-2 bg-card px-3 text-[0.8125rem] font-semibold text-ink-2 transition-colors hover:border-forest hover:bg-forest-soft hover:text-forest"><X size={16} /><span className="hidden sm:inline">Tutup</span></button>
      </div>
      <main id="isi" tabIndex={-1} className="panel-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain scroll-thin">
        <div className="mx-auto w-full max-w-[1180px] px-4 pt-5 pb-10 md:px-6">{children}</div>
      </main>
    </section>
  );
}

/** Tombol 3D / 2D: 3D = ruang rumah makan, 2D = halaman kerja biasa. */
function ViewSwitch({ is3d, on3d, on2d }: { is3d: boolean; on3d: () => void; on2d: () => void }) {
  const gl = useMemo(hasWebGL, []);
  return (
    <div role="radiogroup" aria-label="Tampilan" className="relative inline-flex rounded-full bg-[#f1e4d4] p-0.5">
      <span aria-hidden className={cx("absolute inset-y-0.5 w-[calc(50%-2px)] rounded-full bg-forest shadow-[0_4px_12px_-6px_rgba(122,31,58,.9)] transition-transform duration-300 ease-[cubic-bezier(.22,1,.36,1)]", is3d ? "translate-x-0.5" : "translate-x-[calc(100%+2px)]")} />
      <button type="button" role="radio" aria-checked={is3d} disabled={!gl} onClick={on3d} className={cx("relative z-10 inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[0.8125rem] font-semibold transition-colors disabled:opacity-40", is3d ? "text-[#fff7ec]" : "text-ink-2")}><Box size={15} />3D</button>
      <button type="button" role="radio" aria-checked={!is3d} onClick={on2d} className={cx("relative z-10 inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[0.8125rem] font-semibold transition-colors", !is3d ? "text-[#fff7ec]" : "text-ink-2")}><Square size={14} />2D</button>
    </div>
  );
}

function MoodButtons() {
  const { xmas, set } = useMood();
  return (
    <>
      <span className="hidden sm:contents"><LangToggle /></span>
      <ThemeToggle />
      <button type="button" onClick={() => set({ xmas: !xmas })} aria-pressed={xmas} title={xmas ? "Dekorasi Natal: nyala" : "Dekorasi Natal: mati"} aria-label={xmas ? "Matikan dekorasi Natal" : "Nyalakan dekorasi Natal"} className={cx("grid size-9 place-items-center rounded-full transition-colors", xmas ? "bg-[#1f5a3c] text-[#ffe2a8]" : "text-ink-2 hover:bg-[#f4e6d6]")}><TreePine size={17} /></button>
    </>
  );
}

function SideLink({ item, badge, onClick, focused, wide }: { item: NavItem; badge?: number; onClick?: (e: React.MouseEvent) => void; focused?: boolean; wide: boolean }) {
  return (
    <NavLink to={item.to} end={item.to === "/app"} onClick={onClick} title={wide ? undefined : item.label} aria-label={wide ? undefined : `${item.label}${badge ? `, ${badge} baru` : ""}`}
      className={({ isActive }) => cx("side-link group relative flex h-11 items-center gap-3 overflow-hidden rounded-xl px-[7px] text-[0.9rem] font-medium whitespace-nowrap transition-[width,background-color,color,box-shadow] duration-[420ms] ease-[cubic-bezier(.22,1,.36,1)]", wide ? "w-[248px]" : "w-[48px]",
        isActive || focused ? "bg-card text-forest shadow-[0_6px_18px_-12px_rgba(74,15,36,.6),inset_0_0_0_1px_var(--color-line-2)]" : "text-ink-2 hover:bg-card/70 hover:text-ink")}>
      {({ isActive }) => (<>
        <span className="relative"><IconTile area={item.area} icon={item.icon} active={isActive || focused} />
          {!!badge && !wide && <span className="absolute -top-1 -right-1 min-w-[17px] rounded-full bg-chili px-1 text-center text-[10px] font-bold leading-[17px] text-white ring-2 ring-card num">{badge > 99 ? "99+" : badge}</span>}
        </span>
        <span className={cx("flex-1 truncate transition-[opacity,transform] duration-300", wide ? "translate-x-0 opacity-100" : "-translate-x-1 opacity-0")}>{item.label}</span>
        {!!badge && <span className={cx("mr-1 min-w-[22px] rounded-full bg-chili px-1.5 text-center text-[11px] font-bold leading-5 text-white transition-opacity duration-300 num", wide ? "opacity-100" : "opacity-0")}>{badge}</span>}
      </>)}
    </NavLink>
  );
}

export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const init = name.replace(/^(bu|pak|mas|mbak)\s+/i, "").split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  const hue = [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % 5;
  const bg = ["linear-gradient(135deg,#a6354f,#5e1429)", "linear-gradient(135deg,#d6a956,#8c6420)", "linear-gradient(135deg,#5b78c9,#2f4a95)", "linear-gradient(135deg,#3f9a7d,#1f6450)", "linear-gradient(135deg,#9a62c4,#5f3388)"][hue];
  return <span className="grid shrink-0 place-items-center rounded-full font-semibold text-white ring-2 ring-[#fff7ec]" style={{ width: size, height: size, background: bg, fontSize: size * 0.36 }} aria-hidden>{init}</span>;
}

export function PageSkeleton() {
  return <div className="grid gap-4"><Skeleton className="h-10 w-64" /><Skeleton className="h-40" /><Skeleton className="h-64" /></div>;
}
