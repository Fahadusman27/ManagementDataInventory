import React, { useState } from "react";
import { RefreshCw, BarChart2, Table2, FileSpreadsheet, Eye } from "lucide-react";

/** Layout container untuk halaman */
export function PageWrapper({ children, className = "" }) {
  return (
    <div className={`p-2 sm:p-2.5 md:p-3 space-y-1.5 sm:space-y-2 max-w-[1700px] mx-auto w-full animate-fade-in ${className}`}>
      {children}
    </div>
  );
}

/** Page header dengan title, subtitle, dan optional action */
export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
      <div>
        <h1 className="text-base sm:text-lg md:text-xl font-extrabold text-slate-800 dark:text-[#F8FAFC] tracking-tight leading-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-[#94A3B8] mt-0.5 leading-none">
            {subtitle}
          </p>
        )}
      </div>
      {action ?? (
        <button className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-lg bg-brand-blue hover:bg-brand-blue/90 dark:bg-brand-blue-dark dark:hover:bg-brand-blue-dark/90 text-white text-[11px] font-semibold shadow-xs transition-all active:scale-98 cursor-pointer w-full sm:w-auto">
          <RefreshCw size={12} className="flex-shrink-0" />
          <span>Sync Sekarang</span>
        </button>
      )}
    </div>
  );
}

/**
 * Dashboard grid untuk chart & tabel:
 * - 2x2 Horizontal Grid yang muat 1 layar penuh tanpa scroll (Fit-to-Screen)
 * - Row 1: [ Daily Movement (50%) ] [ Daily Trend (50%) ]
 * - Row 2: [ Komposisi End Stock (50%) ] [ Top 5 Ranking (50%) ]
 * - Tabs View Switcher (Grafik / Pivot / Transaksi / Semua) agar tidak perlu scroll.
 */
    export function ChartGrid({ stacked, pie, lineCombo, bar, pivot, dataTable, children }) {
    const hasTables = Boolean(pivot || dataTable);
    const [activeTab, setActiveTab] = useState("charts");

    return (
      <div className="space-y-1 w-full">
        {hasTables && (
          <div className="flex items-center gap-1 flex-wrap">
            <div className="inline-flex items-center p-0.5 rounded-lg border border-slate-200 dark:border-[#334155] bg-slate-100/80 dark:bg-slate-800/80 text-[11px] font-medium">
              <button
                type="button"
                onClick={() => setActiveTab("charts")}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer font-semibold ${
                  activeTab === "charts"
                    ? "bg-white dark:bg-[#1E293B] text-brand-blue dark:text-brand-blue-dark shadow-xs"
                    : "text-slate-600 dark:text-[#94A3B8]"
                }`}
              >
                <BarChart2 size={11} />
                <span>Grafik</span>
              </button>

              {pivot && (
                <button
                  type="button"
                  onClick={() => setActiveTab("pivot")}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer font-semibold ${
                    activeTab === "pivot"
                      ? "bg-white dark:bg-[#1E293B] text-brand-blue dark:text-brand-blue-dark shadow-xs"
                      : "text-slate-600 dark:text-[#94A3B8]"
                  }`}
                >
                  <FileSpreadsheet size={11} />
                  <span>Pivot</span>
                </button>
              )}

              {dataTable && (
                <button
                  type="button"
                  onClick={() => setActiveTab("table")}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer font-semibold ${
                    activeTab === "table"
                      ? "bg-white dark:bg-[#1E293B] text-brand-blue dark:text-brand-blue-dark shadow-xs"
                      : "text-slate-600 dark:text-[#94A3B8]"
                  }`}
                >
                  <Table2 size={11} />
                  <span>Tabel</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setActiveTab("all")}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer font-semibold ${
                  activeTab === "all"
                    ? "bg-white dark:bg-[#1E293B] text-brand-blue dark:text-brand-blue-dark shadow-xs"
                    : "text-slate-600 dark:text-[#94A3B8]"
                }`}
              >
                <Eye size={11} />
                <span>Semua</span>
              </button>
            </div>
          </div>
        )}

        {/* 2×2 chart — ringkas agar muat 1 screenshot */}
        {(activeTab === "charts" || activeTab === "all") && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-1 sm:gap-1.5 w-full lg:content-start">
            {stacked && <div className="min-h-0 min-w-0 lg:max-h-[200px]">{stacked}</div>}
            {pie && <div className="min-h-0 min-w-0 lg:max-h-[200px]">{pie}</div>}
            {lineCombo && <div className="min-h-0 min-w-0 lg:max-h-[200px]">{lineCombo}</div>}
            {bar && <div className="min-h-0 min-w-0 lg:max-h-[200px]">{bar}</div>}
          </div>
        )}

        {(activeTab === "pivot" || activeTab === "all") && pivot && (
          <div className="w-full">{pivot}</div>
        )}

        {(activeTab === "table" || activeTab === "all") && dataTable && (
          <div className="w-full">{dataTable}</div>
        )}

        {children}
      </div>
    );
  }