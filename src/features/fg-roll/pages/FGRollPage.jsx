import React, { useState, useEffect, useCallback, useMemo } from "react";
import { PageWrapper, ChartGrid } from "../../../shared/components/PageLayout";
import { MovementChart, TrendChart, DistributionChart, RankingChart } from "../../../shared/components/SwitchableChart";
import DataTable from "../../../shared/components/charts/DataTable";
import { fmtChartDate, getDatesInRange, getGroupingSubtitle } from "../../../shared/components/charts/chartUtils";
import { useDateRange } from "../../../shared/context/DateRangeContext";
import { useTheme } from "../../../shared/context/ThemeContext";
import { RefreshCw, Filter, ChevronDown, RotateCcw } from "lucide-react";
import { apiUrl, authFetch } from "../../../config/api";

// ── Helpers ────────────────────────────────────────────────
const MONTHS_ID = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Ags", "Sep", "Okt", "Nov", "Des"];

function fmtDisplay(iso) {
  if (!iso) return "–";
  const [y, m, d] = iso.split("-");
  return `${parseInt(d, 10)} ${MONTHS_ID[parseInt(m, 10) - 1]} ${y}`;
}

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
    return v.Valid ? (v.String ?? v.Float64 ?? v.Int64 ?? (v.Time ? toIsoDate(v.Time) : null) ?? null) : null;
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

/** Group lokasi: "A1-01", "A1-02" → "A1" */
function groupLokasi(raw) {
  if (raw == null || raw === "" || raw === "–") return "Lainnya";
  const s = String(raw).trim();
  const dash = s.indexOf("-");
  if (dash > 0) return s.slice(0, dash).trim() || s;
  return s;
}

/**
 * Normalisasi quality stock FG Roll → 2 kategori saja:
 * Case when Kategori in ('A', 'B', 'Cw', 'Cs') then 'Prime Grade' else 'Reject'
 */
function qualityCategory(raw) {
  const k = raw == null ? "" : String(raw).trim().toLowerCase();
  if (k === "a" || k === "b" || k === "cw" || k === "cs") {
    return "Prime Grade";
  }
  return "Reject";
}

/** 2 kategori fixed untuk tabel End Stock by Quality (FG Roll) */
const QUALITY_CATEGORIES = ["Prime Grade", "Reject"];

const QUALITY_ROW_STYLE = {
  "Prime Grade": {
    bar: "bg-emerald-500",
    badge: "border-emerald-400/70 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300",
  },
  Reject: {
    bar: "bg-red-500",
    badge: "border-red-400/70 bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400",
  },
};

/** Format angka ringkas dengan 2 desimal */
function fmtCompact(n) {
  const v = Number(n) || 0;
  return v.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** Tabel ringkas End Stock by Quality — siap screenshot, tanpa scroll */
function QualityEndStockTable({ rows, unitLabel, total }) {
  const huge = Math.abs(Number(total) || 0) >= 10_000;
  const hasData = rows && rows.length > 0 && Math.abs(Number(total) || 0) > 0 && rows.some((r) => Number(r.value) > 0);
  return (
    <div className="flex flex-col h-full rounded-xl border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#1E293B] shadow-xs overflow-hidden">
      <div className="px-2.5 sm:px-3 py-1.5 border-b border-slate-200 dark:border-[#334155] flex-shrink-0">
        <div className="font-bold text-[9px] sm:text-[10px] text-slate-800 dark:text-[#F8FAFC] leading-tight">
          End Stock by Quality
        </div>
        <div className="text-[9px] sm:text-[10px] text-slate-500 dark:text-[#94A3B8] mt-0.5 leading-snug">
          2 kategori · {hasData ? `Total ${fmtCompact(total)} ${unitLabel}` : "Tidak ada data"}
        </div>
      </div>
      <div className="flex-1 p-1.5 sm:p-2 flex flex-col justify-center min-h-0">
        {!hasData ? (
          <div className="flex-1 p-4 flex flex-col items-center justify-center text-center min-h-[110px] my-auto">
            <p className="text-[10px] text-slate-400 dark:text-[#64748B] italic leading-relaxed">
              Tidak ada data quality stock untuk periode ini
            </p>
          </div>
        ) : (
          <table className={`w-full ${huge ? "text-[9px] sm:text-[10px]" : "text-[10px] sm:text-[11px]"}`}>
            <thead>
              <tr className="text-left text-slate-500 dark:text-[#94A3B8]">
                <th className="px-1.5 py-1 font-semibold uppercase tracking-wider">Quality</th>
                <th className="px-1.5 py-1 font-semibold uppercase tracking-wider text-right whitespace-nowrap">
                  {unitLabel}
                </th>
                <th className="px-1.5 py-1 font-semibold uppercase tracking-wider text-right w-12">%</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const style = QUALITY_ROW_STYLE[row.category] || QUALITY_ROW_STYLE.Reject;
                const pct =
                  total > 0
                    ? ((row.value / total) * 100).toLocaleString("id-ID", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })
                    : "0,00";
                return (
                  <tr key={row.category} className="border-t border-slate-100 dark:border-[#334155]/60">
                    <td className="px-1.5 py-1.5">
                      <span
                        className={`inline-flex items-center px-1.5 py-0.5 rounded-full border text-[9px] sm:text-[10px] font-bold uppercase tracking-wide ${style.badge}`}
                      >
                        {row.category}
                      </span>
                    </td>
                    <td className="px-1.5 py-1.5 text-right font-bold tabular-nums text-slate-800 dark:text-[#F8FAFC]">
                      {fmtCompact(row.value)}
                    </td>
                    <td className="px-1.5 py-1.5">
                      <div className="flex items-center gap-1 justify-end">
                        <div className="hidden sm:block w-10 h-1 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${style.bar}`}
                            style={{ width: `${Math.min(100, Number(pct.replace(",", ".")))}%` }}
                          />
                        </div>
                        <span className="tabular-nums text-slate-500 dark:text-[#94A3B8] w-12 text-right">
                          {pct}%
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-200 dark:border-[#334155]">
                <td className="px-1.5 py-1.5 font-bold uppercase tracking-wide text-slate-500 dark:text-[#94A3B8] text-[9px]">
                  Total
                </td>
                <td className="px-1.5 py-1.5 text-right font-bold tabular-nums text-slate-800 dark:text-[#F8FAFC]">
                  {fmtCompact(total)}
                </td>
                <td className="px-1.5 py-1.5 text-right text-slate-500 dark:text-[#94A3B8] font-semibold">
                  100%
                </td>
              </tr>
            </tfoot>
          </table>
        )}
      </div>
    </div>
  );
}

/** Interval aging stock (bulan) untuk pie Komposisi Stock Aging */
const AGING_BUCKETS = ["3–6 bln", "6–9 bln", "9–12 bln", "> 1 Thn"];

const AGING_BUCKET_COLORS = {
  "3–6 bln": "#3B82F6",
  "6–9 bln": "#F59E0B",
  "9–12 bln": "#F97316",
  "> 1 Thn": "#EF4444",
};

function parseAgingMonths(row, refIso) {
  const usia = String(row?.usiaStock ?? row?.UsiaStock ?? row?.usia_stock ?? "").trim();
  if (usia) {
    const s = usia.toLowerCase();
    const th = s.match(/(\d+(?:[.,]\d+)?)\s*(th|tahun|year)/);
    if (th) return parseFloat(th[1].replace(",", ".")) * 12;
    const bl = s.match(/(\d+(?:[.,]\d+)?)\s*(bln|bulan|month|m\b)/);
    if (bl) return parseFloat(bl[1].replace(",", "."));
    const hr = s.match(/(\d+(?:[.,]\d+)?)\s*(hr|hari|day)/);
    if (hr) return parseFloat(hr[1].replace(",", ".")) / 30.44;
    const numAge = parseFloat(s.replace(",", "."));
    if (!Number.isNaN(numAge) && numAge > 0) {
      return numAge > 36 ? numAge / 30.44 : numAge;
    }
  }
  const tgl = toIsoDate(row?.tglLHP ?? row?.TglLHP ?? row?.tgl_lhp ?? row?.tanggal ?? null);
  if (tgl && refIso) {
    const a = new Date(tgl);
    const b = new Date(refIso);
    if (!isNaN(a.getTime()) && !isNaN(b.getTime())) {
      const days = Math.max(0, (b - a) / 86400000);
      return days / 30.44;
    }
  }
  return null;
}

// Cek apakah item berumur > 1 tahun (365 hari / 12 bulan)
function isOverOneYear(item, refDateStr) {
  if (item?.tglLHP && refDateStr) {
    const dLHP = new Date(item.tglLHP);
    const dRef = new Date(refDateStr);
    if (!isNaN(dLHP.getTime()) && !isNaN(dRef.getTime())) {
      const diffDays = (dRef.getTime() - dLHP.getTime()) / (1000 * 60 * 60 * 24);
      if (diffDays >= 365) return true;
    }
  }
  const uStock = item?.usiaStock ?? item?.UsiaStock ?? item?.usia_stock;
  if (uStock && uStock !== "–") {
    const s = String(uStock).toLowerCase();
    if (
      s.includes("> 1 th") ||
      s.includes("> 1 tahun") ||
      s.includes("> 12 bln") ||
      s.includes("> 12 bulan") ||
      s.includes("> 365")
    ) {
      return true;
    }
    const numAge = parseFloat(String(uStock).replace(/[^0-9.]/g, ""));
    if (!isNaN(numAge) && numAge >= 365) return true;
  }
  const months = parseAgingMonths(item, refDateStr);
  if (months != null && !Number.isNaN(months) && months >= 12) return true;
  return false;
}

function agingBucketLabel(row, refIso) {
  if (isOverOneYear(row, refIso)) return "> 1 Thn";
  const months = parseAgingMonths(row, refIso);
  if (months == null || Number.isNaN(months) || months < 3) return null;
  if (months < 6) return "3–6 bln";
  if (months < 9) return "6–9 bln";
  if (months < 12) return "9–12 bln";
  return "> 1 Thn";
}

// ── Client-side In-Memory Cache ─────────────────────────────
const clientCache = new Map();

// ── Fetch ──────────────────────────────────────────────────
async function fetchFGRoll({ startDate, endDate, signal, force = false }) {
  const cacheKey = `${startDate}_${endDate}`;
  if (!force && clientCache.has(cacheKey)) {
    return clientCache.get(cacheKey);
  }

  if (force) {
    // Jika user klik tombol refresh manual, bersihkan cache backend juga
    await authFetch("/api/v1/cache/clear", { method: "POST" }).catch(() => {});
  }

  const params = new URLSearchParams({
    dari_tanggal: startDate,
    sampai_tanggal: endDate,
  });

  try {
    const res = await authFetch(`/api/v1/fg-roll?${params}`, { signal });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      let errMsg = `HTTP ${res.status}`;
      try {
        const errJson = JSON.parse(errText);
        errMsg = errJson.message || errJson.error || errMsg;
      } catch {}
      throw new Error(errMsg);
    }
    const json = await res.json();
    const data = Array.isArray(json.data) ? json.data : [];
    const warehouseUtil = json.warehouseUtil || null;
    const result = { data, warehouseUtil };
    clientCache.set(cacheKey, result);
    return result;
  } catch (err) {
    if (signal?.aborted || err.name === "AbortError") {
      const abortErr = new Error("Aborted");
      abortErr.name = "AbortError";
      throw abortErr;
    }
    throw err;
  }
}

// ── Multi Select Dropdown ──────────────────────────────────
function MultiSelect({ label, options, selected, onChange }) {
  const [open, setOpen] = useState(false);

  const toggle = (optVal) => {
    if (selected.includes(optVal)) {
      onChange(selected.filter((v) => v !== optVal));
    } else {
      onChange([...selected, optVal]);
    }
  };

  const allSelected = selected.length === 0 || selected.length === options.length;

  return (
    <div className="relative w-full md:w-auto">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full md:w-auto inline-flex items-center justify-between md:justify-start gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#1E293B] text-xs sm:text-sm text-slate-700 dark:text-[#94A3B8] hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer select-none"
      >
        <span className="truncate max-w-[160px] font-medium">
          {allSelected ? `Semua ${label}` : `${selected.length} ${label} dipilih`}
        </span>
        <ChevronDown
          size={14}
          className={`transition-transform duration-200 text-slate-400 ${open ? "rotate-180 text-brand-blue dark:text-brand-blue-dark" : ""}`}
        />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute left-0 z-50 mt-1 w-full md:w-64 max-h-64 overflow-y-auto rounded-2xl border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#1E293B] shadow-2xl p-2 animate-fade-in custom-scrollbar">
            <label className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-[#F8FAFC] cursor-pointer text-xs sm:text-sm font-semibold">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={() => onChange([])}
                className="rounded border-slate-300 dark:border-slate-600 accent-brand-blue dark:accent-brand-blue-dark"
              />
              Semua {label}
            </label>
            <div className="h-px bg-slate-200 dark:bg-[#334155] my-1" />
            {options.map((opt) => (
              <label
                key={opt}
                className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-[#94A3B8] cursor-pointer text-xs sm:text-sm"
              >
                <input
                  type="checkbox"
                  checked={selected.includes(opt)}
                  onChange={() => toggle(opt)}
                  className="rounded border-slate-300 dark:border-slate-600 accent-brand-blue dark:accent-brand-blue-dark"
                />
                <span className="truncate">{opt}</span>
              </label>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ── Page ───────────────────────────────────────────────────
export default function FGRollPage() {
  const { theme } = useTheme();
  const { startDate, endDate, filterTarget, registerPageFilters, chartGroupBy } = useDateRange();

  const [rawData, setRawData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Filters
  const [filterProduk, setFilterProduk] = useState([]);
  const [filterPM, setFilterPM] = useState([]);
  const [filterGrammature, setFilterGrammature] = useState([]);

  // Unit toggle: "kg" | "ton"
  const [qtyUnit, setQtyUnit] = useState("ton");
  // Unit nilai: "rp" | "juta"
  const [valUnit, setValUnit] = useState("juta");
  // Satuan chart Komposisi (End Stock, Stock Aging, Location): Ton | kg | Juta | Rp (tersambung dengan filter atas)
  const [compositionUnit, setCompositionUnit] = useState("ton");

  // Warehouse capacity dari tabel t_WRHCapacity (where Tipe = 'FG Roll')
  const [wrhCapacity, setWrhCapacity] = useState(5000);

  // Register filter targets for TargetFilterDropdown
  useEffect(() => {
    registerPageFilters?.([
      { id: "chart-movement", label: "Daily Movement", type: "chart" },
      { id: "chart-pie", label: "Komposisi End Stock", type: "chart" },
      { id: "chart-trend", label: "Daily Inventory Trend", type: "chart" },
      { id: "chart-location", label: "Komposisi by Location", type: "chart" },
      { id: "chart-aging", label: "Komposisi Stock Aging", type: "chart" },
      { id: "table-detail", label: "Tabel Transaksi", type: "table" },
    ]);
  }, [registerPageFilters]);

  // Fetch
  const loadData = useCallback((force = false) => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetchFGRoll({ startDate, endDate, signal: controller.signal, force })
      .then((res) => {
        const rows = Array.isArray(res) ? res : res.data || [];
        setRawData(rows);
        if (res?.warehouseUtil && typeof res.warehouseUtil.maxCapacityTon === "number" && res.warehouseUtil.maxCapacityTon > 0) {
          setWrhCapacity(res.warehouseUtil.maxCapacityTon);
        }
        setLoading(false);
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          setError(err.message ?? "Gagal mengambil data FG Roll");
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [startDate, endDate]);

  useEffect(() => {
    const cleanup = loadData(false);
    return cleanup;
  }, [loadData]);

  // ── Normalisasi ──────────────────────────────────────────
  const normalized = useMemo(() => {
    return rawData.map((r, idx) => {
      const beginKg = num(r.BeginStock ?? r.Begin_Stock ?? r.begin_stock ?? r.begin_kg);

      const inPRD = num(r.In_PRD ?? r.InPRD ?? r.in_prd);
      const inUDG = num(r.In_UDG ?? r.InUDG ?? r.in_udg);
      const inPOT = num(r.In_POT ?? r.InPOT ?? r.in_pot);
      const inRET = num(r.In_RET ?? r.InRET ?? r.in_ret);

      const outSALE = num(r.Out_SALE ?? r.OutSALE ?? r.out_sale);
      const outUDG = num(r.Out_UDG ?? r.OutUDG ?? r.out_udg);
      const outPOT = num(r.Out_POT ?? r.OutPOT ?? r.out_pot);
      const outBON = num(r.Out_BON ?? r.OutBON ?? r.out_bon);

      const endKg = num(r.EndStock ?? r.End_Stock ?? r.end_stock ?? r.end_kg);

      // Rupiah
      const beginRp = num(r.BeginStockRp ?? r.begin_stock_rp ?? r.begin_rp ?? r.Begin_RP);
      const inPRDRp = num(r.In_PRDRp ?? r.InPRDRp);
      const inUDGRp = num(r.In_UDGRp ?? r.InUDGRp);
      const inPOTRp = num(r.In_POTRp ?? r.InPOTRp);
      const inRETRp = num(r.In_RETRp ?? r.InRETRp);
      const inRp = inPRDRp + inUDGRp + inPOTRp + inRETRp;

      const outSALERp = num(r.Out_SALERp ?? r.OutSALERp);
      const outUDGRp = num(r.Out_UDGRp ?? r.OutUDGRp);
      const outPOTRp = num(r.Out_POTRp ?? r.OutPOTRp);
      const outBONRp = num(r.Out_BONRp ?? r.OutBONRp);
      const outRp = outSALERp + outUDGRp + outPOTRp + outBONRp;

      const endRp = num(r.EndStockRp ?? r.end_stock_rp ?? r.end_rp ?? r.End_RP ?? r.Nilai ?? r.nilai);

      const stockInKg = inPRD + inUDG + inPOT + inRET;
      const stockOutKg = outSALE + outUDG + outPOT + outBON;

      return {
        id: idx,
        tanggal: toIsoDate(r.Tanggal),
        noRoll: val(r.NoRoll) ?? "–",
        noLHP: val(r.NoLHP) ?? "–",
        tglLHP: toIsoDate(r.TglLHP),
        kodeKertas: val(r.KodeKertas) ?? "–",
        market: val(r.Market) ?? "–",
        jenis: val(r.Jenis) ?? "–",
        tipe: val(r.Tipe) ?? "–",
        kategori: val(r.Kategori) ?? "–",
        pm: val(r.PM) ?? "–",
        namaProdukPPIC: val(r.NamaProdukPPIC) ?? "Unknown",
        brightness: num(r.Brightness),
        grammature: num(r.Grammature),
        lebar: num(r.Lebar),
        satLebar: val(r.SatLebar) ?? "–",
        lokasiRoll: val(r.LokasiRoll) ?? "–",
        diaCore: num(r.DiaCore),
        satDiaCore: val(r.SatDiaCore) ?? "–",
        kodeStock: num(r.KodeStock),
        kodeKhusus: val(r.KodeKhusus) ?? "–",
        kodeProblem: val(r.KodeProblem) ?? "–",
        problem: val(r.Problem) ?? "–",
        detailProblem: val(r.DetailProblem) ?? "–",
        description: val(r.Description) ?? "–",
        disclaimer: num(r.Disclaimer),
        disposisi: num(r.Disposisi),
        sheeter: num(r.Sheeter),
        usiaStock: val(r.UsiaStock) ?? "–",
        kategoriSale: val(r.KategoriSale) ?? "–",

        beginKg,
        endKg,
        inPRD,
        inUDG,
        inPOT,
        inRET,
        outSALE,
        outUDG,
        outPOT,
        outBON,
        stockInKg,
        stockOutKg,

        beginRp,
        inRp,
        outRp,
        endRp,
      };
    });
  }, [rawData]);

  // ── Options ──────────────────────────────────────────────
  const produkOptions = useMemo(() => {
    return [...new Set(normalized.map((r) => r.namaProdukPPIC).filter((v) => v && v !== "–" && v !== "Unknown"))].sort();
  }, [normalized]);

  const pmOptions = useMemo(() => {
    return [...new Set(normalized.map((r) => r.pm).filter((v) => v && v !== "–"))].sort();
  }, [normalized]);

  const grammatureOptions = useMemo(() => {
    return [...new Set(normalized.map((r) => r.grammature).filter((v) => v > 0))]
      .sort((a, b) => a - b)
      .map(String);
  }, [normalized]);

  // ── Date Filtering & Target Resolution ───────────────────
  const isDateActive = useCallback(
    (componentId) => filterTarget === "all" || filterTarget === componentId,
    [filterTarget]
  );

  const applyDateFilter = useCallback(
    (list) => {
      return list.filter((r) => {
        if (!r.tanggal) return true;
        if (startDate && r.tanggal < startDate) return false;
        if (endDate && r.tanggal > endDate) return false;
        return true;
      });
    },
    [startDate, endDate]
  );

  // Filtered by dropdowns
  const filteredAll = useMemo(() => {
    return normalized.filter((r) => {
      if (filterProduk.length > 0 && !filterProduk.includes(r.namaProdukPPIC)) return false;
      if (filterPM.length > 0 && !filterPM.includes(r.pm)) return false;
      if (filterGrammature.length > 0 && !filterGrammature.includes(String(r.grammature))) return false;
      return true;
    });
  }, [normalized, filterProduk, filterPM, filterGrammature]);

  // Filtered by dropdowns AND date range
  const filteredByDate = useMemo(() => {
    return applyDateFilter(filteredAll);
  }, [filteredAll, applyDateFilter]);

  const getDataFor = useCallback(
    (componentId) => (isDateActive(componentId) ? filteredByDate : filteredAll),
    [isDateActive, filteredByDate, filteredAll]
  );

  // ── Unit helpers ─────────────────────────────────────────
  const qtyLabel = qtyUnit === "ton" ? "Ton" : "kg";
  const valLabel = valUnit === "juta" ? "Jt" : "Rp";

  const getQty = useCallback(
    (row, type) => {
      let value = 0;
      if (type === "begin") value = row.beginKg;
      else if (type === "end") value = row.endKg;
      else if (type === "in") value = row.stockInKg;
      else if (type === "out") value = row.stockOutKg;

      if (qtyUnit === "ton") value = value / 1000;
      return value;
    },
    [qtyUnit]
  );

  const fmtQty = (v) => {
    const raw = Number(v) || 0;
    const n = Math.abs(raw) < 0.0001 ? 0 : raw;
    return n.toLocaleString("id-ID", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const formatRupiah = useCallback(
    (rp) => {
      const raw = Number(rp) || 0;
      const n = Math.abs(raw) < 0.0001 ? 0 : raw;
      if (valUnit === "juta") {
        const j = Math.abs(n / 1_000_000) < 0.0001 ? 0 : n / 1_000_000;
        return `Rp ${j.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Jt`;
      }
      return `Rp ${n.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    },
    [valUnit]
  );

  // ── Summary + Balance + Aging > 1 Thn + Roll count ─────────
  const summary = useMemo(() => {
    if (filteredByDate.length === 0) {
      return {
        beginQty: 0,
        endQty: 0,
        agedQty: 0,
        inQty: 0,
        outQty: 0,
        balanceQty: 0,
        beginVal: 0,
        endVal: 0,
        inVal: 0,
        outVal: 0,
        agedVal: 0,
        beginRoll: 0,
        endRoll: 0,
        inRoll: 0,
        outRoll: 0,
        agedRoll: 0,
      };
    }

    const dates = filteredByDate.map((r) => r.tanggal).filter(Boolean).sort();
    const minDate = startDate && dates.includes(startDate) ? startDate : dates.at(0);  // hari awal dalam range
    const maxDate = endDate && dates.includes(endDate) ? endDate : dates.at(-1);       // hari akhir dalam range

    let begin = 0;
    let end = 0;
    let aged = 0;
    let inQty = 0;
    let outQty = 0;
    let beginVal = 0;
    let endVal = 0;
    let inVal = 0;
    let outVal = 0;
    let agedVal = 0;

    const beginRollSet = new Set();
    const endRollSet = new Set();
    const inRollSet = new Set();
    const outRollSet = new Set();
    const agedRollSet = new Set();

    filteredByDate.forEach((r) => {
      const rollId = r.noRoll && r.noRoll !== "–" ? r.noRoll : null;

      // Begin stock: ambil dari tanggal PERTAMA (terkecil) dalam range
      if (r.tanggal === minDate) {
        begin += getQty(r, "begin");
        beginVal += r.beginRp || 0;
        if (rollId && r.beginKg > 0) beginRollSet.add(rollId);
      }
      // End stock + aging: ambil dari tanggal TERAKHIR (terbesar) dalam range
      if (r.tanggal === maxDate) {
        const endQ = getQty(r, "end");
        end += endQ;
        endVal += r.endRp || 0;
        if (rollId && r.endKg > 0) endRollSet.add(rollId);
        if (endQ > 0 && isOverOneYear(r, maxDate)) {
          aged += endQ;
          agedVal += r.endRp || 0;
          if (rollId) agedRollSet.add(rollId);
        }
      }
      const inQ = getQty(r, "in");
      const outQ = getQty(r, "out");
      inQty += inQ;
      outQty += outQ;
      inVal += r.inRp || 0;
      outVal += r.outRp || 0;
      if (rollId && inQ > 0) inRollSet.add(rollId);
      if (rollId && outQ > 0) outRollSet.add(rollId);
    });

    const rawBalance = begin + inQty - outQty - end;
    const balance = Math.abs(rawBalance) < 0.0001 ? 0 : rawBalance;

    return {
      beginQty: begin,
      endQty: end,
      agedQty: aged,
      inQty,
      outQty,
      balanceQty: balance,
      beginVal,
      endVal,
      inVal,
      outVal,
      agedVal,
      beginRoll: beginRollSet.size,
      endRoll: endRollSet.size,
      inRoll: inRollSet.size,
      outRoll: outRollSet.size,
      agedRoll: agedRollSet.size,
    };
  }, [filteredByDate, getQty]);

  // ── Warehouse Utilization ─────────────────────────────────
  const warehouseUtil = useMemo(() => {
    const cap = wrhCapacity > 0 ? wrhCapacity : 5000;
    const endTon = qtyUnit === "ton" ? summary.endQty : summary.endQty / 1000;
    const pct = cap > 0 ? (endTon / cap) * 100 : 0;
    return { endTon, capacity: cap, pct };
  }, [summary.endQty, qtyUnit, wrhCapacity]);

  // ── Helper Satuan Komposisi (diselaraskan dengan filter bagian atas) ──
  const compositionUnitLabel = useMemo(() => {
    if (compositionUnit === "juta") return "Juta Rp";
    if (compositionUnit === "rp") return "Rp";
    if (compositionUnit === "kg") return "kg";
    return "Ton";
  }, [compositionUnit]);

  const getCompositionVal = useCallback(
    (row) => {
      if (compositionUnit === "juta") return (row.endRp || 0) / 1_000_000;
      if (compositionUnit === "rp") return row.endRp || 0;
      if (compositionUnit === "kg") return row.endKg || 0;
      return (row.endKg || 0) / 1000; // Ton
    },
    [compositionUnit]
  );

  // ── Chart data ───────────────────────────────────────────
  // Komposisi End Stock by Location (horizontal bar)
  const locationData = useMemo(() => {
    const data = getDataFor("chart-location");
    const targetDate =
      endDate && data.some((r) => r.tanggal === endDate)
        ? endDate
        : data.map((r) => r.tanggal).filter(Boolean).sort().at(-1);

    const map = {};
    data.forEach((r) => {
      if (targetDate && r.tanggal !== targetDate) return;
      const key = groupLokasi(r.lokasiRoll);
      const v = getCompositionVal(r);
      map[key] = (map[key] || 0) + v;
    });
    return Object.entries(map)
      .map(([label, value]) => ({ label, value: Number(value.toFixed(2)) }))
      .filter((d) => d.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [getDataFor, getCompositionVal, endDate]);

  // Komposisi Stock Aging (3–6 bln, 6–9 bln, 9–12 bln, > 1 Thn)
  const agingPieData = useMemo(() => {
    const data = getDataFor("chart-aging");
    const targetDate =
      endDate && data.some((r) => r.tanggal === endDate)
        ? endDate
        : data.map((r) => r.tanggal).filter(Boolean).sort().at(-1);

    const refIso = targetDate || endDate || null;
    const map = {};
    data.forEach((r) => {
      if (targetDate && r.tanggal !== targetDate) return;
      const v = getCompositionVal(r);
      if (v <= 0) return;
      const label = agingBucketLabel(r, refIso);
      if (!label) return;
      map[label] = (map[label] || 0) + v;
    });
    return AGING_BUCKETS
      .map((name) => ({
        name,
        value: Number((map[name] || 0).toFixed(2)),
        color: AGING_BUCKET_COLORS[name],
      }))
      .filter((d) => d.value > 0);
  }, [getDataFor, getCompositionVal, endDate]);

  const dailyTrend = useMemo(() => {
    const data = getDataFor("chart-trend");
    const activeStart = isDateActive("chart-trend") ? startDate : null;
    const activeEnd = isDateActive("chart-trend") ? endDate : null;

    let dateList = getDatesInRange(activeStart || startDate, activeEnd || endDate);
    if (dateList.length === 0 && data.length > 0) {
      const allDates = data.map((r) => r.tanggal).filter(Boolean).sort();
      if (allDates.length > 0) {
        dateList = getDatesInRange(allDates[0], allDates[allDates.length - 1]);
      }
    }

    const map = {};
    dateList.forEach((d) => {
      map[d] = {
        date: d,
        label: fmtChartDate(d),
        endQty: 0,
        changeQty: 0,
        hasData: false,
      };
    });

    data.forEach((r) => {
      if (!r.tanggal || !map[r.tanggal]) return;
      map[r.tanggal].endQty += getQty(r, "end");
      map[r.tanggal].changeQty += getQty(r, "in") - getQty(r, "out");
      map[r.tanggal].hasData = true;
    });

    let prevEnd = 0;
    return dateList.map((d) => {
      const row = map[d];
      if (row.hasData) {
        prevEnd = row.endQty;
      } else if (prevEnd > 0) {
        row.endQty = prevEnd;
      }
      return {
        date: row.date,
        label: row.label,
        endQty: row.endQty,
        changeQty: row.changeQty,
      };
    });
  }, [getDataFor, isDateActive, startDate, endDate, getQty]);

  const dailyMovement = useMemo(() => {
    const data = getDataFor("chart-movement");
    const activeStart = isDateActive("chart-movement") ? startDate : null;
    const activeEnd = isDateActive("chart-movement") ? endDate : null;

    let dateList = getDatesInRange(activeStart || startDate, activeEnd || endDate);
    if (dateList.length === 0 && data.length > 0) {
      const allDates = data.map((r) => r.tanggal).filter(Boolean).sort();
      if (allDates.length > 0) {
        dateList = getDatesInRange(allDates[0], allDates[allDates.length - 1]);
      }
    }

    const map = {};
    dateList.forEach((d) => {
      map[d] = {
        date: d,
        label: fmtChartDate(d),
        inPRD: 0,
        inUDG: 0,
        inPOT: 0,
        inRET: 0,
        outSALE: 0,
        outUDG: 0,
        outPOT: 0,
        outBON: 0,
        inQty: 0,
        outQty: 0,
      };
    });

    const pick = (kg) => (qtyUnit === "ton" ? (kg || 0) / 1000 : (kg || 0));

    data.forEach((r) => {
      if (!r.tanggal || !map[r.tanggal]) return;
      const row = map[r.tanggal];
      row.inPRD += pick(r.inPRD);
      row.inUDG += pick(r.inUDG);
      row.inPOT += pick(r.inPOT);
      row.inRET += pick(r.inRET);
      row.outSALE += pick(r.outSALE);
      row.outUDG += pick(r.outUDG);
      row.outPOT += pick(r.outPOT);
      row.outBON += pick(r.outBON);
      row.inQty += getQty(r, "in");
      row.outQty += getQty(r, "out");
    });

    return dateList.map((d) => map[d]);
  }, [getDataFor, isDateActive, startDate, endDate, getQty, qtyUnit]);

  // ── Avg In PRD & Out SALE (score di header chart Movement) ──
  const movementAvgScores = useMemo(() => {
    if (!dailyMovement.length) {
      return { avgInPRD: 0, avgOutSALE: 0 };
    }
    let sumIn = 0;
    let sumOut = 0;
    let activeDays = 0;
    dailyMovement.forEach((row) => {
      const inV = Number(row.inPRD) || 0;
      const outV = Number(row.outSALE) || 0;
      sumIn += inV;
      sumOut += outV;
      if (inV !== 0 || outV !== 0 || (Number(row.inQty) || 0) !== 0 || (Number(row.outQty) || 0) !== 0) {
        activeDays += 1;
      }
    });
    const n = activeDays > 0 ? activeDays : dailyMovement.length;
    return {
      avgInPRD: sumIn / n,
      avgOutSALE: sumOut / n,
    };
  }, [dailyMovement]);

  const movementScoreActions = useMemo(() => {
    const fmt = (v) =>
      Number(v).toLocaleString("id-ID", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    const perDayLabel = `${qtyLabel}/D`;
    return (
      <div className="flex items-center gap-1.5 flex-wrap">
        <div
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border border-sky-200 dark:border-sky-800/60 bg-sky-50 dark:bg-sky-950/40 text-[9px] sm:text-[10px] font-semibold text-sky-700 dark:text-sky-300"
          title="Rata-rata In PRD per hari aktif dalam periode"
        >
          <span className="text-sky-500 dark:text-sky-400 font-bold uppercase tracking-wide">In PRD</span>
          <span className="tabular-nums text-sky-800 dark:text-sky-200">
            {fmt(movementAvgScores.avgInPRD)}
          </span>
          <span className="text-sky-500/80 dark:text-sky-400/80 font-medium">{perDayLabel}</span>
        </div>
        <div
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/40 text-[9px] sm:text-[10px] font-semibold text-emerald-700 dark:text-emerald-300"
          title="Rata-rata Out SALE per hari aktif dalam periode"
        >
          <span className="text-emerald-500 dark:text-emerald-400 font-bold uppercase tracking-wide">Out SALE</span>
          <span className="tabular-nums text-emerald-800 dark:text-emerald-200">
            {fmt(movementAvgScores.avgOutSALE)}
          </span>
          <span className="text-emerald-500/80 dark:text-emerald-400/80 font-medium">{perDayLabel}</span>
        </div>
      </div>
    );
  }, [movementAvgScores, qtyUnit, qtyLabel]);

  const pieData = useMemo(() => {
    const data = getDataFor("chart-pie");
    const targetDate =
      endDate && data.some((r) => r.tanggal === endDate)
        ? endDate
        : data.map((r) => r.tanggal).filter(Boolean).sort().at(-1);

    const map = {};
    data.forEach((r) => {
      if (targetDate && r.tanggal !== targetDate) return;
      const v = getCompositionVal(r);
      map[r.namaProdukPPIC] = (map[r.namaProdukPPIC] || 0) + v;
    });
    return Object.entries(map)
      .map(([name, value]) => ({ name, value: Number(value.toFixed(2)) }))
      .filter((d) => d.value > 0)
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);
  }, [getDataFor, getCompositionVal, endDate]);

  // End Stock by Quality — 2 kategori (Prime Grade / Reject)
  const qualityEndStock = useMemo(() => {
    const data = getDataFor("chart-pie");
    const targetDate =
      endDate && data.some((r) => r.tanggal === endDate)
        ? endDate
        : data.map((r) => r.tanggal).filter(Boolean).sort().at(-1);

    const buckets = {
      "Prime Grade": 0,
      Reject: 0,
    };

    data.forEach((r) => {
      if (targetDate && r.tanggal !== targetDate) return;
      const cat = qualityCategory(r.kategori);
      const kg = r.endKg || 0;
      const v = qtyUnit === "ton" ? kg / 1000 : kg;
      buckets[cat] = (buckets[cat] || 0) + v;
    });

    const list = QUALITY_CATEGORIES.map((category) => ({
      category,
      value: Number((buckets[category] || 0).toFixed(2)),
    }));
    const total = Number(list.reduce((s, r) => s + r.value, 0).toFixed(2));
    return { list, total };
  }, [getDataFor, qtyUnit, endDate]);

  const tableData = useMemo(() => {
    return getDataFor("table-detail");
  }, [getDataFor]);

  // Mobile Filter Drawer/Collapse State
  const [showMobileFilter, setShowMobileFilter] = useState(false);
  const activeFilterCount =
    (filterProduk.length > 0 ? 1 : 0) +
    (filterPM.length > 0 ? 1 : 0) +
    (filterGrammature.length > 0 ? 1 : 0);

  const dateRangeSubtitle = `${fmtDisplay(startDate)} – ${fmtDisplay(endDate)}`;
  const groupSubtitle = getGroupingSubtitle(chartGroupBy, startDate, endDate);

  const trendColors = theme === "dark" ? ["#38BDF8", "#4ADE80"] : ["#119BDE", "#11984B"];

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
                className={activeFilterCount > 0 ? "text-brand-blue dark:text-brand-blue-dark" : "text-slate-400"}
              />
              <span>Filter</span>
              {activeFilterCount > 0 ? (
                <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-brand-blue dark:bg-brand-blue-dark text-white font-bold">
                  {activeFilterCount}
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

              <MultiSelect
                label="Produk"
                options={produkOptions}
                selected={filterProduk}
                onChange={setFilterProduk}
              />
              <MultiSelect
                label="PM"
                options={pmOptions}
                selected={filterPM}
                onChange={setFilterPM}
              />
              <MultiSelect
                label="Grammature"
                options={grammatureOptions}
                selected={filterGrammature}
                onChange={setFilterGrammature}
              />

              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setFilterProduk([]);
                    setFilterPM([]);
                    setFilterGrammature([]);
                  }}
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


            {/* Qty: kg / Ton */}
            <div className="flex rounded-lg border border-slate-200 dark:border-[#334155] overflow-hidden text-xs">
              <button
                onClick={() => {
                  setQtyUnit("kg");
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
                onClick={() => {
                  setQtyUnit("ton");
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

            {/* Val: Rupiah / Juta */}
            <div className="flex rounded-lg border border-slate-200 dark:border-[#334155] overflow-hidden text-xs">
              <button
                onClick={() => {
                  setValUnit("rp");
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
                onClick={() => {
                  setValUnit("juta");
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

            <span className="text-[10px] text-slate-500 dark:text-[#94A3B8] font-medium hidden sm:inline">
              {tableData.length.toLocaleString("id-ID")} baris
            </span>
          </div>
        </div>

        {/* Mobile Filter Panel */}
        {showMobileFilter && (
          <div className="md:hidden pt-2 mt-2 border-t border-slate-200 dark:border-[#334155] space-y-2 animate-fade-in">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#94A3B8] font-medium px-1">
              <span>Pilihan Filter:</span>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setFilterProduk([]);
                    setFilterPM([]);
                    setFilterGrammature([]);
                  }}
                  className="text-brand-blue dark:text-brand-blue-dark font-semibold hover:underline cursor-pointer"
                >
                  Reset Semua Filter ({activeFilterCount})
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-1.5">
              <MultiSelect
                label="Produk"
                options={produkOptions}
                selected={filterProduk}
                onChange={setFilterProduk}
              />
              <MultiSelect
                label="PM"
                options={pmOptions}
                selected={filterPM}
                onChange={setFilterPM}
              />
              <MultiSelect
                label="Grammature"
                options={grammatureOptions}
                selected={filterGrammature}
                onChange={setFilterGrammature}
              />
            </div>

            <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-[#94A3B8] pt-0.5 px-1">
              <span>{tableData.length} baris data ditemukan</span>
              <button
                type="button"
                onClick={() => setShowMobileFilter(false)}
                className="px-2.5 py-0.5 rounded-md bg-brand-blue dark:bg-brand-blue-dark text-white font-semibold text-xs cursor-pointer shadow-xs"
              >
                Tutup Panel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 dark:bg-red-950/40 dark:border-red-900 px-3 py-1.5 text-xs text-red-700 dark:text-red-300">
          ⚠ {error}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-1.5 sm:gap-2">
        <SummaryCard
          title="Begin Stock"
          qty={summary.beginQty}
          val={summary.beginVal}
          qtyLabel={qtyLabel}
          color="sky"
          formatRupiah={formatRupiah}
          extra={summary.beginRoll}
        />
        <SummaryCard
          title="Stock In"
          qty={summary.inQty}
          val={summary.inVal}
          qtyLabel={qtyLabel}
          color={summary.inQty < 0 ? "rose" : "blue"}
          formatRupiah={formatRupiah}
          extra={summary.inRoll}
        />
        <SummaryCard
          title="Stock Out"
          qty={summary.outQty}
          val={summary.outVal}
          qtyLabel={qtyLabel}
          color="rose"
          formatRupiah={formatRupiah}
          extra={summary.outRoll}
        />
        <SummaryCard
          title="End Stock"
          qty={summary.endQty}
          val={summary.endVal}
          qtyLabel={qtyLabel}
          color="green"
          formatRupiah={formatRupiah}
          extra={summary.endRoll}
        />
        <SummaryCard
          title="Warehouse Util."
          qty={warehouseUtil.pct}
          qtyLabel="%"
          color={
            warehouseUtil.pct >= 100
              ? "rose"
              : warehouseUtil.pct >= 90
                ? "amber"
                : "blue"
          }
          caption={`max.cap: ${warehouseUtil.capacity.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ton`}
          status={
            warehouseUtil.pct >= 100
              ? "Overcapacity"
              : warehouseUtil.pct >= 90
                ? "Warning"
                : "Normal"
          }
        />
        <SummaryCard
          title={
            <>
              Balance
              <br />
              Status
            </>
          }
          qty={summary.balanceQty}
          qtyLabel={qtyLabel}
          color={Math.abs(summary.balanceQty) < 0.01 ? "blue" : "rose"}
          status={Math.abs(summary.balanceQty) < 0.01 ? "balance" : "unbalance"}
        />
        <SummaryCard
          title="Aging > 1 Thn"
          qty={summary.agedQty}
          val={summary.agedVal}
          qtyLabel={qtyLabel}
          color={summary.agedQty > 0 ? "amber" : "slate"}
          emptyIfZero={true}
          formatRupiah={formatRupiah}
          extra={summary.agedQty > 0 ? summary.agedRoll : null}
        />
      </div>

      {/* Charts dengan SwitchableChart */}
      <ChartGrid
        stacked={
          <MovementChart
            data={dailyMovement}
            dataKeys={["inQty", "outQty"]}
            colors={[theme === "dark" ? "#38BDF8" : "#119BDE", theme === "dark" ? "#F87171" : "#EF4444"]}
            title={`Daily Inventory Movement (${qtyLabel})`}
            subtitle={`In vs Out · ${groupSubtitle}`}
            slotId="chart-movement"
            groupBy={chartGroupBy}
            startDate={startDate}
            actions={movementScoreActions}
            series={{
              in: [
                { key: "inPRD", name: "In PRD", color: theme === "dark" ? "#38BDF8" : "#119BDE" },
                { key: "inUDG", name: "In UDG", color: theme === "dark" ? "#60A5FA" : "#3B82F6" },
                { key: "inPOT", name: "In POT", color: theme === "dark" ? "#FBBF24" : "#F59E0B" },
                { key: "inRET", name: "In RET", color: theme === "dark" ? "#F87171" : "#EF4444" },
              ],
              out: [
                { key: "outSALE", name: "Out SALE", color: theme === "dark" ? "#34D399" : "#059669" },
                { key: "outUDG", name: "Out UDG", color: theme === "dark" ? "#2DD4BF" : "#0D9488" },
                { key: "outPOT", name: "Out POT", color: theme === "dark" ? "#818CF8" : "#6366F1" },
                { key: "outBON", name: "Out BON", color: theme === "dark" ? "#A78BFA" : "#8B5CF6" },
              ],
            }}
          />
        }
        pie={
          <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 w-full min-h-0 items-stretch">
            <div className="min-w-0 min-h-0 flex flex-col">
              <DistributionChart
                data={pieData}
                title="Komposisi End Stock"
                subtitle={
                  compositionUnit === "juta"
                    ? "Proporsi nilai per produk (Juta Rp)"
                    : compositionUnit === "rp"
                      ? "Proporsi nilai per produk (Rp)"
                      : compositionUnit === "kg"
                        ? "Proporsi kuantitas per produk (kg)"
                        : "Proporsi kuantitas per produk (Ton)"
                }
                unit={compositionUnitLabel}
                slotId="chart-pie"
                height={100}
              />
            </div>
            <div className="min-w-0 min-h-0 flex flex-col">
              <QualityEndStockTable
                rows={qualityEndStock.list}
                total={qualityEndStock.total}
                unitLabel={qtyLabel}
              />
            </div>
          </div>
        }
        lineCombo={
          <TrendChart
            data={dailyTrend}
            barKeys={["changeQty"]}
            lineKeys={["endQty"]}
            colors={trendColors}
            title="Daily Inventory Trend"
            subtitle={`End Stock & Change · ${groupSubtitle}`}
            dualAxis
            slotId="chart-trend"
            groupBy={chartGroupBy}
            startDate={startDate}
          />
        }
        bar={
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 w-full min-h-0 items-stretch">
            <div className="min-w-0 min-h-0">
              <RankingChart
                data={locationData}
                title="Komposisi by Location · Warehouse Util."
                showDataLabels={true}
                threshold={
                  compositionUnit === "juta"
                    ? 25000
                    : compositionUnit === "rp"
                      ? 25000 * 1_000_000
                      : compositionUnit === "kg"
                        ? wrhCapacity * 1000
                        : wrhCapacity
                }
                thresholdLabel="Max. Kapasitas"
                subtitle={
                  compositionUnit === "juta"
                    ? "End stock per lokasi (Juta Rp)"
                    : compositionUnit === "rp"
                      ? "End stock per lokasi (Rp)"
                      : compositionUnit === "kg"
                        ? "End stock per lokasi (kg)"
                        : "End stock per lokasi (Ton)"
                }
                valueLabel={compositionUnitLabel}
                slotId="chart-location"
                height={96}
              />
            </div>
            <div className="min-w-0 min-h-0">
              <DistributionChart
                data={agingPieData}
                title="Komposisi Stock Aging"
                subtitle={`Proporsi usia stock · ${compositionUnitLabel}`}
                unit={compositionUnitLabel}
                slotId="chart-aging"
                height={96}
                mergeOthers={false}
                sortByValue={false}
              />
            </div>
          </div>
        }
        dataTable={
          <DataTable
            data={tableData}
            title="Detail Transaksi FG Roll"
            subtitle={
              loading
                ? "Memuat..."
                : `${tableData.length.toLocaleString("id-ID")} baris · ${dateRangeSubtitle}`
            }
            searchKeys={[
              "noRoll", "noLHP", "tglLHP", "kodeKertas", "market", "jenis", "kategori",
              "pm", "namaProdukPPIC", "lokasiRoll", "satLebar", "satDiaCore",
              "kodeStock", "kodeKhusus", "kodeProblem", "problem", "detailProblem",
              "description", "disclaimer", "disposisi", "sheeter", "usiaStock", "kategoriSale",
            ]}
            paginate={true}
            defaultPageSize={25}
            pageSizeOptions={[25, 50, 100]}
            columns={[
              { key: "noRoll", label: "NoRoll", type: "code" },
              { key: "noLHP", label: "NoLHP", type: "text" },
              { key: "tglLHP", label: "TglLHP", type: "text" },
              { key: "kodeKertas", label: "KodeKertas", type: "code" },
              { key: "market", label: "Market", type: "text" },
              { key: "jenis", label: "Jenis", type: "text" },
              { key: "kategori", label: "Kategori", type: "text" },
              { key: "pm", label: "PM", type: "badge", hideDot: true },
              { key: "namaProdukPPIC", label: "NamaProdukPPIC", type: "text" },
              {
                key: "brightness",
                label: "Brightness",
                type: "custom",
                render: (v) => (v != null && v !== 0 ? Number(v).toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "–"),
              },
              {
                key: "grammature",
                label: "Grammature",
                type: "custom",
                render: (v) => (v != null && v !== 0 ? Number(v).toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "–"),
              },
              {
                key: "lebar",
                label: "Lebar",
                type: "custom",
                render: (v) => (v != null && v !== 0 ? Number(v).toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "–"),
              },
              { key: "satLebar", label: "SatLebar", type: "text" },
              {
                key: "beginKg",
                label: `Begin (${qtyLabel})`,
                type: "custom",
                render: (_, row) => fmtQty(getQty(row, "begin")),
              },
              {
                key: "inPRD",
                label: `In PRD (${qtyLabel})`,
                type: "custom",
                render: (_, row) => fmtQty(qtyUnit === "ton" ? row.inPRD / 1000 : row.inPRD),
              },
              {
                key: "inUDG",
                label: `In UDG (${qtyLabel})`,
                type: "custom",
                render: (_, row) => fmtQty(qtyUnit === "ton" ? row.inUDG / 1000 : row.inUDG),
              },
              {
                key: "inPOT",
                label: `In POT (${qtyLabel})`,
                type: "custom",
                render: (_, row) => fmtQty(qtyUnit === "ton" ? row.inPOT / 1000 : row.inPOT),
              },
              {
                key: "inRET",
                label: `In RET (${qtyLabel})`,
                type: "custom",
                render: (_, row) => fmtQty(qtyUnit === "ton" ? row.inRET / 1000 : row.inRET),
              },
              {
                key: "outSALE",
                label: `Out SALE (${qtyLabel})`,
                type: "custom",
                render: (_, row) => fmtQty(qtyUnit === "ton" ? row.outSALE / 1000 : row.outSALE),
              },
              {
                key: "outUDG",
                label: `Out UDG (${qtyLabel})`,
                type: "custom",
                render: (_, row) => fmtQty(qtyUnit === "ton" ? row.outUDG / 1000 : row.outUDG),
              },
              {
                key: "outPOT",
                label: `Out POT (${qtyLabel})`,
                type: "custom",
                render: (_, row) => fmtQty(qtyUnit === "ton" ? row.outPOT / 1000 : row.outPOT),
              },
              {
                key: "outBON",
                label: `Out BON (${qtyLabel})`,
                type: "custom",
                render: (_, row) => fmtQty(qtyUnit === "ton" ? row.outBON / 1000 : row.outBON),
              },
              {
                key: "endKg",
                label: `End (${qtyLabel})`,
                type: "custom",
                render: (_, row) => fmtQty(getQty(row, "end")),
              },
              {
                key: "endRp",
                label: `End Value (${valLabel})`,
                type: "custom",
                render: (_, row) => formatRupiah(row.endRp),
              },
              { key: "lokasiRoll", label: "LokasiRoll", type: "text" },
              {
                key: "diaCore",
                label: "DiaCore",
                type: "custom",
                render: (v) => (v != null && v !== 0 ? Number(v).toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "–"),
              },
              { key: "satDiaCore", label: "SatDiaCore", type: "text" },
              { key: "kodeStock", label: "KodeStock", type: "text" },
              { key: "kodeKhusus", label: "KodeKhusus", type: "text" },
              { key: "kodeProblem", label: "KodeProblem", type: "text" },
              { key: "problem", label: "Problem", type: "text" },
              { key: "detailProblem", label: "DetailProblem", type: "text" },
              { key: "description", label: "Description", type: "text" },
              { key: "disclaimer", label: "Disclaimer", type: "text" },
              { key: "disposisi", label: "Disposisi", type: "text" },
              { key: "sheeter", label: "Sheeter", type: "text" },
              { key: "usiaStock", label: "Usia", type: "faint" },
              { key: "kategoriSale", label: "Kategori Sale", type: "muted" },
            ]}
          />
        }
      />
    </PageWrapper>
  );
}

function SummaryCard({ title, qty, val, qtyLabel, color, status, emptyIfZero, formatRupiah, extra, caption }) {
  const colorMap = {
    blue: "text-brand-blue dark:text-brand-blue-dark",
    green: "text-brand-green dark:text-brand-green-dark",
    sky: "text-sky-600 dark:text-sky-400",
    emerald: "text-emerald-600 dark:text-emerald-400",
    rose: "text-red-500 dark:text-red-400",
    amber: "text-amber-600 dark:text-amber-400",
    slate: "text-slate-400 dark:text-slate-500",
  };

  const rawQty = Number(qty) || 0;
  const cleanQty = Math.abs(rawQty) < 0.0001 ? 0 : rawQty;
  const isEmpty = emptyIfZero && (!qty || cleanQty === 0);
  const isBad = color === "amber" || color === "rose" || color === "slate";
  const rollBadgeClass = isBad
    ? "border-red-400/70 bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400"
    : "border-blue-400/70 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400";

  const rollText =
    typeof extra === "number"
      ? (Math.abs(extra) < 0.0001 ? 0 : extra).toLocaleString("id-ID", { maximumFractionDigits: 0 })
      : String(extra ?? "").replace(/\s*Roll$/i, "");

  return (
    <div className="relative rounded-2xl border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#1E293B] p-2.5 sm:p-3 shadow-xs overflow-hidden min-w-0">
      <div className="text-[8px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8] leading-tight">
        {typeof title === "string" && title === "Balance Status" ? (
          <>
            Balance
            <br />
            Status
          </>
        ) : (
          title
        )}
      </div>
      <div className={`mt-0.5 text-sm sm:text-base font-bold tabular-nums ${colorMap[color] || colorMap.blue} leading-tight break-all`}>
        {isEmpty ? (
          <span className="text-slate-400 dark:text-slate-500 font-semibold text-sm sm:text-base">–</span>
        ) : (
          <>
            {cleanQty.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            <span className="text-xs font-medium text-slate-400 dark:text-[#94A3B8] ml-1">{qtyLabel}</span>
          </>
        )}
      </div>
      {caption && (
        <div className="mt-0.5 text-[9px] text-slate-400 dark:text-[#94A3B8] leading-tight">
          {caption}
        </div>
      )}
      {isEmpty ? (
        <div className="mt-0.5 text-xs text-slate-400 dark:text-slate-500 italic">
          Kosong (0 {qtyLabel})
        </div>
      ) : (
        typeof formatRupiah === "function" && (
          <div className="mt-0.5 text-xs text-slate-500 dark:text-[#94A3B8] tabular-nums">
            {formatRupiah(val ?? 0)}
          </div>
        )
      )}

      {/* Badge jumlah Roll */}
      {extra != null && extra !== "" && !isEmpty && (
        <div
          className={`mt-1.5 inline-flex max-w-full items-center justify-center px-2 sm:px-2.5 py-0.5 rounded-full border text-[9px] sm:text-[10px] font-bold uppercase tracking-wide shadow-xs truncate ${rollBadgeClass}`}
          title="Jumlah Roll"
        >
          <span className="tabular-nums">{rollText}</span>
          <span className="ml-1">ROLL</span>
        </div>
      )}

      {/* Status Balance / Unbalance / Warehouse */}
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
          {status === "balance"
            ? "Balance"
            : status === "unbalance"
              ? "Unbalance"
              : status}
        </div>
      )}
    </div>
  );
}