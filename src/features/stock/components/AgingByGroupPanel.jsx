import React from "react";
import ChartCard from "../../../shared/components/charts/ChartCard";

export default function AgingByGroupPanel({
  summary = [],
  byGroup = [],
  config,
  qtyLabel,
  overAgedValue = 0,
  filterHint,
  agingUnit,
  onAgingUnitChange,
  selectedGroup,
  onSelectGroup,
  title,
}) {
  const keys = config?.keys || [];
  const labels = config?.labels || {};
  const colors = config?.colors || {};

  const unitToggle =
    typeof onAgingUnitChange === "function" ? (
      <div className="flex rounded-md border border-slate-200 dark:border-[#334155] overflow-hidden text-[9px]">
        <button
          type="button"
          onClick={() => onAgingUnitChange("ton")}
          className={`px-1.5 py-0.5 cursor-pointer font-medium ${
            agingUnit === "ton"
              ? "bg-brand-blue text-white font-semibold"
              : "bg-slate-50 dark:bg-[#1E293B] text-slate-600 dark:text-[#94A3B8]"
          }`}
        >
          Ton
        </button>
        <button
          type="button"
          onClick={() => onAgingUnitChange("juta")}
          className={`px-1.5 py-0.5 cursor-pointer font-medium ${
            agingUnit === "juta"
              ? "bg-brand-blue text-white font-semibold"
              : "bg-slate-50 dark:bg-[#1E293B] text-slate-600 dark:text-[#94A3B8]"
          }`}
        >
          Juta
        </button>
      </div>
    ) : null;

  return (
    <ChartCard
      title={
        title
          ? filterHint
            ? `${title} · ${filterHint}`
            : title
          : filterHint
            ? `Aging Stock · ${filterHint}`
            : "Aging Stock"
      }
      subtitle={`Per grup (${qtyLabel})`}
      actions={unitToggle}
    >
      {/* Hanya bar per grup — ringkasan sudah di Komposisi Aging */}
      <div className="flex flex-col min-h-0 h-full gap-1">
        <div className="flex flex-wrap gap-x-2 gap-y-0.5 flex-shrink-0">
          {keys.map((k) => (
            <span
              key={k}
              className="inline-flex items-center gap-0.5 text-[8px] text-slate-500 dark:text-[#94A3B8]"
            >
              <span className="w-1.5 h-1.5 rounded-sm" style={{ background: colors[k] }} />
              {labels[k] || k}
            </span>
          ))}
        </div>
        <div className="flex-1 overflow-y-auto min-h-0 space-y-1 custom-scrollbar">
          {byGroup.length === 0 ? (
            <p className="text-[9px] text-slate-400 italic text-center py-3">Tidak ada data</p>
          ) : (
            byGroup.map((row) => {
              const total = row.total || 1;
              const active = selectedGroup && selectedGroup === row.group;
              return (
                <div
                  key={row.group}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectGroup?.(row.group)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") onSelectGroup?.(row.group);
                  }}
                  className={`flex items-center gap-1.5 min-w-0 rounded-md px-0.5 cursor-pointer transition ${
                    active
                      ? "bg-brand-blue/15 ring-1 ring-brand-blue/40"
                      : "hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  }`}
                >
                  <div
                    className={`w-[56px] sm:w-[72px] flex-shrink-0 text-[9px] sm:text-[10px] font-semibold truncate text-right ${
                      active
                        ? "text-brand-blue dark:text-brand-blue-dark"
                        : "text-slate-700 dark:text-[#E2E8F0]"
                    }`}
                    title={row.group}
                  >
                    {row.group}
                  </div>
                  <div className="flex-1 h-3 sm:h-3.5 rounded-sm overflow-hidden flex bg-slate-100 dark:bg-slate-800 min-w-0">
                    {keys.map((k) => {
                      const v = Number(row[k]) || 0;
                      if (v <= 0) return null;
                      const pct = (v / total) * 100;
                      return (
                        <div
                          key={k}
                          className="h-full"
                          style={{
                            width: `${pct}%`,
                            background: colors[k],
                            minWidth: pct > 0 && pct < 1.2 ? "2px" : undefined,
                          }}
                          title={`${labels[k]}: ${v.toLocaleString("id-ID", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })} ${qtyLabel}`}
                        />
                      );
                    })}
                  </div>
                  <div className="w-[40px] sm:w-[48px] flex-shrink-0 text-[8px] sm:text-[9px] tabular-nums text-slate-500 dark:text-[#94A3B8] text-right">
                    {total.toLocaleString("id-ID", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </ChartCard>
  );
}

