import React from "react";

export default function SummaryCard({
  title,
  qty,
  val,
  qtyLabel,
  valLabel,
  color,
  emptyIfZero,
  valueFirst = false,
  caption,
  status,
}) {
  const colorMap = {
    blue: "text-brand-blue dark:text-brand-blue-dark",
    green: "text-brand-green dark:text-brand-green-dark",
    sky: "text-sky-600 dark:text-sky-400",
    emerald: "text-emerald-600 dark:text-emerald-400",
    rose: "text-red-500 dark:text-red-400",
    amber: "text-amber-600 dark:text-amber-400",
    slate: "text-slate-400 dark:text-slate-500",
  };

  const primaryIsVal = valueFirst && val !== null && val !== undefined;
  const primary = primaryIsVal ? val : qty;
  // Label: nilai → "Juta" saja (Rp sudah di prefix); qty → unit
  const primaryLabel = primaryIsVal
    ? (valLabel === "Juta" ? "Juta" : "")
    : qtyLabel;
  const secondary = primaryIsVal
    ? qty
    : val !== null && val !== undefined
      ? val
      : null;
  const secondaryIsVal = !primaryIsVal && val !== null && val !== undefined;

  const isEmpty = emptyIfZero && (!primary || primary === 0);
  const absPrimary = Math.abs(Number(primary) || 0);
  const fmt = (n) => {
    return Number(n).toLocaleString("id-ID", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#1E293B] p-2.5 sm:p-3 shadow-xs overflow-hidden transition-all">
      <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8] leading-tight">
        {title}
      </div>
      <div
        className={`mt-1.5 font-extrabold tabular-nums ${colorMap[color] || colorMap.blue} leading-none ${
          absPrimary >= 1_000_000_000
            ? "text-[11px] sm:text-xs"
            : absPrimary >= 1_000_000
              ? "text-xs sm:text-sm"
              : "text-sm sm:text-base"
        }`}
      >
        {isEmpty ? (
          <span className="text-slate-400 dark:text-slate-500 font-semibold text-sm">–</span>
        ) : (
          <span className="inline-flex items-baseline gap-0.5 flex-wrap">
            {primaryIsVal && (
              <span className="text-[10px] font-bold text-slate-400 dark:text-[#64748B]">Rp</span>
            )}
            <span>{typeof primary === "number" ? fmt(primary) : primary}</span>
            {primaryLabel ? (
              <span className="text-[10px] font-semibold text-slate-400 dark:text-[#94A3B8] ml-0.5">
                {primaryLabel}
              </span>
            ) : null}
          </span>
        )}
      </div>

      {!isEmpty && secondary !== null && secondary !== undefined && (
        <div className="text-[10px] sm:text-[11px] text-slate-500 dark:text-[#94A3B8] mt-1 tabular-nums">
          {secondaryIsVal && (
            <span className="text-slate-400 mr-0.5">Rp</span>
          )}
          {typeof secondary === "number" ? fmt(secondary) : secondary}
          <span className="text-[9px] font-semibold ml-1">
            {secondaryIsVal ? (valLabel === "Juta" ? "Juta" : "") : qtyLabel}
          </span>
        </div>
      )}
      {caption && (
        <div className="mt-0.5 text-[9px] text-slate-500 dark:text-[#94A3B8] truncate" title={caption}>
          {caption}
        </div>
      )}
      {status != null && (
        <div
          className={`mt-1.5 inline-flex items-center justify-center px-2 sm:px-2.5 py-0.5 rounded-full border text-[9px] sm:text-[10px] font-bold uppercase tracking-wide shadow-xs ${
            status === "balance" || status === "Normal"
              ? "border-blue-400/70 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400"
              : status === "Warning"
                ? "border-amber-400/70 bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400"
                : "border-red-400/70 bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400"
          }`}
        >
          {status}
        </div>
      )}
    </div>
  );
}

