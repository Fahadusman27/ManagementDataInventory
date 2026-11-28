import React, { useState, useEffect, useRef } from "react";
import "./index.css";
import { AuthProvider, useAuth } from "./shared/context/AuthContext";
import { ThemeProvider } from "./shared/context/ThemeContext";
import { DateRangeProvider } from "./shared/context/DateRangeContext";
import { PresentationProvider, usePresentation } from "./shared/context/PresentationContext";
import Sidebar from "./shared/components/Sidebar";
import Topbar from "./shared/components/Topbar";
import PresentTopbar from "./shared/components/PresentTopbar";
import SEO from "./shared/components/SEO";

// ── Code Splitting via React.lazy untuk memangkas TBT & bundle size awal ──
const FGRollPage = React.lazy(() => import("./features/fg-roll/pages/FGRollPage"));
const FGSheeterPage = React.lazy(() => import("./features/fg-sheeter/pages/FGSheeterPage"));
const RawMaterialPage = React.lazy(() => import("./features/stock/pages/RawMaterialPage"));
const SparepartsPage = React.lazy(() => import("./features/stock/pages/SparepartsPage"));
const ChemicalPage = React.lazy(() => import("./features/stock/pages/ChemicalPage"));
const FuelPage = React.lazy(() => import("./features/stock/pages/FuelPage"));
const FinishingMaterialPage = React.lazy(() => import("./features/stock/pages/FinishingMaterialPage"));
const GeneralMaterialPage = React.lazy(() => import("./features/stock/pages/GeneralMaterialPage"));
const LoginPage = React.lazy(() => import("./features/auth/pages/LoginPage"));

// Loading Fallback untuk Suspense saat memuat chunk halaman on-demand
function PageLoadingFallback() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 space-y-4 min-h-[400px]">
      <div className="w-10 h-10 border-3 border-brand-blue/20 border-t-brand-blue rounded-full animate-spin" />
      <span className="text-xs font-medium text-slate-500 dark:text-slate-400 animate-pulse">
        Memuat modul...
      </span>
    </div>
  );
}

function LoginLoadingFallback() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-slate-950 text-white">
      <div className="w-10 h-10 border-3 border-blue-500/20 border-t-blue-500 rounded-full animate-spin" />
    </div>
  );
}

const PAGES = {
  "produk-a": { Component: FGRollPage, title: "Produk Jadi A", subtitle: "Distribusi Unit Utama" },
  "produk-b": { Component: FGSheeterPage, title: "Produk Jadi B", subtitle: "Distribusi Kemasan & Palet" },
  "bahan-baku": { Component: RawMaterialPage, title: "Bahan Baku", subtitle: "Material Produksi Utama" },
  "bahan-penunjang": { Component: ChemicalPage, title: "Bahan Penunjang", subtitle: "Material Khusus" },
  "energi-bbm": { Component: FuelPage, title: "Energi & BBM", subtitle: "Pasokan Energi & Bahan Bakar" },
  "material-kemas": { Component: FinishingMaterialPage, title: "Material Kemas", subtitle: "Material Pengemasan Akhir" },
  "material-umum": { Component: GeneralMaterialPage, title: "Material Umum", subtitle: "Kebutuhan Operasional" },
  "suku-cadang": { Component: SparepartsPage, title: "Suku Cadang", subtitle: "Pemeliharaan & Komponen" },
  login: { Component: LoginPage, title: "Login", subtitle: "Autentikasi Pengguna" },
};

const DEFAULT_PAGE = "produk-a";

function isDashboardPage(pageId) {
  return Boolean(pageId && pageId !== "login" && PAGES[pageId]);
}

function parseRouteFromPath(pathname) {
  const segments = (pathname || "/").split("/").filter(Boolean);
  if (segments.length >= 2) {
    try {
      const candidatePage = decodeURIComponent(segments[1]);
      if (isDashboardPage(candidatePage)) {
        return {
          userId: decodeURIComponent(segments[0]),
          pageId: candidatePage,
        };
      }
    } catch {
      // Abaikan URI malformed dan kembali ke default
    }
  }
  return { userId: "", pageId: DEFAULT_PAGE };
}

function buildUserRoutePath(userId, pageId) {
  const safeId = encodeURIComponent(String(userId || "").trim());
  const safePage = isDashboardPage(pageId) ? pageId : DEFAULT_PAGE;
  return `/${safeId}/${safePage}`;
}

function PresentationScaleWrapper({ active, children }) {
  const containerRef = useRef(null);
  const contentRef = useRef(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    if (!active) {
      setScale(1);
      return;
    }

    const handleFit = () => {
      if (!containerRef.current || !contentRef.current) return;
      const availableHeight = containerRef.current.clientHeight;
      const contentHeight = contentRef.current.scrollHeight;

      if (availableHeight > 0 && contentHeight > 0) {
        // Berikan margin kecil (12px) agar tidak mepet batas atas/bawah
        const targetScale = (availableHeight - 12) / contentHeight;
        if (targetScale < 1) {
          setScale(Math.max(0.4, Number(targetScale.toFixed(3))));
        } else {
          setScale(1);
        }
      }
    };

    handleFit();
    const rafId = requestAnimationFrame(handleFit);
    const timeoutId = setTimeout(handleFit, 150);

    const ro = new ResizeObserver(() => {
      handleFit();
    });

    if (contentRef.current) ro.observe(contentRef.current);
    if (containerRef.current) ro.observe(containerRef.current);
    window.addEventListener("resize", handleFit);

    // Kunci total scrolling saat dalam mode presentasi dengan native non-passive listener
    // agar e.preventDefault() sah dan tidak memicu error 'passive event listener' di browser
    const container = containerRef.current;
    const handleWheel = (e) => {
      e.preventDefault();
    };

    if (container) {
      container.addEventListener("wheel", handleWheel, { passive: false });
    }

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timeoutId);
      ro.disconnect();
      window.removeEventListener("resize", handleFit);
      if (container) {
        container.removeEventListener("wheel", handleWheel);
      }
    };
  }, [active]);

  if (!active) {
    return (
      <div className="flex-1 overflow-y-auto overflow-x-hidden">
        {children}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="w-full h-full flex-1 min-h-0 overflow-hidden flex flex-col items-center justify-start p-1 sm:p-2 bg-gradient-to-br from-slate-50 via-white to-slate-100 dark:from-[#0B1220] dark:via-[#12181F] dark:to-[#0F172A] select-none overscroll-none touch-none"
    >
      <div
        ref={contentRef}
        style={{
          transform: `scale(${scale})`,
          transformOrigin: "top center",
          width: scale < 1 ? `${(1 / scale) * 100}%` : "100%",
        }}
        className="w-full transition-transform duration-150 ease-out"
      >
        {children}
      </div>
    </div>
  );
}

function AppContent() {
  const [activePage, setActivePage] = useState(() =>
    typeof window !== "undefined" ? parseRouteFromPath(window.location.pathname).pageId : DEFAULT_PAGE
  );
  // Default: terbuka di desktop (>=1024px), tertutup di mobile/tablet
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    if (typeof window !== "undefined") {
      return window.innerWidth < 1024;
    }
    return false;
  });
  const { presentMode, setPresentMode } = usePresentation();
  const { user, isAuthenticated, isCheckingSession } = useAuth();

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) setSidebarCollapsed(true);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Sinkronisasi route browser: /login saat belum login, /{id}/{halaman} saat sudah login
  useEffect(() => {
    if (typeof window === "undefined" || isCheckingSession) return;

    if (!isAuthenticated) {
      if (window.location.pathname !== "/login") {
        window.history.replaceState(null, "", "/login");
      }
      return;
    }

    const targetPath = buildUserRoutePath(user?.nomorID, activePage);
    if (window.location.pathname !== targetPath) {
      window.history.replaceState({ pageId: activePage }, "", targetPath);
    }
  }, [isCheckingSession, isAuthenticated, user?.nomorID, activePage]);

  // Dukungan tombol Back/Forward browser
  useEffect(() => {
    if (typeof window === "undefined") return;
    const handlePopState = () => {
      if (isCheckingSession) return;
      if (!isAuthenticated) {
        if (window.location.pathname !== "/login") {
          window.history.replaceState(null, "", "/login");
        }
        return;
      }
      const { pageId } = parseRouteFromPath(window.location.pathname);
      setActivePage(pageId);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [isCheckingSession, isAuthenticated]);

  const handleNavigate = (pageId) => {
    const nextPage = isDashboardPage(pageId) ? pageId : DEFAULT_PAGE;
    setActivePage(nextPage);
    if (typeof window !== "undefined" && isAuthenticated && user?.nomorID) {
      const nextPath = buildUserRoutePath(user.nomorID, nextPage);
      if (window.location.pathname !== nextPath) {
        window.history.pushState({ pageId: nextPage }, "", nextPath);
      }
    }
    // Hanya tutup drawer overlay pada mobile/tablet; di desktop sidebar tetap mengikuti toggle manual
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setSidebarCollapsed(true);
    }
  };

  if (isCheckingSession) {
    return <LoginLoadingFallback />;
  }

  // Jika belum login, tampilkan layar LoginPage full screen dengan Suspense
  if (!isAuthenticated) {
    return (
      <React.Suspense fallback={<LoginLoadingFallback />}>
        <SEO
          title="Login"
          description="Portal Login Dashboard Management Inventory. Akses resmi manajemen persediaan dan pergudangan."
        />
        <LoginPage />
      </React.Suspense>
    );
  }

  const { Component: ActivePage, title, subtitle } = PAGES[activePage] ?? PAGES["produk-a"];

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50 text-slate-800 dark:bg-[#12181F] dark:text-[#F8FAFC] antialiased">
      <SEO
        title={title}
        description={`${title} - ${subtitle || "Sistem Manajemen Inventaris"}. Monitoring data inventaris pergudangan secara real-time.`}
      />
      {!presentMode && (
        <Sidebar
          activePage={activePage}
          onNavigate={handleNavigate}
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed((v) => !v)}
        />
      )}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden bg-slate-50/60 dark:bg-[#12181F]">
        {presentMode ? (
          <PresentTopbar
            title={title}
            subtitle={subtitle}
            onClose={() => setPresentMode(false)}
          />
        ) : (
          <Topbar
            pageTitle={title}
            pageSubtitle={subtitle}
            sidebarOpen={!sidebarCollapsed}
            onToggleSidebar={() => setSidebarCollapsed((v) => !v)}
          />
        )}
        <PresentationScaleWrapper active={presentMode}>
          <React.Suspense fallback={<PageLoadingFallback />}>
            <ActivePage />
          </React.Suspense>
        </PresentationScaleWrapper>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <DateRangeProvider>
          <PresentationProvider>
            <AppContent />
          </PresentationProvider>
        </DateRangeProvider>
      </ThemeProvider>
    </AuthProvider>
  );
}