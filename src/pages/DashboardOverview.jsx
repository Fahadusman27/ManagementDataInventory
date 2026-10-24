import React, { useState, useEffect, useCallback, useMemo } from "react";
import { PageWrapper, ChartGrid } from "../components/PageLayout";
import { useDateRange } from "../context/DateRangeContext";
import { useChartType } from "../context/ChartTypeContext";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import { MovementChart, DistributionChart } from "../components/SwitchableChart";
import DataTable from "../components/charts/DataTable";
import { getGroupingSubtitle } from "../components/charts/chartUtils";

import {
  Package,
  Layers,
  FileStack,
  FlaskConical,
  ArrowDownRight,
  ArrowUpRight,
  RefreshCw,
  Search,
  AlertTriangle,
} from "lucide-react";

const MONTHS_ID = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

function fmtLongDate(iso) {
  if (!iso) return "–";
  const [y, m, d] = iso.split("-");
  return `${parseInt(d, 10)} ${MONTHS_ID[parseInt(m, 10) - 1]} ${y}`;
}

async function fetchDashboardSummary({ startDate, endDate, signal }) {
  const params = new URLSearchParams({
    dari_tanggal: startDate,
    sampai_tanggal: endDate,
  });

  const res = await fetch(`/api/v1/dashboard-summary?${params}`, { signal });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || err.error || `HTTP ${res.status}`);
  }
  const json = await res.json();
  return json.data || {};
}

export default function DashboardOverview() {
  const { theme } = useTheme();
  const { registerChartSlots } = useChartType();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [data, setData] = useState({
    totalFgKg: 0,
    stockRollKg: 0,
    stockSheeterKg: 0,
    stockRawMaterial: 0,
    totalInKg: 0,
    totalOutKg: 0,
    rollInKg: 0,
    rollOutKg: 0,
    sheeterInKg: 0,
    sheeterOutKg: 0,
    rollRowTotal: 0,
    sheeterRowTotal: 0,
    rawMaterialRowTotal: 0,
    recentActivities: [],
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [qtyUnit, setQtyUnit] = useState("ton"); // "kg" | "ton"
  const { startDate, endDate, registerPageFilters, chartGroupBy } = useDateRange();

  // Register filter targets for TargetFilterDropdown
  useEffect(() => {
    registerPageFilters?.([
      { id: "cards-summary", label: "Kartu Ringkasan", type: "chart" },
      { id: "chart-fg-dist", label: "Komposisi Stok FG", type: "chart" },
      { id: "chart-in-out", label: "Mutasi In vs Out", type: "chart" },
      { id: "table-activity", label: "Aktivitas Terkini", type: "table" },
    ]);
  }, [registerPageFilters]);

    // Register chart slots untuk Topbar Chart Type Switcher
  useEffect(() => {
    registerChartSlots?.([
      { id: "chart-fg-dist", label: "Komposisi Stok FG", category: "pie",      defaultType: "pie" },
      { id: "chart-in-out",  label: "Mutasi In vs Out",  category: "movement", defaultType: "bar" },
    ]);
  }, [registerChartSlots]);

  const loadData = useCallback(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetchDashboardSummary({ startDate, endDate, signal: controller.signal })
      .then((resData) => {
        setData(resData);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          setError(err.message ?? "Gagal memuat ringkasan dashboard");
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [startDate, endDate]);

  useEffect(() => {
    const cleanup = loadData();
    return cleanup;
  }, [loadData]);


  // ── Unit Converter Helpers ──
  const qty = useCallback(
    (kg) => (qtyUnit === "ton" ? kg / 1000 : kg),
    [qtyUnit]
  );
  const qtyLabel = qtyUnit === "ton" ? "Ton" : "kg";

  const fmtQty = (kg) =>
    qty(kg).toLocaleString("id-ID", {
      maximumFractionDigits: qtyUnit === "ton" ? 2 : 0,
    });

  // ── Chart Data Preparations ──
  const pieDistribution = useMemo(() => {
    const roll = qty(data.stockRollKg || 0);
    const sheeter = qty(data.stockSheeterKg || 0);
    if (roll === 0 && sheeter === 0) return [];
    return [
      { name: "FG Roll", value: roll },
      { name: "FG Sheeter", value: sheeter },
    ];
  }, [data.stockRollKg, data.stockSheeterKg, qty]);

  const barInOut = useMemo(() => {
    return [
      {
        label: "FG Roll",
        inQty: qty(data.rollInKg || 0),
        outQty: qty(data.rollOutKg || 0),
      },
      {
        label: "FG Sheeter",
        inQty: qty(data.sheeterInKg || 0),
        outQty: qty(data.sheeterOutKg || 0),
      },
    ];
  }, [data.rollInKg, data.rollOutKg, data.sheeterInKg, data.sheeterOutKg, qty]);

  const activities = useMemo(() => {
    return (data.recentActivities || []).map((a, idx) => ({
      id: idx,
      tanggal: a.tanggal || "–",
      kode: a.kode || "–",
      nama: a.nama || "–",
      kategori: a.kategori || "–",
      qty: a.qty || 0,
      satuan: a.satuan || "kg",
      tipe: a.tipe || "Mutasi",
    }));
  }, [data.recentActivities]);

  const dateRangeSubtitle = `${fmtLongDate(startDate)} – ${fmtLongDate(endDate)}`;
    const groupSubtitle = getGroupingSubtitle(chartGroupBy || "day", startDate, endDate);

  const chartInColor = theme === "dark" ? "#4ADE80" : "#11984B";
  const chartOutColor = theme === "dark" ? "#F87171" : "#EF4444";
  const pieColors = theme === "dark" ? ["#38BDF8", "#4ADE80"] : ["#119BDE", "#11984B"];

  // ── Konten dashboard (dipakai di normal & present mode) ──
  const dashboardContent = (
    <>
      {/* ── Summary KPI Cards ── */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-1.5 sm:gap-2">
        <KPICard
          title="Total Stock FG"
          value={fmtQty(data.totalFgKg || 0)}
          unit={qtyLabel}
          icon={<Package size={15} />}
          color="green"
          caption="Roll + Sheeter"
        />
        <KPICard
          title="Stock Roll"
          value={fmtQty(data.stockRollKg || 0)}
          unit={qtyLabel}
          icon={<Layers size={15} />}
          color="blue"
          caption={`${data.rollRowTotal || 0} baris mutasi`}
        />
        <KPICard
          title="Stock Sheeter"
          value={fmtQty(data.stockSheeterKg || 0)}
          unit={qtyLabel}
          icon={<FileStack size={15} />}
          color="emerald"
          caption={`${data.sheeterRowTotal || 0} baris mutasi`}
        />
        <div className="relative">
          <KPICard
            title="Raw Material"
            value={Number(data.stockRawMaterial || 0).toLocaleString("id-ID", {
              maximumFractionDigits: 1,
            })}
            unit="Unit"
            icon={<FlaskConical size={15} />}
            color="amber"
            caption={`${data.rawMaterialRowTotal || 0} jenis item`}
          />
          {/* ── Maintenance Ribbon — disembunyikan untuk admin ── */}
          {!isAdmin && (
            <div className="absolute inset-0 rounded-xl overflow-hidden pointer-events-none">
              {/* Dim overlay */}
              <div className="absolute inset-0 bg-white/60 dark:bg-slate-900/60 backdrop-blur-[1px]" />
              {/* Badge strip */}
              <div className="absolute top-2 right-2 flex items-center gap-1 bg-amber-400 dark:bg-amber-500 text-white rounded-md px-1.5 py-0.5 shadow-md">
                <svg xmlns="http://www.w3.org/2000/svg" width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                <span className="text-[9px] font-bold tracking-wide uppercase leading-none">Maintenance</span>
              </div>
            </div>
          )}
        </div>
        <KPICard
          title="Total In (Masuk)"
          value={fmtQty(data.totalInKg || 0)}
          unit={qtyLabel}
          icon={<ArrowDownRight size={15} />}
          color="blue"
          caption="Produksi & Retur"
        />
        <KPICard
          title="Total Out (Keluar)"
          value={fmtQty(data.totalOutKg || 0)}
          unit={qtyLabel}
          icon={<ArrowUpRight size={15} />}
          color="rose"
          caption="Penjualan & Gudang"
        />
      </div>

      {/* ── Charts Grid ── */}
      <ChartGrid
        stacked={
          <MovementChart
            data={barInOut}
            dataKeys={["inQty", "outQty"]}
            colors={[chartInColor, chartOutColor]}
            title={`Pergerakan FG Masuk vs Keluar (${qtyLabel})`}
            subtitle={`In vs Out · ${groupSubtitle}`}
            slotId="chart-in-out"
            groupBy={chartGroupBy}
            startDate={startDate}
            series={{
              in: [
                { key: "inQty", name: "Stock In", color: chartInColor },
              ],
              out: [
                { key: "outQty", name: "Stock Out", color: chartOutColor },
              ],
            }}
          />
        }
        pie={
          <DistributionChart
            data={pieDistribution}
            colors={pieColors}
            title="Komposisi Stok Finished Goods"
            subtitle={`Proporsi FG Roll vs FG Sheeter (${qtyLabel})`}
            unit={qtyLabel}
            slotId="chart-fg-dist"
          />
        }
        dataTable={
          <DataTable
            data={activities}
            title="Aktivitas Mutasi Terkini"
            subtitle={
              loading
                ? "Memuat..."
                : `${activities.length} transaksi terbaru dari Database MySQL`
            }
            searchKeys={["tanggal", "kode", "nama", "kategori", "tipe", "satuan"]}
            columns={[
              { key: "tanggal", label: "Tanggal", type: "text" },
              { key: "kode", label: "Kode Item", type: "code" },
              { key: "nama", label: "Nama Barang", type: "text" },
              { key: "kategori", label: "Kategori", type: "badge" },
              {
                key: "tipe",
                label: "Jenis",
                type: "badge",
                colorMap: {
                  "FG-Roll": "blue",
                  "FG-Sheeter": "emerald",
                  "Raw-Material": "amber",
                },
              },
              { key: "inQty", label: `Masuk (${qtyLabel})`, type: "number" },
              { key: "outQty", label: `Keluar (${qtyLabel})`, type: "number" },
            ]}
          />
        }
      />
    </>
  );

  return (
    <>
      <PageWrapper>
        {/* ── Header Filter & Control Toolbar ── */}
        <div className="flex items-center justify-between gap-1.5 flex-wrap p-1.5 sm:p-2 rounded-xl border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#1E293B] shadow-xs">
          <div className="flex items-center gap-1.5">
            <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-[#94A3B8] uppercase tracking-wider">
              <Search size={13} className="text-brand-blue dark:text-brand-blue-dark" />
              Dashboard
            </div>
            <span className="text-[10px] text-slate-400">·</span>
            <span className="text-[10px] text-slate-500 dark:text-[#94A3B8] font-medium hidden sm:inline">
              Periode: {dateRangeSubtitle}
            </span>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-1.5 ml-auto flex-wrap">
            <button
              onClick={loadData}
              disabled={loading}
              title="Segarkan data dari database"
              aria-label="Refresh Data"
              className="flex items-center justify-center w-7 h-7 rounded-lg border border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-[#94A3B8] hover:text-brand-blue dark:hover:text-brand-blue-dark hover:bg-slate-100 dark:hover:bg-slate-800 transition-all shadow-xs disabled:opacity-50 cursor-pointer flex-shrink-0"
            >
              <RefreshCw
                size={13}
                className={
                  loading ? "animate-spin text-brand-blue dark:text-brand-blue-dark" : ""
                }
              />
            </button>


            {/* Unit Toggle kg / ton */}
            <div className="flex rounded-lg border border-slate-200 dark:border-[#334155] overflow-hidden text-xs">
              <button
                onClick={() => setQtyUnit("kg")}
                className={`px-2 py-1 cursor-pointer font-medium transition ${
                  qtyUnit === "kg"
                    ? "bg-brand-blue dark:bg-brand-blue-dark text-white font-semibold"
                    : "bg-slate-50 dark:bg-[#1E293B] text-slate-600 dark:text-[#94A3B8] hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                kg
              </button>
              <button
                onClick={() => setQtyUnit("ton")}
                className={`px-2 py-1 cursor-pointer font-medium transition ${
                  qtyUnit === "ton"
                    ? "bg-brand-blue dark:bg-brand-blue-dark text-white font-semibold"
                    : "bg-slate-50 dark:bg-[#1E293B] text-slate-600 dark:text-[#94A3B8] hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                Ton
              </button>
            </div>
          </div>
        </div>

        {/* ── Error Banner ── */}
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 dark:bg-red-950/40 dark:border-red-900 px-3 py-1.5 text-[11px] text-red-700 dark:text-red-300 flex items-center gap-1.5">
            <AlertTriangle size={14} className="flex-shrink-0" />
            <span>⚠ {error}</span>
          </div>
        )}

        {/* Konten yang sama (KPI Cards + Charts) */}
        {dashboardContent}
      </PageWrapper>

      {/* Animasi masuk */}
      <style>{`
        @keyframes fadeInPresent {
          from { opacity: 0; transform: scale(0.99); }
          to   { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </>
  );
}

// ── Komponen Card Ringkasan KPI Mini ──
function KPICard({ title, value, unit, icon, color = "blue", caption }) {
  const colorMap = {
    blue: {
      bg: "from-blue-500/10 to-blue-500/5 border-blue-500/20 dark:from-blue-400/10 dark:to-blue-400/5 dark:border-blue-400/20",
      text: "text-blue-600 dark:text-blue-400",
      badge: "bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300",
    },
    green: {
      bg: "from-emerald-500/10 to-emerald-500/5 border-emerald-500/20 dark:from-emerald-400/10 dark:to-emerald-400/5 dark:border-emerald-400/20",
      text: "text-emerald-600 dark:text-emerald-400",
      badge: "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-300",
    },
    sky: {
      bg: "from-sky-500/10 to-sky-500/5 border-sky-500/20 dark:from-sky-400/10 dark:to-sky-400/5 dark:border-sky-400/20",
      text: "text-sky-600 dark:text-sky-400",
      badge: "bg-sky-100 dark:bg-sky-950/60 text-sky-600 dark:text-sky-300",
    },
    emerald: {
      bg: "from-emerald-500/10 to-emerald-500/5 border-emerald-500/20 dark:from-emerald-400/10 dark:to-emerald-400/5 dark:border-emerald-400/20",
      text: "text-emerald-600 dark:text-emerald-400",
      badge: "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-300",
    },
    amber: {
      bg: "from-amber-500/10 to-amber-500/5 border-amber-500/20 dark:from-amber-400/10 dark:to-amber-400/5 dark:border-amber-400/20",
      text: "text-amber-600 dark:text-amber-400",
      badge: "bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300",
    },
    teal: {
      bg: "from-teal-500/10 to-teal-500/5 border-teal-500/20 dark:from-teal-400/10 dark:to-teal-400/5 dark:border-teal-400/20",
      text: "text-teal-600 dark:text-teal-400",
      badge: "bg-teal-100 dark:bg-teal-950/60 text-teal-600 dark:text-teal-300",
    },
    rose: {
      bg: "from-red-500/10 to-red-500/5 border-red-500/20 dark:from-red-400/10 dark:to-red-400/5 dark:border-red-400/20",
      text: "text-red-500 dark:text-red-400",
      badge: "bg-red-100 dark:bg-red-950/60 text-red-500 dark:text-red-400",
    },
  };

  const scheme = colorMap[color] || colorMap.blue;

  return (
    <div
      className={`relative rounded-xl border bg-gradient-to-br ${scheme.bg} p-2 sm:p-2.5 shadow-xs overflow-hidden transition-all hover:shadow-sm`}
    >
      <div className="flex items-center justify-between gap-1.5">
        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8] truncate">
          {title}
        </div>
        <div className={`p-1.5 rounded-lg flex-shrink-0 ${scheme.badge}`}>
          {icon}
        </div>
      </div>
      <div className="mt-1 flex items-baseline gap-1 flex-wrap">
        <span className={`text-base sm:text-lg font-bold tabular-nums ${scheme.text}`}>
          {value}
        </span>
        <span className="text-[10px] font-semibold text-slate-500 dark:text-[#94A3B8]">{unit}</span>
      </div>
      {caption && (
        <div className="mt-0.5 text-[10px] text-slate-500 dark:text-[#94A3B8] truncate">
          {caption}
        </div>
      )}
    </div>
  );
}