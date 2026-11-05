import React from "react";

/**
 * Shared color palette — color-blind friendly, profesional.
 * Gunakan array ini di semua chart untuk konsistensi warna.
 */
export const CHART_COLORS = [
  "#119BDE", // brand-blue (primary)
  "#11984B", // brand-green (accent)
  "#38BDF8", // brand-blue-dark / sky
  "#4ADE80", // brand-green-dark
  "#f59e0b", // amber
  "#f43f5e", // rose
  "#8b5cf6", // purple
  "#06b6d4", // cyan
];

/** Gradient End Stock by Quality: biru → toska → hijau → last merah */
export const QUALITY_COLORS = [
  "#119BDE", // biru
  "#14B8A6", // toska
  "#11984B", // hijau
  "#22C55E", // hijau muda
  "#F59E0B", // amber (opsional jika >4)
  "#EF4444", // merah (selalu dipakai di item terakhir)
];

/** Ambil warna quality: index terakhir selalu merah */
export function qualityColorAt(index, total, palette = QUALITY_COLORS) {
  if (total <= 0) return palette[0];
  if (index === total - 1) return "#EF4444"; // last = merah
  const mid = palette.slice(0, -1); // tanpa merah
  return mid[index % mid.length];
}

/** Warna per gudang */
export const GUDANG_COLORS = {
  "GDG-A": "#0ea5e9",
  "GDG-B": "#8b5cf6",
  "GDG-C": "#f97316",
};

/**
 * Palet warna material/item terkurasi (High contrast, modern, accessible)
 */
export const CHEMICAL_PALETTE = [
  "#2563EB", // Blue 600
  "#059669", // Emerald 600
  "#D97706", // Amber 600
  "#7C3AED", // Violet 600
  "#DC2626", // Red 600
  "#0891B2", // Cyan 600
  "#DB2777", // Pink 600
  "#4F46E5", // Indigo 600
  "#16A34A", // Green 600
  "#EA580C", // Orange 600
  "#9333EA", // Purple 600
  "#0D9488", // Teal 600
  "#E11D48", // Rose 600
  "#0284C7", // Sky 600
  "#65A30D", // Lime 600
  "#475569", // Slate 600
];

/**
 * Hash string deterministik untuk mapping ID / nama item ke integer
 */
export function hashString(str = "") {
  let hash = 0;
  const s = String(str || "").trim();
  for (let i = 0; i < s.length; i++) {
    hash = (hash << 5) - hash + s.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

/**
 * Fallback warna HSL dinamis dengan Golden Ratio Hue Distribution
 */
export function generateFallbackHSL(hash) {
  const goldenRatio = 0.618033988749895;
  const hue = Math.floor(((hash * goldenRatio) % 1) * 360);
  return `hsl(${hue}, 68%, 48%)`;
}

/**
 * Mengambil warna deterministik konsisten berdasarkan key item (kodebrng / nama / lokasi)
 * Menjamin key yang sama akan selalu menghasilkan warna yang sama di chart manapun.
 */
export function getItemColor(key, palette = CHEMICAL_PALETTE) {
  if (!key && key !== 0) return "#94A3B8";
  const strKey = String(key).trim();
  const hash = hashString(strKey);
  return palette[hash % palette.length];
}

/**
 * React Hook untuk menghasilkan color map sinkron lintas beberapa dataset sekaligus
 */
export function useItemColorMap(datasets = [], keyField = "kodebrng", palette = CHEMICAL_PALETTE) {
  return React.useMemo(() => {
    const uniqueKeys = new Set();
    datasets.forEach((dataset) => {
      if (Array.isArray(dataset)) {
        dataset.forEach((item) => {
          if (item) {
            const val =
              item[keyField] ??
              item.kodebrng ??
              item.kdbrg ??
              item.itemid ??
              item.name ??
              item.label;
            if (val) uniqueKeys.add(String(val).trim());
          }
        });
      }
    });

    const sortedKeys = Array.from(uniqueKeys).sort();
    const map = new Map();

    sortedKeys.forEach((key, index) => {
      if (index < palette.length) {
        map.set(key, palette[index % palette.length]);
      } else {
        const hash = hashString(key);
        map.set(key, generateFallbackHSL(hash));
      }
    });

    const getColor = (key) => {
      const cleanKey = String(key || "").trim();
      if (map.has(cleanKey)) return map.get(cleanKey);
      const fallbackHash = hashString(cleanKey);
      return palette[fallbackHash % palette.length];
    };

    return {
      getColor,
      colorMap: Object.fromEntries(map),
      registeredKeys: sortedKeys,
    };
  }, [datasets, keyField, palette]);
}


/** Format angka ribuan */
export const fmt = (n) =>
  typeof n === "number"
    ? n.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : n;

/** Format angka ribuan singkat (1.2K, 3.4M) */
export const fmtShort = (n) => {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
};

export const MONTHS_SHORT_ID = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Ags","Sep","Okt","Nov","Des"];
export const MONTHS_LONG_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

export function normalizeMonthName(m) {
  if (!m) return "";
  const low = String(m).toLowerCase().trim();
  if (low.startsWith("jan")) return "Jan";
  if (low.startsWith("feb")) return "Feb";
  if (low.startsWith("mar")) return "Mar";
  if (low.startsWith("apr")) return "Apr";
  if (low.startsWith("mei") || low.startsWith("may")) return "Mei";
  if (low.startsWith("jun")) return "Jun";
  if (low.startsWith("jul")) return "Jul";
  if (low.startsWith("ag") || low.startsWith("au")) return "Ags";
  if (low.startsWith("sep")) return "Sep";
  if (low.startsWith("ok") || low.startsWith("oc")) return "Okt";
  if (low.startsWith("nov")) return "Nov";
  if (low.startsWith("des") || low.startsWith("dec")) return "Des";
  return m.slice(0, 3);
}

export function normalizeMonthLong(m) {
  if (!m) return "";
  const low = String(m).toLowerCase().trim();
  if (low.startsWith("jan")) return "Januari";
  if (low.startsWith("feb")) return "Februari";
  if (low.startsWith("mar")) return "Maret";
  if (low.startsWith("apr")) return "April";
  if (low.startsWith("mei") || low.startsWith("may")) return "Mei";
  if (low.startsWith("jun")) return "Juni";
  if (low.startsWith("jul")) return "Juli";
  if (low.startsWith("ag") || low.startsWith("au")) return "Agustus";
  if (low.startsWith("sep")) return "September";
  if (low.startsWith("ok") || low.startsWith("oc")) return "Oktober";
  if (low.startsWith("nov")) return "November";
  if (low.startsWith("des") || low.startsWith("dec")) return "Desember";
  return m;
}

/** Format YYYY-MM-DD ke "D Mon" contoh: "1 Jan", "15 Ags" */
export function fmtChartDate(iso) {
  if (!iso) return "–";
  const parts = String(iso).slice(0, 10).split("-");
  if (parts.length < 3) return String(iso);
  const d = parseInt(parts[2], 10);
  const m = parseInt(parts[1], 10);
  return `${d} ${MONTHS_SHORT_ID[m - 1] || ""}`;
}

/**
 * Teks subtitle chart menurut grouping + rentang tanggal.
 * Mobile-first: singkat.
 * - day   → nama bulan (atau "Jan – Sep 2026" kalau lintas bulan)
 * - week  → "per Minggu"
 * - month → "per Bulan"
 * - year  → "per Tahun"
 */
export function getGroupingSubtitle(groupBy, startDate, endDate) {
  const g = groupBy || "day";
  if (g === "week") return "per Minggu";
  if (g === "month") return "per Bulan";
  if (g === "quarter") return "per Kuartal";
  if (g === "year") return "per Tahun";

  // day → tampilkan bulan dari rentang
  if (!startDate || !endDate) return "";
  const [sy, sm] = String(startDate).slice(0, 10).split("-").map(Number);
  const [ey, em] = String(endDate).slice(0, 10).split("-").map(Number);
  if (!sy || !sm || !ey || !em) return "";

  const startName = MONTHS_LONG_ID[sm - 1];

  if (sy === ey && sm === em) {
    return `${startName} ${sy}`;
  }
  if (sy === ey) {
    return `${MONTHS_SHORT_ID[sm - 1]} – ${MONTHS_SHORT_ID[em - 1]} ${sy}`;
  }
  return `${MONTHS_SHORT_ID[sm - 1]} ${sy} – ${MONTHS_SHORT_ID[em - 1]} ${ey}`;
}

/**
 * Mengambil nama bulan tunggal yang diletakkan di tengah bawah sumbu X (contoh: "Agustus")
 */
export function getChartMonthLabel(data) {
  if (!data || data.length === 0) return "";
  const monthsFound = [];

  data.forEach((d) => {
    const raw = String(d?.date || d?.tanggal || d?.label || "");
    const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) {
      const mIdx = parseInt(isoMatch[2], 10) - 1;
      const mName = MONTHS_LONG_ID[mIdx];
      if (mName && !monthsFound.includes(mName)) {
        monthsFound.push(mName);
      }
    } else {
      const partsMatch = raw.match(/^(\d{1,2})[\s\-_/\n]+([A-Za-z]+)/);
      if (partsMatch) {
        const mName = normalizeMonthLong(partsMatch[2]);
        if (mName && !monthsFound.includes(mName)) {
          monthsFound.push(mName);
        }
      }
    }
  });

  if (monthsFound.length === 0) return "";
  if (monthsFound.length === 1) return monthsFound[0];
  return monthsFound.join(" – ");
}

/**
 * Tick sumbu X:
 * - Day: angka tanggal (1–31)
 * - Week: W1, W2, …
 * - Month: Jan, Feb, …
 * Font mengecil kalau banyak titik.
 */
export function CustomDateTick({ x, y, payload, theme, dataLength = 31 }) {
  if (!payload || payload.value == null) return null;
  const raw = String(payload.value);
  const isDark = theme === "dark";
  const primaryColor = isDark ? "#94A3B8" : "#64748B";

  let displayText = raw;

  // ISO: 2026-08-15 → "15"
  const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    displayText = String(parseInt(isoMatch[3], 10));
  } else if (/^W(?:eek)?\s*\d+$/i.test(raw)) {
    // "W1" / "Week 1" → "1" (kata Week dihapus biar tidak numpuk)
    const num = raw.match(/\d+/)?.[0];
    displayText = num || raw;
  } else {
    // "15 Ags" / "Jan 2026" → ambil bagian depan yang singkat
    const dayOnly = raw.match(/^(\d{1,2})(?:\s|$)/);
    if (dayOnly) {
      displayText = dayOnly[1];
    } else {
      // Month label: "Jan 2026" → "Jan"
      const mon = raw.match(/^([A-Za-z]{3})/);
      displayText = mon ? mon[1] : raw.slice(0, 6);
    }
  }

  const fontSize =
    dataLength > 40 ? 7 :
    dataLength > 28 ? 8 :
    dataLength > 16 ? 9 :
    10;

  return React.createElement(
    "g",
    { transform: `translate(${x},${y})` },
    React.createElement(
      "text",
      {
        x: 0,
        y: 0,
        dy: 9,
        textAnchor: "middle",
        fill: primaryColor,
        fontSize,
        fontWeight: 600,
      },
      displayText
    )
  );
}

/**
 * Menghasilkan array string tanggal YYYY-MM-DD berurutan dari startIso s/d endIso.
 * Berguna untuk memastikan seluruh tanggal dalam periode (misal 30 hari, bulan lalu, bulan ini)
 * selalu ada di grafik walaupun tidak ada transaksi pada hari tertentu.
 */
export function getDatesInRange(startIso, endIso) {
  if (!startIso || !endIso) return [];
  const [sy, sm, sd] = String(startIso).slice(0, 10).split("-").map((v) => parseInt(v, 10));
  const [ey, em, ed] = String(endIso).slice(0, 10).split("-").map((v) => parseInt(v, 10));
  if (!sy || !sm || !sd || !ey || !em || !ed) return [];

  const start = new Date(sy, sm - 1, sd);
  const end = new Date(ey, em - 1, ed);
  if (start > end) return [];

  const dates = [];
  const cur = new Date(start);
  while (cur <= end) {
    const y = cur.getFullYear();
    const m = String(cur.getMonth() + 1).padStart(2, "0");
    const d = String(cur.getDate()).padStart(2, "0");
    dates.push(`${y}-${m}-${d}`);
    cur.setDate(cur.getDate() + 1);
  }
  return dates;
}

/**
 * Mengelompokkan array data chart berdasarkan groupBy: "day" | "week" | "month".
 *
 * Input: data[] — tiap item HARUS punya field `date` (YYYY-MM-DD).
 *   Semua field numerik akan dijumlahkan.
 *   Field non-numerik (string) tidak diagregasi.
 *
 * - "day"  : tidak ada agregasi, label tetap seperti biasa (D Mon).
 * - "week" : minggu dihitung dari startDate. Minggu-1 = hari pertama date range.
 *            Label: "W1 (1-7 Jan)", "W2 (8-14 Jan)", dst.
 * - "month": kelompok per bulan. Label: "Jan 2026", "Feb 2026", dst.
 *
 * @param {Array} data  - Array objek chart, tiap item punya `date` (ISO) dan field numerik.
 * @param {"day"|"week"|"month"} groupBy
 * @param {string} startDate - ISO YYYY-MM-DD awal date range (dipakai untuk perhitungan minggu).
 * @param {string[]} sumKeys  - Daftar key yang harus dijumlahkan (numerik). Jika kosong, semua key angka akan dijumlahkan.
 * @returns {Array} Data yang telah diagregasi dengan field `date`, `label`, dan key numerik.
 */
export function aggregateByGrouping(data, groupBy, startDate, sumKeys = []) {
  if (!data || data.length === 0) return [];
  if (groupBy === "day") return data;

  // Tentukan key numerik secara otomatis jika sumKeys kosong
  const allNumericKeys = sumKeys.length > 0
    ? sumKeys
    : Object.keys(data[0] || {}).filter(
        (k) => k !== "date" && k !== "label" && typeof data[0][k] === "number"
      );

  const groups = {};

  data.forEach((item) => {
    const iso = item.date;
    if (!iso) return;

    let groupKey = "";
    let groupLabel = "";

    if (groupBy === "week") {
      // Hitung minggu ke-N dari startDate
      const refDate = startDate
        ? new Date(startDate)
        : new Date(data[0]?.date || iso);
      refDate.setHours(0, 0, 0, 0);
      const curDate = new Date(iso);
      curDate.setHours(0, 0, 0, 0);
      const diffDays = Math.floor((curDate - refDate) / 86400000);
      const weekNum = Math.floor(diffDays / 7) + 1;
      groupKey = `W${weekNum}`;
      groupLabel = `Week ${weekNum}`;
    } else if (groupBy === "month") {
      const parts = iso.slice(0, 7).split("-");
      const y = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10);
      groupKey = `${y}-${String(m).padStart(2, "0")}`;
      groupLabel = `${MONTHS_SHORT_ID[m - 1]} ${y}`;
    } else if (groupBy === "quarter") {
      const parts = iso.slice(0, 7).split("-");
      const y = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10);
      const q = Math.floor((m - 1) / 3) + 1;
      groupKey = `${y}-Q${q}`;
      groupLabel = `Q${q} ${y}`;
    } else if (groupBy === "year") {
      const y = parseInt(iso.slice(0, 4), 10);
      groupKey = String(y);
      groupLabel = String(y);
    }

    if (!groups[groupKey]) {
      groups[groupKey] = { date: groupKey, label: groupLabel, _count: 0 };
      allNumericKeys.forEach((k) => {
        groups[groupKey][k] = 0;
      });
    }
    allNumericKeys.forEach((k) => {
      groups[groupKey][k] += typeof item[k] === "number" ? item[k] : 0;
    });
    groups[groupKey]._count += 1;
  });

  // Urutkan berdasarkan groupKey
  return Object.values(groups)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
    .map(({ _count, ...rest }) => rest);
}

