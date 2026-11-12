import { getItemColor } from "../../../shared/components/charts/chartUtils";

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

export function getExpiredStatusBadge(status) {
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

export const CHEMICAL_LOCATION_COLORS = {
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

export const CHEMICAL_EXPIRY_CONFIG = {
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
};

