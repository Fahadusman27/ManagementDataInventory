import { apiUrl, authFetch } from "../../../config/api";

export function toIsoDate(v) {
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

export function val(v) {
  if (v == null) return null;
  if (typeof v === "object" && "Valid" in v) {
    return v.Valid
      ? (v.String ?? v.Float64 ?? v.Int64 ?? (v.Time ? toIsoDate(v.Time) : null) ?? null)
      : null;
  }
  return v;
}

export function num(v) {
  if (v == null) return 0;
  if (typeof v === "object" && "Valid" in v) {
    return v.Valid ? Number(v.Float64 ?? v.Int64 ?? v.String ?? 0) || 0 : 0;
  }
  const n = Number(val(v));
  return isNaN(n) ? 0 : n;
}

// ── Client-side In-Memory Cache ─────────────────────────────
export const clientCache = new Map();

export async function fetchStockBarang({ startDate, endDate, tipe, signal, force = false }) {
  const cacheKey = `${startDate}_${endDate}_${tipe}`;
  if (!force && clientCache.has(cacheKey)) {
    return clientCache.get(cacheKey);
  }

  if (force) {
    // Bersihkan cache backend jika user klik refresh manual
    await authFetch("/api/v1/cache/clear", { method: "POST" }).catch(() => { });
  }

  const params = new URLSearchParams({
    startDate,
    endDate,
    ...(force ? { refresh: "true" } : {}),
  });

  const res = await authFetch(`/api/v1/stock/${tipe}?${params}`, { signal });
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

export function normalizeStockData(rawData, tipe, defaultUnit = "ton") {
  const isChem = tipe === "K";

  return (rawData || []).map((r, idx) => {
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
    const ItemID = val(r.ItemID ?? r.ItemId ?? r.KdBrg) ?? "–";
    const NamaRM = val(r.Nama ?? r.NmBrg) ?? "–";
    const TipeRM = val(r.Tipe) ?? "B";
    const GroupPPIC = val(r.GroupPPIC ?? r.group) ?? "–";
    const SafetyStockRM = num(r.SafetyStock);
    const FlagSafetyStockRM = num(r.FlagSafetyStock);
    const DeptID_SPI = val(r.DeptID_SPI ?? r.DeptID) ?? "–";
    const BeginStock_Unit = num(r.BeginStock_Unit ?? r.BeginStock);
    const InBPB_Unit = num(r.InBPB_Unit ?? r.InBPBP_Unit ?? r.InBPB ?? r.InBPBP);
    const InBPB_Rp = num(r.InBPB_Rp ?? r.InBPBP_Rp);
    const InNota_Unit = num(r.InNota_Unit ?? r.InNota);
    const InRET_Unit = num(r.InRET_Unit ?? r.InRET);
    const InRET_Rp = num(r.InRET_Rp);
    const OutUSE_Unit = num(r.OutUSE_Unit ?? r.OutUSE);
    const OutNota_Unit = num(r.OutNota_Unit ?? r.OutNota);
    const EndStock_Unit = num(r.EndStock_Unit ?? r.EndStock);
    const Aging_1_6Month = num(r.Aging_1_6Month);
    const Aging_7_12Month = num(r.Aging_7_12Month);
    const Aging_Over1Year = num(r.Aging_Over1Year ?? ((tipe === "R" || tipe === "A") ? r.Aging_Over6Month : 0));
    const Aging_Undefined = num(r.Aging_Undefined);
    const Aging_1_6MonthRp = num(r.Aging_1_6MonthRp);
    const Aging_7_12MonthRp = num(r.Aging_7_12MonthRp);
    const Aging_Over1YearRp = num(r.Aging_Over1YearRp ?? r.Aging_Over1YearhRp ?? ((tipe === "R" || tipe === "A") ? r.Aging_Over6MonthRp : 0));
    const Aging_UndefinedRp = num(r.Aging_UndefinedRp);

    // Finishing Material (P) Aging Fields
    const Aging_1_2Month = num(r.Aging_1_2Month);
    const Aging_3_6Month = num(r.Aging_3_6Month);
    const Aging_Over6Month = num(r.Aging_Over6Month);
    const Aging_1_2MonthRp = num(r.Aging_1_2MonthRp);
    const Aging_3_6MonthRp = num(r.Aging_3_6MonthRp);
    const Aging_Over6MonthRp = num(r.Aging_Over6MonthRp);

    // Fuel (R) Aging Fields
    const Aging_7_9Month = num(r.Aging_7_9Month);
    const Aging_10_12Month = num(r.Aging_10_12Month);
    const Aging_7_9MonthRp = num(r.Aging_7_9MonthRp);
    const Aging_10_12MonthRp = num(r.Aging_10_12MonthRp);

    // General Material (A) Aging Fields
    const rawAging1_9 = num(r.Aging_1_9Month);
    const rawAging1_9Rp = num(r.Aging_1_9MonthRp);
    const Aging_1_9Month = rawAging1_9 > 0 ? rawAging1_9 : (tipe === "A" ? num(r.Aging_1_2Month) + num(r.Aging_3_6Month) : 0);
    const Aging_1_9MonthRp = rawAging1_9Rp > 0 ? rawAging1_9Rp : (tipe === "A" ? num(r.Aging_1_2MonthRp) + num(r.Aging_3_6MonthRp) : 0);

    // Spareparts (S) InBPBP & Aging Fields
    const InBPBP_Unit = num(r.InBPBP_Unit ?? r.InBPB_Unit);
    const Aging_1_3Month = num(r.Aging_1_3Month);
    const Aging_4_6Month = num(r.Aging_4_6Month);
    const Aging_1_3MonthRp = num(r.Aging_1_3MonthRp);
    const Aging_4_6MonthRp = num(r.Aging_4_6MonthRp);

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
      InBPB: InBPBP,
      InBPB_Rp: InBPBP_Rp,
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

      // Fuel (R) Aging Fields
      Aging_7_9Month,
      Aging_10_12Month,
      Aging_7_9MonthRp,
      Aging_10_12MonthRp,

      // General Material (A) Aging Fields
      Aging_1_9Month,
      Aging_1_9MonthRp,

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
}
