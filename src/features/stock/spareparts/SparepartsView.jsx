import React from "react";
import { DistributionChart, RankingChart } from "../../../shared/components/SwitchableChart";
import AgingByGroupPanel from "../components/AgingByGroupPanel";

export default function SparepartsView({
  presentMode,
  isSpareparts,
  drillGroup,
  setDrillGroup,
  drillItem,
  setDrillItem,
  agingSummaryScoped,
  agingUnit,
  setAgingUnit,
  valLabel,
  qtyLabel,
  agingFilter,
  setAgingFilter,
  agingByGroup,
  agingCategoryConfig,
  endStockByGroupValue,
}) {
  return (
    <div
      className={`grid grid-cols-1 lg:grid-cols-2 gap-1.5 w-full ${
        presentMode ? "lg:items-stretch lg:h-[440px]" : "lg:items-start"
      }`}
    >
      {/* KIRI: Komposisi Aging Stock (Dipindah ke Sisi Kiri untuk Spareparts & Highlight Rupiah) */}
      <div className={`min-w-0 flex flex-col gap-1.5 w-full ${presentMode ? "min-h-0 h-full justify-between" : "self-start"}`}>
        <div className={`min-w-0 flex flex-col ${presentMode ? "min-h-0 h-[calc(48%-3px)]" : "h-[200px] lg:h-[212px]"}`}>
          <DistributionChart
            data={agingSummaryScoped
              .filter((s) => s.value > 0)
              .map((s) => ({ name: s.label, value: s.value, color: s.color }))}
            title={drillGroup ? `Komposisi Aging · ${drillGroup}` : "Komposisi Aging Stock"}
            subtitle={
              isSpareparts
                ? "Proporsi usia stock (Juta Rp)"
                : `Proporsi usia (${agingUnit === "juta" ? valLabel : qtyLabel})`
            }
            unit={isSpareparts ? "Jt Rp" : (agingUnit === "juta" ? valLabel : qtyLabel)}
            slotId="chart-aging"
            mergeOthers={false}
            height={presentMode ? 135 : 150}
            actions={
              isSpareparts ? (
                <div className="flex items-center gap-1">
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                    Nilai (Rp)
                  </span>
                  <select
                    value={agingFilter}
                    onChange={(e) => setAgingFilter(e.target.value)}
                    className="text-[10px] bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] rounded px-1 py-0.5 text-slate-700 dark:text-slate-200 font-medium cursor-pointer"
                  >
                    <option value="ALL">Semua Aging</option>
                    <option value="Aging_1_3Month">1-3 Bulan</option>
                    <option value="Aging_4_6Month">4-6 Bulan</option>
                    <option value="Aging_7_9Month">7-9 Bulan</option>
                    <option value="Aging_10_12Month">10-12 Bulan</option>
                    <option value="Aging_Over1Year">&gt; 1 Tahun</option>
                  </select>
                </div>
              ) : (
                <div className="flex rounded-md border border-slate-200 dark:border-[#334155] overflow-hidden text-[10px]">
                  <button
                    type="button"
                    onClick={() => setAgingUnit("ton")}
                    className={`px-1.5 py-0.5 cursor-pointer font-medium ${
                      agingUnit === "ton"
                        ? "bg-brand-blue text-white font-semibold"
                        : "bg-slate-50 dark:bg-[#1E293B] text-slate-600 dark:text-[#94A3B8]"
                    }`}
                  >
                    {qtyLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAgingUnit("juta")}
                    className={`px-1.5 py-0.5 cursor-pointer font-medium ${
                      agingUnit === "juta"
                        ? "bg-brand-blue text-white font-semibold"
                        : "bg-slate-50 dark:bg-[#1E293B] text-slate-600 dark:text-[#94A3B8]"
                    }`}
                  >
                    Juta
                  </button>
                </div>
              )
            }
          />
        </div>
        <div className={`min-w-0 flex flex-col ${presentMode ? "min-h-0 h-[calc(52%-3px)]" : "h-[200px] lg:h-[218px]"}`}>
          <AgingByGroupPanel
            summary={agingSummaryScoped}
            byGroup={agingByGroup}
            config={agingCategoryConfig}
            qtyLabel={isSpareparts ? "Jt Rp" : (agingUnit === "juta" ? valLabel : qtyLabel)}
            overAgedValue={
              agingSummaryScoped.find((s) => s.key === agingCategoryConfig?.overAgedKey)?.value || 0
            }
            filterHint={drillGroup}
            selectedGroup={drillGroup}
            onSelectGroup={(g) => {
              setDrillGroup((prev) => (prev === g ? null : g));
              setDrillItem(null);
            }}
            title="Aging Stock"
          />
        </div>
      </div>

      {/* KANAN: End Stock by Inventory Value by Group (Dipindah ke Sisi Kanan untuk Spareparts) */}
      <div className={`min-w-0 flex flex-col gap-1.5 w-full ${presentMode ? "min-h-0 h-full" : "self-start"}`}>
        <div className={`min-w-0 flex flex-col ${presentMode ? "min-h-0 h-full" : "h-[406px] lg:h-[436px]"}`}>
          <RankingChart
            data={endStockByGroupValue}
            title="End Stock by Inventory Value by Group"
            subtitle={
              drillGroup
                ? `Filter: ${drillGroup} · klik lagi untuk reset`
                : `Semua grup by nilai (${valLabel}) · klik bar untuk filter`
            }
            valueLabel={valLabel}
            slotId="chart-movement"
            height={presentMode ? 350 : 436}
            scrollable={true}
            maxBars={null}
            labelWidth={120}
            labelMaxLen={22}
            selectedLabel={drillGroup}
            onBarClick={(label) => {
              setDrillGroup((prev) => (prev === label ? null : label));
              setDrillItem(null);
            }}
          />
        </div>
      </div>
    </div>
  );
}

