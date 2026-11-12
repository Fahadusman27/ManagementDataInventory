import React, { useState, useEffect, useCallback, useMemo } from "react";
import { PageWrapper, ChartGrid } from "../../../shared/components/PageLayout";
import {
  MovementChart,
  DistributionChart,
  RankingChart,
} from "../../../shared/components/SwitchableChart";
import DataTable from "../../../shared/components/charts/DataTable";
import ChartCard from "../../../shared/components/charts/ChartCard";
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
import { apiUrl } from "../../../config/api";

function toIsoDate(v) {
  if (v == null || v === "") return "";
  if (typeof v === "object" && v !== null) {
    if ("Valid" in v) {
      if (!v.Valid) return "";
      v = v.Time;
    } else if ("Time" in v) {
      v = v.Time;
    }
  }
  if (typeof v === "string") {
    if (/^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 10);
    const d = new Date(v);
    if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
    return v.slice(0, 10);
  }
  if (v instanceof Date && !Number.isNaN(v.getTime())) return v.toISOString().slice(0, 10);
  return "";
}

function val(v) {
  if (v == null) return null;
  if (typeof v === "object" && "Valid" in v) {
    return v.Valid
      ? (v.String ?? v.Float64 ?? v.Int64 ?? (v.Time ? toIsoDate(v.Time) : null) ?? null)
      : null;
  }
  return v;
}

function num(v) {
  if (v == null) return 0;
  if (typeof v === "object" && "Valid" in v) {
    return v.Valid ? Number(v.Float64 ?? v.Int64 ?? v.String ?? 0) || 0 : 0;
  }
  const n = Number(val(v));
  return isNaN(n) ? 0 : n;
}

// ── Aging Configuration per Category ────────────────────────
export const AGING_CONFIGS = {
  B: {
    title: "Aging Stock (1–6 Bln / 7–12 Bln / >1 Thn)",
    keys: ["Aging_1_6Month", "Aging_7_12Month", "Aging_Over1Year", "Aging_Undefined"],
    labels: {
      Aging_1_6Month: "1–6 Bulan",
      Aging_7_12Month: "7–12 Bulan",
      Aging_Over1Year: "> 1 Tahun",
      Aging_Undefined: "Undefined",
    },
    colors: {
      Aging_1_6Month: "#22C55E",
      Aging_7_12Month: "#F59E0B",
      Aging_Over1Year: "#EF4444",
      Aging_Undefined: "#38BDF8",
    },
    overAgedKey: "Aging_Over1Year",
    overAgedLabel: "> 1 Tahun",
  },
  P: {
    title: "Aging Stock (1–2 Bln / 3–6 Bln / >6 Bln)",
    keys: ["Aging_1_2Month", "Aging_3_6Month", "Aging_Over6Month", "Aging_Undefined"],
    labels: {
      Aging_1_2Month: "1–2 Bulan",
      Aging_3_6Month: "3–6 Bulan",
      Aging_Over6Month: "> 6 Bulan",
      Aging_Undefined: "Undefined",
    },
    colors: {
      Aging_1_2Month: "#22C55E",
      Aging_3_6Month: "#F59E0B",
      Aging_Over6Month: "#EF4444",
      Aging_Undefined: "#38BDF8",
    },
    overAgedKey: "Aging_Over6Month",
    overAgedLabel: "> 6 Bulan",
  },
  R: {
    title: "Aging Stock (1–2 Bln / 3–6 Bln / >6 Bln)",
    keys: ["Aging_1_2Month", "Aging_3_6Month", "Aging_Over6Month", "Aging_Undefined"],
    labels: {
      Aging_1_2Month: "1–2 Bulan",
      Aging_3_6Month: "3–6 Bulan",
      Aging_Over6Month: "> 6 Bulan",
      Aging_Undefined: "Undefined",
    },
    colors: {
      Aging_1_2Month: "#22C55E",
      Aging_3_6Month: "#F59E0B",
      Aging_Over6Month: "#EF4444",
      Aging_Undefined: "#38BDF8",
    },
    overAgedKey: "Aging_Over6Month",
    overAgedLabel: "> 6 Bulan",
  },
  A: {
    title: "Aging Stock (1–2 Bln / 3–6 Bln / >6 Bln)",
    keys: ["Aging_1_2Month", "Aging_3_6Month", "Aging_Over6Month", "Aging_Undefined"],
    labels: {
      Aging_1_2Month: "1–2 Bulan",
      Aging_3_6Month: "3–6 Bulan",
      Aging_Over6Month: "> 6 Bulan",
      Aging_Undefined: "Undefined",
    },
    colors: {
      Aging_1_2Month: "#22C55E",
      Aging_3_6Month: "#F59E0B",
      Aging_Over6Month: "#EF4444",
      Aging_Undefined: "#38BDF8",
    },
    overAgedKey: "Aging_Over6Month",
    overAgedLabel: "> 6 Bulan",
  },
  S: {
    title: "Aging Stock (1–3 / 4–6 / 7–9 / 10–12 Bln / >1 Thn)",
    keys: [
      "Aging_1_3Month",
      "Aging_4_6Month",
      "Aging_7_9Month",
      "Aging_10_12Month",
      "Aging_Over1Year",
      "Aging_Undefined",
    ],
    labels: {
      Aging_1_3Month: "1–3 Bulan",
      Aging_4_6Month: "4–6 Bulan",
      Aging_7_9Month: "7–9 Bulan",
      Aging_10_12Month: "10–12 Bulan",
      Aging_Over1Year: "> 1 Tahun",
      Aging_Undefined: "Undefined",
    },
    colors: {
      Aging_1_3Month: "#22C55E",
      Aging_4_6Month: "#10B981",
      Aging_7_9Month: "#F59E0B",
      Aging_10_12Month: "#F97316",
      Aging_Over1Year: "#EF4444",
      Aging_Undefined: "#38BDF8",
    },
    overAgedKey: "Aging_Over1Year",
    overAgedLabel: "> 1 Tahun",
  },
};

// ── Badges helper untuk Chemical Expired Status ──────────────
// ── Helper untuk Chemical Expired Status ─────────────────────
export function isExpiredStatus(status) {
  if (!status || status === "–" || status === "-") return false;
  const s = String(status).trim().toLowerCase();
  return (
    s === "expired" ||
    (s.includes("expired") &&
      !s.includes("30") &&
      !s.includes("90") &&
      !s.includes("<") &&
      !s.includes("≤") &&
      !s.includes(">"))
  );
}

function getExpiredStatusBadge(status) {
  if (!status || status === "–") return null;
  const s = String(status).trim();
  const lower = s.toLowerCase();

  if (isExpiredStatus(lower)) {
    return {
      label: s,
      className:
        "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400 border border-rose-300 dark:border-rose-900",
    };
  }
  if (lower.includes("<=30") || lower.includes("<= 30")) {
    return {
      label: s,
      className:
        "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-300 dark:border-amber-900",
    };
  }
  if (lower.includes("31") || (lower.includes("90") && !lower.includes(">"))) {
    return {
      label: s,
      className:
        "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-400 border border-sky-300 dark:border-sky-900",
    };
  }
  if (lower.includes(">90") || lower.includes("> 90")) {
    return {
      label: s,
      className:
        "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-900",
    };
  }

  return {
    label: s,
    className:
      "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700",
  };
}

export function getExpiredStatusColor(status) {
  if (!status || status === "–" || status === "-") return "#94A3B8";
  const s = String(status).trim().toLowerCase();
  if (s === "expired" || isExpiredStatus(s)) return "#EF4444";
  if (s.includes("<=30") || s.includes("<= 30") || s.includes("≤30")) return "#F59E0B";
  if (s.includes("31") || (s.includes("90") && !s.includes(">"))) return "#0284C7";
  if (s.includes(">90") || s.includes("> 90")) return "#10B981";
  return "#8B5CF6";
}

/**
 * Grouping Lokasi Chemical:
 * CASE WHEN NmLokasi in ('SP 2', 'SP 3') THEN 'SP'
 *      WHEN NmLokasi = 'POWER PLAN' THEN 'PP'
 *      WHEN NmLokasi in ('SWT','WT LAMELA','CLARIFIER WTP', 'WWT2') THEN 'UTI'
 *      WHEN LEFT_TEXT(NmLokasi, 1) = 'A' THEN 'WRH - A'
 *      WHEN LEFT_TEXT(NmLokasi, 1) = 'B' THEN 'WRH - B'
 *      ELSE NmLokasi END
 */
export function getChemicalLocationGroup(nmLokasi) {
  if (!nmLokasi || nmLokasi === "–" || nmLokasi === "-") return "Lainnya";
  const raw = String(nmLokasi).trim();
  if (!raw) return "Lainnya";
  const upper = raw.toUpperCase();

  if (upper === "SP 2" || upper === "SP 3") {
    return "SP";
  }
  if (upper === "POWER PLAN" || upper === "POWER PLANT") {
    return "PP";
  }
  if (["SWT", "WT LAMELA", "CLARIFIER WTP", "WWT2"].includes(upper)) {
    return "UTI";
  }
  if (upper.startsWith("A")) {
    return "WRH - A";
  }
  if (upper.startsWith("B")) {
    return "WRH - B";
  }
  return raw;
}

const CHEMICAL_LOCATION_COLORS = {
  "WRH - A": "#0284C7",
  "WRH - B": "#0D9488",
  "UTI": "#F59E0B",
  "PP": "#8B5CF6",
  "SP": "#EC4899",
  "Lainnya": "#94A3B8",
};

export function getChemicalLocationColor(groupName) {
  return CHEMICAL_LOCATION_COLORS[groupName] || getItemColor(groupName);
}

// ── Client-side In-Memory Cache ─────────────────────────────
const clientCache = new Map();

async function fetchStockBarang({ startDate, endDate, tipe, signal, force = false }) {
  const cacheKey = `${startDate}_${endDate}_${tipe}`;
  if (!force && clientCache.has(cacheKey)) {
    return clientCache.get(cacheKey);
  }

  if (force) {
    // Bersihkan cache backend jika user klik refresh manual
    await fetch(apiUrl("/api/v1/cache/clear"), { method: "POST" }).catch(() => { });
  }

  const params = new URLSearchParams({
    startDate,
    endDate,
    ...(force ? { refresh: "true" } : {}),
  });

  const res = await fetch(apiUrl(`/api/v1/stock/${tipe}?${params}`), { signal });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || err.error || `HTTP ${res.status}`);
  }

  const json = await res.json();
  const result = {
    data: Array.isArray(json.data) ? json.data : [],
    overOneYearAlerts: Array.isArray(json.overOneYearAlerts) ? json.overOneYearAlerts : [],
    columns: Array.isArray(json.columns) ? json.columns : [],
    categoryName: json.categoryName || "",
    warehouseUtil: json.warehouseUtil || null,
  };

  clientCache.set(cacheKey, result);
  return result;
}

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
  const [wrhCapacity, setWrhCapacity] = useState(24500);

  // Filter states
  const [selectedGroup, setSelectedGroup] = useState("ALL");
  const [showMobileFilter, setShowMobileFilter] = useState(false);
  const [selectedItem] = useState("ALL");
  const [filterOverOneYearOnly, setFilterOverOneYearOnly] = useState(false);
  const [filterUnsafeOnly, setFilterUnsafeOnly] = useState(false);
  const [filterSafeOnly, setFilterSafeOnly] = useState(false);
  const [rmViewTab, setRmViewTab] = useState("charts"); // Raw Material: charts | table | all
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
  const [qtyUnit, setQtyUnit] = useState(defaultUnit);
  const [valUnit, setValUnit] = useState("juta"); // "rp" | "juta"
  // Fuel / Finishing / General / Sparepart → default komposisi by nilai IDR
  const [compositionUnit, setCompositionUnit] = useState(
    tipe === "R" || tipe === "P" || tipe === "A" || tipe === "S" ? "juta" : "qty"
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
    const isChem = tipe === "K";

    return rawData.map((r, idx) => {
      const itemId = isChem ? (val(r.KdBrg) ?? "–") : (val(r.ItemID) ?? "–");
      const nama = isChem ? (val(r.NmBrg) ?? "Unknown") : (val(r.Nama) ?? "Unknown");
      const group = isChem
        ? (val(r.nama) ?? val(r.groupid) ?? val(r.Kategori) ?? "–")
        : (val(r.GroupPPIC) ?? "–");

      const batchNo = isChem ? (val(r.NoBrg) ?? "–") : "–";
      const sat = isChem ? (val(r.Sat) ?? defaultUnit) : defaultUnit;
      const jmlKemas = isChem ? num(r.JmlKemas) : 0;
      const tglExpired = isChem ? toIsoDate(r.TglExpired) : "";
      const expiredStatus = isChem ? (val(r.ExpiredStatus) ?? "–") : "–";
      const lokasi = isChem
        ? (val(r.NmLokasi) ?? val(r.KdLokasi) ?? "–")
        : (val(r.DeptID_SPI) ?? val(r.GroupPPIC) ?? "–");

      // Core mutations
      const beginQty = isChem ? num(r.BeginStock) : num(r.BeginStock_Unit);
      const beginRp = isChem ? num(r.BeginStock_Rp) : num(r.BeginStock_Rp);
      const inQty = isChem
        ? (num(r.InBPBP ?? r.InBPB) + num(r.InNota))
        : (num(r.InBPBP_Unit ?? r.InBPB_Unit) + num(r.InNota_Unit) + num(r.InRET_Unit));
      const inRp = isChem
        ? (num(r.InBPBP_Rp ?? r.InBPB_Rp) + num(r.InNota_Rp))
        : (num(r.InBPBP_Rp ?? r.InBPB_Rp) + num(r.InNota_Rp) + num(r.InRET_Rp));
      const outQty = isChem
        ? (num(r.OutUSE) + num(r.OutNota))
        : (num(r.OutUSE_Unit) + num(r.OutNota_Unit));
      const outRp = isChem
        ? (num(r.OutUSE_Rp) + num(r.OutNota_Rp))
        : (num(r.OutUSE_Rp) + num(r.OutNota_Rp));
      const endQty = isChem ? num(r.EndStock) : num(r.EndStock_Unit);
      const endRp = isChem ? num(r.EndStock_Rp) : num(r.EndStock_Rp);

      // SafetyStock & FlagSafetyStock:
      // Tipe A dan S TIDAK MEMILIKI SafetyStock di skema database
      const safetyStock = (tipe === "A" || tipe === "S") ? 0 : num(r.SafetyStock);
      const flagSafetyStock = (tipe === "A" || tipe === "S") ? 0 : num(r.FlagSafetyStock);

      // 31 Kolom Spesifik Chemical
      const NoBrg = val(r.NoBrg) ?? "–";
      const NoBPBP = val(r.NoBPBP ?? r.NoBPB) ?? "–";
      const TglBPB = toIsoDate(r.TglBPB) || (val(r.TglBPB) ?? "–");
      const KdBrg = val(r.KdBrg) ?? "–";
      const NmBrg = val(r.NmBrg) ?? "–";
      const Sat = val(r.Sat) ?? "–";
      const JmlKemas = num(r.JmlKemas);
      const BeginStock = num(r.BeginStock);
      const BeginStock_Rp = num(r.BeginStock_Rp);
      const InBPBP = num(r.InBPBP ?? r.InBPB);
      const InBPBP_Rp = num(r.InBPBP_Rp ?? r.InBPB_Rp);
      const InNota = num(r.InNota);
      const InNota_Rp = num(r.InNota_Rp);
      const OutUSE = num(r.OutUSE);
      const OutUSE_Rp = num(r.OutUSE_Rp);
      const OutNota = num(r.OutNota);
      const OutNota_Rp = num(r.OutNota_Rp);
      const EndStock = num(r.EndStock);
      const EndStock_Rp = num(r.EndStock_Rp);
      const TglExpired = toIsoDate(r.TglExpired) || (val(r.TglExpired) ?? "–");
      const Kategori = val(r.Kategori) ?? "–";
      const KdLokasi = val(r.KdLokasi) ?? "–";
      const NmLokasi = val(r.NmLokasi) ?? "–";
      const NoOPB = val(r.NoOPB) ?? "–";
      const NoSPPB = val(r.NoSPPB) ?? "–";
      const GroupID = val(r.GroupID ?? r.groupid) ?? "–";
      const Nama = val(r.Nama ?? r.nama) ?? "–";
      const Aging = val(r.Aging) ?? "–";
      const ExpiredStatus = val(r.ExpiredStatus) ?? "–";
      const SafetyStock = num(r.SafetyStock);
      const FlagSafetyStock = num(r.FlagSafetyStock);

      // 29 Kolom Spesifik Raw Material
      const ItemID = val(r.ItemID) ?? "–";
      const NamaRM = val(r.Nama) ?? "–";
      const TipeRM = val(r.Tipe) ?? "B";
      const GroupPPIC = val(r.GroupPPIC) ?? "–";
      const SafetyStockRM = num(r.SafetyStock);
      const FlagSafetyStockRM = num(r.FlagSafetyStock);
      const DeptID_SPI = val(r.DeptID_SPI) ?? "–";
      const BeginStock_Unit = num(r.BeginStock_Unit);
      const InBPB_Unit = num(r.InBPB_Unit);
      const InBPB_Rp = num(r.InBPB_Rp);
      const InNota_Unit = num(r.InNota_Unit);
      const InRET_Unit = num(r.InRET_Unit);
      const InRET_Rp = num(r.InRET_Rp);
      const OutUSE_Unit = num(r.OutUSE_Unit);
      const OutNota_Unit = num(r.OutNota_Unit);
      const EndStock_Unit = num(r.EndStock_Unit);
      const Aging_1_6Month = num(r.Aging_1_6Month);
      const Aging_7_12Month = num(r.Aging_7_12Month);
      const Aging_Over1Year = num(r.Aging_Over1Year);
      const Aging_Undefined = num(r.Aging_Undefined);
      const Aging_1_6MonthRp = num(r.Aging_1_6MonthRp);
      const Aging_7_12MonthRp = num(r.Aging_7_12MonthRp);
      const Aging_Over1YearRp = num(r.Aging_Over1YearRp);
      const Aging_UndefinedRp = num(r.Aging_UndefinedRp);

      // Aging Khusus Finishing Material (P)
      const Aging_1_2Month = num(r.Aging_1_2Month);
      const Aging_3_6Month = num(r.Aging_3_6Month);
      const Aging_Over6Month = num(r.Aging_Over6Month);
      const Aging_1_2MonthRp = num(r.Aging_1_2MonthRp);
      const Aging_3_6MonthRp = num(r.Aging_3_6MonthRp);
      const Aging_Over6MonthRp = num(r.Aging_Over6MonthRp);

      // Spareparts (S) InBPBP & Aging
      const InBPBP_Unit = num(r.InBPBP_Unit ?? r.InBPB_Unit);
      const Aging_1_3Month = num(r.Aging_1_3Month);
      const Aging_4_6Month = num(r.Aging_4_6Month);
      const Aging_7_9Month = num(r.Aging_7_9Month);
      const Aging_10_12Month = num(r.Aging_10_12Month);
      const Aging_1_3MonthRp = num(r.Aging_1_3MonthRp);
      const Aging_4_6MonthRp = num(r.Aging_4_6MonthRp);
      const Aging_7_9MonthRp = num(r.Aging_7_9MonthRp);
      const Aging_10_12MonthRp = num(r.Aging_10_12MonthRp);

      return {
        id: idx,
        tanggal: toIsoDate(r.TanggalUpdate || r.Periode || r.TglBPB),
        periode: val(r.Periode) ?? "–",
        tanggalUpdate: toIsoDate(r.TanggalUpdate),
        itemId,
        nama,
        group,
        batchNo,
        sat,
        jmlKemas,
        tglExpired,
        expiredStatus,
        lokasi,
        kdLokasi: val(r.KdLokasi) ?? "–",
        nmLokasi: val(r.NmLokasi) ?? "–",
        noBPB: val(r.NoBPB ?? r.NoBPBP) ?? "–",
        tglBPB: toIsoDate(r.TglBPB),
        beginQty,
        beginRp,
        inQty,
        inRp,
        outQty,
        outRp,
        endQty,
        endRp,
        safetyStock,
        flagSafetyStock,
        agingRaw: val(r.Aging) ?? "–",

        // Chemical Exact 31 Fields
        NoBrg,
        NoBPBP,
        TglBPB,
        KdBrg,
        NmBrg,
        Sat,
        JmlKemas,
        BeginStock,
        BeginStock_Rp,
        InBPBP,
        InBPBP_Rp,
        InNota,
        InNota_Rp,
        OutUSE,
        OutUSE_Rp,
        OutNota,
        OutNota_Rp,
        EndStock,
        EndStock_Rp,
        TglExpired,
        Kategori,
        KdLokasi,
        NmLokasi,
        NoOPB,
        NoSPPB,
        GroupID,
        Nama: isChem ? (val(r.Nama ?? r.nama) ?? "–") : NamaRM,
        Aging,
        ExpiredStatus,
        SafetyStock: isChem ? SafetyStock : SafetyStockRM,
        FlagSafetyStock: isChem ? FlagSafetyStock : FlagSafetyStockRM,

        // Raw Material Exact 29 Fields
        ItemID,
        Tipe: val(r.Tipe) ?? (isChem ? "K" : tipe),
        GroupPPIC,
        DeptID_SPI,
        BeginStock_Unit,
        BeginStock_Rp,
        InBPB_Unit,
        InBPB_Rp,
        InNota_Unit,
        InNota_Rp,
        InRET_Unit,
        InRET_Rp,
        OutUSE_Unit,
        OutUSE_Rp,
        OutNota_Unit,
        OutNota_Rp,
        EndStock_Unit,
        EndStock_Rp,
        Aging_1_6Month,
        Aging_7_12Month,
        Aging_Over1Year,
        Aging_Undefined,
        Aging_1_6MonthRp,
        Aging_7_12MonthRp,
        Aging_Over1YearRp,
        Aging_UndefinedRp,

        // Finishing Material (P) Aging Fields
        Aging_1_2Month,
        Aging_3_6Month,
        Aging_Over6Month,
        Aging_1_2MonthRp,
        Aging_3_6MonthRp,
        Aging_Over6MonthRp,

        // Spareparts (S) InBPBP & Aging Fields
        InBPBP_Unit,
        InBPBP_Rp,
        Aging_1_3Month,
        Aging_4_6Month,
        Aging_7_9Month,
        Aging_10_12Month,
        Aging_1_3MonthRp,
        Aging_4_6MonthRp,
        Aging_7_9MonthRp,
        Aging_10_12MonthRp,

        raw: r,
      };
    });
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

  // Filtered data
  const filteredData = useMemo(() => {
    return normalized.filter((r) => {
      if (selectedGroup !== "ALL" && !matchGroup(r.group, selectedGroup)) return false;
      if (selectedItem !== "ALL" && r.nama !== selectedItem && r.itemId !== selectedItem) return false;
      if (filterOverOneYearOnly) {
        if (isChemical) {
          const s = String(r.agingRaw).toLowerCase();
          if (!s.includes("> 1 th") && !s.includes("> 1 tahun") && !s.includes("> 12 bln")) {
            return false;
          }
        }
      }
      if (agingFilter !== "ALL") {
        const v = Number(r.raw?.[agingFilter] ?? r[agingFilter]) || 0;
        if (v <= 0) return false;
      }
      if (expiryFilter !== "ALL") {
        const status = String(r.expiredStatus || r.ExpiredStatus || r.raw?.ExpiredStatus || "").toLowerCase();
        if (expiryFilter === "Expired" && !isExpiredStatus(status)) return false;
        if (expiryFilter === "<=30 d" && !(status.includes("<=30") || status.includes("≤30") || status.includes("30 d") || status.includes("30d"))) return false;
        if (expiryFilter === "31-90 d" && !(status.includes("31") || (status.includes("90") && !status.includes(">")))) return false;
        if (expiryFilter === ">90 d" && !(status.includes(">90") || status.includes("> 90"))) return false;
      }
      return true;
    });
  }, [normalized, selectedGroup, selectedItem, filterOverOneYearOnly, isChemical, agingFilter, expiryFilter]);

  // ── Summary Metrics (KPIs) ────────────────────────────────
  const summary = useMemo(() => {
    if (!filteredData.length) {
      return {
        beginQty: 0,
        beginVal: 0,
        inQty: 0,
        inVal: 0,
        outQty: 0,
        outVal: 0,
        endQty: 0,
        endVal: 0,
        changeQty: 0,
        changeVal: 0,
        safetyStockQty: 0,
        agedOverCount: 0,
        agedOverVal: 0,
        agedOverQty: 0,
        unsafeCount: 0,
        expiredUniqueCount: 0,
      };
    }

    let beginQty = 0;
    let beginVal = 0;
    let inQty = 0;
    let inVal = 0;
    let outQty = 0;
    let outVal = 0;
    let endQty = 0;
    let endVal = 0;
    let safetyStockQty = 0;
    let agedOverCount = 0;
    let agedOverVal = 0;
    let agedOverQty = 0;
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

      // STRICT ATURAN SAFETY STOCK:
      // "For Raw Material (B) and Chemical (K), use FlagSafetyStock === 1
      // to avoid double-counting SafetyStock when aggregating totals per GroupPPIC or KdBrg."
      if (hasSafetyStock) {
        if (tipe === "B" || tipe === "K") {
          if (r.flagSafetyStock === 1) {
            safetyStockQty += qty(r.safetyStock);
          }
        } else {
          // Tipe P dan R
          safetyStockQty += qty(r.safetyStock);
        }
      }

      // Check over aged / expired status (count + tonase + nilai)
      if (tipe === "K") {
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
          const v = num(r.raw[cfg.overAgedKey]);
          if (v > 0) {
            agedOverCount++;
            agedOverQty += qty(v);
            const rowEnd = Math.abs(Number(r.endQty) || 0);
            if (rowEnd > 0) {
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
      changeQty: endQty - beginQty,
      changeVal: endVal - beginVal,
      safetyStockQty,
      agedOverCount,
      agedOverVal,
      agedOverQty,
      unsafeCount,
      expiredUniqueCount: expiredItemKeys.size,
    };
  }, [filteredData, qty, valMultiplier, hasSafetyStock, tipe]);

  // ── Aging Data Preparation ────────────────────────────────
  const agingCategoryConfig = AGING_CONFIGS[tipe];

  const agingSummary = useMemo(() => {
    if (!agingCategoryConfig) return [];
    const totals = {};
    agingCategoryConfig.keys.forEach((k) => (totals[k] = 0));

    filteredData.forEach((r) => {
      agingCategoryConfig.keys.forEach((k) => {
        // Tampilan saja: Ton/qty via qty(), Juta via field Rp (tanpa ubah data sumber)
        if (agingUnit === "juta") {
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
  }, [filteredData, agingCategoryConfig, qty, valMultiplier, agingUnit]);

  // Data terfilter drillGroup / drillItem / drillLocation (klik chart → chart & tabel lain ikut)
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
    if (drillLocationGroup) {
      rows = rows.filter((r) => {
        const rawLoc =
          (r.NmLokasi && r.NmLokasi !== "–" && String(r.NmLokasi).trim()) ||
          (r.raw?.NmLokasi && r.raw.NmLokasi !== "–" && String(r.raw.NmLokasi).trim()) ||
          (r.lokasi && r.lokasi !== "–" && String(r.lokasi).trim()) ||
          "Lainnya";
        return getChemicalLocationGroup(rawLoc) === drillLocationGroup;
      });
    }
    if (drillLocation) {
      const key = String(drillLocation).toLowerCase().trim();
      rows = rows.filter((r) => {
        const rawLoc = String(
          r.NmLokasi ?? r.raw?.NmLokasi ?? r.lokasi ?? ""
        ).toLowerCase().trim();
        return rawLoc === key;
      });
    }
    return rows;
  }, [filteredData, drillGroup, drillItem, drillLocationGroup, drillLocation]);

  // End Stock vs Safety Stock by Group (+ Gap) — B / K / P / R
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
      .sort((a, b) => b.endQty - a.endQty); // besar → kecil (End)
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
        const v = agingUnit === "juta"
          ? valMultiplier(num(r.raw[`${k}Rp`] ?? r.raw[k + "_Rp"] ?? 0))
          : qty(num(r.raw[k]));
        map[key][k] += v;
        map[key].total += v;
      });
    });
    return Object.values(map).filter((r) => r.total > 0).sort((a, b) => b.total - a.total);
  }, [scopedData, agingCategoryConfig, isChemical, qty, valMultiplier, agingUnit]);

  // Detail item untuk card Items vs Safety (Detail) di bawah pie chart
  const agingByItem = useMemo(() => {
    if (!agingCategoryConfig || isChemical) return [];
    // Sebelum klik salah satu grup pada End vs Safety: tampilkan semua detail item dari semua grouping
    // Setelah klik salah satu grup pada End vs Safety: otomatis tampilkan detail item grouping tersebut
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
        const v =
          agingUnit === "juta"
            ? valMultiplier(num(r.raw[`${k}Rp`] ?? r.raw[k + "_Rp"] ?? 0))
            : qty(num(r.raw[k]));
        itemRow[k] = v;
        itemRow.total += v;
      });
      if (itemRow.total > 0) {
        list.push(itemRow);
      }
    });
    return list.sort((a, b) => b.total - a.total);
  }, [drillGroup, scopedData, filteredData, agingCategoryConfig, isChemical, qty, valMultiplier, agingUnit]);

  // Aging summary ikut drillGroup
  const agingSummaryScoped = useMemo(() => {
    if (!agingCategoryConfig) return agingSummary;
    if (!drillGroup) return agingSummary;
    const totals = {};
    agingCategoryConfig.keys.forEach((k) => (totals[k] = 0));
    scopedData.forEach((r) => {
      agingCategoryConfig.keys.forEach((k) => {
        if (agingUnit === "juta") {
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
  }, [agingSummary, agingCategoryConfig, drillGroup, scopedData, qty, valMultiplier, agingUnit]);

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
          sat: r.sat,
          beginQty: qty(r.beginQty),
          endQty: itemEndQty,
          endVal: itemEndVal,
          safetyQty: safety,
          gap: itemEndQty - safety,
          expiredStatus: r.expiredStatus,
          tglExpired: r.tglExpired,
        };
      })
      .filter((r) => r.endQty > 0 || r.safetyQty > 0)
      .sort((a, b) => b.endQty - a.endQty);
  }, [drillGroup, drillItem, scopedData, filteredData, qty, valMultiplier, tipe, isRawMaterial, agingFilter]);

  // Warehouse utilization (Raw Material)
  // Kapasitas: dari t_WRHCapacity via API (wrhCapacity), fallback konstanta WAREHOUSE_CAPACITY_TON
  const warehouseUtil = useMemo(() => {
    if (!isRawMaterial) return null;
    let capFromDb = wrhCapacity > 0 ? wrhCapacity : 0;
    for (const r of filteredData) {
      const raw = r.raw || {};
      const c = num(raw.MaxCapacity ?? raw.Kapasitas ?? raw.Capacity ?? raw.MaxKapasitas ?? raw.kapasitas);
      if (c > capFromDb) capFromDb = c;
    }
    const cap = capFromDb > 0 ? capFromDb : WAREHOUSE_CAPACITY_TON;
    const endTon =
      qtyUnit === "ton" ? summary.endQty : summary.endQty / 1000;
    const pct = cap > 0 ? (endTon / cap) * 100 : 0;
    return { endTon, capacity: cap, pct };
  }, [isRawMaterial, summary.endQty, qtyUnit, filteredData, wrhCapacity]);

  // Chemical: Expired status buckets
  const chemicalExpiryBuckets = useMemo(() => {
    if (!isChemical) return [];
    const buckets = {
      Expired: { qty: 0, val: 0 },
      "≤30 d": { qty: 0, val: 0 },
      "31–90 d": { qty: 0, val: 0 },
      ">90 d": { qty: 0, val: 0 },
    };
    scopedData.forEach((r) => {
      let key = ">90 d";
      if (isExpiredStatus(r.expiredStatus) || isExpiredStatus(r.ExpiredStatus)) {
        key = "Expired";
      } else {
        const s = String(r.expiredStatus || r.ExpiredStatus || "").toLowerCase();
        if (s.includes("<=30") || s.includes("≤30") || s.includes("<= 30")) {
          key = "≤30 d";
        } else if (s.includes("31") || (s.includes("90") && !s.includes(">"))) {
          key = "31–90 d";
        } else if (s.includes(">90") || s.includes("> 90")) {
          key = ">90 d";
        }
      }
      buckets[key].qty += qty(r.endQty);
      buckets[key].val += valMultiplier(r.endRp);
    });
    const totalQty = Object.values(buckets).reduce((s, b) => s + b.qty, 0) || 1;
    const totalVal = Object.values(buckets).reduce((s, b) => s + b.val, 0) || 1;
    return Object.entries(buckets).map(([label, b]) => ({
      label,
      qty: b.qty,
      val: b.val,
      qtyPct: (b.qty / totalQty) * 100,
      valPct: (b.val / totalVal) * 100,
    }));
  }, [isChemical, scopedData, qty, valMultiplier]);

  // Expiry stacked by Group (mirip aging bar chart)
  const CHEMICAL_EXPIRY_CONFIG = useMemo(
    () => ({
      keys: ["Expired", "≤30 d", "31–90 d", ">90 d"],
      labels: {
        Expired: "Expired",
        "≤30 d": "≤30 hari",
        "31–90 d": "31–90 hari",
        ">90 d": ">90 hari",
      },
      colors: {
        Expired: "#EF4444",
        "≤30 d": "#F59E0B",
        "31–90 d": "#38BDF8",
        ">90 d": "#10B981",
      },
    }),
    []
  );

  const chemicalExpiryByGroup = useMemo(() => {
    if (!isChemical) return [];
    const keys = CHEMICAL_EXPIRY_CONFIG.keys;
    const map = {};
    const classify = (status) => {
      if (isExpiredStatus(status)) {
        return "Expired";
      }
      const s = String(status || "").toLowerCase();
      if (s.includes("<=30") || s.includes("≤30") || s.includes("<= 30") || s.includes("30 d") || s.includes("30d")) {
        return "≤30 d";
      }
      if (s.includes("31") || (s.includes("90") && !s.includes(">"))) {
        return "31–90 d";
      }
      return ">90 d";
    };
    scopedData.forEach((r) => {
      const g = r.group && r.group !== "–" ? r.group : "Lainnya";
      if (!map[g]) {
        map[g] = { group: g, total: 0 };
        keys.forEach((k) => { map[g][k] = 0; });
      }
      const key = classify(r.expiredStatus);
      const v = compositionUnit === "juta" ? valMultiplier(r.endRp) : qty(r.endQty);
      map[g][key] += v;
      map[g].total += v;
    });
    return Object.values(map)
      .filter((r) => r.total > 0)
      .sort((a, b) => b.total - a.total);
  }, [isChemical, scopedData, qty, valMultiplier, compositionUnit, CHEMICAL_EXPIRY_CONFIG]);

  const chemicalExpirySummary = useMemo(() => {
    if (!isChemical) return [];
    const keys = CHEMICAL_EXPIRY_CONFIG.keys;
    const totals = {};
    keys.forEach((k) => { totals[k] = 0; });
    chemicalExpiryByGroup.forEach((row) => {
      keys.forEach((k) => { totals[k] += Number(row[k]) || 0; });
    });
    const grand = Object.values(totals).reduce((s, v) => s + v, 0) || 1;
    return keys.map((k) => ({
      key: k,
      label: CHEMICAL_EXPIRY_CONFIG.labels[k] || k,
      color: CHEMICAL_EXPIRY_CONFIG.colors[k],
      value: totals[k],
      pct: (totals[k] / grand) * 100,
    }));
  }, [isChemical, chemicalExpiryByGroup, CHEMICAL_EXPIRY_CONFIG]);

  // Detail item untuk card Expiry Status by Group (Detail) di Chemical — persis sama dengan Items vs Safety (drillItems)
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
        lokasi: r.lokasi || "–",
        total: val,
        Expired: 0,
        "≤30 d": 0,
        "31–90 d": 0,
        ">90 d": 0,
      };
      row[k] = val;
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
          // Fuel / Finishing: pakai safety jika flag aktif ATAU nilai safety > 0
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

  // Ranking by inventory value (IDR) — list penuh agar bisa diklik (filter pakai scoped di chart lain)
  // Finishing / General / Spareparts: label = "Nama · Group"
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

  // End Stock by Inventory Value by Group (Finishing layout)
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

  // Pie by group ikut drill (override pieByGroup untuk display scoped)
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

  // End Stock by Location (Chemical) — grouping lokasi via CASE WHEN rumus NmLokasi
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

  // Expired pie data (hanya menghitung tonase dan rupiah: group by ExpiredStatus)
  // Tonase: sum(tsbkpk.EndStock) | Rupiah: sum(tsbkpk.EndStock_Rp)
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

    // Filter dari normalized tanpa expiryFilter agar pie chart tetap menampilkan
    // proporsi status yang ada pada grup/lokasi yang dipilih
    let src = normalized;
    if (selectedGroup !== "ALL") {
      src = src.filter((r) => matchGroup(r.group, selectedGroup));
    }
    if (selectedItem !== "ALL") {
      src = src.filter((r) => r.nama === selectedItem || r.itemId === selectedItem);
    }
    if (filterOverOneYearOnly) {
      src = src.filter((r) => {
        const s = String(r.agingRaw).toLowerCase();
        return s.includes("> 1 th") || s.includes("> 1 tahun") || s.includes("> 12 bln");
      });
    }
    if (agingFilter !== "ALL") {
      src = src.filter((r) => (Number(r.raw?.[agingFilter] ?? r[agingFilter]) || 0) > 0);
    }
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
    if (drillLocationGroup) {
      src = src.filter((r) => {
        const rawLoc =
          (r.NmLokasi && r.NmLokasi !== "–" && String(r.NmLokasi).trim()) ||
          (r.raw?.NmLokasi && r.raw.NmLokasi !== "–" && String(r.raw.NmLokasi).trim()) ||
          (r.lokasi && r.lokasi !== "–" && String(r.lokasi).trim()) ||
          "Lainnya";
        return getChemicalLocationGroup(rawLoc) === drillLocationGroup;
      });
    }
    if (drillLocation) {
      const key = String(drillLocation).toLowerCase().trim();
      src = src.filter((r) => {
        const rawLoc = String(
          r.NmLokasi ?? r.raw?.NmLokasi ?? r.lokasi ?? ""
        ).toLowerCase().trim();
        return rawLoc === key;
      });
    }

    src.forEach((r) => {
      const rawStatus = val(r.raw?.ExpiredStatus) ?? val(r.ExpiredStatus) ?? val(r.expiredStatus) ?? "–";
      const canonical = normalizeStatus(rawStatus);
      if (!canonical) return;

      let v = 0;
      if (isRupiah) {
        // Rumus rupiah: sum(tsbkpk.EndStock_Rp)
        v = compositionUnit === "rp" ? num(r.endRp) : valMultiplier(r.endRp);
      } else {
        // Rumus tonase: sum(tsbkpk.EndStock)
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
  }, [
    isChemical,
    normalized,
    selectedGroup,
    selectedItem,
    filterOverOneYearOnly,
    agingFilter,
    drillGroup,
    drillItem,
    drillLocationGroup,
    drillLocation,
    compositionUnit,
    valMultiplier,
    qty,
  ]);

  // ── Charts Data ───────────────────────────────────────────
  // 1. End Stock vs Safety Stock (Trend / Movement)
  const movementChartData = useMemo(() => {
    if (hasSafetyStock) {
      // Group by GroupPPIC or Items to show End Stock vs Safety Stock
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
        // Safety Stock Flag check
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
      // Untuk General Material & Spareparts: In vs Out Movement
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
    if (isChemical) {
      // Kolom Khusus Chemical (31 Kolom Sesuai Request User)
      return [
        { key: "NoBrg", label: "NoBrg", type: "code" },
        { key: "NoBPBP", label: "NoBPBP", type: "code" },
        { key: "TglBPB", label: "TglBPB", type: "text" },
        { key: "KdBrg", label: "KdBrg", type: "code" },
        { key: "NmBrg", label: "NmBrg", type: "text" },
        { key: "Sat", label: "Sat", type: "text" },
        { key: "JmlKemas", label: "JmlKemas", type: "number" },
        { key: "BeginStock", label: "BeginStock", type: "number" },
        { key: "BeginStock_Rp", label: "BeginStock_Rp", type: "number" },
        { key: "InBPBP", label: "InBPBP", type: "number" },
        { key: "InBPBP_Rp", label: "InBPBP_Rp", type: "number" },
        { key: "InNota", label: "InNota", type: "number" },
        { key: "InNota_Rp", label: "InNota_Rp", type: "number" },
        { key: "OutUSE", label: "OutUSE", type: "number" },
        { key: "OutUSE_Rp", label: "OutUSE_Rp", type: "number" },
        { key: "OutNota", label: "OutNota", type: "number" },
        { key: "OutNota_Rp", label: "OutNota_Rp", type: "number" },
        { key: "EndStock", label: "EndStock", type: "number" },
        { key: "EndStock_Rp", label: "EndStock_Rp", type: "number" },
        { key: "TglExpired", label: "TglExpired", type: "text" },
        { key: "Kategori", label: "Kategori", type: "badge" },
        { key: "KdLokasi", label: "KdLokasi", type: "code" },
        { key: "NmLokasi", label: "NmLokasi", type: "text" },
        { key: "NoOPB", label: "NoOPB", type: "code" },
        { key: "NoSPPB", label: "NoSPPB", type: "code" },
        { key: "GroupID", label: "GroupID", type: "code" },
        { key: "Nama", label: "Nama", type: "text" },
        { key: "Aging", label: "Aging", type: "badge" },
        {
          key: "ExpiredStatus",
          label: "ExpiredStatus",
          type: "custom",
          align: "left",
          render: (v) => {
            const badge = getExpiredStatusBadge(v);
            if (!badge) return <span className="text-slate-400">–</span>;
            return (
              <span
                className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide ${badge.className}`}
              >
                {badge.label}
              </span>
            );
          },
        },
      ];
    }

    if (isRawMaterial) {
      // Kolom Khusus Raw Material (29 Kolom Sesuai Request User)
      return [
        { key: "ItemID", label: "ItemID", type: "code" },
        { key: "Nama", label: "Nama", type: "text" },
        { key: "Tipe", label: "Tipe", type: "badge" },
        { key: "GroupPPIC", label: "GroupPPIC", type: "badge" },
        { key: "SafetyStock", label: "SafetyStock", type: "number" },
        { key: "FlagSafetyStock", label: "FlagSafetyStock", type: "number" },
        { key: "DeptID_SPI", label: "DeptID_SPI", type: "text" },
        { key: "BeginStock_Unit", label: "BeginStock_Unit", type: "number" },
        { key: "BeginStock_Rp", label: "BeginStock_Rp", type: "number" },
        { key: "InBPB_Unit", label: "InBPB_Unit", type: "number" },
        { key: "InBPB_Rp", label: "InBPB_Rp", type: "number" },
        { key: "InNota_Unit", label: "InNota_Unit", type: "number" },
        { key: "InNota_Rp", label: "InNota_Rp", type: "number" },
        { key: "InRET_Unit", label: "InRET_Unit", type: "number" },
        { key: "InRET_Rp", label: "InRET_Rp", type: "number" },
        { key: "OutUSE_Unit", label: "OutUSE_Unit", type: "number" },
        { key: "OutUSE_Rp", label: "OutUSE_Rp", type: "number" },
        { key: "OutNota_Unit", label: "OutNota_Unit", type: "number" },
        { key: "OutNota_Rp", label: "OutNota_Rp", type: "number" },
        { key: "EndStock_Unit", label: "EndStock_Unit", type: "number" },
        { key: "EndStock_Rp", label: "EndStock_Rp", type: "number" },
        { key: "Aging_1_6Month", label: "Aging_1_6Month", type: "number" },
        { key: "Aging_7_12Month", label: "Aging_7_12Month", type: "number" },
        { key: "Aging_Over1Year", label: "Aging_Over1Year", type: "number" },
        { key: "Aging_Undefined", label: "Aging_Undefined", type: "number" },
        { key: "Aging_1_6MonthRp", label: "Aging_1_6MonthRp", type: "number" },
        { key: "Aging_7_12MonthRp", label: "Aging_7_12MonthRp", type: "number" },
        { key: "Aging_Over1YearRp", label: "Aging_Over1YearRp", type: "number" },
        { key: "Aging_UndefinedRp", label: "Aging_UndefinedRp", type: "number" },
      ];
    }

    if (isFinishing) {
      // Kolom Khusus Finishing Material (+ SafetyStock)
      return [
        { key: "ItemID", label: "ItemID", type: "code" },
        { key: "Nama", label: "Nama", type: "text" },
        { key: "Tipe", label: "Tipe", type: "badge" },
        { key: "GroupPPIC", label: "GroupPPIC", type: "badge" },
        { key: "SafetyStock", label: "SafetyStock", type: "number" },
        { key: "FlagSafetyStock", label: "FlagSafetyStock", type: "number" },
        { key: "BeginStock_Unit", label: "BeginStock_Unit", type: "number" },
        { key: "BeginStock_Rp", label: "BeginStock_Rp", type: "number" },
        { key: "InBPB_Unit", label: "InBPB_Unit", type: "number" },
        { key: "InBPB_Rp", label: "InBPB_Rp", type: "number" },
        { key: "InNota_Unit", label: "InNota_Unit", type: "number" },
        { key: "InNota_Rp", label: "InNota_Rp", type: "number" },
        { key: "InRET_Unit", label: "InRET_Unit", type: "number" },
        { key: "InRET_Rp", label: "InRET_Rp", type: "number" },
        { key: "OutUSE_Unit", label: "OutUSE_Unit", type: "number" },
        { key: "OutUSE_Rp", label: "OutUSE_Rp", type: "number" },
        { key: "OutNota_Unit", label: "OutNota_Unit", type: "number" },
        { key: "OutNota_Rp", label: "OutNota_Rp", type: "number" },
        { key: "EndStock_Unit", label: "EndStock_Unit", type: "number" },
        { key: "EndStock_Rp", label: "EndStock_Rp", type: "number" },
        { key: "Aging_1_2Month", label: "Aging_1_2Month", type: "number" },
        { key: "Aging_3_6Month", label: "Aging_3_6Month", type: "number" },
        { key: "Aging_Over6Month", label: "Aging_Over6Month", type: "number" },
        { key: "Aging_Undefined", label: "Aging_Undefined", type: "number" },
        { key: "Aging_1_2MonthRp", label: "Aging_1_2MonthRp", type: "number" },
        { key: "Aging_3_6MonthRp", label: "Aging_3_6MonthRp", type: "number" },
        { key: "Aging_Over6MonthRp", label: "Aging_Over6MonthRp", type: "number" },
        { key: "Aging_UndefinedRp", label: "Aging_UndefinedRp", type: "number" },
      ];
    }

    if (isGeneral) {
      // Kolom Khusus General Material (27 Kolom Sesuai Request User)
      return [
        { key: "ItemID", label: "ItemID", type: "code" },
        { key: "Nama", label: "Nama", type: "text" },
        { key: "Tipe", label: "Tipe", type: "badge" },
        { key: "GroupPPIC", label: "GroupPPIC", type: "badge" },
        { key: "DeptID_SPI", label: "DeptID_SPI", type: "text" },
        { key: "BeginStock_Unit", label: "BeginStock_Unit", type: "number" },
        { key: "BeginStock_Rp", label: "BeginStock_Rp", type: "number" },
        { key: "InBPB_Unit", label: "InBPB_Unit", type: "number" },
        { key: "InBPB_Rp", label: "InBPB_Rp", type: "number" },
        { key: "InNota_Unit", label: "InNota_Unit", type: "number" },
        { key: "InNota_Rp", label: "InNota_Rp", type: "number" },
        { key: "InRET_Unit", label: "InRET_Unit", type: "number" },
        { key: "InRET_Rp", label: "InRET_Rp", type: "number" },
        { key: "OutUSE_Unit", label: "OutUSE_Unit", type: "number" },
        { key: "OutUSE_Rp", label: "OutUSE_Rp", type: "number" },
        { key: "OutNota_Unit", label: "OutNota_Unit", type: "number" },
        { key: "OutNota_Rp", label: "OutNota_Rp", type: "number" },
        { key: "EndStock_Unit", label: "EndStock_Unit", type: "number" },
        { key: "EndStock_Rp", label: "EndStock_Rp", type: "number" },
        { key: "Aging_1_2Month", label: "Aging_1_2Month", type: "number" },
        { key: "Aging_3_6Month", label: "Aging_3_6Month", type: "number" },
        { key: "Aging_Over6Month", label: "Aging_Over6Month", type: "number" },
        { key: "Aging_Undefined", label: "Aging_Undefined", type: "number" },
        { key: "Aging_1_2MonthRp", label: "Aging_1_2MonthRp", type: "number" },
        { key: "Aging_3_6MonthRp", label: "Aging_3_6MonthRp", type: "number" },
        { key: "Aging_Over6MonthRp", label: "Aging_Over6MonthRp", type: "number" },
        { key: "Aging_UndefinedRp", label: "Aging_UndefinedRp", type: "number" },
      ];
    }

    if (isSpareparts) {
      // Kolom Khusus Spareparts: Menghilangkan kolom _Unit, fokus penuh pada nilai Rupiah
      return [
        { key: "ItemID", label: "ItemID", type: "code" },
        { key: "Nama", label: "Nama", type: "text" },
        { key: "Tipe", label: "Tipe", type: "badge" },
        { key: "GroupPPIC", label: "GroupPPIC", type: "badge" },
        { key: "DeptID_SPI", label: "DeptID_SPI", type: "text" },
        { key: "BeginStock_Rp", label: "BeginStock_Rp", type: "number" },
        { key: "InBPBP_Rp", label: "InBPBP_Rp", type: "number" },
        { key: "InNota_Rp", label: "InNota_Rp", type: "number" },
        { key: "InRET_Rp", label: "InRET_Rp", type: "number" },
        { key: "OutUSE_Rp", label: "OutUSE_Rp", type: "number" },
        { key: "OutNota_Rp", label: "OutNota_Rp", type: "number" },
        { key: "EndStock_Rp", label: "EndStock_Rp", type: "number" },
        { key: "Aging_1_3MonthRp", label: "Aging_1_3MonthRp", type: "number" },
        { key: "Aging_4_6MonthRp", label: "Aging_4_6MonthRp", type: "number" },
        { key: "Aging_7_9MonthRp", label: "Aging_7_9MonthRp", type: "number" },
        { key: "Aging_10_12MonthRp", label: "Aging_10_12MonthRp", type: "number" },
        { key: "Aging_Over1YearRp", label: "Aging_Over1YearRp", type: "number" },
        { key: "Aging_UndefinedRp", label: "Aging_UndefinedRp", type: "number" },
      ];
    }

    if (isFuel) {
      // Kolom Khusus Fuel (29 Kolom Sesuai Request User)
      return [
        { key: "ItemID", label: "ItemID", type: "code" },
        { key: "Nama", label: "Nama", type: "text" },
        { key: "Tipe", label: "Tipe", type: "badge" },
        { key: "GroupPPIC", label: "GroupPPIC", type: "badge" },
        { key: "SafetyStock", label: "SafetyStock", type: "number" },
        { key: "FlagSafetyStock", label: "FlagSafetyStock", type: "number" },
        { key: "DeptID_SPI", label: "DeptID_SPI", type: "text" },
        { key: "BeginStock_Unit", label: "BeginStock_Unit", type: "number" },
        { key: "BeginStock_Rp", label: "BeginStock_Rp", type: "number" },
        { key: "InBPB_Unit", label: "InBPB_Unit", type: "number" },
        { key: "InBPB_Rp", label: "InBPB_Rp", type: "number" },
        { key: "InNota_Unit", label: "InNota_Unit", type: "number" },
        { key: "InNota_Rp", label: "InNota_Rp", type: "number" },
        { key: "InRET_Unit", label: "InRET_Unit", type: "number" },
        { key: "InRET_Rp", label: "InRET_Rp", type: "number" },
        { key: "OutUSE_Unit", label: "OutUSE_Unit", type: "number" },
        { key: "OutUSE_Rp", label: "OutUSE_Rp", type: "number" },
        { key: "OutNota_Unit", label: "OutNota_Unit", type: "number" },
        { key: "OutNota_Rp", label: "OutNota_Rp", type: "number" },
        { key: "EndStock_Unit", label: "EndStock_Unit", type: "number" },
        { key: "EndStock_Rp", label: "EndStock_Rp", type: "number" },
        { key: "Aging_1_2Month", label: "Aging_1_2Month", type: "number" },
        { key: "Aging_3_6Month", label: "Aging_3_6Month", type: "number" },
        { key: "Aging_Over6Month", label: "Aging_Over6Month", type: "number" },
        { key: "Aging_Undefined", label: "Aging_Undefined", type: "number" },
        { key: "Aging_1_2MonthRp", label: "Aging_1_2MonthRp", type: "number" },
        { key: "Aging_3_6MonthRp", label: "Aging_3_6MonthRp", type: "number" },
        { key: "Aging_Over6MonthRp", label: "Aging_Over6MonthRp", type: "number" },
        { key: "Aging_UndefinedRp", label: "Aging_UndefinedRp", type: "number" },
      ];
    }

    // Kolom Kategori Standar
    const baseCols = [
      { key: "itemId", label: "Item ID", type: "code" },
      { key: "nama", label: "Nama Barang", type: "text" },
      { key: "group", label: "Group PPIC", type: "badge" },
      {
        key: "beginQty",
        label: `Begin (${qtyLabel})`,
        type: "custom",
        render: (v) => fmtQty(v),
      },
      {
        key: "inQty",
        label: `In (${qtyLabel})`,
        type: "custom",
        render: (v) => fmtQty(v),
      },
      {
        key: "outQty",
        label: `Out (${qtyLabel})`,
        type: "custom",
        render: (v) => fmtQty(v),
      },
      {
        key: "endQty",
        label: `End Stock (${qtyLabel})`,
        type: "custom",
        render: (v) => fmtQty(v),
      },
      {
        key: "endRp",
        label: `Nilai (${valLabel})`,
        type: "custom",
        render: (v) => fmtVal(v),
      },
    ];

    // Gap + Status (ganti kolom Safety Stock / F1)
    if (hasSafetyStock) {
      baseCols.push({
        key: "gap",
        label: "Gap",
        type: "custom",
        render: (_, r) => {
          let ss = 0;
          if (tipe === "B" || tipe === "K") {
            if (r.flagSafetyStock === 1) ss = qty(r.safetyStock);
          } else {
            ss = qty(r.safetyStock);
          }
          const gap = qty(r.endQty) - ss;
          const isUnsafe = gap < -0.01;
          return (
            <span className={`font-bold tabular-nums ${isUnsafe ? "text-red-600 dark:text-red-400" : "text-blue-600 dark:text-blue-400"}`}>
              {gap.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          );
        },
      });
      baseCols.push({
        key: "statusGap",
        label: "Status",
        type: "custom",
        render: (_, r) => {
          let ss = 0;
          if (tipe === "B" || tipe === "K") {
            if (r.flagSafetyStock === 1) ss = qty(r.safetyStock);
          } else {
            ss = qty(r.safetyStock);
          }
          const isUnsafe = qty(r.endQty) - ss < -0.01;
          return (
            <span className={`inline-flex px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wide border ${isUnsafe
              ? "bg-red-100 dark:bg-red-950/50 text-red-600 dark:text-red-400 border-red-300 dark:border-red-800"
              : "bg-blue-100 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border-blue-300 dark:border-blue-800"
              }`}>
              {isUnsafe ? "Unsafe" : "Safe"}
            </span>
          );
        },
      });
    }

    // Tambahkan Kolom Aging Dinamis sesuai kategori
    if (agingCategoryConfig) {
      agingCategoryConfig.keys.forEach((k) => {
        baseCols.push({
          key: k,
          label: agingCategoryConfig.labels[k] || k,
          type: "custom",
          render: (_, r) => {
            const v = num(r.raw[k]);
            return v > 0 ? (
              <span className="font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                {fmtQty(v)}
              </span>
            ) : (
              <span className="text-slate-400">–</span>
            );
          },
        });
      });
    }

    return baseCols;
  }, [isChemical, isRawMaterial, isFinishing, isGeneral, isSpareparts, isFuel, hasSafetyStock, agingCategoryConfig, qtyLabel, valLabel, tipe]);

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
  const compositionUnitToggle = (
    <div className="flex rounded-md border border-slate-200 dark:border-[#334155] overflow-hidden text-[10px]">
      <button
        onClick={() => setCompositionUnit("qty")}
        className={`px-1.5 py-0.5 cursor-pointer font-medium ${compositionUnit === "qty"
          ? "bg-brand-blue text-white font-semibold"
          : "bg-slate-50 dark:bg-[#1E293B] text-slate-600 dark:text-[#94A3B8]"
          }`}
      >
        {qtyLabel}
      </button>
      <button
        onClick={() => setCompositionUnit("juta")}
        className={`px-1.5 py-0.5 cursor-pointer font-medium ${compositionUnit === "juta"
          ? "bg-brand-blue text-white font-semibold"
          : "bg-slate-50 dark:bg-[#1E293B] text-slate-600 dark:text-[#94A3B8]"
          }`}
      >
        Juta
      </button>
    </div>
  );

  const expiredStatusFilterAction = (
    <select
      value={expiryFilter}
      onChange={(e) => setExpiryFilter(e.target.value)}
      aria-label="Filter Expired Status"
      className="text-[10px] bg-slate-50 dark:bg-[#1E293B] border border-slate-200 dark:border-[#334155] rounded-md px-1.5 py-0.5 text-slate-700 dark:text-slate-200 font-medium focus:outline-none focus:ring-1 focus:ring-brand-blue cursor-pointer"
    >
      <option value="ALL">Semua Expired</option>
      <option value="Expired">Expired</option>
      <option value="<=30 d">≤30 Hari</option>
      <option value="31-90 d">31–90 Hari</option>
      <option value=">90 d">&gt; 90 Hari</option>
    </select>
  );

  return (
    <PageWrapper>
      {/* ── Filters + Unit Toggle + Sync Toolbar ── */}
      <div className="rounded-xl border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#1E293B] shadow-xs p-1.5 sm:p-2 transition-all">
        {/* Top Row: Responsive Header */}
        <div className="flex items-center justify-between gap-1.5 flex-wrap">
          {/* Mobile: Toggle Button Filter / Desktop: Static Label */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowMobileFilter((v) => !v)}
              className="md:hidden inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-slate-800 text-[10px] font-semibold text-slate-700 dark:text-[#94A3B8] hover:bg-slate-100 dark:hover:bg-slate-750 cursor-pointer transition select-none"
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

            {/* Desktop Filter Label & Inline Dropdowns (hidden on mobile, visible md+) */}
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

          {/* Right Controls: Refresh + Qty Unit + Val Unit + Row Count */}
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

            {/* Unit Toggle: khusus Chemical dijadikan SATU toggle di bagian atas (Ton | Juta) */}
            {isChemical ? (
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
                    {tipe === "R" ? (
                      <button
                        type="button"
                        onClick={() => setQtyUnit("unit")}
                        className={`px-2 py-1 cursor-pointer font-medium transition ${
                          qtyUnit === "unit" || qtyUnit === "liter"
                            ? "bg-brand-blue dark:bg-brand-blue-dark text-white font-semibold"
                            : "bg-slate-50 dark:bg-[#1E293B] text-slate-600 dark:text-[#94A3B8] hover:bg-slate-100 dark:hover:bg-slate-800"
                        }`}
                      >
                        Unit
                      </button>
                    ) : (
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
                    )}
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
      {/* Fuel / Finishing / General / Sparepart → fokus IDR (valueFirst) */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
        <SummaryCard
          title="Begin Stock"
          qty={summary.beginQty}
          val={summary.beginVal}
          qtyLabel={qtyLabel}
          valLabel={valLabel}
          color="sky"
          valueFirst={isFuel || isFinishing || isGeneral || isSpareparts}
        />
        <SummaryCard
          title="Stock In"
          qty={summary.inQty}
          val={summary.inVal}
          qtyLabel={qtyLabel}
          valLabel={valLabel}
          color="blue"
          valueFirst={isFuel || isFinishing || isGeneral || isSpareparts}
        />
        <SummaryCard
          title="Stock Out"
          qty={summary.outQty}
          val={summary.outVal}
          qtyLabel={qtyLabel}
          valLabel={valLabel}
          color="rose"
          valueFirst={isFuel || isFinishing || isGeneral || isSpareparts}
        />
        <SummaryCard
          title="End Stock"
          qty={summary.endQty}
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
          qty={isChemical ? null : (summary.agedOverQty || summary.agedOverCount)}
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

      {/* ── Empty State jika filter kategori tidak menghasilkan data ── */}
      {filteredData.length === 0 && !loading && selectedGroup !== "ALL" && (
        <GroupEmptyState
          selectedGroup={selectedGroup}
          onReset={() => setSelectedGroup("ALL")}
          title={`Tidak ada data untuk grup "${selectedGroup}"`}
        />
      )}

      {/* ── Charts + Tabel (Raw Material layout khusus) ── */}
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

          {/* Chip filter aktif — klik × untuk reset */}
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

          {/* Grafik: kiri End vs Safety penuh · kanan aging atas + detail item bawah */}
          {(rmViewTab === "charts" || rmViewTab === "all") && (
            <div
              className={`grid grid-cols-1 lg:grid-cols-2 gap-1.5 w-full lg:items-stretch ${
                presentMode ? "lg:h-[calc(100vh-11rem)] lg:grid-rows-2" : ""
              }`}
            >
              {/* KIRI: default grup · klik grup → detail grouping (DrillItemPanel) */}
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
                    onClose={() => setDrillGroup(null)}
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
              {/* KANAN ATAS: Komposisi Aging Stock (filter aging di dalam card) */}
              <div className={`min-w-0 ${presentMode ? "min-h-0 h-full" : "h-[200px] lg:h-[212px]"}`}>
                <DistributionChart
                  data={agingSummaryScoped
                    .filter((s) => s.value > 0)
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
                        id="filter-aging-raw-material"
                        value={agingFilter}
                        onChange={(e) => setAgingFilter(e.target.value)}
                        className="text-[10px] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-[#334155] rounded-md px-1.5 py-0.5 text-slate-700 dark:text-slate-200 font-semibold focus:outline-none focus:ring-1 focus:ring-brand-blue cursor-pointer"
                        title="Filter Usia Stock"
                      >
                        <option value="ALL">Semua Usia Stock</option>
                        <option value="Aging_1_6Month">1–6 Bulan</option>
                        <option value="Aging_7_12Month">7–12 Bulan</option>
                        <option value="Aging_Over1Year">&gt; 1 Tahun</option>
                        <option value="Aging_Undefined">Undefined</option>
                      </select>
                    </div>
                  }
                  onItemClick={(entry) => {
                    if (!entry?.name) return;
                    const cfg = AGING_CONFIGS.B;
                    const foundKey = cfg?.keys.find(
                      (k) => cfg.labels[k] === entry.name || k === entry.name
                    );
                    if (foundKey) {
                      setAgingFilter((prev) => (prev === foundKey ? "ALL" : foundKey));
                    }
                  }}
                />
              </div>
              {/* KANAN BAWAH: Detail item dari isi grouping dengan tampilan bar warna pie chart */}
              <div className={`min-w-0 flex flex-col ${presentMode ? "min-h-0 h-full" : "h-[200px] lg:h-[218px]"}`}>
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
          )}

          {/* Tabel detail transaksi (ikuti filter grup) */}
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
              <button type="button" onClick={() => setRmViewTab("charts")}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer font-semibold ${rmViewTab === "charts" ? "bg-white dark:bg-[#1E293B] text-brand-blue dark:text-brand-blue-dark shadow-xs" : "text-slate-600 dark:text-[#94A3B8]"}`}>
                <BarChart2 size={11} /><span>Grafik</span>
              </button>
              <button type="button" onClick={() => setRmViewTab("table")}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer font-semibold ${rmViewTab === "table" ? "bg-white dark:bg-[#1E293B] text-brand-blue dark:text-brand-blue-dark shadow-xs" : "text-slate-600 dark:text-[#94A3B8]"}`}>
                <Table2 size={11} /><span>Tabel</span>
              </button>
              <button type="button" onClick={() => setRmViewTab("all")}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer font-semibold ${rmViewTab === "all" ? "bg-white dark:bg-[#1E293B] text-brand-blue dark:text-brand-blue-dark shadow-xs" : "text-slate-600 dark:text-[#94A3B8]"}`}>
                <Eye size={11} /><span>Semua</span>
              </button>
            </div>
          </div>

          {(drillGroup || drillItem || expiryFilter !== "ALL" || drillLocationGroup || drillLocation) && (
            <div className="flex items-center gap-1.5 flex-wrap">
              {drillGroup && (
                <button type="button" onClick={() => setDrillGroup(null)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-brand-blue/40 bg-brand-blue/10 text-brand-blue dark:text-brand-blue-dark text-[10px] font-bold cursor-pointer"
                  title="Hapus filter grup">
                  Grup: {drillGroup}<span className="text-[11px] leading-none">×</span>
                </button>
              )}
              {drillItem && (
                <button type="button" onClick={() => setDrillItem(null)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-sky-500/40 bg-sky-500/10 text-sky-600 dark:text-sky-400 text-[10px] font-bold cursor-pointer"
                  title="Hapus filter item">
                  Item: {drillItem}<span className="text-[11px] leading-none">×</span>
                </button>
              )}
              {expiryFilter !== "ALL" && (
                <button type="button" onClick={() => setExpiryFilter("ALL")}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400 text-[10px] font-bold cursor-pointer"
                  title="Hapus filter expired">
                  Expired: {expiryFilter}<span className="text-[11px] leading-none">×</span>
                </button>
              )}
              {drillLocationGroup && (
                <button type="button" onClick={() => setDrillLocationGroup(null)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-teal-500/40 bg-teal-500/10 text-teal-600 dark:text-teal-400 text-[10px] font-bold cursor-pointer"
                  title="Hapus filter grup lokasi">
                  Grup Lokasi: {drillLocationGroup}<span className="text-[11px] leading-none">×</span>
                </button>
              )}
              {drillLocation && (
                <button type="button" onClick={() => setDrillLocation(null)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-indigo-500/40 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-[10px] font-bold cursor-pointer"
                  title="Hapus filter lokasi">
                  Lokasi: {drillLocation}<span className="text-[11px] leading-none">×</span>
                </button>
              )}
            </div>
          )}

          {(rmViewTab === "charts" || rmViewTab === "all") && (
            <div className={`grid grid-cols-1 lg:grid-cols-2 gap-1.5 w-full lg:items-start ${presentMode ? "lg:min-h-[calc(100vh-11rem)]" : ""}`}>
              {/* KIRI: End vs Safety — scroll sendiri jika banyak baris */}
              <div className={`min-w-0 flex flex-col ${presentMode ? "min-h-0 max-h-[calc(100vh-11rem)]" : "min-h-[420px] max-h-[70vh]"}`}>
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
                    safeCount={Math.max(0, (endVsSafetyByGroup?.length || 0) - (endVsSafetyByGroup || []).filter((r) => (r.unsafeItems || 0) > 0 || r.gap < -0.01).length)}
                    tall
                  />
                )}
              </div>

              {/* KANAN: Pasangan Expired Status (Atas) & Pasangan Location (Bawah) */}
              <div className="min-w-0 flex flex-col gap-1.5 self-start w-full">
                {/* Baris 1: Kiri Expired Status (Pie) · Kanan Expired Status by Group (Detail) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 min-w-0">
                  <div className={`min-w-0 flex flex-col ${presentMode ? "min-h-0 h-full" : "h-[200px] lg:h-[220px]"}`}>
                    <DistributionChart
                      data={chemicalExpiryPie}
                      title={drillGroup ? `Expired Status · ${drillGroup}` : "Expired Status"}
                      subtitle={compositionUnit === "juta" || compositionUnit === "rp" ? `Nilai (${valLabel})` : `Tonase (${qtyLabel})`}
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
                      height={160}
                    />
                  </div>
                  <div className={`min-w-0 flex flex-col ${presentMode ? "min-h-0 h-full" : "h-[200px] lg:h-[220px]"}`}>
                    <ItemsVsSafetyDetailPanel
                      items={chemicalExpiryByItem}
                      config={CHEMICAL_EXPIRY_CONFIG}
                      qtyLabel={compositionUnit === "juta" || compositionUnit === "rp" ? valLabel : qtyLabel}
                      filterHint={drillGroup}
                      selectedItem={drillItem}
                      onSelectItem={(itemNama) => setDrillItem((prev) => (prev === itemNama ? null : itemNama))}
                      title="Expired Status by Group"
                    />
                  </div>
                </div>

                {/* Baris 2: Kiri End Stock by Location (Pie) · Kanan Detail End Stock by Location (Bar) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 min-w-0">
                  <div className={`min-w-0 flex flex-col ${presentMode ? "min-h-0 h-full" : "h-[200px] lg:h-[220px]"}`}>
                    <DistributionChart
                      data={pieByLocationScoped}
                      title={drillGroup ? `End Stock by Location · ${drillGroup}` : "End Stock by Location"}
                      subtitle={compositionUnit === "juta" || compositionUnit === "rp" ? `Nilai (${valLabel})` : `Qty (${qtyLabel})`}
                      unit={compositionUnitLabel}
                      slotId="chart-location"
                      actions={null}
                      mergeOthers={false}
                      selectedLabel={drillLocationGroup}
                      onItemClick={(name) => setDrillLocationGroup((prev) => (prev === name ? null : name))}
                      height={160}
                    />
                  </div>
                  <div className={`min-w-0 flex flex-col ${presentMode ? "min-h-0 h-full" : "h-[200px] lg:h-[220px]"}`}>
                    <RankingChart
                      data={chemicalLocationDetail}
                      title={drillLocationGroup ? `Detail Lokasi · ${drillLocationGroup}` : "Detail End Stock by Location"}
                      subtitle={
                        drillLocationGroup
                          ? `Lokasi di ${drillLocationGroup} (${compositionUnit === "juta" || compositionUnit === "rp" ? valLabel : qtyLabel})`
                          : `Per NmLokasi (${compositionUnit === "juta" || compositionUnit === "rp" ? valLabel : qtyLabel})`
                      }
                      valueLabel={compositionUnit === "juta" || compositionUnit === "rp" ? valLabel : qtyLabel}
                      slotId="chart-location-detail"
                      actions={null}
                      height={160}
                      labelWidth={85}
                      labelMaxLen={16}
                      selectedLabel={drillLocation}
                      onBarClick={(loc) => setDrillLocation((prev) => (prev === loc ? null : loc))}
                    />
                  </div>
                </div>
              </div>
            </div>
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
      ) : isFinishing ? (
        <div className="space-y-1.5 w-full">
          {/* Tab Grafik / Tabel / Semua */}
          <div className="flex items-center gap-1 flex-wrap">
            <div className="inline-flex items-center p-0.5 rounded-lg border border-slate-200 dark:border-[#334155] bg-slate-100/80 dark:bg-slate-800/80 text-[11px] font-medium">
              <button type="button" onClick={() => setRmViewTab("charts")}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer font-semibold ${rmViewTab === "charts" ? "bg-white dark:bg-[#1E293B] text-brand-blue dark:text-brand-blue-dark shadow-xs" : "text-slate-600 dark:text-[#94A3B8]"}`}>
                <BarChart2 size={11} /><span>Grafik</span>
              </button>
              <button type="button" onClick={() => setRmViewTab("table")}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer font-semibold ${rmViewTab === "table" ? "bg-white dark:bg-[#1E293B] text-brand-blue dark:text-brand-blue-dark shadow-xs" : "text-slate-600 dark:text-[#94A3B8]"}`}>
                <Table2 size={11} /><span>Tabel</span>
              </button>
              <button type="button" onClick={() => setRmViewTab("all")}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer font-semibold ${rmViewTab === "all" ? "bg-white dark:bg-[#1E293B] text-brand-blue dark:text-brand-blue-dark shadow-xs" : "text-slate-600 dark:text-[#94A3B8]"}`}>
                <Eye size={11} /><span>Semua</span>
              </button>
            </div>
          </div>

          {/* Chip filter aktif */}
          {(drillGroup || drillItem) && (
            <div className="flex items-center gap-1.5 flex-wrap">
              {drillGroup && (
                <button type="button" onClick={() => setDrillGroup(null)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-brand-blue/40 bg-brand-blue/10 text-brand-blue dark:text-brand-blue-dark text-[10px] font-bold cursor-pointer">
                  Grup: {drillGroup}<span className="text-[11px] leading-none">×</span>
                </button>
              )}
              {drillItem && (
                <button type="button" onClick={() => setDrillItem(null)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-brand-blue/40 bg-brand-blue/10 text-brand-blue dark:text-brand-blue-dark text-[10px] font-bold cursor-pointer">
                  Item: {drillItem}<span className="text-[11px] leading-none">×</span>
                </button>
              )}
            </div>
          )}

          {(rmViewTab === "charts" || rmViewTab === "all") && (
            <div className={`grid grid-cols-1 lg:grid-cols-2 gap-1.5 w-full lg:items-start ${presentMode ? "lg:min-h-[calc(100vh-11rem)]" : ""}`}>
              {/* KIRI: End Stock by Inventory Value by Group + Safety Stock Detail (statis) */}
              <div className="min-w-0 flex flex-col gap-1.5 self-start w-full">
                <div className="min-w-0 min-h-[220px] lg:min-h-[240px]">
                  <RankingChart
                    data={endStockByGroupValue}
                    title="End Stock by Inventory Value by Group"
                    subtitle={
                      drillGroup
                        ? `Filter: ${drillGroup} · klik lagi untuk reset`
                        : `Top group by nilai (${valLabel}) · klik bar untuk filter`
                    }
                    valueLabel={valLabel}
                    slotId="chart-movement"
                    height={160}
                    labelWidth={100}
                    labelMaxLen={18}
                    selectedLabel={drillGroup}
                    onBarClick={(label) => {
                      setDrillGroup((prev) => (prev === label ? null : label));
                      setDrillItem(null);
                    }}
                  />
                </div>
                <div className="min-w-0 min-h-[240px] lg:min-h-[280px]">
                  <SafetyStockDetailTable
                    rows={drillItems.length > 0 ? drillItems : belowSafetyItems}
                    qtyLabel={qtyLabel}
                    groupName={drillGroup}
                  />
                </div>
              </div>

              {/* KANAN: Komposisi Aging (Unit/Juta) + Aging by Group (detail seperti RM) */}
              <div className="min-w-0 flex flex-col gap-1.5 self-start w-full">
                <div className="min-w-0 min-h-[200px] lg:min-h-[210px]">
                  <DistributionChart
                    data={agingSummaryScoped
                      .filter((s) => s.value > 0)
                      .map((s) => ({ name: s.label, value: s.value, color: s.color }))}
                    title={drillGroup ? `Komposisi Aging · ${drillGroup}` : "Komposisi Aging Stock"}
                    subtitle={`Proporsi usia (${agingUnit === "juta" ? valLabel : qtyLabel})`}
                    unit={agingUnit === "juta" ? valLabel : qtyLabel}
                    slotId="chart-aging"
                    mergeOthers={false}
                    height={150}
                    actions={
                      <div className="flex rounded-md border border-slate-200 dark:border-[#334155] overflow-hidden text-[10px]">
                        <button type="button" onClick={() => setAgingUnit("ton")}
                          className={`px-1.5 py-0.5 cursor-pointer font-medium ${agingUnit === "ton" ? "bg-brand-blue text-white font-semibold" : "bg-slate-50 dark:bg-[#1E293B] text-slate-600 dark:text-[#94A3B8]"}`}>
                          {qtyLabel}
                        </button>
                        <button type="button" onClick={() => setAgingUnit("juta")}
                          className={`px-1.5 py-0.5 cursor-pointer font-medium ${agingUnit === "juta" ? "bg-brand-blue text-white font-semibold" : "bg-slate-50 dark:bg-[#1E293B] text-slate-600 dark:text-[#94A3B8]"}`}>
                          Juta
                        </button>
                      </div>
                    }
                  />
                </div>
                <div className="min-w-0 min-h-[240px] lg:min-h-[280px]">
                  <AgingByGroupPanel
                    summary={agingSummaryScoped}
                    byGroup={agingByGroup}
                    config={agingCategoryConfig}
                    qtyLabel={agingUnit === "juta" ? valLabel : qtyLabel}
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
            </div>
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
      ) : isGeneral || isSpareparts ? (
        <div className="space-y-1.5 w-full">
          {/* Tab Grafik / Tabel / Semua */}
          <div className="flex items-center gap-1 flex-wrap">
            <div className="inline-flex items-center p-0.5 rounded-lg border border-slate-200 dark:border-[#334155] bg-slate-100/80 dark:bg-slate-800/80 text-[11px] font-medium">
              <button type="button" onClick={() => setRmViewTab("charts")}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer font-semibold ${rmViewTab === "charts" ? "bg-white dark:bg-[#1E293B] text-brand-blue dark:text-brand-blue-dark shadow-xs" : "text-slate-600 dark:text-[#94A3B8]"}`}>
                <BarChart2 size={11} /><span>Grafik</span>
              </button>
              <button type="button" onClick={() => setRmViewTab("table")}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer font-semibold ${rmViewTab === "table" ? "bg-white dark:bg-[#1E293B] text-brand-blue dark:text-brand-blue-dark shadow-xs" : "text-slate-600 dark:text-[#94A3B8]"}`}>
                <Table2 size={11} /><span>Tabel</span>
              </button>
              <button type="button" onClick={() => setRmViewTab("all")}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer font-semibold ${rmViewTab === "all" ? "bg-white dark:bg-[#1E293B] text-brand-blue dark:text-brand-blue-dark shadow-xs" : "text-slate-600 dark:text-[#94A3B8]"}`}>
                <Eye size={11} /><span>Semua</span>
              </button>
            </div>
          </div>

          {/* Chip filter aktif */}
          {(drillGroup || drillItem) && (
            <div className="flex items-center gap-1.5 flex-wrap">
              {drillGroup && (
                <button type="button" onClick={() => setDrillGroup(null)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-brand-blue/40 bg-brand-blue/10 text-brand-blue dark:text-brand-blue-dark text-[10px] font-bold cursor-pointer">
                  Grup: {drillGroup}<span className="text-[11px] leading-none">×</span>
                </button>
              )}
              {drillItem && (
                <button type="button" onClick={() => setDrillItem(null)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-brand-blue/40 bg-brand-blue/10 text-brand-blue dark:text-brand-blue-dark text-[10px] font-bold cursor-pointer">
                  Item: {drillItem}<span className="text-[11px] leading-none">×</span>
                </button>
              )}
            </div>
          )}

          {(rmViewTab === "charts" || rmViewTab === "all") && (
            <div className={`grid grid-cols-1 lg:grid-cols-2 gap-1.5 w-full lg:items-start ${presentMode ? "lg:min-h-[calc(100vh-11rem)]" : ""}`}>
              {/* KIRI: Komposisi Aging Stock (Dipindah ke Sisi Kiri untuk Spareparts & Highlight Rupiah) */}
              <div className="min-w-0 flex flex-col gap-1.5 self-start w-full">
                <div className="min-w-0 min-h-[200px] lg:min-h-[210px]">
                  <DistributionChart
                    data={agingSummaryScoped
                      .filter((s) => s.value > 0)
                      .map((s) => ({ name: s.label, value: s.value, color: s.color }))}
                    title={drillGroup ? `Komposisi Aging · ${drillGroup}` : "Komposisi Aging Stock"}
                    subtitle={isSpareparts ? "Proporsi usia stock (Juta Rp)" : `Proporsi usia (${agingUnit === "juta" ? valLabel : qtyLabel})`}
                    unit={isSpareparts ? "Jt Rp" : (agingUnit === "juta" ? valLabel : qtyLabel)}
                    slotId="chart-aging"
                    mergeOthers={false}
                    height={150}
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
                          <button type="button" onClick={() => setAgingUnit("ton")}
                            className={`px-1.5 py-0.5 cursor-pointer font-medium ${agingUnit === "ton" ? "bg-brand-blue text-white font-semibold" : "bg-slate-50 dark:bg-[#1E293B] text-slate-600 dark:text-[#94A3B8]"}`}>
                            {qtyLabel}
                          </button>
                          <button type="button" onClick={() => setAgingUnit("juta")}
                            className={`px-1.5 py-0.5 cursor-pointer font-medium ${agingUnit === "juta" ? "bg-brand-blue text-white font-semibold" : "bg-slate-50 dark:bg-[#1E293B] text-slate-600 dark:text-[#94A3B8]"}`}>
                            Juta
                          </button>
                        </div>
                      )
                    }
                  />
                </div>
                <div className="min-w-0 min-h-[240px] lg:min-h-[280px]">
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
              <div className="min-w-0 flex flex-col gap-1.5 self-start w-full">
                <div className="min-w-0 min-h-[280px] lg:min-h-[320px]">
                  <RankingChart
                    data={endStockByGroupValue}
                    title="End Stock by Inventory Value by Group"
                    subtitle={
                      drillGroup
                        ? `Filter: ${drillGroup} · klik lagi untuk reset`
                        : `Top group by nilai (${valLabel}) · klik bar untuk filter`
                    }
                    valueLabel={valLabel}
                    slotId="chart-movement"
                    height={220}
                    labelWidth={100}
                    labelMaxLen={18}
                    selectedLabel={drillGroup}
                    onBarClick={(label) => {
                      setDrillGroup((prev) => (prev === label ? null : label));
                      setDrillItem(null);
                    }}
                  />
                </div>
              </div>
            </div>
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
              <button type="button" onClick={() => setRmViewTab("charts")}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer font-semibold ${rmViewTab === "charts" ? "bg-white dark:bg-[#1E293B] text-brand-blue dark:text-brand-blue-dark shadow-xs" : "text-slate-600 dark:text-[#94A3B8]"}`}>
                <BarChart2 size={11} /><span>Grafik</span>
              </button>
              <button type="button" onClick={() => setRmViewTab("table")}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer font-semibold ${rmViewTab === "table" ? "bg-white dark:bg-[#1E293B] text-brand-blue dark:text-brand-blue-dark shadow-xs" : "text-slate-600 dark:text-[#94A3B8]"}`}>
                <Table2 size={11} /><span>Tabel</span>
              </button>
              <button type="button" onClick={() => setRmViewTab("all")}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md cursor-pointer font-semibold ${rmViewTab === "all" ? "bg-white dark:bg-[#1E293B] text-brand-blue dark:text-brand-blue-dark shadow-xs" : "text-slate-600 dark:text-[#94A3B8]"}`}>
                <Eye size={11} /><span>Semua</span>
              </button>
            </div>
          </div>

          {drillGroup && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <button type="button" onClick={() => setDrillGroup(null)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-brand-blue/40 bg-brand-blue/10 text-brand-blue dark:text-brand-blue-dark text-[10px] font-bold cursor-pointer">
                Grup: {drillGroup}<span className="text-[11px] leading-none">×</span>
              </button>
            </div>
          )}

          {(rmViewTab === "charts" || rmViewTab === "all") && (
            <div className={`grid grid-cols-1 lg:grid-cols-2 gap-1.5 w-full lg:items-start ${presentMode ? "lg:min-h-[calc(100vh-11rem)]" : ""}`}>
              {/* KIRI: End Stock by Inventory Value + Items Below Safety */}
              <div className="min-w-0 flex flex-col gap-1.5 self-start w-full">
                <div className="min-w-0 min-h-[220px] lg:min-h-[240px]">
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
                    height={170}
                  />
                </div>
                <div className="min-w-0 min-h-[220px] lg:min-h-[260px]">
                  <BelowSafetyPanel
                    rows={belowSafetyItems}
                    qtyLabel={qtyLabel}
                    title={`Items Below Safety · ${belowSafetyItems.length} item`}
                  />
                </div>
              </div>

              {/* KANAN: Aging Stock (seperti Raw Material) — by group dihapus */}
              <div className="min-w-0 flex flex-col gap-1.5 self-start w-full">
                <div className="min-w-0 min-h-[200px] lg:min-h-[210px]">
                  <DistributionChart
                    data={agingSummaryScoped
                      .filter((s) => s.value > 0)
                      .map((s) => ({ name: s.label, value: s.value, color: s.color }))}
                    title={drillItem ? `Komposisi Aging · ${drillItem}` : "Komposisi Aging Stock"}
                    subtitle={`Proporsi usia (${agingUnit === "juta" ? valLabel : qtyLabel})`}
                    unit={agingUnit === "juta" ? valLabel : qtyLabel}
                    slotId="chart-aging"
                    mergeOthers={false}
                    height={150}
                    actions={
                      <div className="flex rounded-md border border-slate-200 dark:border-[#334155] overflow-hidden text-[10px]">
                        <button type="button" onClick={() => setAgingUnit("ton")}
                          className={`px-1.5 py-0.5 cursor-pointer font-medium ${agingUnit === "ton" ? "bg-brand-blue text-white font-semibold" : "bg-slate-50 dark:bg-[#1E293B] text-slate-600 dark:text-[#94A3B8]"}`}>Ton</button>
                        <button type="button" onClick={() => setAgingUnit("juta")}
                          className={`px-1.5 py-0.5 cursor-pointer font-medium ${agingUnit === "juta" ? "bg-brand-blue text-white font-semibold" : "bg-slate-50 dark:bg-[#1E293B] text-slate-600 dark:text-[#94A3B8]"}`}>Juta</button>
                      </div>
                    }
                  />
                </div>
                <div className="min-w-0 min-h-[240px] lg:min-h-[280px]">
                  <AgingByGroupPanel
                    summary={agingSummaryScoped}
                    byGroup={agingByGroup}
                    config={agingCategoryConfig}
                    qtyLabel={agingUnit === "juta" ? valLabel : qtyLabel}
                    overAgedValue={0}
                    filterHint={null}
                    title="Aging Stock"
                  />
                </div>
              </div>
            </div>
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
      ) : (
      <ChartGrid
        stacked={
          /* CHART / TABEL atas-kiri */
          isRawMaterial || isChemical ? (
            /* Raw & Chemical: End vs Safety (Raw = tinggi penuh) */
            <EndVsSafetyTable
              rows={endVsSafetyByGroup}
              qtyLabel={qtyLabel}
              selectedGroup={drillGroup}
              onSelectGroup={(g) => setDrillGroup((prev) => (prev === g ? null : g))}
              filterUnsafe={filterUnsafeOnly}
              filterSafe={filterSafeOnly}
              onFilterChange={isRawMaterial ? (mode) => {
                if (mode === "unsafe") { setFilterUnsafeOnly(true); setFilterSafeOnly(false); }
                else if (mode === "safe") { setFilterUnsafeOnly(false); setFilterSafeOnly(true); }
                else { setFilterUnsafeOnly(false); setFilterSafeOnly(false); }
              } : null}
              unsafeCount={summary.unsafeCount || 0}
              tall={isRawMaterial}
            />
          ) : (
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
          )
        }
        pie={
          /* CHART atas-kanan: pie berwarna */
          isChemical ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 min-h-0 h-full">
              <DistributionChart
                data={chemicalExpiryPie}
                title="Expired Status"
                subtitle={compositionUnit === "juta" || compositionUnit === "rp" ? `Nilai (${valLabel})` : `Tonase (${qtyLabel})`}
                unit={compositionUnit === "juta" || compositionUnit === "rp" ? valLabel : qtyLabel}
                slotId="chart-pie"
                actions={compositionUnitToggle}
                mergeOthers={false}
                sortByValue={false}
                height={110}
              />
              <ChemicalExpiryPanel
                buckets={chemicalExpiryBuckets}
                qtyLabel={qtyLabel}
                valLabel={valLabel}
                overOneYearCount={overOneYearAlerts.length}
                totalBatch={scopedData.length}
                compact
              />
            </div>
          ) : (
            /* Raw Material / fallback: pie aging + filter Ton/Juta */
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
                    className={`px-1.5 py-0.5 cursor-pointer font-medium ${agingUnit === "ton"
                      ? "bg-brand-blue text-white font-semibold"
                      : "bg-slate-50 dark:bg-[#1E293B] text-slate-600 dark:text-[#94A3B8]"
                      }`}
                  >
                    Ton
                  </button>
                  <button
                    type="button"
                    onClick={() => setAgingUnit("juta")}
                    className={`px-1.5 py-0.5 cursor-pointer font-medium ${agingUnit === "juta"
                      ? "bg-brand-blue text-white font-semibold"
                      : "bg-slate-50 dark:bg-[#1E293B] text-slate-600 dark:text-[#94A3B8]"
                      }`}
                  >
                    Juta
                  </button>
                </div>
              }
            />
          )
        }
        lineCombo={
          /* CHART / HYBRID bawah-kiri */
          isChemical ? (
            <DistributionChart
              data={pieByGroupScoped}
              title={drillGroup ? `By Group · ${drillGroup}` : "End Stock by Groups"}
              subtitle={
                compositionUnit === "juta"
                  ? `Nilai (${valLabel})`
                  : `Qty (${qtyLabel})`
              }
              unit={compositionUnitLabel}
              slotId="chart-location"
              actions={compositionUnitToggle}
              mergeOthers={true}
            />
          ) : isRawMaterial ? (
            null
          ) : (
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
          )
        }
        bar={
          /* TABEL detail bawah-kanan */
          isChemical ? (
            <BelowSafetyPanel
              rows={belowSafetyItems}
              qtyLabel={qtyLabel}
              title={`Below Safety · ${belowSafetyItems.length} item`}
            />
          ) : isRawMaterial ? (
            <AgingByGroupPanel
              summary={agingSummaryScoped}
              byGroup={agingByGroup}
              config={agingCategoryConfig}
              qtyLabel={agingUnit === "juta" ? valLabel : qtyLabel}
              overAgedValue={
                agingSummaryScoped.find((s) => s.key === agingCategoryConfig?.overAgedKey)?.value || 0
              }
              filterHint={drillGroup}
              agingUnit={agingUnit}
              onAgingUnitChange={setAgingUnit}
            />
          ) : (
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
          )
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

// ── Summary Card Component ──────────────────────────────────
function SummaryCard({ title, qty, val, qtyLabel, valLabel, color, emptyIfZero, valueFirst = false, caption, status }) {
  const colorMap = {
    blue: "text-brand-blue dark:text-brand-blue-dark",
    green: "text-brand-green dark:text-brand-green-dark",
    sky: "text-sky-600 dark:text-sky-400",
    emerald: "text-emerald-600 dark:text-emerald-400",
    rose: "text-red-500 dark:text-red-400",
    amber: "text-amber-600 dark:text-amber-400",
    slate: "text-slate-400 dark:text-slate-500",
  };

  const primaryIsVal = valueFirst && val !== null && val !== undefined;
  const primary = primaryIsVal ? val : qty;
  // Label: nilai → "Juta" saja (Rp sudah di prefix); qty → unit
  const primaryLabel = primaryIsVal
    ? (valLabel === "Juta" ? "Juta" : "")
    : qtyLabel;
  const secondary = primaryIsVal
    ? qty
    : val !== null && val !== undefined
      ? val
      : null;
  const secondaryIsVal = !primaryIsVal && val !== null && val !== undefined;

  const isEmpty = emptyIfZero && (!primary || primary === 0);
  const absPrimary = Math.abs(Number(primary) || 0);
  const fmt = (n) => {
    return Number(n).toLocaleString("id-ID", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#1E293B] p-2.5 sm:p-3 shadow-xs overflow-hidden transition-all">
      <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8] leading-tight">
        {title}
      </div>
      <div
        className={`mt-1.5 font-extrabold tabular-nums ${colorMap[color] || colorMap.blue} leading-none ${
          absPrimary >= 1_000_000_000
            ? "text-[11px] sm:text-xs"
            : absPrimary >= 1_000_000
              ? "text-xs sm:text-sm"
              : "text-sm sm:text-base"
        }`}
      >
        {isEmpty ? (
          <span className="text-slate-400 dark:text-slate-500 font-semibold text-sm">–</span>
        ) : (
          <span className="inline-flex items-baseline gap-0.5 flex-wrap">
            {primaryIsVal && (
              <span className="text-[10px] font-bold text-slate-400 dark:text-[#64748B]">Rp</span>
            )}
            <span>{typeof primary === "number" ? fmt(primary) : primary}</span>
            {primaryLabel ? (
              <span className="text-[10px] font-semibold text-slate-400 dark:text-[#94A3B8] ml-0.5">
                {primaryLabel}
              </span>
            ) : null}
          </span>
        )}
      </div>

      {!isEmpty && secondary !== null && secondary !== undefined && (
        <div className="text-[10px] sm:text-[11px] text-slate-500 dark:text-[#94A3B8] mt-1 tabular-nums">
          {secondaryIsVal && (
            <span className="text-slate-400 mr-0.5">Rp</span>
          )}
          {typeof secondary === "number" ? fmt(secondary) : secondary}
          <span className="text-[9px] font-semibold ml-1">
            {secondaryIsVal ? (valLabel === "Juta" ? "Juta" : "") : qtyLabel}
          </span>
        </div>
      )}
      {caption && (
        <div className="mt-0.5 text-[9px] text-slate-500 dark:text-[#94A3B8] truncate" title={caption}>
          {caption}
        </div>
      )}
      {status != null && (
        <div
          className={`mt-1.5 inline-flex items-center justify-center px-2 sm:px-2.5 py-0.5 rounded-full border text-[9px] sm:text-[10px] font-bold uppercase tracking-wide shadow-xs ${
            status === "balance" || status === "Normal"
              ? "border-blue-400/70 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400"
              : status === "Warning"
                ? "border-amber-400/70 bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400"
                : "border-red-400/70 bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400"
          }`}
        >
          {status}
        </div>
      )}
    </div>
  );
}




// ── Aging — kiri tabel, kanan stacked bars ──
function AgingByGroupPanel({
  summary = [],
  byGroup = [],
  config,
  qtyLabel,
  overAgedValue = 0,
  filterHint,
  agingUnit,
  onAgingUnitChange,
  selectedGroup,
  onSelectGroup,
  title,
}) {
  const keys = config?.keys || [];
  const labels = config?.labels || {};
  const colors = config?.colors || {};

  const unitToggle =
    typeof onAgingUnitChange === "function" ? (
      <div className="flex rounded-md border border-slate-200 dark:border-[#334155] overflow-hidden text-[9px]">
        <button
          type="button"
          onClick={() => onAgingUnitChange("ton")}
          className={`px-1.5 py-0.5 cursor-pointer font-medium ${agingUnit === "ton"
            ? "bg-brand-blue text-white font-semibold"
            : "bg-slate-50 dark:bg-[#1E293B] text-slate-600 dark:text-[#94A3B8]"
            }`}
        >
          Ton
        </button>
        <button
          type="button"
          onClick={() => onAgingUnitChange("juta")}
          className={`px-1.5 py-0.5 cursor-pointer font-medium ${agingUnit === "juta"
            ? "bg-brand-blue text-white font-semibold"
            : "bg-slate-50 dark:bg-[#1E293B] text-slate-600 dark:text-[#94A3B8]"
            }`}
        >
          Juta
        </button>
      </div>
    ) : null;

  return (
    <ChartCard
      title={title ? (filterHint ? `${title} · ${filterHint}` : title) : (filterHint ? `Aging Stock · ${filterHint}` : "Aging Stock")}
      subtitle={`Per grup (${qtyLabel})`}
      actions={unitToggle}
    >
      {/* Hanya bar per grup — ringkasan sudah di Komposisi Aging */}
      <div className="flex flex-col min-h-0 h-full gap-1">
          <div className="flex flex-wrap gap-x-2 gap-y-0.5 flex-shrink-0">
            {keys.map((k) => (
              <span key={k} className="inline-flex items-center gap-0.5 text-[8px] text-slate-500 dark:text-[#94A3B8]">
                <span className="w-1.5 h-1.5 rounded-sm" style={{ background: colors[k] }} />
                {labels[k] || k}
              </span>
            ))}
          </div>
          <div className="flex-1 overflow-y-auto min-h-0 space-y-1 custom-scrollbar">
            {byGroup.length === 0 ? (
              <p className="text-[9px] text-slate-400 italic text-center py-3">Tidak ada data</p>
            ) : (
              byGroup.map((row) => {
                const total = row.total || 1;
                const active = selectedGroup && selectedGroup === row.group;
                return (
                  <div
                    key={row.group}
                    role="button"
                    tabIndex={0}
                    onClick={() => onSelectGroup?.(row.group)}
                    onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") onSelectGroup?.(row.group); }}
                    className={`flex items-center gap-1.5 min-w-0 rounded-md px-0.5 cursor-pointer transition ${
                      active
                        ? "bg-brand-blue/15 ring-1 ring-brand-blue/40"
                        : "hover:bg-slate-50 dark:hover:bg-slate-800/60"
                    }`}
                  >
                    <div
                      className={`w-[56px] sm:w-[72px] flex-shrink-0 text-[9px] sm:text-[10px] font-semibold truncate text-right ${
                        active ? "text-brand-blue dark:text-brand-blue-dark" : "text-slate-700 dark:text-[#E2E8F0]"
                      }`}
                      title={row.group}
                    >
                      {row.group}
                    </div>
                    <div className="flex-1 h-3 sm:h-3.5 rounded-sm overflow-hidden flex bg-slate-100 dark:bg-slate-800 min-w-0">
                      {keys.map((k) => {
                        const v = Number(row[k]) || 0;
                        if (v <= 0) return null;
                        const pct = (v / total) * 100;
                        return (
                          <div
                            key={k}
                            className="h-full"
                            style={{
                              width: `${pct}%`,
                              background: colors[k],
                              minWidth: pct > 0 && pct < 1.2 ? "2px" : undefined,
                            }}
                            title={`${labels[k]}: ${v.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${qtyLabel}`}
                          />
                        );
                      })}
                    </div>
                    <div className="w-[40px] sm:w-[48px] flex-shrink-0 text-[8px] sm:text-[9px] tabular-nums text-slate-500 dark:text-[#94A3B8] text-right">
                      {total.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                  </div>
                );
              })
            )}
          </div>
      </div>
    </ChartCard>
  );
}

// ── Raw Material: Items vs Safety (Detail) — tampilan bar warna pie chart per item ──
function ItemsVsSafetyDetailPanel({
  items = [],
  config,
  qtyLabel,
  filterHint,
  selectedItem,
  onSelectItem,
  title = "Items vs Safety (Detail)",
}) {
  const keys = config?.keys || [];
  const labels = config?.labels || {};
  const colors = config?.colors || {};

  return (
    <ChartCard
      title={filterHint ? `${title} · ${filterHint}` : title}
      subtitle={`${items.length} item (${qtyLabel}) · warna mengikuti pie chart`}
    >
      <div className="flex flex-col min-h-0 h-full gap-1">
        <div className="flex flex-wrap gap-x-2 gap-y-0.5 flex-shrink-0">
          {keys.map((k) => (
            <span key={k} className="inline-flex items-center gap-0.5 text-[8px] text-slate-500 dark:text-[#94A3B8]">
              <span className="w-1.5 h-1.5 rounded-sm" style={{ background: colors[k] }} />
              {labels[k] || k}
            </span>
          ))}
        </div>
        <div className="flex-1 overflow-y-auto min-h-0 space-y-1 custom-scrollbar">
          {items.length === 0 ? (
            <p className="text-[9px] text-slate-400 italic text-center py-3">Tidak ada data item</p>
          ) : (
            items.map((row, idx) => {
              const total = row.total || 1;
              const active = selectedItem && (selectedItem === row.nama || selectedItem === row.itemId);
              return (
                <div
                  key={`${row.itemId}-${row.nama}-${row.lokasi || ""}-${idx}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectItem?.(row.nama)}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") onSelectItem?.(row.nama); }}
                  className={`flex items-center gap-1.5 min-w-0 rounded-md px-1 py-0.5 cursor-pointer transition ${
                    active
                      ? "bg-brand-blue/15 ring-1 ring-brand-blue/40"
                      : "hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  }`}
                  title={`${row.itemId} · ${row.nama}${row.lokasi && row.lokasi !== "–" ? ` (${row.lokasi})` : ""} (Grup: ${row.group})`}
                >
                  <div
                    className={`w-[110px] sm:w-[140px] flex-shrink-0 text-[9px] sm:text-[10px] font-semibold truncate text-left ${
                      active ? "text-brand-blue dark:text-brand-blue-dark" : "text-slate-700 dark:text-[#E2E8F0]"
                    }`}
                  >
                    <span className="text-[8px] font-mono opacity-60 block leading-tight truncate">
                      {row.itemId}{row.lokasi && row.lokasi !== "–" ? ` · ${row.lokasi}` : ""}
                    </span>
                    <span className="truncate block leading-tight">{row.nama}</span>
                  </div>
                  <div className="flex-1 h-3 sm:h-3.5 rounded-sm overflow-hidden flex bg-slate-100 dark:bg-slate-800 min-w-0">
                    {keys.map((k) => {
                      const v = Number(row[k]) || 0;
                      if (v <= 0) return null;
                      const pct = (v / total) * 100;
                      return (
                        <div
                          key={k}
                          className="h-full"
                          style={{
                            width: `${pct}%`,
                            background: colors[k],
                            minWidth: pct > 0 && pct < 1.2 ? "2px" : undefined,
                          }}
                          title={`${labels[k] || k}: ${v.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (${pct.toFixed(1)}%)`}
                        />
                      );
                    })}
                  </div>
                  <div className="w-[52px] sm:w-[68px] text-right font-mono font-medium text-[9px] sm:text-[10px] tabular-nums text-slate-700 dark:text-[#E2E8F0] flex-shrink-0">
                    {Number(row.total || 0).toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </ChartCard>
  );
}

// ── Raw Material: End Stock vs Safety Stock (+ Gap, klik → drill) ──
function EndVsSafetyTable({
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
                    className={`border-t border-slate-100 dark:border-[#334155] cursor-pointer transition-colors ${isSelected
                      ? "bg-brand-blue/10 dark:bg-brand-blue-dark/20"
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
                      className={`px-1.5 py-1 text-right tabular-nums font-bold ${isUnsafe
                        ? "bg-red-100 dark:bg-red-950/50 text-red-600 dark:text-red-400"
                        : "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400"
                        }`}
                    >
                      {Number(row.gap).toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-1.5 py-1 text-center">
                      <span
                        className={`inline-flex px-1.5 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-wide border ${isUnsafe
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
                    className={`px-1.5 py-1 text-right tabular-nums ${totals.gap < -0.01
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

function DrillItemPanel({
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
        acc.endVal += Number(r.endVal) || 0;
        acc.gap += Number(r.gap) || 0;
        return acc;
      },
      { endQty: 0, endVal: 0, gap: 0 }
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
                    className={`border-t border-slate-100 dark:border-[#334155] hover:bg-slate-50 dark:hover:bg-slate-800/40 ${isExp ? "bg-rose-50/60 dark:bg-rose-950/20" : ""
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
                    <td className="px-1.5 py-1 text-right tabular-nums font-semibold">
                      {Number(row.endVal || 0).toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    {!hideGapStatus && (
                      <td
                        className={`px-1.5 py-1 text-right tabular-nums font-bold ${isUnsafe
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
                  {totals.endVal.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                {!hideGapStatus && (
                  <td
                    className={`px-1.5 py-1 text-right tabular-nums ${totals.gap < -0.01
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

// ── Chemical: Expired status table ──
function ChemicalExpiryPanel({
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



// ── Items below safety stock ──
function BelowSafetyPanel({ rows = [], qtyLabel, title }) {
  return (
    <ChartCard title={title} subtitle={`${rows.length} item · Gap negatif · ${qtyLabel}`}>
      <div className="overflow-auto max-h-full min-h-0">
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
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-2 py-4 text-center text-slate-400 italic">Semua item Safe (≥ safety)</td>
              </tr>
            ) : (
              rows.slice(0, 30).map((r, i) => (
                <tr key={i} className="border-t border-slate-100 dark:border-[#334155]">
                  <td className="px-1.5 py-1 font-medium text-slate-800 dark:text-[#F8FAFC] max-w-[100px] truncate" title={r.nama}>
                    {r.nama}
                  </td>
                  <td className="px-1.5 py-1 text-right tabular-nums">{r.endQty.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  <td className="px-1.5 py-1 text-right tabular-nums">{r.safetyQty.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  <td className="px-1.5 py-1 text-right tabular-nums font-bold bg-red-100 dark:bg-red-950/50 text-red-600 dark:text-red-400">
                    {r.gap.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="px-1.5 py-1 text-center">
                    <span className="inline-flex px-1.5 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-wide border bg-red-100 dark:bg-red-950/50 text-red-600 dark:text-red-400 border-red-300 dark:border-red-800">
                      Unsafe
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </ChartCard>
  );
}

// ── Safety stock detail: Nama · UOM · Unit · Safety · Gap ──
function SafetyStockDetailTable({ rows = [], qtyLabel, title, groupName }) {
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
                      className={`px-1.5 py-1 text-right tabular-nums font-bold ${isUnsafe
                        ? "bg-red-100 dark:bg-red-950/50 text-red-600 dark:text-red-400"
                        : "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400"
                        }`}
                    >
                      {r.gap.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-1.5 py-1 text-center">
                      <span
                        className={`inline-flex px-1.5 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-wide border ${isUnsafe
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
