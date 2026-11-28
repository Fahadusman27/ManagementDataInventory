import React, { useState, useMemo } from "react";
import ChartCard from "../../../shared/components/charts/ChartCard";

export default function EndVsSafetyTable({
  rows = [],
  qtyLabel,
  selectedGroup,
  onSelectGroup,
  filterUnsafe = false,
  filterSafe = false,
  onFilterChange,
  unsafeCount = 0,
  safeCount = 0,
  tall = false,
  hideGapStatus = false,
}) {
  // Sort interaktif — default End besar → kecil
  const [sortKey, setSortKey] = useState("endQty");
  const [sortDir, setSortDir] = useState("desc");

  // Filter mode: "all" | "unsafe" | "safe" — tetap tampil per grup
  const filtered = useMemo(() => {
    let list = [...rows];
    if (filterUnsafe) {
      list = list.filter(
        (r) => Number(r.gap) < -0.01 || Number(r.unsafeItems) > 0
      );
    } else if (filterSafe) {
      list = list.filter(
        (r) => Number(r.gap) >= -0.01 && Number(r.unsafeItems || 0) === 0
      );
    }
    const dir = sortDir === "asc" ? 1 : -1;
    const key = sortKey || "endQty";
    list.sort((a, b) => {
      if (key === "group") {
        return String(a.group || "").localeCompare(String(b.group || ""), "id-ID") * dir;
      }
      if (key === "status") {
        const ua = Number(a.unsafeItems) || 0;
        const ub = Number(b.unsafeItems) || 0;
        // status: unsafe dulu saat desc (lebih banyak unsafe di atas)
        return (ua - ub) * dir;
      }
      const va = Number(a[key]) || 0;
      const vb = Number(b[key]) || 0;
      return (va - vb) * dir;
    });
    return list;
  }, [rows, filterUnsafe, filterSafe, sortKey, sortDir]);

  const totals = useMemo(() => {
    return filtered.reduce(
      (acc, r) => {
        acc.endQty += Number(r.endQty) || 0;
        acc.safetyQty += Number(r.safetyQty) || 0;
        acc.gap += Number(r.gap) || 0;
        return acc;
      },
      { endQty: 0, safetyQty: 0, gap: 0 }
    );
  }, [filtered]);

  const mode = filterUnsafe ? "unsafe" : filterSafe ? "safe" : "all";

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    } else {
      setSortKey(key);
      // angka default besar → kecil; group default A→Z
      setSortDir(key === "group" ? "asc" : "desc");
    }
  };

  const SortTh = ({ colKey, children, align = "right" }) => {
    const active = sortKey === colKey;
    return (
      <th
        onClick={() => handleSort(colKey)}
        className={`font-bold px-1.5 py-1 cursor-pointer select-none hover:text-brand-blue dark:hover:text-brand-blue-dark transition-colors ${
          align === "left" ? "text-left" : align === "center" ? "text-center" : "text-right"
        } ${active ? "text-brand-blue dark:text-brand-blue-dark" : ""}`}
        title={`Urutkan ${typeof children === "string" ? children : colKey}`}
      >
        <span className={`inline-flex items-center gap-0.5 ${align === "right" ? "justify-end w-full" : ""}`}>
          {children}
          {active && (
            <span className="text-[8px] leading-none">{sortDir === "desc" ? "↓" : "↑"}</span>
          )}
        </span>
      </th>
    );
  };

  const filterActions = onFilterChange ? (
    <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg border border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#1E293B]">
      <button
        type="button"
        onClick={() => onFilterChange("all")}
        className={`px-1.5 py-0.5 rounded-md text-[9px] font-bold transition cursor-pointer ${
          mode === "all"
            ? "bg-brand-blue dark:bg-brand-blue-dark text-white shadow-xs"
            : "text-slate-600 dark:text-[#94A3B8] hover:bg-slate-100 dark:hover:bg-slate-800"
        }`}
      >
        Semua
      </button>
      <button
        type="button"
        onClick={() => onFilterChange("unsafe")}
        className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[9px] font-bold transition cursor-pointer ${
          mode === "unsafe"
            ? "bg-red-500 text-white shadow-xs"
            : "text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
        }`}
        title="Tampilkan grup yang punya item Unsafe"
      >
        Unsafe
        {unsafeCount > 0 && (
          <span className={`px-1 py-0.5 rounded-full text-[8px] tabular-nums leading-none ${
            mode === "unsafe" ? "bg-white/25 text-white" : "bg-red-500 text-white"
          }`}>
            {unsafeCount}
          </span>
        )}
      </button>
      <button
        type="button"
        onClick={() => onFilterChange("safe")}
        className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[9px] font-bold transition cursor-pointer ${
          mode === "safe"
            ? "bg-blue-500 text-white shadow-xs"
            : "text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40"
        }`}
        title="Tampilkan grup yang seluruhnya Safe"
      >
        Safe
        {safeCount > 0 && (
          <span className={`px-1 py-0.5 rounded-full text-[8px] tabular-nums leading-none ${
            mode === "safe" ? "bg-white/25 text-white" : "bg-blue-500 text-white"
          }`}>
            {safeCount}
          </span>
        )}
      </button>
    </div>
  ) : null;

  return (
    <ChartCard
      title={`End vs Safety (${qtyLabel})`}
      subtitle="Gap = End − Safety · klik header untuk sortir · klik grup untuk detail"
      actions={filterActions}
      className={tall ? "min-h-[380px] lg:min-h-[440px] h-full present-mode:min-h-0" : ""}
    >
      <div className="overflow-y-auto min-h-0 flex-1 max-h-full custom-scrollbar pr-0.5">
        <table className="w-full text-[9px] sm:text-[10px]">
          <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-800 shadow-xs">
            <tr className="text-slate-500 dark:text-[#94A3B8]">
              <SortTh colKey="group" align="left">Group</SortTh>
              <SortTh colKey="endQty">End</SortTh>
              <SortTh colKey="safetyQty">Safety</SortTh>
              <SortTh colKey="gap">Gap</SortTh>
              <SortTh colKey="status" align="center">Status</SortTh>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-2 py-4 text-center text-slate-400 italic">
                  {filterUnsafe ? "Tidak ada grup Unsafe" : filterSafe ? "Tidak ada grup Safe" : "Tidak ada data"}
                </td>
              </tr>
            ) : (
              filtered.map((row) => {
                const isSelected = selectedGroup === row.group;
                const nUnsafe = Number(row.unsafeItems) || 0;
                const isUnsafe = nUnsafe > 0 || Number(row.gap) < -0.01;
                return (
                  <tr
                    key={row.group}
                    onClick={() => onSelectGroup?.(row.group)}
                    className={`border-t border-slate-100 dark:border-[#334155] cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-brand-blue/15 dark:bg-brand-blue-dark/30 ring-1 ring-inset ring-brand-blue font-bold"
                        : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    }`}
                  >
                    <td className="px-1.5 py-1 font-semibold text-slate-800 dark:text-[#F8FAFC] max-w-[90px] truncate" title={row.group}>
                      {row.group}
                    </td>
                    <td className="px-1.5 py-1 text-right tabular-nums font-medium">
                      {Number(row.endQty).toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-1.5 py-1 text-right tabular-nums">
                      {Number(row.safetyQty).toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td
                      className={`px-1.5 py-1 text-right tabular-nums font-bold ${
                        isUnsafe
                          ? "bg-red-100 dark:bg-red-950/50 text-red-600 dark:text-red-400"
                          : "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400"
                      }`}
                    >
                      {Number(row.gap).toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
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
          {filtered.length > 0 && (
            <tfoot className="sticky bottom-0 z-10 bg-slate-50/95 dark:bg-slate-800/95 backdrop-blur-xs font-bold border-t-2 border-slate-200 dark:border-[#334155] shadow-xs">
              <tr>
                <td className="px-1.5 py-1 text-slate-600 dark:text-[#94A3B8] uppercase text-[8px] tracking-wide">Total</td>
                <td className="px-1.5 py-1 text-right tabular-nums text-slate-800 dark:text-[#F8FAFC]">
                  {totals.endQty.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td className="px-1.5 py-1 text-right tabular-nums text-slate-800 dark:text-[#F8FAFC]">
                  {totals.safetyQty.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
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

