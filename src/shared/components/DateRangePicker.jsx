import React, { useState, useRef, useEffect, useCallback } from "react";
import { CalendarRange, ChevronDown, X } from "lucide-react";
import { useDateRange, defaultRange, toISO } from "../context/DateRangeContext";

// ── Format helpers ─────────────────────────────────────────
const MONTHS_ID = [
  "Jan","Feb","Mar","Apr","Mei","Jun",
  "Jul","Ags","Sep","Okt","Nov","Des",
];

function formatDisplay(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${parseInt(d, 10)} ${MONTHS_ID[parseInt(m, 10) - 1]} ${y}`;
}

function today() {
  return toISO(new Date());
}

// ══════════════════════════════════════════════════════════
// DateRangePicker — Pemilih rentang tanggal
// ══════════════════════════════════════════════════════════
export default function DateRangePicker() {
  const {
    startDate,
    endDate,
    baseRange,
    targetRanges,
    setDateRange,
    resetTargetRange,
    filterTarget,
    filterTargetOptions,
    chartGroupBy,
    setChartGroupBy,
  } = useDateRange();
  const [open, setOpen]   = useState(false);
  const [draft, setDraft] = useState({ start: startDate, end: endDate });
  const panelRef          = useRef(null);
  const triggerRef        = useRef(null);
  const isFiltered        = filterTarget !== "all";

  const activeTargetOpt = filterTargetOptions.find((o) => o.id === filterTarget);
  const targetLabel = activeTargetOpt ? activeTargetOpt.label : null;

  useEffect(() => { setDraft({ start: startDate, end: endDate }); }, [startDate, endDate]);

  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (
        panelRef.current && !panelRef.current.contains(e.target) &&
        triggerRef.current && !triggerRef.current.contains(e.target)
      ) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const applyDraft = useCallback(() => {
    if (!draft.start || !draft.end) return;
    const [s, e] = draft.start <= draft.end
      ? [draft.start, draft.end]
      : [draft.end, draft.start];
    setDateRange({ startDate: s, endDate: e });
    setOpen(false);
  }, [draft, setDateRange]);

  const resetToDefault = useCallback(() => {
    if (isFiltered) {
      resetTargetRange(filterTarget);
    } else {
      resetTargetRange("all");
    }
  }, [isFiltered, resetTargetRange, filterTarget]);

  const fullDisplayLabel = `${formatDisplay(startDate)} – ${formatDisplay(endDate)}`;

  return (
    <div className="relative min-w-0 flex-shrink">
        <button
          id="date-range-trigger"
          ref={triggerRef}
          className={`inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl border text-xs sm:text-sm font-medium transition-all shadow-xs cursor-pointer max-w-full ${
            open
              ? "border-brand-blue ring-2 ring-brand-blue/20 text-slate-800 dark:text-[#F8FAFC]"
              : isFiltered
              ? "border-amber-500/50 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200"
              : "border-slate-200 dark:border-[#334155] bg-white dark:bg-[#1E293B] text-slate-700 dark:text-[#94A3B8] hover:bg-slate-50 dark:hover:bg-slate-800/70"
          }`}
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-haspopup="true"
          title={
            isFiltered
              ? `Target: ${targetLabel || filterTarget} (${fullDisplayLabel}) · Komponen lain tetap tanggal awal`
              : `Rentang Tanggal: ${fullDisplayLabel}`
          }
          aria-label={
            isFiltered
              ? `Target: ${targetLabel || filterTarget} (${fullDisplayLabel})`
              : `Rentang Tanggal: ${fullDisplayLabel}`
          }
        >
          <CalendarRange size={13} className="text-brand-blue dark:text-brand-blue-dark flex-shrink-0" />
          <span className="hidden sm:inline truncate">
            {isFiltered && targetLabel ? (
              <span className="font-semibold text-amber-800 dark:text-amber-300 mr-1">
                [{targetLabel}]
              </span>
            ) : null}
            {fullDisplayLabel}
          </span>

          {isFiltered && (
            <span className="hidden lg:inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300">
              Targeted
            </span>
          )}
          <ChevronDown size={11} className={`hidden sm:block text-slate-400 flex-shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
        </button>

        {open && (
          <div
            ref={panelRef}
            className="absolute top-full mt-2 right-0 z-50 w-[min(100vw-16px,300px)] sm:w-[320px] rounded-2xl border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#1E293B] shadow-2xl overflow-hidden animate-fade-in"
            role="dialog"
            aria-label="Tanggal & Grouping Chart"
          >
            {/* ── Banner jika sedang menargetkan komponen tertentu ── */}
            {isFiltered && (
              <div className="p-2.5 mx-3 mt-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60">
                <div className="flex items-center justify-between gap-1 text-[11px] font-bold text-amber-800 dark:text-amber-200">
                  <span className="truncate">🎯 Target: {targetLabel || filterTarget}</span>
                  {targetRanges[filterTarget] && (
                    <button
                      type="button"
                      onClick={() => resetTargetRange(filterTarget)}
                      className="text-[9px] text-amber-600 dark:text-amber-400 hover:underline cursor-pointer flex-shrink-0"
                    >
                      Reset Target
                    </button>
                  )}
                </div>
                <p className="text-[9px] text-amber-700/80 dark:text-amber-300/80 mt-0.5 leading-tight">
                  Hanya komponen ini yang diubah tanggalnya. Komponen lain tetap tanggal awal.
                </p>
              </div>
            )}

            {/* ── Grouping: Day / Week / Month / Year ── */}
            <div className="p-3">
              <div className="px-1 pb-2 text-[10px] font-bold tracking-wider uppercase text-slate-500 dark:text-[#94A3B8] select-none">
                Grouping Chart
              </div>
              <div className="grid grid-cols-5 gap-1">
                {[
                  { id: "day", label: "Day" },
                  { id: "week", label: "Week" },
                  { id: "month", label: "Month" },
                  { id: "quarter", label: "Qtr" },
                  { id: "year", label: "Year" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setChartGroupBy(opt.id)}
                    className={`px-1 py-2 rounded-xl text-[10px] sm:text-[11px] font-semibold transition cursor-pointer ${
                      chartGroupBy === opt.id
                        ? "bg-brand-blue dark:bg-brand-blue-dark text-white shadow-xs"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-[#94A3B8] hover:bg-slate-200 dark:hover:bg-slate-700"
                    }`}
                    title={opt.id === "quarter" ? "Kuartal (3 bulan)" : opt.label}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <p className="mt-2 px-1 text-[10px] text-slate-400 dark:text-[#64748B] leading-snug">
                Mengelompokkan sumbu tanggal di grafik Movement & Trend
              </p>
            </div>

            <div className="h-px bg-slate-200 dark:bg-[#334155]" />

            {/* ── Tanggal kustom ── */}
            <div className="p-3 space-y-3 bg-slate-50/60 dark:bg-[#12181F]/50">
              <div className="text-[10px] font-bold tracking-wider uppercase text-slate-500 dark:text-[#94A3B8] select-none">
                Pilih Tanggal {isFiltered ? `(${targetLabel || "Target"})` : ""}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label
                    className="block text-[10px] font-semibold text-slate-500 dark:text-[#94A3B8] uppercase"
                    htmlFor="drp-start"
                  >
                    Dari
                  </label>
                  <input
                    id="drp-start"
                    type="date"
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#1E293B] text-xs text-slate-800 dark:text-[#F8FAFC] focus:outline-hidden focus:ring-2 focus:ring-brand-blue/40 cursor-pointer"
                    value={draft.start}
                    max={draft.end || today()}
                    onChange={(e) => setDraft((d) => ({ ...d, start: e.target.value }))}
                  />
                </div>
                <div className="space-y-1">
                  <label
                    className="block text-[10px] font-semibold text-slate-500 dark:text-[#94A3B8] uppercase"
                    htmlFor="drp-end"
                  >
                    Sampai
                  </label>
                  <input
                    id="drp-end"
                    type="date"
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#1E293B] text-xs text-slate-800 dark:text-[#F8FAFC] focus:outline-hidden focus:ring-2 focus:ring-brand-blue/40 cursor-pointer"
                    value={draft.end}
                    min={draft.start}
                    max={today()}
                    onChange={(e) => setDraft((d) => ({ ...d, end: e.target.value }))}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <button
                  type="button"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#334155] text-xs font-medium text-slate-600 dark:text-[#94A3B8] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  onClick={resetToDefault}
                  title={isFiltered ? "Reset tanggal komponen ini ke default" : "Reset ke rentang default"}
                >
                  <X size={12} />
                  <span>{isFiltered ? "Reset Target" : "Reset"}</span>
                </button>
                <button
                  type="button"
                  className="inline-flex items-center justify-center px-4 py-1.5 rounded-lg bg-brand-blue hover:bg-brand-blue/90 dark:bg-brand-blue-dark dark:hover:bg-brand-blue-dark/90 text-white text-xs font-semibold shadow-xs transition-all disabled:opacity-50 cursor-pointer"
                  onClick={applyDraft}
                  disabled={!draft.start || !draft.end}
                >
                  Terapkan
                </button>
              </div>
            </div>
          </div>
        )}
    </div>
  );
}