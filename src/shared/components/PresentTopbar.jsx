import React from "react";
import { Presentation, X } from "lucide-react";
import { useDateRange } from "../context/DateRangeContext";
import DateRangePicker from "./DateRangePicker";
import TopbarKebabMenu from "./TopbarKebabMenu";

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

export default function PresentTopbar({ title, subtitle, onClose }) {
  const { baseRange } = useDateRange();
  const dateRangeText = baseRange?.startDate && baseRange?.endDate
    ? `${fmtDisplay(baseRange.startDate)} – ${fmtDisplay(baseRange.endDate)}`
    : "";
  const fullSubtitle = [subtitle, dateRangeText].filter(Boolean).join(" · ");

  return (
    <div className="flex-shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-2.5 border-b border-slate-200/80 dark:border-[#334155]/80 bg-white/80 dark:bg-[#1E293B]/80 backdrop-blur-md z-40 transition-colors shadow-xs">
      <div className="flex items-center gap-2 min-w-0">
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 flex-shrink-0">
          <Presentation size={13} />
          <span className="text-[10px] font-bold uppercase tracking-wider">Present</span>
        </div>
        <span className="text-slate-300 dark:text-slate-600 hidden sm:inline">·</span>
        <span className="text-[12px] font-bold text-slate-800 dark:text-[#F8FAFC] truncate">
          {title ?? "Dashboard"}
        </span>
        {fullSubtitle && (
          <>
            <span className="text-slate-300 dark:text-slate-600 hidden md:inline">·</span>
            <span className="text-[11px] text-slate-500 dark:text-[#94A3B8] hidden md:inline truncate">
              {fullSubtitle}
            </span>
          </>
        )}
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        <DateRangePicker />
        <TopbarKebabMenu />
        <span className="text-[10px] text-slate-400 dark:text-slate-500 hidden sm:inline">
          <kbd className="px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 font-mono text-[9px]">
            Esc
          </kbd>{" "}
          keluar
        </span>
        <button
          onClick={onClose}
          title="Tutup Presentation Mode (Esc)"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#1E293B] text-slate-600 dark:text-[#94A3B8] hover:text-red-500 dark:hover:text-red-400 hover:border-red-200 dark:hover:border-red-800 text-[11px] font-semibold transition-all shadow-sm cursor-pointer"
        >
          <X size={14} />
          <span>Tutup</span>
        </button>
      </div>
    </div>
  );
}
