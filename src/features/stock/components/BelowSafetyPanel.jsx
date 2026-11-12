import React, { useMemo } from "react";
import ChartCard from "../../../shared/components/charts/ChartCard";

export default function BelowSafetyPanel({ rows = [], qtyLabel, title }) {
  const unsafeCount = useMemo(
    () => rows.filter((r) => Number(r.safetyQty) > 0 && Number(r.gap) < -0.01).length,
    [rows]
  );

  const sortedRows = useMemo(() => {
    return [...rows].sort((a, b) => {
      const aUnsafe = Number(a.safetyQty) > 0 && Number(a.gap) < -0.01;
      const bUnsafe = Number(b.safetyQty) > 0 && Number(b.gap) < -0.01;
      if (aUnsafe && !bUnsafe) return -1;
      if (!aUnsafe && bUnsafe) return 1;
      if (aUnsafe && bUnsafe) return Number(a.gap) - Number(b.gap);
      return Number(b.endQty || 0) - Number(a.endQty || 0);
    });
  }, [rows]);

  const subtitle =
    unsafeCount > 0
      ? `${unsafeCount} item unsafe · ${rows.length} item · ${qtyLabel}`
      : `0 item unsafe (Semua safe) · ${rows.length} item · ${qtyLabel}`;

  return (
    <ChartCard title={title} subtitle={subtitle}>
      <div className="overflow-auto max-h-full min-h-0 flex-1">
        <table className="w-full text-[9px] sm:text-[10px]">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-[#94A3B8]">
              <th className="text-left font-bold px-1.5 py-1">Item</th>
              <th className="text-right font-bold px-1.5 py-1">End</th>
              <th className="text-right font-bold px-1.5 py-1">Safety</th>
              <th className="text-right font-bold px-1.5 py-1">Gap</th>
              <th className="text-center font-bold px-1.5 py-1">Status</th>
            </tr>
          </thead>
          <tbody>
            {sortedRows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-2 py-8 text-center text-slate-400 dark:text-slate-500 italic text-[10px]">
                  Tidak ada item
                </td>
              </tr>
            ) : (
              sortedRows.slice(0, 30).map((r, i) => {
                const isUnsafe = Number(r.safetyQty) > 0 && Number(r.gap) < -0.01;
                const endQtyNum = Number(r.endQty) || 0;
                const safetyQtyNum = Number(r.safetyQty) || 0;
                const gapNum = Number(r.gap) || 0;

                return (
                  <tr key={i} className="border-t border-slate-100 dark:border-[#334155] hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-1.5 py-1 font-medium text-slate-800 dark:text-[#F8FAFC] max-w-[120px] truncate" title={r.nama}>
                      {r.nama}
                    </td>
                    <td className="px-1.5 py-1 text-right tabular-nums">
                      {endQtyNum.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-1.5 py-1 text-right tabular-nums">
                      {safetyQtyNum.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td
                      className={`px-1.5 py-1 text-right tabular-nums font-bold ${
                        isUnsafe
                          ? "bg-red-100 dark:bg-red-950/50 text-red-600 dark:text-red-400"
                          : "text-emerald-600 dark:text-emerald-400"
                      }`}
                    >
                      {gapNum > 0 ? `+${gapNum.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : gapNum.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-1.5 py-1 text-center">
                      <span
                        className={`inline-flex px-1.5 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-wide border ${
                          isUnsafe
                            ? "bg-red-100 dark:bg-red-950/50 text-red-600 dark:text-red-400 border-red-300 dark:border-red-800"
                            : "bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border-emerald-300 dark:border-emerald-800"
                        }`}
                      >
                        {isUnsafe ? "Unsafe" : "Safe"}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </ChartCard>
  );
}

