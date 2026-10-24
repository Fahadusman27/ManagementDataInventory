import React, { useState, useRef, useEffect, useMemo } from "react";
import {
  MoreVertical,
  Sun,
  Moon,
  Target,
  BarChart3,
  RotateCcw,
  Presentation,
  LogOut,
  User as UserIcon,
  Wrench,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { useDateRange } from "../context/DateRangeContext";
import { usePresentation } from "../context/PresentationContext";
import {
  useChartType,
  CHART_TYPE_OPTIONS,
  SLOT_ALLOWED_TYPES,
} from "../context/ChartTypeContext";

export default function TopbarKebabMenu() {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  // Auth Context (User & Logout)
  const { user, logout } = useAuth();
  const isAdmin = user?.role === "admin";
  const isPPIC = !isAdmin; // User role PPIC atau non-admin

  // Presentation Context
  const { presentMode, setPresentMode } = usePresentation();

  // Theme Context
  const { theme, toggleTheme } = useTheme();

  // Date Range Context (Target Filter)
  const { filterTarget, setFilterTarget, filterTargetOptions, targetRanges, resetTargetRange } = useDateRange();

  // Chart Type Context
  const {
    slots,
    activeSlot,
    setActiveSlot,
    overrides,
    setChartType,
    getChartType,
    clearOverride,
  } = useChartType();

  // Close on click outside or Escape
  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  // Target Filter categorization
  const chartTargets = useMemo(
    () => filterTargetOptions.filter((o) => o.type === "chart"),
    [filterTargetOptions]
  );
  const tableTargets = useMemo(
    () => filterTargetOptions.filter((o) => o.type === "table"),
    [filterTargetOptions]
  );
  const isTargetFiltered = !isPPIC && filterTarget !== "all";
  const hasTargetOverrides = !isPPIC && targetRanges && Object.keys(targetRanges).length > 0;

  // Chart Type Switcher calculations
  const selectedSlot = useMemo(
    () => slots.find((s) => s.id === activeSlot),
    [slots, activeSlot]
  );

  const currentTypeId = activeSlot
    ? getChartType(activeSlot, selectedSlot?.defaultType || "bar")
    : null;

  const allowedTypes = useMemo(() => {
    if (!selectedSlot) return [];
    const category = selectedSlot.category || "default";
    const allowedIds =
      SLOT_ALLOWED_TYPES[category] || SLOT_ALLOWED_TYPES.default || [];
    return CHART_TYPE_OPTIONS.filter((o) => allowedIds.includes(o.id));
  }, [selectedSlot]);

  const hasChartOverrides = Object.keys(overrides).length > 0;
  const isCustomized = isTargetFiltered || hasTargetOverrides || hasChartOverrides;

  return (
    <div className="relative flex-shrink-0" ref={menuRef}>
      {/* ── Kebab Menu Trigger Button ── */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label="Menu Opsi dan Pengaturan"
        title="Menu Opsi dan Pengaturan"
        className={`relative flex items-center justify-center w-8 h-8 rounded-lg border transition-all shadow-xs cursor-pointer ${
          open
            ? "border-brand-blue ring-2 ring-brand-blue/20 bg-slate-100 dark:bg-slate-800 text-brand-blue dark:text-brand-blue-dark"
            : "border-slate-200 dark:border-[#334155] bg-white dark:bg-[#1E293B] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-[#94A3B8] hover:text-slate-800 dark:hover:text-[#F8FAFC]"
        }`}
      >
        <MoreVertical size={16} />
        {/* Badge dot jika ada kustomisasi aktif */}
        {isCustomized && (
          <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-500 ring-2 ring-white dark:ring-[#1E293B]" />
        )}
      </button>

      {/* ── Dropdown Popover ── */}
      {open && (
        <div
          className="absolute top-full mt-2 right-0 z-50 w-72 sm:w-80 rounded-2xl border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#1E293B] shadow-2xl p-3 space-y-3 animate-fade-in text-xs"
          role="menu"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-[#334155]">
            <div>
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
                Menu & Pengaturan
              </h2>
              <p className="text-[10px] text-slate-400 dark:text-slate-500">
                Opsi kontrol halaman dashboard
              </p>
            </div>
            {isCustomized && (
              <button
                type="button"
                onClick={() => {
                  setFilterTarget("all");
                  resetTargetRange("all");
                  slots.forEach((s) => clearOverride?.(s.id));
                }}
                className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                title="Kembalikan semua ke default"
              >
                <RotateCcw size={10} />
                <span>Reset</span>
              </button>
            )}
          </div>

          {/* ── 1. Mode Presentasi (Full Screen) ── */}
          <div className="p-2 rounded-xl bg-gradient-to-r from-emerald-50/80 to-teal-50/80 dark:from-emerald-950/30 dark:to-teal-950/30 border border-emerald-200/80 dark:border-emerald-800/60">
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-1.5 font-semibold text-emerald-800 dark:text-emerald-200">
                <Presentation size={13} className="text-emerald-600 dark:text-emerald-400" />
                <span>Mode Presentasi</span>
              </div>
              <span className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.2 rounded-full border ${
                presentMode
                  ? "bg-rose-100 dark:bg-rose-900/60 text-rose-800 dark:text-rose-300 border-rose-200/60 dark:border-rose-700/60"
                  : "bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 border-emerald-200/60 dark:border-emerald-700/60"
              }`}>
                {presentMode ? "Aktif" : "Full Screen"}
              </span>
            </div>
            <p className="text-[10px] text-slate-500 dark:text-[#94A3B8] mb-2 leading-tight">
              {presentMode
                ? "Saat ini dalam mode presentasi layar penuh."
                : "Tampilkan halaman ini dalam mode presentasi layar penuh tanpa sidebar."}
            </p>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setPresentMode((v) => !v);
              }}
              className={`w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg font-semibold text-[11px] shadow-xs transition-all cursor-pointer ${
                presentMode
                  ? "bg-rose-600 hover:bg-rose-700 text-white"
                  : "bg-emerald-600 hover:bg-emerald-700 text-white"
              }`}
            >
              <Presentation size={13} />
              <span>{presentMode ? "Keluar Presentasi (Esc)" : "Mulai Presentasi (Present)"}</span>
            </button>
          </div>

          {/* ── 2. Mode Tampilan (Tema) ── */}
          <div className="p-2 rounded-xl bg-slate-50 dark:bg-[#12181F]/60 border border-slate-200/60 dark:border-[#334155]/60">
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-[#F8FAFC]">
                {theme === "light" ? (
                  <Sun size={13} className="text-amber-500" />
                ) : (
                  <Moon size={13} className="text-indigo-400" />
                )}
                <span>Mode Tampilan</span>
              </div>
              <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500">
                {theme === "light" ? "Terang" : "Gelap"}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => theme !== "light" && toggleTheme()}
                className={`flex items-center justify-center gap-1.5 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                  theme === "light"
                    ? "bg-white text-slate-800 shadow-xs"
                    : "text-slate-500 dark:text-[#94A3B8] hover:text-slate-800 dark:hover:text-white"
                }`}
              >
                <Sun size={12} className="text-amber-500" />
                <span>Terang</span>
              </button>
              <button
                type="button"
                onClick={() => theme !== "dark" && toggleTheme()}
                className={`flex items-center justify-center gap-1.5 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                  theme === "dark"
                    ? "bg-[#1E293B] text-white shadow-xs"
                    : "text-slate-500 dark:text-[#94A3B8] hover:text-slate-800 dark:hover:text-white"
                }`}
              >
                <Moon size={12} className="text-indigo-400" />
                <span>Gelap</span>
              </button>
            </div>
          </div>

          {/* ── 2. Target Filter Tanggal ── */}
          <div className="p-2 rounded-xl bg-slate-50 dark:bg-[#12181F]/60 border border-slate-200/60 dark:border-[#334155]/60">
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-[#F8FAFC]">
                <Target
                  size={13}
                  className={isPPIC ? "text-amber-500" : isTargetFiltered ? "text-amber-500" : "text-brand-blue dark:text-brand-blue-dark"}
                />
                <span>Target Filter Tanggal</span>
              </div>
              {isPPIC ? (
                <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                  Maintenance
                </span>
              ) : isTargetFiltered ? (
                <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold uppercase bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300">
                  Targeted
                </span>
              ) : null}
            </div>

            {isPPIC ? (
              <div className="mt-1.5 p-2 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-[10px] space-y-1">
                <div className="flex items-center gap-1 font-semibold text-amber-800 dark:text-amber-300">
                  <Wrench size={11} className="text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>Fitur dalam Maintenance</span>
                </div>
                <p className="text-[9px] text-amber-700/90 dark:text-amber-300/80 leading-snug">
                  Fitur target filter tanggal per komponen sedang ditutup (maintenance) untuk role PPIC. Filter tanggal berlaku untuk seluruh data.
                </p>
                <select
                  disabled
                  value="all"
                  className="w-full mt-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#334155] bg-slate-100 dark:bg-slate-800/80 text-[10px] font-medium text-slate-500 dark:text-slate-400 cursor-not-allowed select-none"
                >
                  <option value="all">Semua Data (Default) — [Maintenance]</option>
                </select>
              </div>
            ) : (
              <>
                <p className="text-[10px] text-slate-500 dark:text-[#94A3B8] mb-1.5 leading-tight">
                  Pilih komponen yang dipengaruhi filter tanggal:
                </p>
                <select
                  value={filterTarget}
                  onChange={(e) => setFilterTarget(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#1E293B] text-[11px] font-medium text-slate-800 dark:text-[#F8FAFC] focus:outline-hidden focus:ring-2 focus:ring-brand-blue/40 cursor-pointer"
                >
                  <option value="all">Semua Data (Default)</option>
                  {chartTargets.length > 0 && (
                    <optgroup label="Grafik">
                      {chartTargets.map((c) => (
                        <option key={c.id} value={c.id}>
                          📊 {c.label} {targetRanges?.[c.id] ? " (Custom Date)" : ""}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {tableTargets.length > 0 && (
                    <optgroup label="Tabel">
                      {tableTargets.map((t) => (
                        <option key={t.id} value={t.id}>
                          🗂 {t.label} {targetRanges?.[t.id] ? " (Custom Date)" : ""}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
                {isTargetFiltered && (
                  <p className="mt-1 text-[9px] text-amber-600 dark:text-amber-400 font-medium leading-tight">
                    Tanggal yang diubah di DatePicker hanya berlaku untuk komponen ini. Komponen lain tetap tanggal awal.
                  </p>
                )}
              </>
            )}
          </div>

          {/* ── 3. Kustomisasi Tipe Grafik ── */}
          {slots && slots.length > 0 && (
            <div className="p-2 rounded-xl bg-slate-50 dark:bg-[#12181F]/60 border border-slate-200/60 dark:border-[#334155]/60">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-[#F8FAFC]">
                  <BarChart3 size={13} className="text-brand-blue dark:text-brand-blue-dark" />
                  <span>Tipe Visualisasi Grafik</span>
                </div>
                {hasChartOverrides && (
                  <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300 font-bold">
                    Custom
                  </span>
                )}
              </div>
              <p className="text-[10px] text-slate-500 dark:text-[#94A3B8] mb-1.5 leading-tight">
                Ubah bentuk visual chart pada halaman ini:
              </p>

              <div className="space-y-1.5">
                {/* Pilih Chart Slot */}
                <div>
                  <label className="text-[10px] font-semibold text-slate-500 dark:text-[#94A3B8] block mb-0.5">
                    1. Pilih Grafik:
                  </label>
                  <select
                    value={activeSlot || ""}
                    onChange={(e) => setActiveSlot(e.target.value || null)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#1E293B] text-[11px] font-medium text-slate-800 dark:text-[#F8FAFC] focus:outline-hidden focus:ring-2 focus:ring-brand-blue/40 cursor-pointer"
                  >
                    <option value="">-- Pilih Grafik --</option>
                    {slots.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label} {overrides[s.id] ? " (Custom)" : ""}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Pilih Tipe Visualisasi */}
                {activeSlot && (
                  <div className="pt-1.5 border-t border-slate-200/60 dark:border-[#334155]/60 animate-fade-in">
                    <div className="flex items-center justify-between mb-0.5">
                      <label className="text-[10px] font-semibold text-slate-500 dark:text-[#94A3B8] block">
                        2. Bentuk Visualisasi:
                      </label>
                      {overrides[activeSlot] && (
                        <button
                          type="button"
                          onClick={() => clearOverride(activeSlot)}
                          className="text-[9px] text-brand-blue dark:text-brand-blue-dark font-medium hover:underline cursor-pointer"
                        >
                          Reset Tipe
                        </button>
                      )}
                    </div>
                    <select
                      value={currentTypeId || ""}
                      onChange={(e) => {
                        if (e.target.value) setChartType(activeSlot, e.target.value);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-brand-blue/40 dark:border-brand-blue-dark/40 bg-white dark:bg-[#1E293B] text-[11px] font-semibold text-brand-blue dark:text-brand-blue-dark focus:outline-hidden focus:ring-2 focus:ring-brand-blue/40 cursor-pointer"
                    >
                      {allowedTypes.map((t) => (
                        <option key={t.id} value={t.id} disabled={t.status === "skeleton"}>
                          {t.icon} {t.label} ({t.group}) {t.status === "skeleton" ? " [Soon]" : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── 4. Profil Akun & Tombol Logout ── */}
          <div className="pt-2 border-t border-slate-200/60 dark:border-[#334155]/60 space-y-2">
            {user && (
              <div className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 dark:bg-[#12181F]/70 border border-slate-200/60 dark:border-[#334155]/60">
                <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-xs flex-shrink-0">
                  <UserIcon size={15} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="font-bold text-[11px] text-slate-800 dark:text-[#F8FAFC] truncate">
                      {user.nama || user.nomorID}
                    </p>
                    <span className="text-[9px] px-1.5 py-0.2 rounded-md font-extrabold bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300">
                      {user.kodeDepartemen || "PPIC"}
                    </span>
                  </div>
                  <p className="text-[9px] text-slate-400 dark:text-slate-500 truncate">
                    ID: {user.nomorID}
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                logout();
              }}
              title="Keluar dari akun PPIC"
              className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl font-semibold text-[11px] text-rose-600 dark:text-rose-400 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 border border-rose-200 dark:border-rose-900/80 transition-all cursor-pointer shadow-xs active:scale-[0.99]"
            >
              <LogOut size={13} />
              <span>Keluar (Logout)</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
