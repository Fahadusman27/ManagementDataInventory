import React from "react";
import { DistributionChart, RankingChart } from "../../../shared/components/SwitchableChart";
import DrillItemPanel from "../components/DrillItemPanel";
import EndVsSafetyTable from "../components/EndVsSafetyTable";
import ItemsVsSafetyDetailPanel from "../components/ItemsVsSafetyDetailPanel";

export default function ChemicalView({
  presentMode,
  drillGroup,
  setDrillGroup,
  drillItem,
  setDrillItem,
  drillItems,
  drillLocationGroup,
  setDrillLocationGroup,
  drillLocation,
  setDrillLocation,
  expiryFilter,
  setExpiryFilter,
  expiredStatusFilterAction,
  endVsSafetyByGroup,
  filterUnsafeOnly,
  setFilterUnsafeOnly,
  filterSafeOnly,
  setFilterSafeOnly,
  summary,
  qtyLabel,
  valLabel,
  compositionUnitLabel,
  compositionUnit,
  chemicalExpiryPie,
  chemicalExpiryByItem,
  chemicalExpiryConfig,
  pieByLocationScoped,
  chemicalLocationDetail,
}) {
  return (
    <div
      className={`grid grid-cols-1 lg:grid-cols-2 gap-1.5 w-full ${
        presentMode ? "lg:items-stretch lg:h-[440px]" : "lg:items-start"
      }`}
    >
      {/* KIRI: End vs Safety — scroll sendiri jika banyak baris */}
      <div
        className={`min-w-0 flex flex-col ${
          presentMode ? "min-h-0 h-full" : "min-h-[420px] max-h-[70vh]"
        }`}
      >
        {drillGroup ? (
          <DrillItemPanel
            groupName={drillGroup}
            items={drillItems}
            qtyLabel={qtyLabel}
            valLabel={valLabel}
            onClose={() => setDrillGroup(null)}
            showAllDefault={false}
            showExpired
            title="Items vs Safety"
            tall
          />
        ) : (
          <EndVsSafetyTable
            rows={endVsSafetyByGroup}
            qtyLabel={qtyLabel}
            selectedGroup={drillGroup}
            onSelectGroup={(g) => {
              setDrillGroup(g);
              setDrillItem(null);
              setExpiryFilter("ALL");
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

      {/* KANAN: Pasangan Expired Status (Atas) & Pasangan Location (Bawah) */}
      <div className={`min-w-0 flex flex-col gap-1.5 w-full ${presentMode ? "min-h-0 h-full justify-between" : "self-start"}`}>
        {/* Baris 1: Kiri Expired Status (Pie) · Kanan Expired Status by Group (Detail) */}
        <div className={`grid grid-cols-1 sm:grid-cols-2 gap-1.5 min-w-0 ${presentMode ? "min-h-0 h-[calc(50%-3px)]" : ""}`}>
          <div
            className={`min-w-0 flex flex-col ${
              presentMode ? "min-h-0 h-full" : "h-[200px] lg:h-[220px]"
            }`}
          >
            <DistributionChart
              data={chemicalExpiryPie}
              title={drillGroup ? `Expired Status · ${drillGroup}` : "Expired Status"}
              subtitle={
                compositionUnit === "juta" || compositionUnit === "rp"
                  ? `Nilai (${valLabel})`
                  : `Tonase (${qtyLabel})`
              }
              unit={compositionUnit === "juta" || compositionUnit === "rp" ? valLabel : qtyLabel}
              slotId="chart-pie"
              actions={expiredStatusFilterAction}
              mergeOthers={false}
              sortByValue={false}
              selectedLabel={
                expiryFilter === "Expired"
                  ? "Expired"
                  : expiryFilter === "<=30 d"
                    ? "<=30 Hari"
                    : expiryFilter === "31-90 d"
                      ? "31–90 Hari"
                      : expiryFilter === ">90 d"
                        ? "> 90 Hari"
                        : null
              }
              onItemClick={(name) => {
                if (name === "Expired") {
                  setExpiryFilter((prev) => (prev === "Expired" ? "ALL" : "Expired"));
                } else if (name === "<=30 Hari") {
                  setExpiryFilter((prev) => (prev === "<=30 d" ? "ALL" : "<=30 d"));
                } else if (name === "31–90 Hari") {
                  setExpiryFilter((prev) => (prev === "31-90 d" ? "ALL" : "31-90 d"));
                } else if (name === "> 90 Hari") {
                  setExpiryFilter((prev) => (prev === ">90 d" ? "ALL" : ">90 d"));
                }
              }}
              height={presentMode ? 135 : 160}
            />
          </div>
          <div
            className={`min-w-0 flex flex-col ${
              presentMode ? "min-h-0 h-full" : "h-[200px] lg:h-[220px]"
            }`}
          >
            <ItemsVsSafetyDetailPanel
              items={chemicalExpiryByItem}
              config={chemicalExpiryConfig}
              qtyLabel={
                compositionUnit === "juta" || compositionUnit === "rp" ? valLabel : qtyLabel
              }
              filterHint={drillGroup}
              selectedItem={drillItem}
              onSelectItem={(itemNama) => setDrillItem((prev) => (prev === itemNama ? null : itemNama))}
              title="Expired Status by Group"
            />
          </div>
        </div>

        {/* Baris 2: Kiri End Stock by Location (Pie) · Kanan Detail End Stock by Location (Bar) */}
        <div className={`grid grid-cols-1 sm:grid-cols-2 gap-1.5 min-w-0 ${presentMode ? "min-h-0 h-[calc(50%-3px)]" : ""}`}>
          <div
            className={`min-w-0 flex flex-col ${
              presentMode ? "min-h-0 h-full" : "h-[200px] lg:h-[220px]"
            }`}
          >
            <DistributionChart
              data={pieByLocationScoped}
              title={drillGroup ? `End Stock by Location · ${drillGroup}` : "End Stock by Location"}
              subtitle={
                compositionUnit === "juta" || compositionUnit === "rp"
                  ? `Nilai (${valLabel})`
                  : `Qty (${qtyLabel})`
              }
              unit={compositionUnitLabel}
              slotId="chart-location"
              actions={null}
              mergeOthers={false}
              selectedLabel={drillLocationGroup}
              onItemClick={(name) => setDrillLocationGroup((prev) => (prev === name ? null : name))}
              height={presentMode ? 135 : 160}
            />
          </div>
          <div
            className={`min-w-0 flex flex-col ${
              presentMode ? "min-h-0 h-full" : "h-[200px] lg:h-[220px]"
            }`}
          >
            <RankingChart
              data={chemicalLocationDetail}
              title={drillLocationGroup ? `Detail Lokasi · ${drillLocationGroup}` : "Detail End Stock by Location"}
              subtitle={
                drillLocationGroup
                  ? `Lokasi di ${drillLocationGroup} (${
                      compositionUnit === "juta" || compositionUnit === "rp" ? valLabel : qtyLabel
                    })`
                  : `Per NmLokasi (${
                      compositionUnit === "juta" || compositionUnit === "rp" ? valLabel : qtyLabel
                    })`
              }
              valueLabel={
                compositionUnit === "juta" || compositionUnit === "rp" ? valLabel : qtyLabel
              }
              slotId="chart-location-detail"
              actions={null}
              height={presentMode ? 135 : 160}
              labelWidth={85}
              labelMaxLen={16}
              selectedLabel={drillLocation}
              onBarClick={(loc) => setDrillLocation((prev) => (prev === loc ? null : loc))}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

