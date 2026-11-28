import React from "react";
import ChartCard from "../../../shared/components/charts/ChartCard";

export default function ItemsVsSafetyDetailPanel({
  items = [],
  config,
  qtyLabel,
  filterHint,
  selectedItem,
  onSelectItem,
  title = "Items vs Safety (Detail)",
  actions,
}) {
  const keys = config?.keys || [];
  const labels = config?.labels || {};
  const colors = config?.colors || {};

  return (
    <ChartCard
      title={filterHint ? `${title} · ${filterHint}` : title}
      subtitle={`${items.length} item (${qtyLabel}) · warna mengikuti pie chart`}
      actions={actions}
    >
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
        <div className="flex-1 overflow-y-auto min-h-0 space-y-1 pr-1">
          {items.length === 0 ? (
            <p className="text-[9px] text-slate-400 italic text-center py-3">Tidak ada data item</p>
          ) : (
            items.map((row, idx) => {
              const total = row.total || 1;
              const active =
                selectedItem && (selectedItem === row.nama || selectedItem === row.itemId);
              return (
                <div
                  key={`${row.itemId}-${row.nama}-${row.lokasi || ""}-${idx}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectItem?.(row.nama)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") onSelectItem?.(row.nama);
                  }}
                  className={`flex items-center gap-1.5 min-w-0 rounded-md px-1 py-0.5 cursor-pointer transition ${
                    active
                      ? "bg-brand-blue/15 ring-1 ring-brand-blue/40"
                      : "hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  }`}
                  title={`${row.itemId} · ${row.nama}${
                    row.lokasi && row.lokasi !== "–" ? ` (${row.lokasi})` : ""
                  } (Grup: ${row.group})`}
                >
                  <div
                    className={`w-[110px] sm:w-[140px] flex-shrink-0 text-[9px] sm:text-[10px] font-semibold truncate text-left ${
                      active
                        ? "text-brand-blue dark:text-brand-blue-dark"
                        : "text-slate-700 dark:text-[#E2E8F0]"
                    }`}
                  >
                    <span className="text-[8px] font-mono opacity-60 block leading-tight truncate">
                      {row.itemId}
                      {row.lokasi && row.lokasi !== "–" ? ` · ${row.lokasi}` : ""}
                    </span>
                    <span className="truncate block leading-tight">{row.nama}</span>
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
                          title={`${labels[k] || k}: ${v.toLocaleString("id-ID", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })} (${pct.toFixed(1)}%)`}
                        />
                      );
                    })}
                  </div>
                  <div className="w-[52px] sm:w-[68px] text-right font-mono font-medium text-[9px] sm:text-[10px] tabular-nums text-slate-700 dark:text-[#E2E8F0] flex-shrink-0">
                    {Number(row.total || 0).toLocaleString("id-ID", {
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

