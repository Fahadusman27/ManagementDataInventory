import React from "react";
import ChartCard from "../../../shared/components/charts/ChartCard";

export default function ChemicalExpiryPanel({
  buckets = [],
  qtyLabel,
  valLabel,
  overOneYearCount = 0,
  totalBatch = 0,
}) {
  return (
    <ChartCard
      title="Expired Status"
      subtitle={`${totalBatch} batch · Qty (${qtyLabel}) · Value (${valLabel})`}
      actions={
        overOneYearCount > 0 ? (
          <span className="text-[8px] font-bold text-amber-600 dark:text-amber-400">
            &gt;1Th {overOneYearCount}
          </span>
        ) : null
      }
    >
      <div className="overflow-auto flex-1 min-h-0 h-full">
        <table className="w-full text-[9px] sm:text-[10px]">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-[#94A3B8]">
              <th className="text-left font-bold px-1.5 py-1">Expired</th>
              <th className="text-right font-bold px-1.5 py-1">Qty ({qtyLabel})</th>
              <th className="text-right font-bold px-1.5 py-1">Qty %</th>
              <th className="text-right font-bold px-1.5 py-1">Value ({valLabel})</th>
              <th className="text-right font-bold px-1.5 py-1">Value %</th>
            </tr>
          </thead>
          <tbody>
            {buckets.map((b) => (
              <tr
                key={b.label}
                className={`border-t border-slate-100 dark:border-[#334155] ${
                  b.label === "Expired" ? "bg-rose-50/80 dark:bg-rose-950/30" : ""
                }`}
              >
                <td className="px-1.5 py-1 font-semibold text-slate-800 dark:text-[#F8FAFC]">{b.label}</td>
                <td className="px-1.5 py-1 text-right tabular-nums font-semibold">
                  {b.qty.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td className="px-1.5 py-1 text-right tabular-nums text-slate-500">
                  {b.qtyPct.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
                </td>
                <td className="px-1.5 py-1 text-right tabular-nums font-semibold">
                  {b.val.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td className="px-1.5 py-1 text-right tabular-nums text-slate-500">
                  {b.valPct.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ChartCard>
  );
}

