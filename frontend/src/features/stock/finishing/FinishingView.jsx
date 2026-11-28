import React from "react";
import { DistributionChart } from "../../../shared/components/SwitchableChart";
import DrillItemPanel from "../components/DrillItemPanel";
import EndVsSafetyTable from "../components/EndVsSafetyTable";
import ItemsVsSafetyDetailPanel from "../components/ItemsVsSafetyDetailPanel";
import { AGING_CONFIGS } from "../constants/agingConfigs";

export default function FinishingView({
  presentMode,
  drillGroup,
  setDrillGroup,
  drillItem,
  setDrillItem,
  drillItems,
  endVsSafetyByGroup,
  filterUnsafeOnly,
  setFilterUnsafeOnly,
  filterSafeOnly,
  setFilterSafeOnly,
  summary,
  qtyLabel,
  valLabel,
  agingSummaryScoped,
  agingUnit,
  agingFilter,
  setAgingFilter,
  agingByItem,
  agingCategoryConfig,
}) {
  return (
    <div
      className={`grid grid-cols-1 lg:grid-cols-2 gap-1.5 w-full lg:items-stretch ${
        presentMode ? "lg:h-[calc(100vh-11rem)] lg:grid-rows-2" : ""
      }`}
    >
      {/* KIRI: End vs Safety (Unit) - Grouping & Detail Barang */}
      <div
        className={`min-w-0 flex flex-col lg:row-span-2 ${
          presentMode ? "min-h-0 h-full" : "h-[420px] lg:h-[436px]"
        }`}
      >
        {drillGroup ? (
          <DrillItemPanel
            groupName={drillGroup}
            items={drillItems}
            qtyLabel={qtyLabel}
            valLabel={valLabel}
            onClose={() => {
              setDrillGroup(null);
              setDrillItem(null);
            }}
            showAllDefault={false}
            title="Items vs Safety"
            tall
            hideGapStatus={false}
          />
        ) : (
          <EndVsSafetyTable
            rows={endVsSafetyByGroup}
            qtyLabel={qtyLabel}
            selectedGroup={drillGroup}
            onSelectGroup={(g) => {
              setDrillGroup(g);
              setDrillItem(null);
            }}
            filterUnsafe={filterUnsafeOnly}
            filterSafe={filterSafeOnly}
            onFilterChange={(mode) => {
              if (mode === "unsafe") {
                setFilterUnsafeOnly(true);
                setFilterSafeOnly(false);
              } else if (mode === "safe") {
                setFilterUnsafeOnly(false);
                setFilterSafeOnly(true);
              } else {
                setFilterUnsafeOnly(false);
                setFilterSafeOnly(false);
              }
            }}
            unsafeCount={summary.unsafeCount || 0}
            safeCount={Math.max(
              0,
              (endVsSafetyByGroup?.length || 0) -
                (endVsSafetyByGroup || []).filter(
                  (r) => (r.unsafeItems || 0) > 0 || r.gap < -0.01
                ).length
            )}
            tall
          />
        )}
      </div>

      {/* KANAN ATAS: Komposisi Aging Stock */}
      <div className={`min-w-0 ${presentMode ? "min-h-0 h-full" : "h-[200px] lg:h-[212px]"}`}>
        <DistributionChart
          data={agingSummaryScoped
            .filter((s) => s.value > 0)
            .filter((s) => agingFilter === "ALL" || s.key === agingFilter)
            .map((s) => ({ name: s.label, value: s.value, color: s.color }))}
          title={drillGroup ? `Komposisi Aging · ${drillGroup}` : "Komposisi Aging Stock"}
          subtitle={`Proporsi usia (${agingUnit === "juta" ? valLabel : qtyLabel})`}
          unit={agingUnit === "juta" ? valLabel : qtyLabel}
          slotId="chart-aging"
          mergeOthers={false}
          height={160}
          actions={
            <div className="inline-flex items-center gap-1 text-[10px]">
              <select
                id="filter-aging-finishing"
                value={agingFilter}
                onChange={(e) => setAgingFilter(e.target.value)}
                className="text-[10px] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-[#334155] rounded-md px-1.5 py-0.5 text-slate-700 dark:text-slate-200 font-semibold focus:outline-none focus:ring-1 focus:ring-brand-blue cursor-pointer"
                title="Filter Usia Stock"
              >
                <option value="ALL">Semua Usia Stock</option>
                {(agingCategoryConfig || AGING_CONFIGS.P)?.keys
                  ?.filter((k) => k !== "Aging_Undefined")
                  .map((k) => (
                    <option key={k} value={k}>
                      {(agingCategoryConfig || AGING_CONFIGS.P).labels[k] || k}
                    </option>
                  ))}
              </select>
            </div>
          }
          selectedLabel={(agingCategoryConfig || AGING_CONFIGS.P)?.labels?.[agingFilter] || null}
          onItemClick={(entry) => {
            const name = typeof entry === "string" ? entry : (entry?.name || entry?.label || "");
            if (!name) return;
            const cfg = agingCategoryConfig || AGING_CONFIGS.P;
            const foundKey = cfg?.keys.find(
              (k) => cfg.labels[k] === name || k === name
            );
            if (foundKey) {
              setAgingFilter((prev) => (prev === foundKey ? "ALL" : foundKey));
            }
          }}
        />
      </div>

      {/* KANAN BAWAH: Items vs Safety (Detail) - Tampilkan Semua Barang (atau filter per group saat diklik) */}
      <div
        className={`min-w-0 flex flex-col ${
          presentMode ? "min-h-0 h-full" : "h-[200px] lg:h-[218px]"
        }`}
      >
        <ItemsVsSafetyDetailPanel
          items={agingByItem}
          config={agingCategoryConfig}
          qtyLabel={agingUnit === "juta" ? valLabel : qtyLabel}
          filterHint={drillGroup}
          selectedItem={drillItem}
          onSelectItem={(itemNama) => setDrillItem((prev) => (prev === itemNama ? null : itemNama))}
          title="Items vs Safety (Detail)"
        />
      </div>
    </div>
  );
}
