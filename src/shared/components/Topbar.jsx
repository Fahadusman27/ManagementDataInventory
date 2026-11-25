import React from "react";
import { Menu, X } from "lucide-react";
import DateRangePicker from "./DateRangePicker";
import TopbarKebabMenu from "./TopbarKebabMenu";
import { useDateRange } from "../context/DateRangeContext";

const MONTHS_ID = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Ags", "Sep", "Okt", "Nov", "Des"
];

function fmtDisplay(iso) {
  if (!iso) return "";
  const parts = iso.split("-");
  if (parts.length !== 3) return iso;
  const [y, m, d] = parts;
  return `${parseInt(d, 10)} ${MONTHS_ID[parseInt(m, 10) - 1]} ${y}`;
}

export default function Topbar({ pageTitle, pageSubtitle, onToggleSidebar, sidebarOpen }) {
  const { baseRange } = useDateRange();

  const dateRangeText = baseRange?.startDate && baseRange?.endDate
    ? `${fmtDisplay(baseRange.startDate)} – ${fmtDisplay(baseRange.endDate)}`
    : "";
  const fullSubtitle = [pageSubtitle, dateRangeText].filter(Boolean).join(" · ");

  return (
    <header
      className="sticky top-0 z-50 flex items-center justify-between gap-2.5
        px-3 md:px-5 py-1.5 min-h-[2.75rem] md:min-h-[3rem]
        bg-white/95 dark:bg-[#1E293B]/95 backdrop-blur-md
        border-b border-slate-200 dark:border-[#334155]
        flex-shrink-0 transition-colors"
    >
      {/* Left: Hamburger / X button (HANYA MUNCUL DI MOBILE & TABLET, HIDDEN DI DESKTOP) + Title & Subtitle */}
      <div className="flex items-center gap-2 sm:gap-2.5 flex-shrink-0 min-w-0 max-w-[50%] sm:max-w-none">
        <button
          onClick={onToggleSidebar}
          title={sidebarOpen ? "Tutup Sidebar" : "Buka Sidebar"}
          aria-label={sidebarOpen ? "Tutup Sidebar" : "Buka Sidebar"}
          className="flex lg:hidden items-center justify-center w-8 h-8 rounded-lg
            border border-slate-200 dark:border-[#334155]
            bg-white dark:bg-[#1E293B]
            hover:bg-slate-100 dark:hover:bg-slate-800
            text-slate-700 dark:text-[#94A3B8] hover:text-brand-blue dark:hover:text-brand-blue-dark
            transition-all shadow-xs flex-shrink-0 cursor-pointer"
        >
          {sidebarOpen ? <X size={16} aria-hidden="true" /> : <Menu size={16} aria-hidden="true" />}
        </button>

        <div className="min-w-0">
          <h1 className="font-bold text-xs sm:text-sm text-slate-800 dark:text-[#F8FAFC] truncate tracking-tight leading-tight">
            {pageTitle ?? "Dashboard"}
          </h1>
          {fullSubtitle && (
            <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-[#94A3B8] truncate leading-tight mt-0.5">
              {fullSubtitle}
            </p>
          )}
        </div>
      </div>

      {/* Right: Date Range + Kebab Menu */}
      <div className="flex items-center gap-1.5 sm:gap-2 flex-1 min-w-0 justify-end">
        <DateRangePicker />
        <TopbarKebabMenu />
      </div>
    </header>
  );
}