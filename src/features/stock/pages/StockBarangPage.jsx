import React, { useState, useEffect, useCallback, useMemo } from "react";
import { PageWrapper, ChartGrid } from "../../../shared/components/PageLayout";
import {
  MovementChart,
  DistributionChart,
} from "../../../shared/components/SwitchableChart";
import DataTable from "../../../shared/components/charts/DataTable";
import { getItemColor } from "../../../shared/components/charts/chartUtils";
import GroupFilter, { GroupEmptyState } from "../../../shared/components/GroupFilter";
import { matchGroup } from "../../../shared/data/groupingConfig";
import { useDateRange } from "../../../shared/context/DateRangeContext";
import { usePresentation } from "../../../shared/context/PresentationContext";
import {
  RefreshCw,
  AlertTriangle,
  BarChart2,
  Table2,
  Eye,
  Filter,
  ChevronDown,
  RotateCcw,
} from "lucide-react";

// ── Modular Stock Imports ──
import { AGING_CONFIGS } from "../constants/agingConfigs";
import {
  toIsoDate,
  val,
  num,
  fetchStockBarang,
  normalizeStockData,
} from "../utils/stockHelpers";
import { getStockTableColumns } from "../utils/tableColumns";
import {
  isExpiredStatus,
  getExpiredStatusBadge,
  getExpiredStatusColor,
  getChemicalLocationGroup,
  getChemicalLocationColor,
  CHEMICAL_EXPIRY_CONFIG,
} from "../chemical/chemicalUtils";
import ChemicalExpiryPanel from "../chemical/ChemicalExpiryPanel";
import ChemicalView from "../chemical/ChemicalView";
import RawMaterialView from "../rawMaterial/RawMaterialView";
import { getFuelAgingValue } from "../fuel/fuelUtils";
import FuelView from "../fuel/FuelView";
import SparepartsView from "../spareparts/SparepartsView";

// ── Shared Stock Components ──
import SummaryCard from "../components/SummaryCard";
import AgingByGroupPanel from "../components/AgingByGroupPanel";
import ItemsVsSafetyDetailPanel from "../components/ItemsVsSafetyDetailPanel";
import EndVsSafetyTable from "../components/EndVsSafetyTable";
import DrillItemPanel from "../components/DrillItemPanel";
import BelowSafetyPanel from "../components/BelowSafetyPanel";

// ── Backwards Compatible Exports ──
export { AGING_CONFIGS };
export {
  isExpiredStatus,
  getExpiredStatusBadge,
  getExpiredStatusColor,
  getChemicalLocationGroup,
  getChemicalLocationColor,
};
export { getFuelAgingValue };

/**
 * Modern Unified Stock Barang Page
 * Mendukung 6 Kategori Inventaris:
 * 1. Raw Material ('B')
 * 2. Chemical ('K')
 * 3. Fuel ('R')
 * 4. Finishing Material ('P')
 * 5. General Material ('A')
 * 6. Spareparts ('S')
 */
export default function StockBarangPage({
  title = "Stock Barang",
  tipe = "B",
  defaultUnit = "ton",
  showTop5: _showTop5 = true,
  showUsagePie: _showUsagePie = false,
  showDeptUsage: _showDeptUsage = false,
}) {
  const { startDate, endDate, registerPageFilters, chartGroupBy } = useDateRange();

  const [rawData, setRawData] = useState([]);
  const [overOneYearAlerts, setOverOneYearAlerts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const isChemical = tipe === "K";
  const isRawMaterial = tipe === "B";
  const isFuel = tipe === "R";
  const isFinishing = tipe === "P";
  const isGeneral = tipe === "A";
  const isSpareparts = tipe === "S";
  const hasSafetyStock = tipe === "B" || tipe === "P" || tipe === "R" || tipe === "K";

  // Kapasitas gudang Raw Material (Ton) — diambil dari t_WRHCapacity (where Tipe = 'B')
  const WAREHOUSE_CAPACITY_TON = 24500;
  const [wrhCapacity, setWrhCapacity] = useState(WAREHOUSE_CAPACITY_TON);

  // Filter states
  const [selectedGroup, setSelectedGroup] = useState("ALL");
  const [showMobileFilter, setShowMobileFilter] = useState(false);
  const [selectedItem] = useState("ALL");
  const [filterOverOneYearOnly, setFilterOverOneYearOnly] = useState(false);
  const [filterUnsafeOnly, setFilterUnsafeOnly] = useState(false);
  const [filterSafeOnly, setFilterSafeOnly] = useState(false);
  const [rmViewTab, setRmViewTab] = useState("charts"); // charts | table | all
  const [agingFilter, setAgingFilter] = useState("ALL");
  const [expiryFilter, setExpiryFilter] = useState("ALL");
  const { presentMode } = usePresentation();

  // Aging unit: "ton" | "juta" — P / A / S default ke Rupiah
  const [agingUnit, setAgingUnit] = useState(
    tipe === "P" || tipe === "A" || tipe === "S" ? "juta" : "ton"
  );

  // Drill-down grup / item ranking → filter chart + detail
  const [drillGroup, setDrillGroup] = useState(null);
  const [drillItem, setDrillItem] = useState(null);
  const [drillLocationGroup, setDrillLocationGroup] = useState(null);
  const [drillLocation, setDrillLocation] = useState(null);

  // Unit toggles
  const [qtyUnit, setQtyUnit] = useState(isFuel ? "ton" : defaultUnit);
  const [valUnit, setValUnit] = useState("juta"); // "rp" | "juta"
  // Fuel / Finishing / General / Sparepart → default komposisi by nilai IDR
  const [compositionUnit, setCompositionUnit] = useState(
    tipe === "P" || tipe === "A" || tipe === "S" ? "juta" : "qty"
  ); // "qty" | "juta"

  // Register filter targets
  useEffect(() => {
    const opts = [
      { id: "chart-movement", label: hasSafetyStock ? "End Stock vs Safety Stock" : "Daily Movement", type: "chart" },
      { id: "chart-pie", label: "Komposisi by Group", type: "chart" },
      { id: "chart-trend", label: "Inventory Movement / Trend", type: "chart" },
      ...(tipe !== "K" ? [{ id: "chart-aging", label: "Aging Stock", type: "chart" }] : []),
      ...(isChemical ? [
        { id: "chart-expiry-pie", label: "Komposisi Expired Status", type: "chart" },
        { id: "chart-location", label: "End Stock by Location", type: "chart" },
        { id: "chart-location-detail", label: "Detail End Stock by Location", type: "chart" },
      ] : []),
      { id: "table-detail", label: "Tabel Transaksi", type: "table" },
    ];
    registerPageFilters?.(opts);
  }, [registerPageFilters, hasSafetyStock, isChemical, tipe]);

  // Load data
  const loadData = useCallback((force = false) => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetchStockBarang({ startDate, endDate, tipe, signal: controller.signal, force })
      .then((res) => {
        setRawData(res.data);
        if (res?.warehouseUtil && typeof res.warehouseUtil.maxCapacityTon === "number" && res.warehouseUtil.maxCapacityTon > 0) {
          setWrhCapacity(res.warehouseUtil.maxCapacityTon);
        }
        setOverOneYearAlerts(res.overOneYearAlerts || []);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          setError(err.message ?? "Gagal mengambil data inventaris");
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [startDate, endDate, tipe]);

  useEffect(() => {
    const cleanup = loadData(false);
    return cleanup;
  }, [loadData]);

  // ── Normalisasi Data ──────────────────────────────────────
  const normalized = useMemo(() => {
    return normalizeStockData(rawData, tipe, defaultUnit);
  }, [rawData, tipe, defaultUnit]);

  // Unit conversion helpers
  const qty = useCallback(
    (rawVal) => {
      if (qtyUnit === "ton") return rawVal / 1000;
      return rawVal;
    },
    [qtyUnit]
  );

  const valMultiplier = useCallback(
    (rawVal) => {
      if (valUnit === "juta") return rawVal / 1_000_000;
      return rawVal;
    },
    [valUnit]
  );

  const qtyLabel =
    qtyUnit === "ton" ? "Ton" :
      qtyUnit === "kg" ? "kg" :
        qtyUnit === "liter" ? "Liter" : "Unit";
  const valLabel = valUnit === "juta" ? "Juta" : "Rupiah";

  const fmtQty = (n) =>
    qty(n).toLocaleString("id-ID", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const fmtVal = (n) =>
    valMultiplier(n).toLocaleString("id-ID", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  // ── Filter Data ───────────────────────────────────────────
  const filteredData = useMemo(() => {
    return normalized.filter((r) => {
      if (selectedGroup !== "ALL") {
        if (!matchGroup(r.group, selectedGroup)) return false;
      }
      if (selectedItem !== "ALL" && r.itemId !== selectedItem) return false;
      if (filterOverOneYearOnly) {
        if (isChemical) {
          const s = String(r.agingRaw).toLowerCase();
          if (!s.includes("> 1 th") && !s.includes("> 1 tahun") && !s.includes("> 12 bln")) {
            return false;
          }
        }
      }
      if (agingFilter !== "ALL") {
        if (isFuel) {
          const v = getFuelAgingValue(r, agingFilter, false);
          if (v <= 0) return false;
        } else {
          const v = Number(r.raw?.[agingFilter] ?? r[agingFilter]) || 0;
          if (v <= 0) return false;
        }
      }
      if (expiryFilter !== "ALL") {
        const rawStatus = r.raw?.ExpiredStatus || r.ExpiredStatus || r.expiredStatus || "";
        const s = String(rawStatus).toLowerCase().trim();
        if (expiryFilter === "Expired") {
          if (!isExpiredStatus(rawStatus)) return false;
        } else if (expiryFilter === "<=30 d") {
          if (!s.includes("30") && !s.includes("<=") && !s.includes("≤")) return false;
        } else if (expiryFilter === "31-90 d") {
          if (!s.includes("31") && (!s.includes("90") || s.includes(">"))) return false;
        } else if (expiryFilter === ">90 d") {
          if (!s.includes(">90") && !s.includes("> 90") && !s.includes(">")) return false;
        }
      }
      return true;
    });
  }, [normalized, selectedGroup, selectedItem, filterOverOneYearOnly, isChemical, isFuel, agingFilter, expiryFilter]);

  // ── Summary KPI Calculations ──────────────────────────────
  const summary = useMemo(() => {
    let beginQty = 0;
    let beginVal = 0;
    let inQty = 0;
    let inVal = 0;
    let outQty = 0;
    let outVal = 0;
    let endQty = 0;
    let endVal = 0;
    let agedOverCount = 0;
    let agedOverQty = 0;
    let agedOverVal = 0;
    let unsafeCount = 0;
    const expiredItemKeys = new Set();

    filteredData.forEach((r) => {
      beginQty += qty(r.beginQty);
      beginVal += valMultiplier(r.beginRp);
      inQty += qty(r.inQty);
      inVal += valMultiplier(r.inRp);
      outQty += qty(r.outQty);
      outVal += valMultiplier(r.outRp);
      endQty += qty(r.endQty);
      endVal += valMultiplier(r.endRp);

      if (isChemical) {
        const isExp =
          isExpiredStatus(r.expiredStatus) ||
          isExpiredStatus(r.ExpiredStatus) ||
          isExpiredStatus(r.raw?.ExpiredStatus) ||
          isExpiredStatus(r.agingRaw);
        const endStockUnit = num(r.raw?.EndStock_Unit ?? r.raw?.EndStock ?? r.endQty);
        if (isExp && endStockUnit > 0) {
          agedOverCount++;
          agedOverQty += qty(r.endQty);
          agedOverVal += valMultiplier(r.endRp);
          const kdBrg = String(r.raw?.KdBrg ?? r.KdBrg ?? r.kdBrg ?? r.itemId ?? "").trim();
          if (kdBrg && kdBrg !== "–" && kdBrg !== "-") {
            expiredItemKeys.add(kdBrg);
          }
        }
      } else {
        const cfg = AGING_CONFIGS[tipe];
        if (cfg?.overAgedKey) {
          const overKey = cfg.overAgedKey;
          const v = tipe === "R"
            ? getFuelAgingValue(r, overKey, false)
            : num(r.raw[overKey]);
          if (v > 0) {
            agedOverCount++;
            agedOverQty += qty(v);
            const directVal = tipe === "R"
              ? getFuelAgingValue(r, overKey, true)
              : num(r.raw[`${overKey}Rp`] ?? r.raw[`${overKey}_Rp`]);
            const rowEnd = Math.abs(Number(r.endQty) || 0);
            if (directVal > 0) {
              agedOverVal += valMultiplier(directVal);
            } else if (rowEnd > 0) {
              agedOverVal += valMultiplier(r.endRp) * (Math.abs(v) / rowEnd);
            } else {
              agedOverVal += valMultiplier(r.endRp);
            }
          }
        }
      }

      // Unsafe: end < safety
      if (hasSafetyStock) {
        let ss = 0;
        if (tipe === "B" || tipe === "K") {
          if (r.flagSafetyStock === 1) ss = qty(r.safetyStock);
        } else if (tipe === "R" || tipe === "P") {
          if (Number(r.flagSafetyStock) === 1 || num(r.safetyStock) > 0) {
            ss = qty(r.safetyStock);
          }
        } else {
          ss = qty(r.safetyStock);
        }
        if (ss > 0 && qty(r.endQty) - ss < -0.01) unsafeCount++;
      }
    });

    return {
      beginQty,
      beginVal,
      inQty,
      inVal,
      outQty,
      outVal,
      endQty,
      endVal,
      agedOverCount,
      agedOverQty,
      agedOverVal,
      expiredUniqueCount: expiredItemKeys.size,
      unsafeCount,
      changeQty: endQty - beginQty,
      changeVal: endVal - beginVal,
    };
  }, [filteredData, qty, valMultiplier, isChemical, tipe, hasSafetyStock]);

  // Warehouse Utilization khusus Raw Material ('B')
  const warehouseUtil = useMemo(() => {
    if (!isRawMaterial) return null;
    let totalTon = 0;
    filteredData.forEach((r) => {
      totalTon += Number(r.raw?.EndStock_Unit ?? r.endQty) / 1000;
    });
    const cap = wrhCapacity || WAREHOUSE_CAPACITY_TON;
    const pct = cap > 0 ? (totalTon / cap) * 100 : 0;
    return {
      totalTon,
      capacity: cap,
      pct: Number(pct.toFixed(2)),
    };
  }, [filteredData, isRawMaterial, wrhCapacity, WAREHOUSE_CAPACITY_TON]);

  const agingCategoryConfig = AGING_CONFIGS[tipe];

  const agingSummary = useMemo(() => {
    if (!agingCategoryConfig) return [];
    const totals = {};
    agingCategoryConfig.keys.forEach((k) => (totals[k] = 0));

    filteredData.forEach((r) => {
      agingCategoryConfig.keys.forEach((k) => {
        if (tipe === "R") {
          if (agingUnit === "juta") {
            totals[k] += valMultiplier(getFuelAgingValue(r, k, true));
          } else {
            totals[k] += qty(getFuelAgingValue(r, k, false));
          }
        } else if (agingUnit === "juta") {
          const rpKey = `${k}Rp`;
          totals[k] += valMultiplier(num(r.raw[rpKey] ?? r.raw[k + "_Rp"] ?? 0));
        } else {
          totals[k] += qty(num(r.raw[k]));
        }
      });
    });

    const grand = Object.values(totals).reduce((s, v) => s + v, 0) || 1;
    return agingCategoryConfig.keys.map((k) => ({
      key: k,
      label: agingCategoryConfig.labels[k] || k,
      color: agingCategoryConfig.colors[k] || "#38BDF8",
      value: totals[k],
      pct: (totals[k] / grand) * 100,
    }));
  }, [filteredData, agingCategoryConfig, qty, valMultiplier, agingUnit, tipe]);

  // Data terfilter drillGroup / drillItem (klik chart → chart & tabel lain ikut)
  const scopedData = useMemo(() => {
    let rows = filteredData;
    if (drillGroup) {
      rows = rows.filter((r) => matchGroup(r.group, drillGroup) || r.group === drillGroup);
    }
    if (drillItem) {
      const key = String(drillItem).toLowerCase();
      rows = rows.filter(
        (r) =>
          String(r.nama || "").toLowerCase() === key ||
          String(r.nama || "").toLowerCase().includes(key) ||
          String(r.itemId || "").toLowerCase() === key
      );
    }
    return rows;
  }, [filteredData, drillGroup, drillItem]);

  // Raw Material / Chemical: End vs Safety per Group PPIC
  const endVsSafetyByGroup = useMemo(() => {
    if (!hasSafetyStock) return [];
    const map = {};
    filteredData.forEach((r) => {
      const key = r.group && r.group !== "–" ? r.group : "Lainnya";
      if (!map[key]) map[key] = { group: key, endQty: 0, safetyQty: 0, endVal: 0, unsafeItems: 0 };
      const itemEndQty = isRawMaterial && agingFilter !== "ALL"
        ? qty(num(r.raw?.[agingFilter] ?? r[agingFilter]))
        : qty(r.endQty);
      const itemEndVal = isRawMaterial && agingFilter !== "ALL"
        ? valMultiplier(num(r.raw?.[`${agingFilter}Rp`] ?? r.raw?.[`${agingFilter}_Rp`] ?? (r.endRp * (itemEndQty / (qty(r.endQty) || 1)))))
        : valMultiplier(r.endRp);

      map[key].endQty += itemEndQty;
      map[key].endVal += itemEndVal;
      let ss = 0;
      if (tipe === "B" || tipe === "K") {
        if (r.flagSafetyStock === 1) ss = qty(r.safetyStock);
      } else if (tipe === "R" || tipe === "P") {
        if (Number(r.flagSafetyStock) === 1 || num(r.safetyStock) > 0) {
          ss = qty(r.safetyStock);
        }
      } else {
        ss = qty(r.safetyStock);
      }
      map[key].safetyQty += ss;
      if (ss > 0 && itemEndQty - ss < -0.01) {
        map[key].unsafeItems += 1;
      }
    });
    return Object.values(map)
      .filter((row) => row.endQty > 0 || row.safetyQty > 0)
      .map((row) => ({ ...row, gap: row.endQty - row.safetyQty }))
      .sort((a, b) => b.endQty - a.endQty);
  }, [filteredData, hasSafetyStock, qty, valMultiplier, tipe, isRawMaterial, agingFilter]);

  // Aging composition stacked by Group (ikuti drillGroup)
  const agingByGroup = useMemo(() => {
    if (!agingCategoryConfig || isChemical) return [];
    const src = scopedData;
    const map = {};
    src.forEach((r) => {
      const key = r.group && r.group !== "–" ? r.group : "Lainnya";
      if (!map[key]) {
        map[key] = { group: key, total: 0 };
        agingCategoryConfig.keys.forEach((k) => { map[key][k] = 0; });
      }
      agingCategoryConfig.keys.forEach((k) => {
        if (tipe === "R" && agingFilter !== "ALL" && k !== agingFilter) return;
        const v = tipe === "R"
          ? (agingUnit === "juta" ? valMultiplier(getFuelAgingValue(r, k, true)) : qty(getFuelAgingValue(r, k, false)))
          : (agingUnit === "juta" ? valMultiplier(num(r.raw[`${k}Rp`] ?? r.raw[k + "_Rp"] ?? 0)) : qty(num(r.raw[k])));
        map[key][k] += v;
        map[key].total += v;
      });
    });
    return Object.values(map).filter((r) => r.total > 0).sort((a, b) => b.total - a.total);
  }, [scopedData, agingCategoryConfig, isChemical, qty, valMultiplier, agingUnit, tipe, agingFilter]);

  // Detail item untuk card Items vs Safety (Detail) di bawah pie chart
  const agingByItem = useMemo(() => {
    if (!agingCategoryConfig || isChemical) return [];
    const src = drillGroup ? scopedData : filteredData;
    const list = [];
    src.forEach((r) => {
      const itemRow = {
        itemId: r.itemId,
        nama: r.nama,
        group: r.group,
        total: 0,
      };
      agingCategoryConfig.keys.forEach((k) => {
        const v = tipe === "R"
          ? (agingUnit === "juta" ? valMultiplier(getFuelAgingValue(r, k, true)) : qty(getFuelAgingValue(r, k, false)))
          : (agingUnit === "juta" ? valMultiplier(num(r.raw[`${k}Rp`] ?? r.raw[k + "_Rp"] ?? 0)) : qty(num(r.raw[k])));
        itemRow[k] = v;
        itemRow.total += v;
      });
      if (itemRow.total > 0) {
        list.push(itemRow);
      }
    });
    return list.sort((a, b) => b.total - a.total);
  }, [drillGroup, scopedData, filteredData, agingCategoryConfig, isChemical, qty, valMultiplier, agingUnit, tipe]);

  // Aging summary ikut drillGroup
  const agingSummaryScoped = useMemo(() => {
    if (!agingCategoryConfig) return agingSummary;
    if (!drillGroup) return agingSummary;
    const totals = {};
    agingCategoryConfig.keys.forEach((k) => (totals[k] = 0));
    scopedData.forEach((r) => {
      agingCategoryConfig.keys.forEach((k) => {
        if (tipe === "R") {
          if (agingUnit === "juta") {
            totals[k] += valMultiplier(getFuelAgingValue(r, k, true));
          } else {
            totals[k] += qty(getFuelAgingValue(r, k, false));
          }
        } else if (agingUnit === "juta") {
          totals[k] += valMultiplier(num(r.raw[`${k}Rp`] ?? r.raw[k + "_Rp"] ?? 0));
        } else {
          totals[k] += qty(num(r.raw[k]));
        }
      });
    });
    const grand = Object.values(totals).reduce((s, v) => s + v, 0) || 1;
    return agingCategoryConfig.keys.map((k) => ({
      key: k,
      label: agingCategoryConfig.labels[k] || k,
      color: agingCategoryConfig.colors[k] || "#38BDF8",
      value: totals[k],
      pct: (totals[k] / grand) * 100,
    }));
  }, [agingSummary, agingCategoryConfig, drillGroup, scopedData, qty, valMultiplier, agingUnit, tipe]);

  // End Stock by Items — default SEMUA item; filter jika grup/item diklik
  const drillItems = useMemo(() => {
    const src = drillGroup || drillItem ? scopedData : filteredData;
    return src
      .map((r) => {
        let safety = 0;
        if (tipe === "B" || tipe === "K") {
          if (r.flagSafetyStock === 1) safety = qty(r.safetyStock);
        } else if (tipe === "R" || tipe === "P") {
          if (Number(r.flagSafetyStock) === 1 || num(r.safetyStock) > 0) {
            safety = qty(r.safetyStock);
          }
        } else {
          safety = qty(r.safetyStock);
        }
        const itemEndQty = isRawMaterial && agingFilter !== "ALL"
          ? qty(num(r.raw?.[agingFilter] ?? r[agingFilter]))
          : qty(r.endQty);
        const itemEndVal = isRawMaterial && agingFilter !== "ALL"
          ? valMultiplier(num(r.raw?.[`${agingFilter}Rp`] ?? r.raw?.[`${agingFilter}_Rp`] ?? (r.endRp * (itemEndQty / (qty(r.endQty) || 1)))))
          : valMultiplier(r.endRp);

        return {
          itemId: r.itemId,
          nama: r.nama,
          group: r.group,
          lokasi: r.lokasi,
          endQty: itemEndQty,
          endVal: itemEndVal,
          safetyQty: safety,
          gap: itemEndQty - safety,
          expiredStatus: r.expiredStatus,
          ExpiredStatus: r.ExpiredStatus,
        };
      })
      .sort((a, b) => b.endQty - a.endQty);
  }, [drillGroup, drillItem, scopedData, filteredData, qty, valMultiplier, tipe, isRawMaterial, agingFilter]);

  // Chemical: Detail item untuk card Expiry Status by Group (Detail)
  const chemicalExpiryByItem = useMemo(() => {
    if (!isChemical) return [];
    const isRupiah = compositionUnit === "juta" || compositionUnit === "rp";
    const classify = (status) => {
      if (isExpiredStatus(status)) return "Expired";
      const s = String(status || "").toLowerCase().trim();
      if (s.includes("30") || s.includes("<=") || s.includes("≤")) return "≤30 d";
      if (s.includes("31") || (s.includes("90") && !s.includes(">"))) return "31–90 d";
      return ">90 d";
    };

    return drillItems.map((r) => {
      const k = classify(r.expiredStatus);
      const val = isRupiah ? Number(r.endVal) || 0 : Number(r.endQty) || 0;
      const row = {
        itemId: r.itemId || "–",
        nama: r.nama || "Unknown",
        group: r.group || "–",
        total: val,
      };
      CHEMICAL_EXPIRY_CONFIG.keys.forEach((ck) => {
        row[ck] = ck === k ? val : 0;
      });
      return row;
    });
  }, [isChemical, drillItems, compositionUnit]);

  // Items below safety stock (Fuel / Finishing / Chemical / RM)
  const belowSafetyItems = useMemo(() => {
    if (!hasSafetyStock) return [];
    const src = drillGroup || drillItem ? scopedData : filteredData;
    return src
      .map((r) => {
        let ss = 0;
        if (tipe === "B" || tipe === "K") {
          if (r.flagSafetyStock === 1) ss = qty(r.safetyStock);
        } else if (tipe === "R" || tipe === "P") {
          if (Number(r.flagSafetyStock) === 1 || num(r.safetyStock) > 0) {
            ss = qty(r.safetyStock);
          }
        } else {
          ss = qty(r.safetyStock);
        }
        const end = qty(r.endQty);
        return {
          itemId: r.itemId,
          nama: r.nama,
          group: r.group,
          lokasi: r.lokasi,
          sat: r.sat,
          beginQty: qty(r.beginQty),
          endQty: end,
          endVal: valMultiplier(r.endRp),
          safetyQty: ss,
          gap: end - ss,
          expiredStatus: r.expiredStatus,
          tglExpired: r.tglExpired,
        };
      })
      .filter((r) => r.safetyQty > 0 && r.gap < -0.01)
      .sort((a, b) => a.gap - b.gap);
  }, [hasSafetyStock, filteredData, scopedData, drillGroup, drillItem, qty, valMultiplier, tipe]);

  // Ranking by inventory value (IDR)
  const endStockByValue = useMemo(() => {
    const map = {};
    const useNameGroup = isFinishing || isGeneral || isSpareparts;
    filteredData.forEach((r) => {
      const nama = r.nama && r.nama !== "–" ? r.nama : r.itemId;
      const grup = r.group && r.group !== "–" ? r.group : "";
      const key = useNameGroup && grup ? `${nama} · ${grup}` : nama;
      if (!map[key]) {
        map[key] = { label: key, value: 0, qty: 0, unit: r.sat || qtyLabel, nama, group: grup };
      }
      map[key].value += valMultiplier(r.endRp);
      map[key].qty += qty(r.endQty);
    });
    return Object.values(map)
      .filter((r) => r.value > 0 || r.qty > 0)
      .sort((a, b) => b.value - a.value)
      .slice(0, 12);
  }, [filteredData, valMultiplier, qty, qtyLabel, isFinishing, isGeneral, isSpareparts]);

  // End Stock by Inventory Value by Group
  const endStockByGroupValue = useMemo(() => {
    const map = {};
    filteredData.forEach((r) => {
      const key = r.group && r.group !== "–" ? r.group : "Lainnya";
      if (!map[key]) {
        map[key] = { label: key, value: 0, qty: 0 };
      }
      map[key].value += valMultiplier(r.endRp);
      map[key].qty += qty(r.endQty);
    });
    return Object.values(map)
      .filter((r) => r.value > 0 || r.qty > 0)
      .sort((a, b) => b.value - a.value)
      .slice(0, 12);
  }, [filteredData, valMultiplier, qty]);

  // Pie by group scoped
  const pieByGroupScoped = useMemo(() => {
    const map = {};
    scopedData.forEach((r) => {
      const key = r.group && r.group !== "–" ? r.group : "Lainnya";
      const v = compositionUnit === "juta" ? valMultiplier(r.endRp) : qty(r.endQty);
      if (v > 0) map[key] = (map[key] || 0) + v;
    });
    return Object.entries(map)
      .map(([name, value]) => ({ name, value, color: getItemColor(name) }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);
  }, [scopedData, compositionUnit, valMultiplier, qty]);

  // End Stock by Location (Chemical)
  const pieByLocationScoped = useMemo(() => {
    if (!isChemical) return [];
    const map = {};
    let src = filteredData;
    if (drillGroup) {
      src = src.filter((r) => matchGroup(r.group, drillGroup) || r.group === drillGroup);
    }
    if (drillItem) {
      const key = String(drillItem).toLowerCase();
      src = src.filter(
        (r) =>
          String(r.nama || "").toLowerCase() === key ||
          String(r.nama || "").toLowerCase().includes(key) ||
          String(r.itemId || "").toLowerCase() === key
      );
    }

    src.forEach((r) => {
      const rawLoc =
        (r.NmLokasi && r.NmLokasi !== "–" && String(r.NmLokasi).trim()) ||
        (r.raw?.NmLokasi && r.raw.NmLokasi !== "–" && String(r.raw.NmLokasi).trim()) ||
        (r.lokasi && r.lokasi !== "–" && String(r.lokasi).trim()) ||
        "Lainnya";
      const key = getChemicalLocationGroup(rawLoc);
      const v = compositionUnit === "juta" ? valMultiplier(r.endRp) : qty(r.endQty);
      if (v > 0) map[key] = (map[key] || 0) + v;
    });
    return Object.entries(map)
      .map(([name, value]) => ({
        name,
        value: Number(value.toFixed(2)),
        color: getChemicalLocationColor(name),
      }))
      .sort((a, b) => b.value - a.value);
  }, [isChemical, filteredData, drillGroup, drillItem, compositionUnit, valMultiplier, qty]);

  // Detail End Stock by Location (Chemical) — Bar Chart per NmLokasi
  const chemicalLocationDetail = useMemo(() => {
    if (!isChemical) return [];
    const isRupiah = compositionUnit === "juta" || compositionUnit === "rp";
    const map = {};

    let src = filteredData;
    if (drillGroup) {
      src = src.filter((r) => matchGroup(r.group, drillGroup) || r.group === drillGroup);
    }
    if (drillItem) {
      const key = String(drillItem).toLowerCase();
      src = src.filter(
        (r) =>
          String(r.nama || "").toLowerCase() === key ||
          String(r.nama || "").toLowerCase().includes(key) ||
          String(r.itemId || "").toLowerCase() === key
      );
    }

    src.forEach((r) => {
      const rawLoc =
        (r.NmLokasi && r.NmLokasi !== "–" && String(r.NmLokasi).trim()) ||
        (r.raw?.NmLokasi && r.raw.NmLokasi !== "–" && String(r.raw.NmLokasi).trim()) ||
        (r.lokasi && r.lokasi !== "–" && String(r.lokasi).trim()) ||
        "Lainnya";

      const group = getChemicalLocationGroup(rawLoc);
      if (drillLocationGroup && group !== drillLocationGroup) {
        return;
      }

      if (!map[rawLoc]) {
        map[rawLoc] = {
          label: rawLoc,
          rawLabel: rawLoc,
          group,
          value: 0,
          color: getChemicalLocationColor(group),
        };
      }

      const v = isRupiah
        ? (compositionUnit === "rp" ? num(r.endRp) : valMultiplier(r.endRp))
        : (compositionUnit === "kg" ? num(r.endQty) : qty(r.endQty));

      if (v > 0) {
        map[rawLoc].value += v;
      }
    });

    return Object.values(map)
      .map((d) => ({
        ...d,
        value: Number(d.value.toFixed(2)),
      }))
      .filter((d) => d.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [isChemical, filteredData, drillGroup, drillItem, drillLocationGroup, compositionUnit, valMultiplier, qty]);

  // Chemical: Expired Status Pie
  const chemicalExpiryPie = useMemo(() => {
    if (!isChemical) return [];
    const map = {
      "Expired": 0,
      "<=30 Hari": 0,
      "31–90 Hari": 0,
      "> 90 Hari": 0,
    };
    const isRupiah = compositionUnit === "juta" || compositionUnit === "rp";

    const normalizeStatus = (status) => {
      if (!status || status === "–" || status === "-") return null;
      if (isExpiredStatus(status)) return "Expired";
      const s = String(status).toLowerCase().trim();
      if (s.includes("30") || s.includes("<=") || s.includes("≤")) return "<=30 Hari";
      if (s.includes("31") || (s.includes("90") && !s.includes(">"))) return "31–90 Hari";
      if (s.includes(">90") || s.includes("> 90") || s.includes(">")) return "> 90 Hari";
      return "> 90 Hari";
    };

    scopedData.forEach((r) => {
      const rawStatus = val(r.raw?.ExpiredStatus) ?? val(r.ExpiredStatus) ?? val(r.expiredStatus) ?? "–";
      const canonical = normalizeStatus(rawStatus);
      if (!canonical) return;

      let v = 0;
      if (isRupiah) {
        v = compositionUnit === "rp" ? num(r.endRp) : valMultiplier(r.endRp);
      } else {
        v = compositionUnit === "kg" ? num(r.endQty) : qty(r.endQty);
      }

      if (v > 0) {
        map[canonical] = (map[canonical] || 0) + v;
      }
    });

    const canonicalOrder = ["Expired", "<=30 Hari", "31–90 Hari", "> 90 Hari"];
    return canonicalOrder
      .map((name) => ({
        name,
        value: Number((map[name] || 0).toFixed(2)),
        color: getExpiredStatusColor(name),
      }))
      .filter((d) => d.value > 0);
  }, [isChemical, scopedData, compositionUnit, valMultiplier, qty]);

  // 1. End Stock vs Safety Stock (Trend / Movement)
  const movementChartData = useMemo(() => {
    if (hasSafetyStock) {
      const map = {};
      filteredData.forEach((r) => {
        const key = r.group && r.group !== "–" ? r.group : r.nama;
        if (!map[key]) {
          map[key] = {
            label: key.length > 18 ? key.slice(0, 16) + "…" : key,
            fullName: key,
            endQty: 0,
            safetyQty: 0,
          };
        }
        map[key].endQty += qty(r.endQty);
        if (tipe === "B" || tipe === "K") {
          if (r.flagSafetyStock === 1) {
            map[key].safetyQty += qty(r.safetyStock);
          }
        } else {
          map[key].safetyQty += qty(r.safetyStock);
        }
      });
      return Object.values(map).sort((a, b) => b.endQty - a.endQty).slice(0, 12);
    } else {
      const map = {};
      filteredData.forEach((r) => {
        const key = r.group && r.group !== "–" ? r.group : r.nama;
        if (!map[key]) {
          map[key] = {
            label: key.length > 18 ? key.slice(0, 16) + "…" : key,
            fullName: key,
            inQty: 0,
            outQty: 0,
          };
        }
        map[key].inQty += qty(r.inQty);
        map[key].outQty += qty(r.outQty);
      });
      return Object.values(map).sort((a, b) => (b.inQty + b.outQty) - (a.inQty + a.outQty)).slice(0, 12);
    }
  }, [filteredData, hasSafetyStock, qty, tipe]);

  // ── Table Column Definition ───────────────────────────────
  const tableColumns = useMemo(() => {
    return getStockTableColumns({
      tipe,
      isChemical,
      isRawMaterial,
      isFinishing,
      isGeneral,
      isSpareparts,
      isFuel,
      hasSafetyStock,
      agingCategoryConfig,
      qtyLabel,
      valLabel,
      qty,
      fmtQty,
      fmtVal,
    });
  }, [
    tipe,
    isChemical,
    isRawMaterial,
    isFinishing,
    isGeneral,
    isSpareparts,
    isFuel,
    hasSafetyStock,
    agingCategoryConfig,
    qtyLabel,
    valLabel,
    qty,
  ]);

  const searchKeys = isChemical
    ? [
      "NoBrg",
      "NoBPBP",
      "KdBrg",
      "NmBrg",
      "Sat",
      "Kategori",
      "KdLokasi",
      "NmLokasi",
      "NoOPB",
      "NoSPPB",
      "GroupID",
      "Nama",
      "Aging",
      "ExpiredStatus",
    ]
    : isRawMaterial
      ? [
        "ItemID",
        "Nama",
        "Tipe",
        "GroupPPIC",
        "DeptID_SPI",
      ]
      : isFinishing
        ? [
          "ItemID",
          "Nama",
          "Tipe",
          "GroupPPIC",
        ]
        : isGeneral
          ? [
            "ItemID",
            "Nama",
            "Tipe",
            "GroupPPIC",
            "DeptID_SPI",
          ]
          : isSpareparts
            ? [
              "ItemID",
              "Nama",
              "Tipe",
              "GroupPPIC",
              "DeptID_SPI",
            ]
            : isFuel
              ? [
                "ItemID",
                "Nama",
                "Tipe",
                "GroupPPIC",
                "DeptID_SPI",
              ]
              : ["itemId", "nama", "group", "lokasi"];

  const compositionUnitLabel = compositionUnit === "juta" ? "Juta" : qtyLabel;
  const expiredStatusFilterAction = (
    <select
      value={expiryFilter}
      onChange={(e) => setExpiryFilter(e.target.value)}
      aria-label="Filter Expired Status"
      className="text-[10px] bg-slate-50 dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] rounded-md px-1.5 py-0.5 text-slate-700 dark:text-slate-200 font-medium focus:outline-none focus:ring-1 focus:ring-brand-blue cursor-pointer"
    >
      <option value="ALL">Semua Expired</option>
      <option value="Expired">Expired</option>
      <option value="<=30 d">&lt;=30 Hari</option>
      <option value="31-90 d">31–90 Hari</option>
      <option value=">90 d">&gt; 90 Hari</option>
    </select>
  );

  return (
    <PageWrapper title={title} className={presentMode ? "overflow-hidden" : ""}>
      {/* ── Toolbar: Filter Kategori & Global Controls ── */}
      <div className={`bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] rounded-xl px-2.5 ${presentMode ? "py-1.5 space-y-1" : "py-2 space-y-2"} shadow-xs`}>
        <div className="flex items-center justify-between gap-2">
          {/* Left Controls: Group Filter */}
          <div className="flex items-center gap-1.5 min-w-0">
            {/* Mobile Filter Toggle */}
            <button
              type="button"
              onClick={() => setShowMobileFilter((v) => !v)}
              className="md:hidden flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-[#E2E8F0] hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer"
            >
              <Filter
                size={13}
                className={selectedGroup !== "ALL" ? "text-brand-blue dark:text-brand-blue-dark" : "text-slate-400"}
              />
              <span>Filter</span>
              {selectedGroup !== "ALL" ? (
                <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-brand-blue dark:bg-brand-blue-dark text-white font-bold">
                  1
                </span>
              ) : (
                <span className="text-[9px] text-slate-400 font-normal">(Semua)</span>
              )}
              <ChevronDown
                size={12}
                className={`text-slate-400 transition-transform duration-200 ${showMobileFilter ? "rotate-180 text-brand-blue dark:text-brand-blue-dark" : ""}`}
              />
            </button>

            {/* Desktop Filter Label & Inline Dropdowns */}
            <div className="hidden md:flex items-center gap-2">
              <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-[#94A3B8] uppercase tracking-wider">
                <Filter size={13} className="text-brand-blue dark:text-brand-blue-dark" />
                Filter
              </div>

              <GroupFilter
                pageKey={tipe}
                data={normalized}
                selected={selectedGroup}
                onChange={setSelectedGroup}
                groupKey="group"
                hideIcon={true}
                hideLabel={true}
                placeholder="Semua Kategori"
              />

              {selectedGroup !== "ALL" && (
                <button
                  type="button"
                  onClick={() => setSelectedGroup("ALL")}
                  title="Reset Semua Filter"
                  className="inline-flex items-center gap-1 text-[10px] text-slate-400 dark:text-[#94A3B8] hover:text-brand-blue dark:hover:text-brand-blue-dark font-medium transition cursor-pointer"
                >
                  <RotateCcw size={11} />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>

          {/* Right Controls: Refresh + Unit Toggle */}
          <div className="flex items-center gap-1.5 ml-auto flex-wrap">
            <button
              onClick={() => loadData(true)}
              disabled={loading}
              title="Segarkan data dari database"
              aria-label="Refresh Data"
              className="flex items-center justify-center w-7 h-7 rounded-lg border border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-[#94A3B8] hover:text-brand-blue dark:hover:text-brand-blue-dark hover:bg-slate-100 dark:hover:bg-slate-800 transition-all shadow-xs disabled:opacity-50 cursor-pointer flex-shrink-0"
            >
              <RefreshCw size={13} className={loading ? "animate-spin text-brand-blue dark:text-brand-blue-dark" : ""} />
            </button>

            {/* Unit Toggle: khusus Chemical & Fuel dijadikan SATU toggle di bagian atas (Ton | Juta) */}
            {isChemical || isFuel ? (
              <div className="flex rounded-lg border border-slate-200 dark:border-[#334155] overflow-hidden text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setQtyUnit("ton");
                    setCompositionUnit("qty");
                    setAgingUnit("ton");
                  }}
                  className={`px-2.5 py-1 cursor-pointer font-medium transition ${
                    compositionUnit !== "juta" && compositionUnit !== "rp"
                      ? "bg-brand-blue dark:bg-brand-blue-dark text-white font-semibold"
                      : "bg-slate-50 dark:bg-[#1E293B] text-slate-600 dark:text-[#94A3B8] hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  Ton
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setValUnit("juta");
                    setCompositionUnit("juta");
                    setAgingUnit("juta");
                  }}
                  className={`px-2.5 py-1 cursor-pointer font-medium transition ${
                    compositionUnit === "juta" || compositionUnit === "rp"
                      ? "bg-brand-blue dark:bg-brand-blue-dark text-white font-semibold"
                      : "bg-slate-50 dark:bg-[#1E293B] text-slate-600 dark:text-[#94A3B8] hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  Juta
                </button>
              </div>
            ) : (
              <>
                {/* Qty: kg / Ton */}
                {(isRawMaterial || defaultUnit === "ton") ? (
                  <div className="flex rounded-lg border border-slate-200 dark:border-[#334155] overflow-hidden text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setQtyUnit("kg");
                        setAgingUnit("ton");
                        setCompositionUnit("kg");
                      }}
                      className={`px-2 py-1 cursor-pointer font-medium transition ${
                        qtyUnit === "kg"
                          ? "bg-brand-blue dark:bg-brand-blue-dark text-white font-semibold"
                          : "bg-slate-50 dark:bg-[#1E293B] text-slate-600 dark:text-[#94A3B8] hover:bg-slate-100 dark:hover:bg-slate-800"
                      }`}
                    >
                      kg
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setQtyUnit("ton");
                        setAgingUnit("ton");
                        setCompositionUnit("ton");
                      }}
                      className={`px-2 py-1 cursor-pointer font-medium transition ${
                        qtyUnit === "ton"
                          ? "bg-brand-blue dark:bg-brand-blue-dark text-white font-semibold"
                          : "bg-slate-50 dark:bg-[#1E293B] text-slate-600 dark:text-[#94A3B8] hover:bg-slate-100 dark:hover:bg-slate-800"
                      }`}
                    >
                      Ton
                    </button>
                  </div>
                ) : (
                  <div className="flex rounded-lg border border-slate-200 dark:border-[#334155] overflow-hidden text-xs">
                    <button
                      type="button"
                      onClick={() => setQtyUnit(defaultUnit)}
                      className={`px-2 py-1 cursor-pointer font-medium transition ${
                        qtyUnit === defaultUnit
                          ? "bg-brand-blue dark:bg-brand-blue-dark text-white font-semibold"
                          : "bg-slate-50 dark:bg-[#1E293B] text-slate-600 dark:text-[#94A3B8] hover:bg-slate-100 dark:hover:bg-slate-800"
                      }`}
                    >
                      {defaultUnit === "ton" ? "Ton" : "Unit"}
                    </button>
                  </div>
                )}

                {/* Val: Rupiah / Juta */}
                <div className="flex rounded-lg border border-slate-200 dark:border-[#334155] overflow-hidden text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setValUnit("rp");
                      setAgingUnit("juta");
                      setCompositionUnit("rp");
                    }}
                    className={`px-2 py-1 cursor-pointer font-medium transition ${
                      valUnit === "rp"
                        ? "bg-brand-blue dark:bg-brand-blue-dark text-white font-semibold"
                        : "bg-slate-50 dark:bg-[#1E293B] text-slate-600 dark:text-[#94A3B8] hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    Rupiah
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setValUnit("juta");
                      setAgingUnit("juta");
                      setCompositionUnit("juta");
                    }}
                    className={`px-2 py-1 cursor-pointer font-medium transition ${
                      valUnit === "juta"
                        ? "bg-brand-blue dark:bg-brand-blue-dark text-white font-semibold"
                        : "bg-slate-50 dark:bg-[#1E293B] text-slate-600 dark:text-[#94A3B8] hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    Juta
                  </button>
                </div>
              </>
            )}

            <span className="text-[10px] text-slate-500 dark:text-[#94A3B8] font-medium hidden sm:inline">
              {filteredData.length.toLocaleString("id-ID")} baris
            </span>
          </div>
        </div>

        {/* Mobile Filter Panel */}
        {showMobileFilter && (
          <div className="md:hidden pt-2 mt-2 border-t border-slate-200 dark:border-[#334155] space-y-2 animate-fade-in">
            <GroupFilter
              pageKey={tipe}
              data={normalized}
              selected={selectedGroup}
              onChange={setSelectedGroup}
              groupKey="group"
            />
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-950/40 dark:border-red-900 px-3.5 py-2 text-xs text-red-700 dark:text-red-300 shadow-xs flex items-center gap-2">
          <AlertTriangle size={15} className="flex-shrink-0 text-red-500" />
          <span>{error}</span>
        </div>
      )}

      {/* ── Summary KPI Cards ── */}
      <div className={`grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 ${presentMode ? "gap-1.5" : "gap-2"}`}>
        <SummaryCard
          title="Begin Stock"
          qty={isFuel ? null : summary.beginQty}
          val={summary.beginVal}
          qtyLabel={qtyLabel}
          valLabel={valLabel}
          color="sky"
          valueFirst={isFuel || isFinishing || isGeneral || isSpareparts}
        />
        <SummaryCard
          title="Stock In"
          qty={isFuel ? null : summary.inQty}
          val={summary.inVal}
          qtyLabel={qtyLabel}
          valLabel={valLabel}
          color="blue"
          valueFirst={isFuel || isFinishing || isGeneral || isSpareparts}
        />
        <SummaryCard
          title="Stock Out"
          qty={isFuel ? null : summary.outQty}
          val={summary.outVal}
          qtyLabel={qtyLabel}
          valLabel={valLabel}
          color="rose"
          valueFirst={isFuel || isFinishing || isGeneral || isSpareparts}
        />
        <SummaryCard
          title="End Stock"
          qty={isFuel ? null : summary.endQty}
          val={summary.endVal}
          qtyLabel={qtyLabel}
          valLabel={valLabel}
          color="green"
          valueFirst={isFuel || isFinishing || isGeneral || isSpareparts}
        />
        {isRawMaterial && warehouseUtil ? (
          <SummaryCard
            title="Warehouse Util."
            qty={warehouseUtil.pct}
            val={null}
            qtyLabel="%"
            valLabel=""
            color={
              warehouseUtil.pct >= 100
                ? "rose"
                : warehouseUtil.pct >= 90
                  ? "amber"
                  : "blue"
            }
            valueFirst={false}
            caption={`max.cap: ${warehouseUtil.capacity.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ton`}
            status={
              warehouseUtil.pct >= 100
                ? "Overcapacity"
                : warehouseUtil.pct >= 90
                  ? "Warning"
                  : "Normal"
            }
          />
        ) : isChemical || isFuel ? (
          <SummaryCard
            title="Below Safety"
            qty={belowSafetyItems.length || summary.unsafeCount || 0}
            val={null}
            qtyLabel="Item"
            valLabel={valLabel}
            color={(belowSafetyItems.length || summary.unsafeCount || 0) > 0 ? "rose" : "blue"}
            valueFirst={false}
            caption={`${belowSafetyItems.length || summary.unsafeCount || 0} item di bawah safety`}
          />
        ) : hasSafetyStock ? (
          <SummaryCard
            title="Below Safety"
            qty={belowSafetyItems.length || summary.unsafeCount || 0}
            val={null}
            qtyLabel="Item"
            valLabel={valLabel}
            color={(belowSafetyItems.length || summary.unsafeCount || 0) > 0 ? "rose" : "blue"}
            valueFirst={false}
            caption={`${belowSafetyItems.length || summary.unsafeCount || 0} item`}
          />
        ) : isGeneral || isSpareparts ? (
          <SummaryCard
            title="Aging Over"
            qty={summary.agedOverCount}
            val={summary.agedOverVal ?? null}
            qtyLabel="Item"
            valLabel={valLabel}
            color={summary.agedOverCount > 0 ? "amber" : "slate"}
            emptyIfZero={true}
          />
        ) : (
          <SummaryCard
            title="Net Change"
            qty={summary.changeQty}
            val={summary.changeVal}
            qtyLabel={qtyLabel}
            valLabel={valLabel}
            color={summary.changeQty >= 0 ? "blue" : "rose"}
            valueFirst={isFuel || isFinishing || isGeneral || isSpareparts}
          />
        )}
        <SummaryCard
          title={isChemical ? "Expired Items" : (agingCategoryConfig?.overAgedLabel ? `Aging ${agingCategoryConfig.overAgedLabel}` : "Over Aged")}
          qty={isChemical || isFuel ? null : (summary.agedOverQty || summary.agedOverCount)}
          val={summary.agedOverVal ?? 0}
          qtyLabel={qtyLabel}
          valLabel={valLabel}
          color={(isChemical ? summary.expiredUniqueCount : summary.agedOverCount) > 0 ? (isChemical ? "rose" : "amber") : "slate"}
          emptyIfZero={!isChemical}
          valueFirst={isChemical || isFuel || isFinishing || isGeneral || isSpareparts}
          caption={
            isChemical
              ? `${summary.expiredUniqueCount || 0} item berstatus Expired`
              : undefined
          }
        />
      </div>

      {/* ── Category Views & Tables ── */}
      {isRawMaterial ? (
        <div className="space-y-1.5 w-full">
          {/* Tab: Grafik / Tabel / Semua */}
          <div className="flex items-center gap-1 flex-wrap">
            <div className="inline-flex items-center p-0.5 rounded-lg border border-slate-200 dark:border-[#334155] bg-slate-100/80 dark:bg-slate-800/80 text-[11px] font-medium">
              <button
                type="button"
                onClick={() => setRmViewTab("charts")}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer font-semibold ${
                  rmViewTab === "charts"
                    ? "bg-white dark:bg-[#1E293B] text-brand-blue dark:text-brand-blue-dark shadow-xs"
                    : "text-slate-600 dark:text-[#94A3B8]"
                }`}
              >
                <BarChart2 size={11} />
                <span>Grafik</span>
              </button>
              <button
                type="button"
                onClick={() => setRmViewTab("table")}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer font-semibold ${
                  rmViewTab === "table"
                    ? "bg-white dark:bg-[#1E293B] text-brand-blue dark:text-brand-blue-dark shadow-xs"
                    : "text-slate-600 dark:text-[#94A3B8]"
                }`}
              >
                <Table2 size={11} />
                <span>Tabel</span>
              </button>
              <button
                type="button"
                onClick={() => setRmViewTab("all")}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer font-semibold ${
                  rmViewTab === "all"
                    ? "bg-white dark:bg-[#1E293B] text-brand-blue dark:text-brand-blue-dark shadow-xs"
                    : "text-slate-600 dark:text-[#94A3B8]"
                }`}
              >
                <Eye size={11} />
                <span>Semua</span>
              </button>
            </div>
          </div>

          {/* Chip filter aktif */}
          {(drillGroup || agingFilter !== "ALL") && (
            <div className="flex items-center gap-1.5 flex-wrap">
              {drillGroup && (
                <button
                  type="button"
                  onClick={() => setDrillGroup(null)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-brand-blue/40 bg-brand-blue/10 text-brand-blue dark:text-brand-blue-dark text-[10px] font-bold cursor-pointer"
                  title="Hapus filter grup"
                >
                  Grup: {drillGroup}
                  <span className="text-[11px] leading-none">×</span>
                </button>
              )}
              {agingFilter !== "ALL" && (
                <button
                  type="button"
                  onClick={() => setAgingFilter("ALL")}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[10px] font-bold cursor-pointer"
                  title="Hapus filter aging"
                >
                  Aging: {AGING_CONFIGS.B?.labels?.[agingFilter] || agingFilter}
                  <span className="text-[11px] leading-none">×</span>
                </button>
              )}
            </div>
          )}

          {(rmViewTab === "charts" || rmViewTab === "all") && (
            <RawMaterialView
              presentMode={presentMode}
              drillGroup={drillGroup}
              setDrillGroup={setDrillGroup}
              drillItem={drillItem}
              setDrillItem={setDrillItem}
              drillItems={drillItems}
              endVsSafetyByGroup={endVsSafetyByGroup}
              filterUnsafeOnly={filterUnsafeOnly}
              setFilterUnsafeOnly={setFilterUnsafeOnly}
              filterSafeOnly={filterSafeOnly}
              setFilterSafeOnly={setFilterSafeOnly}
              summary={summary}
              qtyLabel={qtyLabel}
              valLabel={valLabel}
              agingSummaryScoped={agingSummaryScoped}
              agingUnit={agingUnit}
              agingFilter={agingFilter}
              setAgingFilter={setAgingFilter}
              agingByItem={agingByItem}
              agingCategoryConfig={agingCategoryConfig}
            />
          )}

          {(rmViewTab === "table" || rmViewTab === "all") && (
            <DataTable
              data={scopedData}
              title={`Detail Inventaris: ${title}`}
              subtitle={
                loading
                  ? "Memuat data dari database..."
                  : `${scopedData.length.toLocaleString("id-ID")} baris · ${startDate} s/d ${endDate}${
                      drillGroup ? ` · filter: ${drillGroup}` : ""
                    }`
              }
              searchKeys={searchKeys}
              columns={tableColumns}
              paginate={true}
              defaultPageSize={25}
            />
          )}
        </div>
      ) : isChemical ? (
        <div className="space-y-1.5 w-full">
          {/* Tab Grafik / Tabel / Semua */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex items-center p-0.5 rounded-lg border border-slate-200 dark:border-[#334155] bg-slate-100/80 dark:bg-slate-800/80 text-[11px] font-medium">
              <button
                type="button"
                onClick={() => setRmViewTab("charts")}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer font-semibold ${
                  rmViewTab === "charts"
                    ? "bg-white dark:bg-[#1E293B] text-brand-blue dark:text-brand-blue-dark shadow-xs"
                    : "text-slate-600 dark:text-[#94A3B8]"
                }`}
              >
                <BarChart2 size={11} />
                <span>Grafik</span>
              </button>
              <button
                type="button"
                onClick={() => setRmViewTab("table")}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer font-semibold ${
                  rmViewTab === "table"
                    ? "bg-white dark:bg-[#1E293B] text-brand-blue dark:text-brand-blue-dark shadow-xs"
                    : "text-slate-600 dark:text-[#94A3B8]"
                }`}
              >
                <Table2 size={11} />
                <span>Tabel</span>
              </button>
              <button
                type="button"
                onClick={() => setRmViewTab("all")}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer font-semibold ${
                  rmViewTab === "all"
                    ? "bg-white dark:bg-[#1E293B] text-brand-blue dark:text-brand-blue-dark shadow-xs"
                    : "text-slate-600 dark:text-[#94A3B8]"
                }`}
              >
                <Eye size={11} />
                <span>Semua</span>
              </button>
            </div>
          </div>

          {(drillGroup || drillItem || expiryFilter !== "ALL" || drillLocationGroup || drillLocation) && (
            <div className="flex items-center gap-1.5 flex-wrap">
              {drillGroup && (
                <button
                  type="button"
                  onClick={() => setDrillGroup(null)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-brand-blue/40 bg-brand-blue/10 text-brand-blue dark:text-brand-blue-dark text-[10px] font-bold cursor-pointer"
                  title="Hapus filter grup"
                >
                  Grup: {drillGroup}
                  <span className="text-[11px] leading-none">×</span>
                </button>
              )}
              {drillItem && (
                <button
                  type="button"
                  onClick={() => setDrillItem(null)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-sky-500/40 bg-sky-500/10 text-sky-600 dark:text-sky-400 text-[10px] font-bold cursor-pointer"
                  title="Hapus filter item"
                >
                  Item: {drillItem}
                  <span className="text-[11px] leading-none">×</span>
                </button>
              )}
              {expiryFilter !== "ALL" && (
                <button
                  type="button"
                  onClick={() => setExpiryFilter("ALL")}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400 text-[10px] font-bold cursor-pointer"
                  title="Hapus filter expired"
                >
                  Expired: {expiryFilter}
                  <span className="text-[11px] leading-none">×</span>
                </button>
              )}
              {drillLocationGroup && (
                <button
                  type="button"
                  onClick={() => setDrillLocationGroup(null)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-teal-500/40 bg-teal-500/10 text-teal-600 dark:text-teal-400 text-[10px] font-bold cursor-pointer"
                  title="Hapus filter grup lokasi"
                >
                  Grup Lokasi: {drillLocationGroup}
                  <span className="text-[11px] leading-none">×</span>
                </button>
              )}
              {drillLocation && (
                <button
                  type="button"
                  onClick={() => setDrillLocation(null)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-indigo-500/40 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-[10px] font-bold cursor-pointer"
                  title="Hapus filter lokasi"
                >
                  Lokasi: {drillLocation}
                  <span className="text-[11px] leading-none">×</span>
                </button>
              )}
            </div>
          )}

          {(rmViewTab === "charts" || rmViewTab === "all") && (
            <ChemicalView
              presentMode={presentMode}
              drillGroup={drillGroup}
              setDrillGroup={setDrillGroup}
              drillItem={drillItem}
              setDrillItem={setDrillItem}
              drillItems={drillItems}
              drillLocationGroup={drillLocationGroup}
              setDrillLocationGroup={setDrillLocationGroup}
              drillLocation={drillLocation}
              setDrillLocation={setDrillLocation}
              expiryFilter={expiryFilter}
              setExpiryFilter={setExpiryFilter}
              expiredStatusFilterAction={expiredStatusFilterAction}
              endVsSafetyByGroup={endVsSafetyByGroup}
              filterUnsafeOnly={filterUnsafeOnly}
              setFilterUnsafeOnly={setFilterUnsafeOnly}
              filterSafeOnly={filterSafeOnly}
              setFilterSafeOnly={setFilterSafeOnly}
              summary={summary}
              qtyLabel={qtyLabel}
              valLabel={valLabel}
              compositionUnitLabel={compositionUnitLabel}
              compositionUnit={compositionUnit}
              chemicalExpiryPie={chemicalExpiryPie}
              chemicalExpiryByItem={chemicalExpiryByItem}
              chemicalExpiryConfig={CHEMICAL_EXPIRY_CONFIG}
              pieByLocationScoped={pieByLocationScoped}
              chemicalLocationDetail={chemicalLocationDetail}
            />
          )}

          {(rmViewTab === "table" || rmViewTab === "all") && (
            <DataTable
              data={scopedData}
              title={`Detail Inventaris: ${title}`}
              subtitle={
                loading
                  ? "Memuat data dari database..."
                  : `${scopedData.length.toLocaleString("id-ID")} baris · ${startDate} s/d ${endDate}${
                      drillGroup ? ` · filter: ${drillGroup}` : ""
                    }`
              }
              searchKeys={searchKeys}
              columns={tableColumns}
              paginate={true}
              defaultPageSize={25}
            />
          )}
        </div>
      ) : isSpareparts || isGeneral ? (
        <div className="space-y-1.5 w-full">
          {/* Tab Grafik / Tabel / Semua */}
          <div className="flex items-center gap-1 flex-wrap">
            <div className="inline-flex items-center p-0.5 rounded-lg border border-slate-200 dark:border-[#334155] bg-slate-100/80 dark:bg-slate-800/80 text-[11px] font-medium">
              <button
                type="button"
                onClick={() => setRmViewTab("charts")}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer font-semibold ${
                  rmViewTab === "charts"
                    ? "bg-white dark:bg-[#1E293B] text-brand-blue dark:text-brand-blue-dark shadow-xs"
                    : "text-slate-600 dark:text-[#94A3B8]"
                }`}
              >
                <BarChart2 size={11} />
                <span>Grafik</span>
              </button>
              <button
                type="button"
                onClick={() => setRmViewTab("table")}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer font-semibold ${
                  rmViewTab === "table"
                    ? "bg-white dark:bg-[#1E293B] text-brand-blue dark:text-brand-blue-dark shadow-xs"
                    : "text-slate-600 dark:text-[#94A3B8]"
                }`}
              >
                <Table2 size={11} />
                <span>Tabel</span>
              </button>
              <button
                type="button"
                onClick={() => setRmViewTab("all")}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer font-semibold ${
                  rmViewTab === "all"
                    ? "bg-white dark:bg-[#1E293B] text-brand-blue dark:text-brand-blue-dark shadow-xs"
                    : "text-slate-600 dark:text-[#94A3B8]"
                }`}
              >
                <Eye size={11} />
                <span>Semua</span>
              </button>
            </div>
          </div>

          {/* Chip filter aktif */}
          {(drillGroup || drillItem) && (
            <div className="flex items-center gap-1.5 flex-wrap">
              {drillGroup && (
                <button
                  type="button"
                  onClick={() => setDrillGroup(null)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-brand-blue/40 bg-brand-blue/10 text-brand-blue dark:text-brand-blue-dark text-[10px] font-bold cursor-pointer"
                >
                  Grup: {drillGroup}
                  <span className="text-[11px] leading-none">×</span>
                </button>
              )}
              {drillItem && (
                <button
                  type="button"
                  onClick={() => setDrillItem(null)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-brand-blue/40 bg-brand-blue/10 text-brand-blue dark:text-brand-blue-dark text-[10px] font-bold cursor-pointer"
                >
                  Item: {drillItem}
                  <span className="text-[11px] leading-none">×</span>
                </button>
              )}
            </div>
          )}

          {(rmViewTab === "charts" || rmViewTab === "all") && (
            <SparepartsView
              presentMode={presentMode}
              isSpareparts={isSpareparts}
              drillGroup={drillGroup}
              setDrillGroup={setDrillGroup}
              drillItem={drillItem}
              setDrillItem={setDrillItem}
              agingSummaryScoped={agingSummaryScoped}
              agingUnit={agingUnit}
              setAgingUnit={setAgingUnit}
              valLabel={valLabel}
              qtyLabel={qtyLabel}
              agingFilter={agingFilter}
              setAgingFilter={setAgingFilter}
              agingByGroup={agingByGroup}
              agingCategoryConfig={agingCategoryConfig}
              endStockByGroupValue={endStockByGroupValue}
            />
          )}

          {(rmViewTab === "table" || rmViewTab === "all") && (
            <DataTable
              data={scopedData}
              title={`Detail Inventaris: ${title}`}
              subtitle={
                loading
                  ? "Memuat data dari database..."
                  : `${scopedData.length.toLocaleString("id-ID")} baris · ${startDate} s/d ${endDate}${
                      drillGroup ? ` · filter: ${drillGroup}` : ""
                    }${drillItem ? ` · item: ${drillItem}` : ""}`
              }
              searchKeys={searchKeys}
              columns={tableColumns}
              paginate={true}
              defaultPageSize={25}
            />
          )}
        </div>
      ) : isFuel ? (
        <div className="space-y-1.5 w-full">
          <div className="flex items-center gap-1 flex-wrap">
            <div className="inline-flex items-center p-0.5 rounded-lg border border-slate-200 dark:border-[#334155] bg-slate-100/80 dark:bg-slate-800/80 text-[11px] font-medium">
              <button
                type="button"
                onClick={() => setRmViewTab("charts")}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer font-semibold ${
                  rmViewTab === "charts"
                    ? "bg-white dark:bg-[#1E293B] text-brand-blue dark:text-brand-blue-dark shadow-xs"
                    : "text-slate-600 dark:text-[#94A3B8]"
                }`}
              >
                <BarChart2 size={11} />
                <span>Grafik</span>
              </button>
              <button
                type="button"
                onClick={() => setRmViewTab("table")}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer font-semibold ${
                  rmViewTab === "table"
                    ? "bg-white dark:bg-[#1E293B] text-brand-blue dark:text-brand-blue-dark shadow-xs"
                    : "text-slate-600 dark:text-[#94A3B8]"
                }`}
              >
                <Table2 size={11} />
                <span>Tabel</span>
              </button>
              <button
                type="button"
                onClick={() => setRmViewTab("all")}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer font-semibold ${
                  rmViewTab === "all"
                    ? "bg-white dark:bg-[#1E293B] text-brand-blue dark:text-brand-blue-dark shadow-xs"
                    : "text-slate-600 dark:text-[#94A3B8]"
                }`}
              >
                <Eye size={11} />
                <span>Semua</span>
              </button>
            </div>
          </div>

          {(drillGroup || agingFilter !== "ALL") && (
            <div className="flex items-center gap-1.5 flex-wrap">
              {drillGroup && (
                <button
                  type="button"
                  onClick={() => setDrillGroup(null)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-brand-blue/40 bg-brand-blue/10 text-brand-blue dark:text-brand-blue-dark text-[10px] font-bold cursor-pointer"
                >
                  Grup: {drillGroup}
                  <span className="text-[11px] leading-none">×</span>
                </button>
              )}
              {agingFilter !== "ALL" && (
                <button
                  type="button"
                  onClick={() => setAgingFilter("ALL")}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-brand-blue/40 bg-brand-blue/10 text-brand-blue dark:text-brand-blue-dark text-[10px] font-bold cursor-pointer"
                >
                  Aging: {AGING_CONFIGS.R?.labels?.[agingFilter] || agingFilter}
                  <span className="text-[11px] leading-none">×</span>
                </button>
              )}
            </div>
          )}

          {(rmViewTab === "charts" || rmViewTab === "all") && (
            <FuelView
              presentMode={presentMode}
              endStockByValue={endStockByValue}
              valLabel={valLabel}
              qtyLabel={qtyLabel}
              belowSafetyItems={belowSafetyItems}
              drillItems={drillItems}
              agingSummaryScoped={agingSummaryScoped}
              agingFilter={agingFilter}
              setAgingFilter={setAgingFilter}
              agingUnit={agingUnit}
              drillItem={drillItem}
              agingByGroup={agingByGroup}
              agingCategoryConfig={agingCategoryConfig}
            />
          )}

          {(rmViewTab === "table" || rmViewTab === "all") && (
            <DataTable
              data={scopedData}
              title={`Detail Inventaris: ${title}`}
              subtitle={
                loading
                  ? "Memuat data dari database..."
                  : `${scopedData.length.toLocaleString("id-ID")} baris · ${startDate} s/d ${endDate}${
                      drillGroup ? ` · filter: ${drillGroup}` : ""
                    }${agingFilter !== "ALL" ? ` · aging: ${AGING_CONFIGS.R?.labels?.[agingFilter] || agingFilter}` : ""}`
              }
              searchKeys={searchKeys}
              columns={tableColumns}
              paginate={true}
              defaultPageSize={25}
            />
          )}
        </div>
      ) : (
        <ChartGrid
          stacked={
            <MovementChart
              data={movementChartData}
              dataKeys={["inQty", "outQty"]}
              colors={["#0EA5E9", "#EF4444"]}
              title={`Daily Movement (${qtyLabel})`}
              subtitle={`In vs Out · ${selectedGroup}`}
              slotId="chart-movement"
              groupBy={chartGroupBy}
              startDate={startDate}
              series={{
                in: [{ key: "inQty", name: "Stock In", color: "#0EA5E9" }],
                out: [{ key: "outQty", name: "Stock Out", color: "#EF4444" }],
              }}
            />
          }
          pie={
            <DistributionChart
              data={agingSummaryScoped
                .filter((s) => s.value > 0)
                .map((s) => ({ name: s.label, value: s.value, color: s.color }))}
              title={drillGroup ? `Aging · ${drillGroup}` : "Aging Stock"}
              subtitle={`Proporsi usia (${agingUnit === "juta" ? valLabel : qtyLabel})`}
              unit={agingUnit === "juta" ? valLabel : qtyLabel}
              slotId="chart-aging"
              mergeOthers={false}
              actions={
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
                    Ton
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
              }
            />
          }
          lineCombo={
            <AgingByGroupPanel
              summary={agingSummaryScoped}
              byGroup={agingByGroup}
              config={agingCategoryConfig}
              qtyLabel={qtyLabel}
              overAgedValue={
                agingSummaryScoped.find((s) => s.key === agingCategoryConfig?.overAgedKey)?.value || 0
              }
              filterHint={drillGroup}
            />
          }
          bar={
            <AgingByGroupPanel
              summary={agingSummaryScoped}
              byGroup={agingByGroup}
              config={agingCategoryConfig}
              qtyLabel={qtyLabel}
              overAgedValue={
                agingSummaryScoped.find((s) => s.key === agingCategoryConfig?.overAgedKey)?.value || 0
              }
              filterHint={drillGroup}
            />
          }
          dataTable={
            <DataTable
              data={filteredData}
              title={`Detail Inventaris: ${title}`}
              subtitle={
                loading
                  ? "Memuat data dari database..."
                  : `${filteredData.length.toLocaleString("id-ID")} baris · ${startDate} s/d ${endDate}`
              }
              searchKeys={searchKeys}
              columns={tableColumns}
              paginate={true}
              defaultPageSize={25}
            />
          }
        />
      )}
    </PageWrapper>
  );
}
