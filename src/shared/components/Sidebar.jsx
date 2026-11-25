import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import {
  ScrollText,
  Layers,
  FlaskConical,
  Wrench,
  Beaker,
  Flame,
  Package,
  Lock,
  PanelLeftClose,
  LogOut,
  User as UserIcon,
} from "lucide-react";

// Seluruh halaman aktif untuk navigasi dashboard inventaris
const ACTIVE_PAGES = new Set([
  "produk-a",
  "produk-b",
  "bahan-baku",
  "bahan-penunjang",
  "energi-bbm",
  "material-kemas",
  "material-umum",
  "suku-cadang",
]);

const NAV_ITEMS = [
  { id: "produk-a", label: "Produk Jadi A", Icon: ScrollText, section: "Produk Jadi" },
  { id: "produk-b", label: "Produk Jadi B", Icon: Layers, section: "Produk Jadi" },
  { id: "bahan-baku", label: "Bahan Baku", Icon: FlaskConical, section: "Stok Material" },
  { id: "bahan-penunjang", label: "Bahan Penunjang", Icon: Beaker, section: "Stok Material" },
  { id: "energi-bbm", label: "Energi & BBM", Icon: Flame, section: "Stok Material" },
  { id: "material-kemas", label: "Material Kemas", Icon: Layers, section: "Stok Material" },
  { id: "material-umum", label: "Material Umum", Icon: Package, section: "Stok Material" },
  { id: "suku-cadang", label: "Suku Cadang", Icon: Wrench, section: "Stok Material" },
];

export default function Sidebar({ activePage, onNavigate, collapsed, onToggle }) {
  const { user, logout } = useAuth();

  // Deteksi tampilan desktop vs mobile/tablet (breakpoint 1024px)
  const [isDesktop, setIsDesktop] = useState(() => {
    if (typeof window !== "undefined") {
      return window.innerWidth >= 1024;
    }
    return true;
  });

  useEffect(() => {
    const handleResize = () => {
      setIsDesktop(window.innerWidth >= 1024);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Status terbuka / lebar dikontrol manual oleh tombol buka/tutup (tidak auto-close saat hover keluar)
  const isExpanded = !collapsed;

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
        className={`fixed lg:relative left-0 bottom-0 z-40 lg:z-20 flex flex-col flex-shrink-0
          bg-white dark:bg-[#1E293B] border-r border-slate-200 dark:border-[#334155]
          transition-all duration-300 ease-in-out overflow-hidden
          ${isDesktop
            ? `top-0 h-screen ${isExpanded ? "w-56 shadow-xl" : "w-[64px] shadow-none"}`
            : `top-12 md:top-13 h-[calc(100vh-3rem)] md:h-[calc(100vh-3.25rem)] w-[260px] shadow-2xl ${isExpanded ? "translate-x-0" : "-translate-x-full"
            }`
          }`}
      >
        {/* ── Header / Brand + Tombol Tutup (Saat Terbuka) / Klik Logo untuk Buka (Saat Tertutup) ── */}
        <div
          className={`flex items-center gap-2 px-3 h-12 md:h-13 border-b border-slate-200 dark:border-[#334155] flex-shrink-0
            ${!isExpanded && isDesktop ? "justify-center" : "justify-between"}`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {!isExpanded && isDesktop ? (
              <button
                type="button"
                onClick={onToggle}
                title="Buka Sidebar"
                aria-label="Buka Sidebar"
                className="flex items-center justify-center w-9 h-9 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-all flex-shrink-0 cursor-pointer"
              >
                <img
                  src={`${import.meta.env.BASE_URL}logos.webp`}
                  alt="Dashboard Management Inventory"
                  width="32"
                  height="32"
                  className="w-7 h-7 object-contain rounded-xl"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              </button>
            ) : (
              <div className="flex items-center justify-center flex-shrink-0 bg-transparent w-8 h-8">
                <img
                  src={`${import.meta.env.BASE_URL}logos.webp`}
                  alt="Dashboard Management Inventory"
                  width="32"
                  height="32"
                  className="w-8 h-8 object-contain rounded-xl"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              </div>
            )}

            {isExpanded && (
              <div className="overflow-hidden leading-tight animate-fade-in">
                <div className="font-bold text-[11px] sm:text-[12px] text-slate-800 dark:text-[#F8FAFC] truncate tracking-tight">
                  Inventory Portal
                </div>
                <div className="text-[9px] text-slate-500 dark:text-[#94A3B8] truncate">
                  Warehouse Analytics
                </div>
              </div>
            )}
          </div>

          {isExpanded && (
            <button
              type="button"
              onClick={onToggle}
              title="Tutup Sidebar"
              aria-label="Tutup Sidebar"
              className="flex items-center justify-center w-7 h-7 rounded-lg
                border border-slate-200 dark:border-[#334155]
                bg-slate-50 dark:bg-slate-800/70
                hover:bg-slate-100 dark:hover:bg-slate-700
                text-slate-600 dark:text-[#94A3B8] hover:text-brand-blue dark:hover:text-brand-blue-dark
                transition-all flex-shrink-0 cursor-pointer"
            >
              <PanelLeftClose size={15} aria-hidden="true" />
            </button>
          )}
        </div>

        {/* ── Profil Akun di Bawah Logo ── */}
        {user && (
          <div className="flex-shrink-0 border-b border-slate-200 dark:border-[#334155] p-2.5 bg-slate-50/50 dark:bg-[#12181F]/40">
            {isExpanded ? (
              <div className="flex items-center gap-2 p-2 rounded-xl bg-white dark:bg-[#1E293B] border border-slate-200/80 dark:border-[#334155]/80 shadow-xs">
                <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-xs flex-shrink-0">
                  <UserIcon size={15} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="font-bold text-[11px] text-slate-800 dark:text-[#F8FAFC] truncate">
                      {user.nama || user.nomorID}
                    </p>
                    <span className="text-[9px] px-1.5 py-0.2 rounded-md font-extrabold bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300 flex-shrink-0">
                      {user.kodeDepartemen || "Staff"}
                    </span>
                  </div>
                  <p className="text-[9px] text-slate-400 dark:text-slate-500 truncate">
                    ID: {user.nomorID}
                  </p>
                </div>
              </div>
            ) : (
              <div
                title={`${user.nama || user.nomorID} (${user.kodeDepartemen || "Staff"}) · ID: ${user.nomorID}`}
                className="flex items-center justify-center"
              >
                <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center border border-blue-200/60 dark:border-blue-800/60">
                  <UserIcon size={16} />
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Navigation Menu ── */}
        <nav className="flex-1 px-2.5 py-3 space-y-0.5 overflow-y-auto custom-scrollbar">
          {NAV_ITEMS.map((item, idx) => {
            const isActive = activePage === item.id;
            const isMaintenance = !ACTIVE_PAGES.has(item.id);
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
                    onClick={() => onNavigate(item.id)}
                    title={!isExpanded ? item.label : undefined}
                    aria-label={item.label}
                    className={`w-full flex items-center gap-2.5 rounded-xl text-[12px] sm:text-[13px] font-medium transition-all duration-150 group cursor-pointer
                      ${!isExpanded && isDesktop ? "justify-center px-0 py-2.5" : "justify-start px-2.5 py-2"}
                      ${isActive
                        ? isMaintenance
                          ? "bg-amber-500/10 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 font-semibold shadow-xs"
                          : "bg-brand-blue/10 dark:bg-brand-blue-dark/20 text-brand-blue dark:text-brand-blue-dark font-semibold shadow-xs"
                        : isMaintenance
                          ? "text-slate-400 dark:text-[#64748B] hover:bg-amber-500/5 hover:text-amber-600 dark:hover:text-amber-400"
                          : "text-slate-600 dark:text-[#94A3B8] hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-[#F8FAFC]"
                      }`}
                  >
                    {/* Icon */}
                    <span
                      className={`flex-shrink-0 transition-transform duration-150 ${!isMaintenance ? "group-hover:scale-110" : ""
                        } ${isActive && !isMaintenance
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
                          Halaman sedang dalam masa pemeliharaan (maintenance).
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </React.Fragment>
            );
          })}
        </nav>

        {/* ── Tombol Logout di Bawah Sidebar ── */}
        <div className="flex-shrink-0 border-t border-slate-200 dark:border-[#334155] p-2.5 bg-slate-50/50 dark:bg-[#12181F]/40">
          <button
            type="button"
            onClick={logout}
            title="Keluar (Logout)"
            aria-label="Keluar (Logout)"
            className={`w-full flex items-center justify-center gap-2 rounded-xl font-semibold text-[11px] text-rose-600 dark:text-rose-400 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 border border-rose-200 dark:border-rose-900/80 transition-all cursor-pointer shadow-xs active:scale-[0.99] ${isExpanded ? "py-2 px-3" : "py-2 px-0"
              }`}
          >
            <LogOut size={14} />
            {isExpanded && <span>Keluar (Logout)</span>}
          </button>
        </div>
      </aside>
    </>
  );
}