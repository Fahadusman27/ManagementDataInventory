import React from "react";
import ChartCard from "../../../shared/components/charts/ChartCard";

export default function SafetyStockDetailTable({ rows = [], qtyLabel, title, groupName }) {
  const displayTitle = title
    ? title
    : groupName
      ? `End vs Safety Detail · ${groupName}`
      : "End vs Safety Detail";

  return (
    <ChartCard title={displayTitle} subtitle={`Nama · UOM · ${qtyLabel} · Gap · Status`}>
      <div className="overflow-auto max-h-full min-h-0">
        <table className="w-full text-[9px] sm:text-[10px]">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-[#94A3B8]">
              <th className="text-left font-bold px-1.5 py-1">Nama</th>
              <th className="text-left font-bold px-1.5 py-1">UOM</th>
              <th className="text-right font-bold px-1.5 py-1">End</th>
              <th className="text-right font-bold px-1.5 py-1">Safety</th>
              <th className="text-right font-bold px-1.5 py-1">Gap</th>
              <th className="text-center font-bold px-1.5 py-1">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-2 py-4 text-center text-slate-400 italic">Tidak ada data</td>
              </tr>
            ) : (
              rows.slice(0, 40).map((r, i) => {
                const isUnsafe = r.gap < -0.01;
                return (
                  <tr key={i} className="border-t border-slate-100 dark:border-[#334155] hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-1.5 py-1 font-medium text-slate-800 dark:text-[#F8FAFC] max-w-[100px] truncate" title={r.nama}>
                      {r.nama}
                    </td>
                    <td className="px-1.5 py-1 text-slate-500">{r.sat || qtyLabel}</td>
                    <td className="px-1.5 py-1 text-right tabular-nums">{r.endQty.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td className="px-1.5 py-1 text-right tabular-nums">{r.safetyQty.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td
                      className={`px-1.5 py-1 text-right tabular-nums font-bold ${
                        isUnsafe
                          ? "bg-red-100 dark:bg-red-950/50 text-red-600 dark:text-red-400"
                          : "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400"
                      }`}
                    >
                      {Number(r.gap).toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-1.5 py-1 text-center">
                      <span
                        className={`inline-flex px-1.5 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-wide border ${
                          isUnsafe
                            ? "bg-red-100 dark:bg-red-950/50 text-red-600 dark:text-red-400 border-red-300 dark:border-red-800"
                            : "bg-blue-100 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border-blue-300 dark:border-blue-800"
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

