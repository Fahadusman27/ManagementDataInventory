import React from "react";
import { DistributionChart } from "../../../shared/components/SwitchableChart";
import BelowSafetyPanel from "../components/BelowSafetyPanel";
import AgingByGroupPanel from "../components/AgingByGroupPanel";
import { AGING_CONFIGS } from "../constants/agingConfigs";

export default function FuelView({
  presentMode,
  endStockByValue,
  valLabel,
  qtyLabel,
  belowSafetyItems,
  drillItems,
  agingSummaryScoped,
  agingFilter,
  setAgingFilter,
  agingUnit,
  drillItem,
  agingByGroup,
  agingCategoryConfig,
}) {
  return (
    <div className={`space-y-1.5 w-full ${presentMode ? "lg:min-h-[calc(100vh-11rem)]" : ""}`}>
      {/* Baris 1: End Stock by Inventory Value (Kiri) · Komposisi Aging Stock (Kanan) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-1.5 min-w-0">
        <div className={`min-w-0 flex flex-col ${presentMode ? "min-h-0 h-full" : "h-[200px] lg:h-[220px]"}`}>
          <DistributionChart
            data={endStockByValue.map((r) => ({
              name: r.label,
              value: r.value,
            }))}
            title="End Stock by Inventory Value"
            subtitle={`Proporsi nilai (${valLabel})`}
            unit={valLabel}
            slotId="chart-inv-value"
            mergeOthers={true}
            maxItems={8}
            height={160}
          />
        </div>

        <div className={`min-w-0 flex flex-col ${presentMode ? "min-h-0 h-full" : "h-[200px] lg:h-[220px]"}`}>
          <DistributionChart
            data={agingSummaryScoped
              .filter((s) => s.value > 0)
              .filter((s) => (agingFilter !== "ALL" ? s.key === agingFilter : true))
              .map((s) => ({ name: s.label, value: s.value, color: s.color }))}
            title={drillItem ? `Komposisi Aging · ${drillItem}` : "Komposisi Aging Stock"}
            subtitle={`Proporsi usia (${agingUnit === "juta" ? valLabel : qtyLabel})`}
            unit={agingUnit === "juta" ? valLabel : qtyLabel}
            slotId="chart-aging"
            mergeOthers={false}
            height={160}
            actions={
              <div className="flex items-center gap-1.5 flex-wrap">
                <select
                  id="filter-aging-fuel"
                  value={agingFilter}
                  onChange={(e) => setAgingFilter(e.target.value)}
                  className="text-[10px] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-[#334155] rounded-md px-1.5 py-0.5 text-slate-700 dark:text-slate-200 font-semibold focus:outline-none focus:ring-1 focus:ring-brand-blue cursor-pointer"
                  title="Filter Usia Stock"
                >
                  <option value="ALL">Semua Usia Stock</option>
                  {(agingCategoryConfig || AGING_CONFIGS.R)?.keys
                    ?.filter((k) => k !== "Aging_Undefined")
                    .map((k) => (
                      <option key={k} value={k}>
                        {(agingCategoryConfig || AGING_CONFIGS.R).labels[k] || k}
                      </option>
                    ))}
                </select>
              </div>
            }
            selectedLabel={(agingCategoryConfig || AGING_CONFIGS.R)?.labels?.[agingFilter] || null}
            onItemClick={(entry) => {
              const name = typeof entry === "string" ? entry : (entry?.name || entry?.label || "");
              const cfg = agingCategoryConfig || AGING_CONFIGS.R;
              const foundKey = cfg?.keys.find(
                (k) => cfg.labels[k] === name || k === name
              );
              if (foundKey) {
                setAgingFilter((prev) => (prev === foundKey ? "ALL" : foundKey));
              }
            }}
          />
        </div>
      </div>

      {/* Baris 2: Items Below Safety (Kiri) · Aging Stock by Group (Kanan) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-1.5 min-w-0">
        <div className={`min-w-0 flex flex-col ${presentMode ? "min-h-0 h-full" : "h-[200px] lg:h-[220px]"}`}>
          <BelowSafetyPanel
            rows={drillItems && drillItems.length > 0 ? drillItems : belowSafetyItems}
            qtyLabel={qtyLabel}
            title={`Items Below Safety · ${belowSafetyItems.length} item`}
          />
        </div>

        <div className={`min-w-0 flex flex-col ${presentMode ? "min-h-0 h-full" : "h-[200px] lg:h-[220px]"}`}>
          <AgingByGroupPanel
            summary={agingSummaryScoped}
            byGroup={agingByGroup}
            config={agingCategoryConfig}
            qtyLabel={agingUnit === "juta" ? valLabel : qtyLabel}
            overAgedValue={
              agingSummaryScoped.find((s) => s.key === (agingCategoryConfig || AGING_CONFIGS.R)?.overAgedKey)?.value || 0
            }
            filterHint={null}
            title="Aging Stock"
          />
        </div>
      </div>
    </div>
  );
}

