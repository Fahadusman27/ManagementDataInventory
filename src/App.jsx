import React, { useState, useEffect, useRef } from "react";
import "./index.css";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { DateRangeProvider } from "./context/DateRangeContext";
import { ChartTypeProvider } from "./context/ChartTypeContext";
import { PresentationProvider, usePresentation } from "./context/PresentationContext";
import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import PresentTopbar from "./components/PresentTopbar";
import DashboardOverview from "./pages/DashboardOverview";
import FGRollPage from "./pages/FGRollPage";
import FGSheeterPage from "./pages/FGSheeterPage";
import RawMaterialPage from "./pages/RawMaterialPage";
import SparepartsPage from "./pages/SparepartsPage";
import ChemicalPage from "./pages/ChemicalPage";
import FuelPage from "./pages/FuelPage";
import FinishingMaterialPage from "./pages/FinishingMaterialPage";
import GeneralMaterialPage from "./pages/GeneralMaterialPage";
import LoginPage from "./pages/LoginPage";

const PAGES = {
  dashboard:             { Component: DashboardOverview,      title: "Dashboard Overview",      subtitle: "Ringkasan Stok & Aktivitas Terkini" },
  "fg-roll":             { Component: FGRollPage,             title: "FG Roll",                 subtitle: "Finished Goods Roll" },
  "fg-sheeter":          { Component: FGSheeterPage,          title: "FG Sheeter",              subtitle: "Finished Goods Sheeter" },
  "raw-material":        { Component: RawMaterialPage,        title: "Raw Material",            subtitle: "Bahan Baku (Tipe B)" },
  chemical:              { Component: ChemicalPage,           title: "Chemical",                subtitle: "Bahan Kimia (Tipe K)" },
  fuel:                  { Component: FuelPage,               title: "Fuel",                    subtitle: "Bahan Bakar (Tipe R)" },
  "finishing-material":  { Component: FinishingMaterialPage,  title: "Finishing Material",      subtitle: "Finishing Material (Tipe P)" },
  "general-material":    { Component: GeneralMaterialPage,    title: "General Material",        subtitle: "General Material (Tipe A)" },
  spareparts:            { Component: SparepartsPage,         title: "Spareparts",              subtitle: "Suku Cadang (Tipe S)" },
  login:                 { Component: LoginPage,              title: "Admin Login",             subtitle: "Autentikasi Pengguna" },
};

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
  const [activePage, setActivePage] = useState("dashboard");
  // Default: sidebar tertutup saat pertama kali buka web pada mobile/tab
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const { presentMode, setPresentMode } = usePresentation();

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) setSidebarCollapsed(true);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const handleNavigate = (pageId) => {
    setActivePage(pageId);
    // Langsung tutup sidebar saat berpindah halaman pada mobile/tablet
    setSidebarCollapsed(true);
  };

  const { isAuthenticated } = useAuth();

  // Jika belum login, tampilkan layar LoginPage full screen
  if (!isAuthenticated) {
    return <LoginPage />;
  }

  const { Component: ActivePage, title, subtitle } = PAGES[activePage] ?? PAGES.dashboard;

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50 text-slate-800 dark:bg-[#12181F] dark:text-[#F8FAFC] antialiased">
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
          <ActivePage />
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
          <ChartTypeProvider>
            <PresentationProvider>
              <AppContent />
            </PresentationProvider>
          </ChartTypeProvider>
        </DateRangeProvider>
      </ThemeProvider>
    </AuthProvider>
  );
}