import React, { useMemo } from "react";
import ChartCard from "../../../shared/components/charts/ChartCard";
import { isExpiredStatus, getExpiredStatusBadge } from "../chemical/chemicalUtils";

export default function DrillItemPanel({
  groupName,
  items = [],
  qtyLabel,
  valLabel = "Jt",
  onClose,
  showAllDefault = true,
  showExpired = false,
  title = "End Stock by Items",
  tall = false,
  hideGapStatus = false,
}) {
  const hasGroup = Boolean(groupName);
  const displayTitle = hasGroup ? `${title} · ${groupName}` : title;

  const totals = useMemo(() => {
    return items.reduce(
      (acc, r) => {
        acc.endQty += Number(r.endQty) || 0;
        acc.safetyQty += Number(r.safetyQty) || 0;
        acc.endVal += Number(r.endVal) || 0;
        acc.gap += Number(r.gap) || 0;
        return acc;
      },
      { endQty: 0, safetyQty: 0, endVal: 0, gap: 0 }
    );
  }, [items]);

  return (
    <ChartCard
      title={displayTitle}
      subtitle={
        hasGroup
          ? `${items.length} item · End (${qtyLabel}) · Rupiah (${valLabel}) · Gap · Safe biru · Unsafe merah`
          : showAllDefault
            ? `Semua item · ${items.length} baris · ${qtyLabel}`
            : "Klik grup di End vs Safety untuk filter"
      }
      actions={
        onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="text-[9px] font-semibold text-brand-blue dark:text-brand-blue-dark hover:underline cursor-pointer"
          >
            {hasGroup ? "← Kembali ke Grup" : "← Tutup filter"}
          </button>
        ) : null
      }
      className={tall ? "min-h-[380px] lg:min-h-[440px] h-full present-mode:min-h-0" : ""}
    >
      <div className="overflow-y-auto min-h-0 flex-1 max-h-full custom-scrollbar pr-0.5">
        <table className="w-full text-[9px] sm:text-[10px]">
          <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-800 shadow-xs text-left">
            <tr className="text-slate-500 dark:text-[#94A3B8]">
              <th className="px-1.5 py-1 font-bold">Item</th>
              <th className="px-1.5 py-1 font-bold">Lokasi</th>
              {showExpired && <th className="px-1.5 py-1 font-bold">Expired</th>}
              <th className="px-1.5 py-1 font-bold text-right">End</th>
              <th className="px-1.5 py-1 font-bold text-right">Safety</th>
              <th className="px-1.5 py-1 font-bold text-right">End Stock (Rp)</th>
              {!hideGapStatus && <th className="px-1.5 py-1 font-bold text-right">Gap</th>}
              {!hideGapStatus && <th className="px-1.5 py-1 font-bold text-center">Status</th>}
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={showExpired ? 7 : 6} className="px-2 py-4 text-center text-slate-400 italic">
                  Tidak ada item
                </td>
              </tr>
            ) : (
              items.slice(0, 80).map((row, i) => {
                const isExp = isExpiredStatus(row.expiredStatus) || isExpiredStatus(row.ExpiredStatus);
                const isUnsafe = row.gap < -0.01;
                return (
                  <tr
                    key={`${row.itemId}-${i}`}
                    className={`border-t border-slate-100 dark:border-[#334155] hover:bg-slate-50 dark:hover:bg-slate-800/40 ${
                      isExp ? "bg-rose-50/60 dark:bg-rose-950/20" : ""
                    }`}
                  >
                    <td className="px-1.5 py-1 max-w-[90px] truncate" title={`${row.itemId} · ${row.nama}`}>
                      <span className="font-mono font-semibold text-brand-blue dark:text-brand-blue-dark text-[8px] block truncate">
                        {row.itemId}
                      </span>
                      <span className="text-slate-700 dark:text-[#E2E8F0] truncate block">{row.nama}</span>
                    </td>
                    <td className="px-1.5 py-1 text-slate-600 dark:text-[#94A3B8] max-w-[56px] truncate" title={row.lokasi}>
                      {row.lokasi || "–"}
                    </td>
                    {showExpired && (
                      <td className="px-1.5 py-1">
                        {(() => {
                          const badge = getExpiredStatusBadge(row.expiredStatus || row.ExpiredStatus);
                          if (!badge) return <span className="text-slate-400">–</span>;
                          return (
                            <span className={`inline-block px-1 py-0.5 rounded text-[8px] font-bold border ${badge.className}`}>
                              {badge.label}
                            </span>
                          );
                        })()}
                      </td>
                    )}
                    <td className="px-1.5 py-1 text-right tabular-nums font-semibold">
                      {Number(row.endQty).toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-1.5 py-1 text-right tabular-nums text-slate-600 dark:text-[#94A3B8]">
                      {Number(row.safetyQty || 0).toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-1.5 py-1 text-right tabular-nums font-semibold">
                      {Number(row.endVal || 0).toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    {!hideGapStatus && (
                      <td
                        className={`px-1.5 py-1 text-right tabular-nums font-bold ${
                          isUnsafe
                            ? "bg-red-100 dark:bg-red-950/50 text-red-600 dark:text-red-400"
                            : "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400"
                        }`}
                      >
                        {Number(row.gap).toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    )}
                    {!hideGapStatus && (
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
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
          {items.length > 0 && (
            <tfoot className="sticky bottom-0 z-10 bg-slate-50/95 dark:bg-slate-800/95 backdrop-blur-xs font-bold border-t-2 border-slate-200 dark:border-[#334155] shadow-xs">
              <tr>
                <td className="px-1.5 py-1 text-slate-600 dark:text-[#94A3B8] uppercase text-[8px] tracking-wide" colSpan={showExpired ? 3 : 2}>
                  Total
                </td>
                <td className="px-1.5 py-1 text-right tabular-nums text-slate-800 dark:text-[#F8FAFC]">
                  {totals.endQty.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td className="px-1.5 py-1 text-right tabular-nums text-slate-800 dark:text-[#F8FAFC]">
                  {totals.safetyQty.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td className="px-1.5 py-1 text-right tabular-nums text-slate-800 dark:text-[#F8FAFC]">
                  {totals.endVal.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                {!hideGapStatus && (
                  <td
                    className={`px-1.5 py-1 text-right tabular-nums ${
                      totals.gap < -0.01
                        ? "bg-red-100 dark:bg-red-950/50 text-red-600 dark:text-red-400"
                        : "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400"
                    }`}
                  >
                    {totals.gap.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                )}
                {!hideGapStatus && <td />}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </ChartCard>
  );
}

