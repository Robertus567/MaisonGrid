import { StrictMode, Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes, useLocation, Navigate } from "react-router-dom";
import { useEffect } from "react";
import "./styles/index.css";
import { AppGate, Shell, Guard, Loading, PageSkeleton, Centered, AppIndex } from "./app/Shell";
import { Toaster, LinkButton } from "./ui/kit";
import { OfflineBar } from "./ui/OfflineBar";
import { installTapSound } from "./lib/sfx";
import { startLang } from "./ui/lang";
startLang();

installTapSound();

const Landing = lazy(() => import("./site/Landing"));
const Features = lazy(() => import("./site/Features"));
const Guide = lazy(() => import("./site/Guide"));
const Faq = lazy(() => import("./site/Faq"));
const ChibiLab = import.meta.env.DEV ? lazy(() => import("./dev/ChibiLab")) : null;
const TryDemo = lazy(() => import("./app/pages/Start").then((m) => ({ default: m.TryDemo })));
const Auth = lazy(() => import("./app/pages/Auth"));
const Dashboard = lazy(() => import("./app/pages/Dashboard"));
const Orders = lazy(() => import("./app/pages/Orders"));
const Kitchen = lazy(() => import("./app/pages/Kitchen"));
const Tables = lazy(() => import("./app/pages/Tables"));
const Cashier = lazy(() => import("./app/pages/Cashier"));
const Menu = lazy(() => import("./app/pages/Menu"));
const Stock = lazy(() => import("./app/pages/Stock"));

const Finance = lazy(() => import("./app/pages/Finance"));
const Team = lazy(() => import("./app/pages/Team"));
const SettingsPage = lazy(() => import("./app/pages/Settings"));
const Notifications = lazy(() => import("./app/pages/Notifications"));
const SiteEditor = lazy(() => import("./builder/SiteEditor"));
const Guest = lazy(() => import("./guest/Guest"));
const PublicSite = lazy(() => import("./builder/PublicSite"));

/** alamat lama /app/masuk?ws=… (QR undangan staf) diteruskan ke halaman masuk baru */
function ToAuth() {
  const { search } = useLocation();
  return <Navigate to={`/masuk${search}`} replace />;
}

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { if (!location.hash) window.scrollTo(0, 0); }, [pathname]);
  return null;
}

const P = (C: any, area?: any) => (
  <Suspense fallback={<PageSkeleton />}>{area ? <Guard area={area}><C /></Guard> : <C />}</Suspense>
);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <ScrollTop />
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/fitur" element={<Features />} />
          <Route path="/panduan" element={<Guide />} />
          <Route path="/faq" element={<Faq />} />
          {ChibiLab && <Route path="/lab/chibi" element={<ChibiLab />} />}
          <Route path="/masuk" element={<Auth />} />
          <Route path="/daftar" element={<Navigate to="/masuk?daftar=1" replace />} />
          <Route path="/mulai" element={<Navigate to="/masuk" replace />} />
          <Route path="/coba" element={<TryDemo />} />
          <Route path="/coba/staf" element={<TryDemo staff />} />
          <Route path="/tamu/:id/*" element={<Guest />} />
          <Route path="/s/:slug" element={<PublicSite />} />
          <Route path="/s/:slug/:page" element={<PublicSite />} />
          <Route path="/app" element={<AppGate />}>
            <Route path="masuk" element={<ToAuth />} />
            <Route path="website" element={<Guard area="website"><SiteEditor /></Guard>} />
            <Route element={<Shell />}>
              <Route index element={<AppIndex />} />
              <Route path="ringkasan" element={P(Dashboard, "ringkasan")} />
              <Route path="pesanan" element={P(Orders, "pesanan")} />
              <Route path="dapur" element={P(Kitchen, "dapur")} />
              <Route path="meja" element={P(Tables, "meja")} />
              <Route path="kasir" element={P(Cashier, "kasir")} />
              <Route path="menu" element={P(Menu, "menu")} />
              <Route path="persediaan" element={P(Stock, "persediaan")} />
              <Route path="belanja" element={<Navigate to="/app/persediaan?tab=belanja" replace />} />
              <Route path="keuangan" element={P(Finance, "keuangan")} />
              <Route path="tim" element={P(Team, "tim")} />
              <Route path="pengaturan" element={P(SettingsPage, "pengaturan")} />
              <Route path="notifikasi" element={P(Notifications, "notifikasi")} />
            </Route>
          </Route>
          <Route path="*" element={<Centered title="Halaman tidak ditemukan" desc="Alamat ini tidak ada di MaisonGrid." action={<LinkButton to="/">Ke beranda</LinkButton>} />} />
        </Routes>
      </Suspense>
      <Toaster />
      <OfflineBar />
    </BrowserRouter>
  </StrictMode>
);
