import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import {
  LayoutDashboard,
  ScrollText,
  Layers,
  FlaskConical,
  Wrench,
  Beaker,
  Flame,
  Package,
  Lock,
} from "lucide-react";

// Pages that are active untuk role PPIC. Finishing Material, General Material, dan Spareparts ditutup (maintenance).
const ACTIVE_PAGES = new Set([
  "dashboard",
  "fg-roll",
  "fg-sheeter",
  "raw-material",
  "chemical",
  "fuel",
]);

const NAV_ITEMS = [
  { id: "dashboard",          label: "Dashboard",          Icon: LayoutDashboard, section: null },
  { id: "fg-roll",            label: "FG Roll",            Icon: ScrollText,      section: "Finished Goods" },
  { id: "fg-sheeter",         label: "FG Sheeter",         Icon: Layers,          section: "Finished Goods" },
  { id: "raw-material",       label: "Raw Material",       Icon: FlaskConical,    section: "Inventory" },
  { id: "chemical",           label: "Chemical",           Icon: Beaker,          section: "Inventory" },
  { id: "fuel",               label: "Fuel",               Icon: Flame,           section: "Inventory" },
  { id: "finishing-material", label: "Finishing Material", Icon: Layers,          section: "Inventory" },
  { id: "general-material",   label: "General Material",   Icon: Package,         section: "Inventory" },
  { id: "spareparts",         label: "Spareparts",         Icon: Wrench,          section: "Inventory" },
];

export default function Sidebar({ activePage, onNavigate, collapsed, onToggle }) {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  // Deteksi tampilan desktop vs mobile/tablet (breakpoint 1024px)
  const [isDesktop, setIsDesktop] = useState(() => {
    if (typeof window !== "undefined") {
      return window.innerWidth >= 1024;
    }
    return true;
  });

  // State hover otomatis khusus desktop
  const [isDesktopHovered, setIsDesktopHovered] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      const desktop = window.innerWidth >= 1024;
      setIsDesktop(desktop);
      if (!desktop) {
        setIsDesktopHovered(false);
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Status terbuka / lebar:
  // - Pada desktop: Otomatis terbuka saat kursor hover (tanpa tombol)
  // - Pada mobile & tablet: Dikontrol oleh satu tombol di Topbar
  const isExpanded = isDesktop ? isDesktopHovered : !collapsed;

  return (
    <>
      {/* ── Mobile & Tablet Backdrop Overlay ── */}
      {!isDesktop && !collapsed && (
        <div
          className="fixed inset-0 top-12 md:top-13 bg-slate-950/60 backdrop-blur-xs z-30 lg:hidden animate-fade-in"
          onClick={onToggle}
          aria-hidden="true"
        />
      )}

      {/* ── Sidebar Container ── */}
      <aside
        onMouseEnter={() => {
          if (isDesktop) setIsDesktopHovered(true);
        }}
        onMouseLeave={() => {
          if (isDesktop) setIsDesktopHovered(false);
        }}
        className={`fixed lg:relative left-0 bottom-0 z-40 lg:z-20 flex flex-col flex-shrink-0
          bg-white dark:bg-[#1E293B] border-r border-slate-200 dark:border-[#334155]
          transition-all duration-300 ease-in-out overflow-hidden
          ${
            isDesktop
              ? `top-0 h-screen ${isExpanded ? "w-56 shadow-xl" : "w-[64px] shadow-none"}`
              : `top-12 md:top-13 h-[calc(100vh-3rem)] md:h-[calc(100vh-3.25rem)] w-[260px] shadow-2xl ${
                  isExpanded ? "translate-x-0" : "-translate-x-full"
                }`
          }`}
      >
        {/* ── Header / Brand (Tanpa Background Warna) ── */}
        <div
          className={`flex items-center gap-3 px-3 h-12 md:h-13 border-b border-slate-200 dark:border-[#334155] flex-shrink-0
            ${!isExpanded && isDesktop ? "justify-center" : "justify-start"}`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`flex items-center justify-center flex-shrink-0 bg-transparent transition-all ${
                isExpanded ? "w-9 h-9" : "w-8 h-8"
              }`}
            >
              <img
                src="/logo.jpeg"
                alt="PT Adiprima Suraprinta"
                className={`object-contain rounded-xl transition-all ${
                  isExpanded ? "w-8 h-8" : "w-7 h-7"
                }`}
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            </div>

            {isExpanded && (
              <div className="overflow-hidden leading-tight animate-fade-in">
                <div className="font-bold text-[11px] sm:text-[12px] text-slate-800 dark:text-[#F8FAFC] truncate tracking-tight">
                  PT Adiprima Suraprinta
                </div>
                <div className="text-[9px] text-slate-500 dark:text-[#94A3B8] truncate">
                  Inventory Dashboard
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── Navigation Menu ── */}
        <nav className="flex-1 px-2.5 py-3 space-y-0.5 overflow-y-auto custom-scrollbar">
          {NAV_ITEMS.map((item, idx) => {
            const isActive = activePage === item.id;
            const isMaintenance = !isAdmin && !ACTIVE_PAGES.has(item.id);
            const prevItem = NAV_ITEMS[idx - 1];
            const showSection =
              isExpanded &&
              item.section &&
              item.section !== prevItem?.section;

            return (
              <React.Fragment key={item.id}>
                {showSection && (
                  <div className="px-3 pt-3.5 pb-1 first:pt-1 animate-fade-in">
                    <span className="text-[8px] font-bold tracking-widest uppercase text-slate-400 dark:text-[#94A3B8] select-none">
                      {item.section}
                    </span>
                  </div>
                )}

                {/* Wrapper relative untuk tooltip maintenance */}
                <div className="relative group/maint">
                  <button
                    onClick={isMaintenance ? undefined : () => onNavigate(item.id)}
                    title={!isExpanded ? item.label : undefined}
                    disabled={isMaintenance}
                    className={`w-full flex items-center gap-2.5 rounded-xl text-[12px] sm:text-[13px] font-medium transition-all duration-150 group
                      ${!isExpanded && isDesktop ? "justify-center px-0 py-2.5" : "justify-start px-2.5 py-2"}
                      ${
                        isMaintenance
                          ? "opacity-40 cursor-not-allowed select-none"
                          : "cursor-pointer"
                      }
                      ${
                        isActive && !isMaintenance
                          ? "bg-brand-blue/10 dark:bg-brand-blue-dark/20 text-brand-blue dark:text-brand-blue-dark font-semibold shadow-xs"
                          : !isMaintenance
                          ? "text-slate-600 dark:text-[#94A3B8] hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-[#F8FAFC]"
                          : "text-slate-400 dark:text-[#64748B]"
                      }`}
                  >
                    {/* Icon */}
                    <span
                      className={`flex-shrink-0 transition-transform duration-150 ${
                        !isMaintenance ? "group-hover:scale-110" : ""
                      } ${
                        isActive && !isMaintenance
                          ? "text-brand-blue dark:text-brand-blue-dark"
                          : isMaintenance
                          ? "text-slate-400 dark:text-[#64748B]"
                          : "text-slate-500 dark:text-[#94A3B8] group-hover:text-brand-blue dark:group-hover:text-brand-blue-dark"
                      }`}
                    >
                      <item.Icon size={18} strokeWidth={isActive ? 2.25 : 1.75} />
                    </span>

                    {isExpanded && (
                      <span className="truncate whitespace-nowrap animate-fade-in flex-1 text-left">
                        {item.label}
                      </span>
                    )}

                    {/* Lock icon & Maintenance text — tampil di kanan saat expanded, overlay saat collapsed */}
                    {isMaintenance && (
                      <span className={`flex-shrink-0 flex items-center gap-1.5 ${isExpanded ? "ml-auto" : "absolute bottom-0.5 right-0.5"}`}>
                        {isExpanded && (
                          <span className="text-[9px] font-bold tracking-wider uppercase px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/20 leading-none">
                            Maintenance
                          </span>
                        )}
                        <Lock size={isExpanded ? 11 : 9} strokeWidth={2.5} className="text-amber-500 dark:text-amber-400" />
                      </span>
                    )}
                  </button>

                  {/* Maintenance Popup Tooltip */}
                  {isMaintenance && (
                    <div
                      className={`
                        pointer-events-none absolute z-50
                        opacity-0 group-hover/maint:opacity-100
                        transition-all duration-200 ease-out
                        scale-95 group-hover/maint:scale-100
                        left-full top-1/2 -translate-y-1/2 ml-2
                        bg-amber-50 dark:bg-amber-950/95 border border-amber-200 dark:border-amber-800
                        text-amber-800 dark:text-amber-100
                        rounded-xl shadow-xl shadow-amber-500/10
                        px-3 py-2.5
                        min-w-[170px] max-w-[210px]
                        flex items-start gap-2
                      `}
                    >
                      {/* Caret kiri */}
                      <div
                        className="absolute -left-[6px] top-1/2 -translate-y-1/2 w-0 h-0
                        border-t-[6px] border-t-transparent
                        border-r-[6px] border-r-amber-200 dark:border-r-amber-800
                        border-b-[6px] border-b-transparent"
                      />
                      <Lock size={13} strokeWidth={2.5} className="mt-0.5 flex-shrink-0 text-amber-500 dark:text-amber-400" />
                      <div>
                        <p className="text-[11px] font-bold leading-tight">Under Maintenance</p>
                        <p className="text-[10px] mt-0.5 leading-snug opacity-90 text-amber-700 dark:text-amber-300">
                          Halaman sedang maintenance untuk role PPIC.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </React.Fragment>
            );
          })}
        </nav>
      </aside>
    </>
  );
}