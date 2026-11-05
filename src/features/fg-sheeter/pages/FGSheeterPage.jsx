import React, { useState, useEffect, useCallback, useMemo } from "react";
import { PageWrapper, ChartGrid } from "../../../shared/components/PageLayout";
import { MovementChart, TrendChart, DistributionChart, RankingChart } from "../../../shared/components/SwitchableChart";
import DataTable from "../../../shared/components/charts/DataTable";
import { fmtChartDate, getDatesInRange, getGroupingSubtitle } from "../../../shared/components/charts/chartUtils";
import { useDateRange } from "../../../shared/context/DateRangeContext";
import { useTheme } from "../../../shared/context/ThemeContext";
import { RefreshCw, Filter, ChevronDown, RotateCcw } from "lucide-react";
import { apiUrl } from "../../../config/api";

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


/** Interval aging stock (bulan) untuk pie Komposisi Stock Aging */
const AGING_BUCKETS = ["1–3 bln", "3–6 bln", "6–9 bln", "9–12 bln"];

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

function agingBucketLabel(months) {
  if (months == null || Number.isNaN(months) || months < 1) return null;
  if (months < 3) return "1–3 bln";
  if (months < 6) return "3–6 bln";
  if (months < 9) return "6–9 bln";
  if (months < 12) return "9–12 bln";
  return null;
}


// ── Client-side In-Memory Cache ─────────────────────────────
const clientCache = new Map();

// ── Fetch ──────────────────────────────────────────────────
async function fetchFGSheeter({ startDate, endDate, signal, force = false }) {
  const cacheKey = `${startDate}_${endDate}`;
  if (!force && clientCache.has(cacheKey)) {
    return clientCache.get(cacheKey);
  }

  if (force) {
    // Jika user klik tombol refresh manual, bersihkan cache backend juga
    await fetch(apiUrl("/api/v1/cache/clear"), { method: "POST" }).catch(() => {});
  }

  const params = new URLSearchParams({
    dari_tanggal: startDate,
    sampai_tanggal: endDate,
  });

  const res = await fetch(apiUrl(`/api/v1/fg-sheeter?${params}`), { signal });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || err.error || `HTTP ${res.status}`);
  }
  const json = await res.json();
  const data = Array.isArray(json.data) ? json.data : [];
  const warehouseUtil = json.warehouseUtil || null;
  const result = { data, warehouseUtil };
  clientCache.set(cacheKey, result);
  return result;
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
export default function FGSheeterPage() {
  const { theme } = useTheme();
  const { startDate, endDate, filterTarget, registerPageFilters, chartGroupBy } = useDateRange();

  const [rawData, setRawData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Filters
  const [filterProduk, setFilterProduk] = useState([]);
  const [filterMesin, setFilterMesin] = useState([]); // diganti dari PM → Mesin
  const [filterGrammature, setFilterGrammature] = useState([]);

  // Unit toggle: "pack" | "kg" | "ton"  (pallet ditampilkan sebagai badge, bukan unit)
  const [qtyUnit, setQtyUnit] = useState("ton");
  // Unit nilai: "rp" | "juta"
  const [valUnit, setValUnit] = useState("juta");
  // Satuan chart Komposisi (End Stock, Stock Aging, Location): Ton | kg | pack | Juta | Rp (tersambung dengan filter atas)
  const [compositionUnit, setCompositionUnit] = useState("ton");

  // Warehouse capacity dari tabel t_WRHCapacity (where Tipe = 'FG Sheeter')
  const [wrhCapacity, setWrhCapacity] = useState(5000);

  // Register filter targets for TargetFilterDropdown
  useEffect(() => {
    registerPageFilters?.([
      { id: "chart-movement", label: "Daily Movement", type: "chart" },
      { id: "chart-pie", label: "Komposisi End Stock", type: "chart" },
      { id: "chart-trend", label: "Daily Inventory Trend", type: "chart" },
      { id: "chart-location", label: "Komposisi by Location · Warehouse Util.", type: "chart" },
      { id: "chart-aging", label: "Komposisi Stock Aging", type: "chart" },
      { id: "table-detail", label: "Tabel Transaksi", type: "table" },
    ]);
  }, [registerPageFilters]);

  // Fetch
  const loadData = useCallback((force = false) => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetchFGSheeter({ startDate, endDate, signal: controller.signal, force })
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
          setError(err.message ?? "Gagal mengambil data FG Sheeter");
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
      const beginPallet = num(r.BeginStock_Pallet);
      const beginPack = num(r.BeginStock_Pack);
      const beginKg = num(r.BeginStock_Kg);

      const inPRD_Pallet = num(r.InPRD_Pallet);
      const inPRD_Pack = num(r.InPRD_Pack);
      const inPRD_Kg = num(r.InPRD_Kg);

      const inRET_Pallet = num(r.InRET_Pallet);
      const inRET_Pack = num(r.InRET_Pack);
      const inRET_Kg = num(r.InRET_Kg);

      const inUDG_Pallet = num(r.InUDG_Pallet);
      const inUDG_Pack = num(r.InUDG_Pack);
      const inUDG_Kg = num(r.InUDG_Kg);

      const outSALE_Pallet = num(r.OutSALE_Pallet);
      const outSALE_Pack = num(r.OutSALE_Pack);
      const outSALE_Kg = num(r.OutSALE_Kg);

      const outUDG_Pallet = num(r.OutUDG_Pallet);
      const outUDG_Pack = num(r.OutUDG_Pack);
      const outUDG_Kg = num(r.OutUDG_Kg);

      const endPallet = num(r.EndStock_Pallet);
      const endPack = num(r.EndStock_Pack);
      const endKg = num(r.EndStock_Kg);

      // Nilai rupiah
      const beginRp = num(r.BeginStock_Rp ?? r.begin_stock_rp ?? r.begin_rp ?? r.Begin_RP ?? r.BeginRp);
      const inPRD_Rp = num(r.InPRD_Rp ?? r.in_prd_rp ?? r.InPRDRp);
      const inRET_Rp = num(r.InRET_Rp ?? r.in_ret_rp ?? r.InRETRp);
      const inUDG_Rp = num(r.InUDG_Rp ?? r.in_udg_rp ?? r.InUDGRp);
      const inRp = inPRD_Rp + inRET_Rp + inUDG_Rp;

      const outSALE_Rp = num(r.OutSALE_Rp ?? r.out_sale_rp ?? r.OutSALERp);
      const outUDG_Rp = num(r.OutUDG_Rp ?? r.out_udg_rp ?? r.OutUDGRp ?? r.InUDG_Rp ?? r.in_udg_rp ?? r.InUDGRp);
      const outRp = outSALE_Rp + outUDG_Rp;

      const endRp = num(r.EndStock_Rp ?? r.end_stock_rp ?? r.end_rp ?? r.End_RP ?? r.EndRp ?? r.Nilai ?? r.nilai);

      // Stock In = InPRD + InUDG + InRET
      const stockInPallet = inPRD_Pallet + inUDG_Pallet + inRET_Pallet;
      const stockInPack = inPRD_Pack + inUDG_Pack + inRET_Pack;
      const stockInKg = inPRD_Kg + inUDG_Kg + inRET_Kg;

      // Stock Out = OutSALE + OutUDG
      const stockOutPallet = outSALE_Pallet + outUDG_Pallet;
      const stockOutPack = outSALE_Pack + outUDG_Pack;
      const stockOutKg = outSALE_Kg + outUDG_Kg;

      return {
        id: idx,
        tanggal: toIsoDate(r.Tanggal),
        tglLHP: toIsoDate(r.TglLHP),
        kodeKemas: val(r.KodeKemas) ?? "–",
        noLHP: val(r.NoLHP) ?? "–",
        kodeKertas: val(r.KodeKertas) ?? "–",
        pm: val(r.PM) ?? "–",
        mesin:
          val(r.Mesin) ?? val(r.mesin) ?? val(r.Sheeter) ?? val(r.sheeter) ??
          val(r.NamaMesin) ?? val(r.nama_mesin) ?? val(r.PM) ?? "–",
        sheeter: val(r.Sheeter) ?? val(r.sheeter) ?? "–",
        namaProduk: val(r.NamaProdukPPIC) ?? "Unknown",
        market: val(r.Market) ?? "–",
        // Lokasi: prioritaskan LokasiRoll (sama pola FG Roll), lalu field lokasi lain, fallback Market
        lokasi:
          val(r.LokasiRoll) ??
          val(r.lokasi_roll) ??
          val(r.Lokasi) ??
          val(r.lokasi) ??
          val(r.Location) ??
          val(r.Gudang) ??
          val(r.gudang) ??
          val(r.Warehouse) ??
          val(r.Market) ??
          "–",
        jenis: val(r.Jenis) ?? "–",
        tipe: val(r.Tipe) ?? "–",
        tipePacking: val(r.TipePacking) ?? "–",
        grammature: num(r.Grammature),
        lebar: num(r.Lebar),
        panjang: num(r.Panjang),
        usiaStock: val(r.UsiaStock) ?? "–",
        kategoriSale: val(r.KategoriSale) ?? "–",

        beginPallet,
        beginPack,
        beginKg,
        endPallet,
        endPack,
        endKg,
        stockInPallet,
        stockInPack,
        stockInKg,
        stockOutPallet,
        stockOutPack,
        stockOutKg,

        beginRp,
        endRp,
        inRp,
        outRp,

        inPRD_Pallet,
        inPRD_Pack,
        inPRD_Kg,
        inRET_Pallet,
        inRET_Pack,
        inRET_Kg,
        inUDG_Pallet,
        inUDG_Pack,
        inUDG_Kg,
        outSALE_Pallet,
        outSALE_Pack,
        outSALE_Kg,
        outUDG_Pallet,
        outUDG_Pack,
        outUDG_Kg,
      };
    });
  }, [rawData]);

  // ── Options ──────────────────────────────────────────────
  const produkOptions = useMemo(() => {
    return [...new Set(normalized.map((r) => r.namaProduk))].sort();
  }, [normalized]);

  const mesinOptions = useMemo(() => {
    return [
      ...new Set(
        normalized
          .map((r) => r.mesin || r.sheeter || r.pm)
          .filter((v) => v && v !== "–" && String(v).trim() !== "")
      ),
    ].sort();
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
      if (filterProduk.length > 0 && !filterProduk.includes(r.namaProduk)) return false;
      if (filterMesin.length > 0) {
        const mesinVal = r.mesin || r.sheeter || r.pm;
        if (!filterMesin.includes(mesinVal)) return false;
      }
      if (filterGrammature.length > 0 && !filterGrammature.includes(String(r.grammature))) return false;
      return true;
    });
  }, [normalized, filterProduk, filterMesin, filterGrammature]);

  // Filtered by dropdowns AND date range
  const filteredByDate = useMemo(() => {
    return applyDateFilter(filteredAll);
  }, [filteredAll, applyDateFilter]);

  const getDataFor = useCallback(
    (componentId) => (isDateActive(componentId) ? filteredByDate : filteredAll),
    [isDateActive, filteredByDate, filteredAll]
  );

  // ── Unit helpers ─────────────────────────────────────────
  const qtyLabel =
    qtyUnit === "pack" ? "Pack" :
      qtyUnit === "ton" ? "Ton" : "kg";

  const valLabel = valUnit === "juta" ? "Jt" : "Rp";

  const getQty = useCallback(
    (row, type) => {
      let value = 0;

      if (qtyUnit === "pack") {
        if (type === "begin") value = row.beginPack;
        else if (type === "end") value = row.endPack;
        else if (type === "in") value = row.stockInPack;
        else if (type === "out") value = row.stockOutPack;
      } else {
        // kg atau ton
        if (type === "begin") value = row.beginKg;
        else if (type === "end") value = row.endKg;
        else if (type === "in") value = row.stockInKg;
        else if (type === "out") value = row.stockOutKg;

        if (qtyUnit === "ton") value = value / 1000;
      }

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

  // Format rupiah — selalu tampil, termasuk 0
  // Mode Rupiah: "Rp 1.250.000" | Mode Juta: "Rp 1,3 Jt"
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

  // ── Summary + Balance + Aging > 1 Thn + Pallet count ────────
  // FG: "Aging > 1 Thn". Non-FG: "Expired". Kolom UsiaStock = umur penyimpanan.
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
        beginPallet: 0,
        endPallet: 0,
        inPallet: 0,
        outPallet: 0,
        agedPallet: 0,
      };
    }

    const dates = filteredByDate.map((r) => r.tanggal).filter(Boolean).sort();
    const minDate = startDate && dates.includes(startDate) ? startDate : dates.at(0);  // hari awal
    const maxDate = endDate && dates.includes(endDate) ? endDate : dates.at(-1);       // hari akhir

    // Cek apakah item berumur > 1 tahun (365 hari) dari tanggal referensi (maxDate)
    const isOverOneYear = (item, refDateStr) => {
      if (item.tglLHP && refDateStr) {
        const dLHP = new Date(item.tglLHP);
        const dRef = new Date(refDateStr);
        if (!isNaN(dLHP.getTime()) && !isNaN(dRef.getTime())) {
          const diffDays = (dRef.getTime() - dLHP.getTime()) / (1000 * 60 * 60 * 24);
          if (diffDays >= 365) return true;
        }
      }
      if (item.usiaStock && item.usiaStock !== "–") {
        const numAge = parseFloat(String(item.usiaStock).replace(/[^0-9.]/g, ""));
        if (!isNaN(numAge) && numAge >= 365) return true;
        const s = String(item.usiaStock).toLowerCase();
        if (
          s.includes("> 1 th") ||
          s.includes("> 1 tahun") ||
          s.includes("> 12 bln") ||
          s.includes("> 12 bulan") ||
          s.includes("> 365")
        ) {
          return true;
        }
      }
      return false;
    };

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
    let beginPallet = 0;
    let endPallet = 0;
    let inPallet = 0;
    let outPallet = 0;
    let agedPallet = 0;
    let endKgTotal = 0;

    filteredByDate.forEach((r) => {
      // Begin stock: ambil dari tanggal PERTAMA (hari awal) dalam range
      if (r.tanggal === minDate) {
        begin += getQty(r, "begin");
        beginVal += r.beginRp || 0;
        beginPallet += r.beginPallet || 0;
      }
      // End stock + aging: ambil dari tanggal TERAKHIR (hari akhir) dalam range
      if (r.tanggal === maxDate) {
        const endQ = getQty(r, "end");
        end += endQ;
        endVal += r.endRp || 0;
        endKgTotal += r.endKg || 0;
        endPallet += r.endPallet || 0;
        if (endQ > 0 && isOverOneYear(r, maxDate)) {
          aged += endQ;
          agedVal += r.endRp || 0;
          agedPallet += r.endPallet || 0;
        }
      }
      inQty += getQty(r, "in");
      outQty += getQty(r, "out");
      inVal += r.inRp || 0;
      outVal += r.outRp || 0;
      inPallet += r.stockInPallet || 0;
      outPallet += r.stockOutPallet || 0;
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
      beginPallet,
      endPallet,
      inPallet,
      outPallet,
      agedPallet,
      endKgTotal,
    };
  }, [filteredByDate, getQty]);

  // ── Warehouse Utilization ─────────────────────────────────
  const warehouseUtil = useMemo(() => {
    const cap = wrhCapacity > 0 ? wrhCapacity : 5000;
    const endTon = (summary.endKgTotal || 0) / 1000;
    const pct = cap > 0 ? (endTon / cap) * 100 : 0;
    return { endTon, capacity: cap, pct };
  }, [summary.endKgTotal, wrhCapacity]);

  // ── Chart data ───────────────────────────────────────────
  // Group lokasi: "A1-01", "A1-02" → "A1"
  const groupLokasi = (raw) => {
    if (raw == null || raw === "" || raw === "–") return "Lainnya";
    const s = String(raw).trim();
    const dash = s.indexOf("-");
    if (dash > 0) return s.slice(0, dash).trim() || s;
    return s;
  };

  // ── Helper Satuan Komposisi (diselaraskan dengan filter bagian atas) ──
  const compositionUnitLabel = useMemo(() => {
    if (compositionUnit === "juta") return "Juta Rp";
    if (compositionUnit === "rp") return "Rp";
    if (compositionUnit === "kg") return "kg";
    if (compositionUnit === "pack") return "Pack";
    return "Ton";
  }, [compositionUnit]);

  const getCompositionVal = useCallback(
    (row) => {
      if (compositionUnit === "juta") return (row.endRp || 0) / 1_000_000;
      if (compositionUnit === "rp") return row.endRp || 0;
      if (compositionUnit === "kg") return row.endKg || 0;
      if (compositionUnit === "pack") return row.endPack || 0;
      return (row.endKg || 0) / 1000; // Ton
    },
    [compositionUnit]
  );

  // Komposisi End Stock by Location (horizontal bar)
  // Group: "A1-01","A1-02" → "A1" | satuan = compositionUnit | dibatasi tanggal = endDate (seperti scorecard)
  const locationData = useMemo(() => {
    const data = getDataFor("chart-location");
    const targetDate =
      endDate && data.some((r) => r.tanggal === endDate)
        ? endDate
        : data.map((r) => r.tanggal).filter(Boolean).sort().at(-1);

    const map = {};
    data.forEach((r) => {
      if (targetDate && r.tanggal !== targetDate) return;
      const key = groupLokasi(r.lokasi);
      const v = getCompositionVal(r);
      map[key] = (map[key] || 0) + v;
    });
    return Object.entries(map)
      .map(([label, value]) => ({ label, value: Number(value.toFixed(2)) }))
      .filter((d) => d.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [getDataFor, getCompositionVal, endDate]);

  // Komposisi Stock Aging (1–12 bln) | dibatasi tanggal = endDate (seperti scorecard)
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
      const months = parseAgingMonths(r, refIso);
      const label = agingBucketLabel(months);
      if (!label) return;
      const v = getCompositionVal(r);
      map[label] = (map[label] || 0) + v;
    });
    return AGING_BUCKETS
      .map((name) => ({ name, value: Number((map[name] || 0).toFixed(2)) }))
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
        inRET: 0,
        outSALE: 0,
        outUDG: 0,
        inQty: 0,
        outQty: 0,
      };
    });

    const pick = (pallet, pack, kg) => {
      if (qtyUnit === "pallet") return pallet || 0;
      if (qtyUnit === "pack") return pack || 0;
      const v = kg || 0;
      return qtyUnit === "ton" ? v / 1000 : v;
    };

    data.forEach((r) => {
      if (!r.tanggal || !map[r.tanggal]) return;
      const row = map[r.tanggal];
      row.inPRD += pick(r.inPRD_Pallet, r.inPRD_Pack, r.inPRD_Kg);
      row.inUDG += pick(r.inUDG_Pallet, r.inUDG_Pack, r.inUDG_Kg);
      row.inRET += pick(r.inRET_Pallet, r.inRET_Pack, r.inRET_Kg);
      row.outSALE += pick(r.outSALE_Pallet, r.outSALE_Pack, r.outSALE_Kg);
      row.outUDG += pick(r.outUDG_Pallet, r.outUDG_Pack, r.outUDG_Kg);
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
    dailyMovement.forEach((row) => {
      sumIn += Number(row.inPRD) || 0;
      sumOut += Number(row.outSALE) || 0;
    });
    const n = dailyMovement.length;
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
          title="Rata-rata In PRD per hari dalam periode"
        >
          <span className="text-sky-500 dark:text-sky-400 font-bold uppercase tracking-wide">In PRD</span>
          <span className="tabular-nums text-sky-800 dark:text-sky-200">
            {fmt(movementAvgScores.avgInPRD)}
          </span>
          <span className="text-sky-500/80 dark:text-sky-400/80 font-medium">{perDayLabel}</span>
        </div>
        <div
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/40 text-[9px] sm:text-[10px] font-semibold text-emerald-700 dark:text-emerald-300"
          title="Rata-rata Out SALE per hari dalam periode"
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

  // Komposisi End Stock | dibatasi tanggal = endDate (seperti scorecard)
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
      map[r.namaProduk] = (map[r.namaProduk] || 0) + v;
    });
    return Object.entries(map)
      .map(([name, value]) => ({ name, value: Number(value.toFixed(2)) }))
      .filter((d) => d.value > 0)
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);
  }, [getDataFor, getCompositionVal, endDate]);

  const tableData = useMemo(() => {
    return getDataFor("table-detail");
  }, [getDataFor]);

  // Mobile Filter Drawer/Collapse State
  const [showMobileFilter, setShowMobileFilter] = useState(false);
  const activeFilterCount =
    (filterProduk.length > 0 ? 1 : 0) +
    (filterMesin.length > 0 ? 1 : 0) +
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
                label="Mesin"
                options={mesinOptions}
                selected={filterMesin}
                onChange={setFilterMesin}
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
                    setFilterMesin([]);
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


            {/* Qty: Pack / kg / Ton  (Pallet ditampilkan sebagai badge di SummaryCard) */}
            <div className="flex rounded-lg border border-slate-200 dark:border-[#334155] overflow-hidden text-xs">
              <button
                onClick={() => {
                  setQtyUnit("pack");
                  setCompositionUnit("pack");
                }}
                className={`px-2 py-1 cursor-pointer font-medium transition ${
                  qtyUnit === "pack"
                    ? "bg-brand-blue dark:bg-brand-blue-dark text-white font-semibold"
                    : "bg-slate-50 dark:bg-[#1E293B] text-slate-600 dark:text-[#94A3B8] hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                Pack
              </button>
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
              {tableData.length} baris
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
                    setFilterMesin([]);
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
                label="Mesin"
                options={mesinOptions}
                selected={filterMesin}
                onChange={setFilterMesin}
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
          extra={summary.beginPallet}
        />
        <SummaryCard
          title="Stock In"
          qty={summary.inQty}
          val={summary.inVal}
          qtyLabel={qtyLabel}
          color={summary.inQty < 0 ? "rose" : "blue"}
          formatRupiah={formatRupiah}
          extra={summary.inPallet}
        />
        <SummaryCard
          title="Stock Out"
          qty={summary.outQty}
          val={summary.outVal}
          qtyLabel={qtyLabel}
          color="rose"
          formatRupiah={formatRupiah}
          extra={summary.outPallet}
        />
        <SummaryCard
          title="End Stock"
          qty={summary.endQty}
          val={summary.endVal}
          qtyLabel={qtyLabel}
          color="green"
          formatRupiah={formatRupiah}
          extra={summary.endPallet}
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
          extra={summary.agedQty > 0 ? summary.agedPallet : null}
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
                { key: "inRET", name: "In RET", color: theme === "dark" ? "#FBBF24" : "#F59E0B" },
              ],
              out: [
                { key: "outSALE", name: "Out SALE", color: theme === "dark" ? "#34D399" : "#059669" },
                { key: "outUDG", name: "Out UDG", color: theme === "dark" ? "#818CF8" : "#6366F1" },
              ],
            }}
          />
        }
        pie={
          <DistributionChart
            data={pieData}
            title="Komposisi End Stock"
            subtitle={
              compositionUnit === "juta"
                ? "Proporsi nilai end stock per produk (Juta Rp)"
                : compositionUnit === "rp"
                  ? "Proporsi nilai end stock per produk (Rp)"
                  : compositionUnit === "kg"
                    ? "Proporsi kuantitas end stock per produk (kg)"
                    : compositionUnit === "pack"
                      ? "Proporsi kuantitas end stock per produk (Pack)"
                      : "Proporsi kuantitas end stock per produk (Ton)"
            }
            unit={compositionUnitLabel}
            slotId="chart-pie"
          />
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
                        : compositionUnit === "pack"
                          ? "End stock per lokasi (Pack)"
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
                subtitle={
                  compositionUnit === "juta"
                    ? "Interval 1–12 bln · Juta Rp"
                    : compositionUnit === "rp"
                      ? "Interval 1–12 bln · Rp"
                      : compositionUnit === "kg"
                        ? "Interval 1–12 bln · kg"
                        : compositionUnit === "pack"
                          ? "Interval 1–12 bln · Pack"
                          : "Interval 1–12 bln · Ton"
                }
                unit={compositionUnitLabel}
                slotId="chart-aging"
                height={96}
              />
            </div>
          </div>
        }
        dataTable={
          <DataTable
            data={tableData}
            title="Detail Transaksi FG Sheeter"
            subtitle={
              loading
                ? "Memuat..."
                : `${tableData.length.toLocaleString("id-ID")} baris · ${dateRangeSubtitle}`
            }
            searchKeys={[
              "tanggal", "kodeKemas", "noLHP", "kodeKertas", "namaProduk",
              "mesin", "pm", "market", "lokasi", "jenis", "tipe", "tipePacking",
              "usiaStock", "kategoriSale",
            ]}
            paginate={true}
            defaultPageSize={25}
            pageSizeOptions={[25, 50, 100]}
            columns={[
              { key: "tanggal", label: "Tanggal", type: "text" },
              { key: "kodeKemas", label: "Kode Kemas", type: "code" },
              { key: "namaProduk", label: "Nama Produk", type: "text" },
              { key: "mesin", label: "Mesin", type: "badge", hideDot: true },
              { key: "grammature", label: "Grammature", type: "number" },
              { key: "lebar", label: "Lebar", type: "number" },
              {
                key: "beginKg",
                label: `Begin (${qtyLabel})`,
                type: "custom",
                render: (_, row) => fmtQty(getQty(row, "begin")),
              },
              {
                key: "inPRD_Kg",
                label: `In PRD (${qtyLabel})`,
                type: "custom",
                render: (_, row) => {
                  let v =
                    qtyUnit === "pallet"
                      ? row.inPRD_Pallet
                      : qtyUnit === "pack"
                        ? row.inPRD_Pack
                        : row.inPRD_Kg;
                  if (qtyUnit === "ton") v = v / 1000;
                  return fmtQty(v);
                },
              },
              {
                key: "inRET_Kg",
                label: `In RET (${qtyLabel})`,
                type: "custom",
                render: (_, row) => {
                  let v =
                    qtyUnit === "pallet"
                      ? row.inRET_Pallet
                      : qtyUnit === "pack"
                        ? row.inRET_Pack
                        : row.inRET_Kg;
                  if (qtyUnit === "ton") v = v / 1000;
                  return fmtQty(v);
                },
              },
              {
                key: "inUDG_Kg",
                label: `In UDG (${qtyLabel})`,
                type: "custom",
                render: (_, row) => {
                  let v =
                    qtyUnit === "pallet"
                      ? row.inUDG_Pallet
                      : qtyUnit === "pack"
                        ? row.inUDG_Pack
                        : row.inUDG_Kg;
                  if (qtyUnit === "ton") v = v / 1000;
                  return fmtQty(v);
                },
              },
              {
                key: "outSALE_Kg",
                label: `Out Sale (${qtyLabel})`,
                type: "custom",
                render: (_, row) => {
                  let v =
                    qtyUnit === "pallet"
                      ? row.outSALE_Pallet
                      : qtyUnit === "pack"
                        ? row.outSALE_Pack
                        : row.outSALE_Kg;
                  if (qtyUnit === "ton") v = v / 1000;
                  return fmtQty(v);
                },
              },
              {
                key: "outUDG_Kg",
                label: `Out UDG (${qtyLabel})`,
                type: "custom",
                render: (_, row) => {
                  let v =
                    qtyUnit === "pallet"
                      ? row.outUDG_Pallet
                      : qtyUnit === "pack"
                        ? row.outUDG_Pack
                        : row.outUDG_Kg;
                  if (qtyUnit === "ton") v = v / 1000;
                  return fmtQty(v);
                },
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
  const palletBadgeClass = isBad
    ? "border-red-400/70 bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400"
    : "border-blue-400/70 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400";

  const palletText =
    typeof extra === "number"
      ? (Math.abs(extra) < 0.0001 ? 0 : extra).toLocaleString("id-ID", { maximumFractionDigits: 0 })
      : String(extra ?? "").replace(/\s*Pallet$/i, "");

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

      {/* Badge jumlah Pallet — sama pola dengan ROLL di FG Roll */}
      {extra != null && extra !== "" && !isEmpty && (
        <div
          className={`mt-1.5 inline-flex max-w-full items-center justify-center px-2 sm:px-2.5 py-0.5 rounded-full border text-[9px] sm:text-[10px] font-bold uppercase tracking-wide shadow-xs truncate ${palletBadgeClass}`}
          title="Jumlah Pallet"
        >
          <span className="tabular-nums">{palletText}</span>
          <span className="ml-1">PALLET</span>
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