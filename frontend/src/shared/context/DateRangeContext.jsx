import React, { createContext, useContext, useState, useCallback, useMemo, useEffect, useRef } from "react";

// ── Helpers ────────────────────────────────────────────────
/** Format a Date to "YYYY-MM-DD" string (local time). */
export function toISO(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** 
 * Menghitung rentang tanggal default sesuai aturan:
 * 1. Jika hari ini BUKAN tanggal 1:
 *    - DariTanggal   = tanggal 1 bulan berjalan
 *    - SampaiTanggal = kemarin (H - 1)
 * 2. Jika hari ini TEPAT tanggal 1:
 *    - DariTanggal   = tanggal 1 bulan sebelumnya
 *    - SampaiTanggal = akhir bulan sebelumnya
 */
export function defaultRange() {
  const now = new Date();
  const currentDate = now.getDate();

  if (currentDate === 1) {
    // Tanggal 1: tanggal 1 bulan sebelumnya s/d akhir bulan sebelumnya
    const startOfPrevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfPrevMonth = new Date(now.getFullYear(), now.getMonth(), 0);
    return {
      startDate: toISO(startOfPrevMonth),
      endDate: toISO(endOfPrevMonth),
    };
  } else {
    // Bukan tanggal 1: tanggal 1 bulan berjalan s/d kemarin
    const startOfCurrentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    return {
      startDate: toISO(startOfCurrentMonth),
      endDate: toISO(yesterday),
    };
  }
}

// ── Context ────────────────────────────────────────────────
const DateRangeContext = createContext(null);

/**
 * Provider that wraps the whole app.
 *
 * Exposes:
 *   { startDate, endDate, setDateRange }         — rentang tanggal
 *   { filterTarget, setFilterTarget }             — ID komponen yang ditarget, atau "all"
 *   { filterTargetOptions, setFilterTargetOptions } — opsi dropdown, didaftarkan oleh setiap Page
 *
 * filterTarget === "all"          → semua komponen bereaksi terhadap filter tanggal
 * filterTarget === "chart_stok"   → HANYA komponen dengan componentId="chart_stok" yang bereaksi
 *
 * setFilterTargetOptions([{ id: "chart_stok", label: "Stok per Kategori" }, ...])
 *   → Dipanggil oleh Page saat mount untuk mengisi opsi dropdown
 */
export function DateRangeProvider({ children }) {
  const isPPIC = false;

  // ── Baseline Date range state ──
  const [baseRange, setBaseRange] = useState(() => {
    try {
      const stored = sessionStorage.getItem("dateRange");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.startDate && parsed.endDate) return parsed;
      }
    } catch { /* ignore */ }
    return defaultRange();
  });

  // ── Target Ranges Map: { [targetId]: { startDate, endDate } } ──
  const [targetRanges, setTargetRanges] = useState({});

  // ── Filter target state ──
  // "all" = berlaku untuk semua komponen; string lain = hanya komponen dengan ID tersebut
  const [filterTarget, setFilterTargetRaw] = useState("all");

  const setFilterTarget = useCallback(
    (targetId) => {
      if (isPPIC) {
        setFilterTargetRaw("all");
      } else {
        setFilterTargetRaw(targetId ?? "all");
      }
    },
    [isPPIC]
  );

  // ── Active range (yang ditampilkan & diedit di DateRangePicker saat ini) ──
  const effectiveFilterTarget = isPPIC ? "all" : filterTarget;

  const activeRange =
    effectiveFilterTarget !== "all" && targetRanges[effectiveFilterTarget]
      ? targetRanges[effectiveFilterTarget]
      : baseRange;

  const setDateRange = useCallback(
    ({ startDate, endDate }) => {
      const next = { startDate, endDate };
      if (isPPIC || filterTarget === "all") {
        setBaseRange(next);
        setTargetRanges({}); // Reset target overrides when setting global base range
        try {
          sessionStorage.setItem("dateRange", JSON.stringify(next));
        } catch { /* ignore */ }
      } else {
        // Set override HANYA untuk target yang dipilih saat ini
        setTargetRanges((prev) => ({
          ...prev,
          [filterTarget]: next,
        }));
      }
    },
    [isPPIC, filterTarget]
  );

  const resetTargetRange = useCallback(
    (targetId) => {
      const id = targetId ?? filterTarget;
      if (isPPIC || !id || id === "all") {
        const def = defaultRange();
        setBaseRange(def);
        setTargetRanges({});
        try {
          sessionStorage.setItem("dateRange", JSON.stringify(def));
        } catch { /* ignore */ }
      } else {
        setTargetRanges((prev) => {
          const next = { ...prev };
          delete next[id];
          return next;
        });
      }
    },
    [isPPIC, filterTarget]
  );

  const getDateRangeFor = useCallback(
    (componentId) => {
      if (!isPPIC && componentId && targetRanges[componentId]) {
        return targetRanges[componentId];
      }
      return baseRange;
    },
    [isPPIC, targetRanges, baseRange]
  );

  const hasTargetRange = useCallback(
    (componentId) => {
      if (isPPIC) return false;
      return Boolean(componentId && targetRanges[componentId]);
    },
    [isPPIC, targetRanges]
  );

  // ── Chart grouping: day | week | month | year ──
  const [chartGroupBy, setChartGroupBy] = useState(() => {
    try {
      return sessionStorage.getItem("chartGroupBy") || "day";
    } catch {
      return "day";
    }
  });

  const setChartGroupByPersist = useCallback((val) => {
    setChartGroupBy(val);
    try {
      sessionStorage.setItem("chartGroupBy", val);
    } catch { /* ignore */ }
  }, []);

  // ── Filter target options (didaftarkan oleh setiap Page saat mount) ──
  const [filterTargetOptions, setFilterTargetOptions] = useState([]);

  // Saat page berganti, reset target ke "all" dan bersihkan targetRanges lama
  const registerPageFilters = useCallback((options) => {
    setFilterTargetOptions(options ?? []);
    setFilterTargetRaw("all");
    setTargetRanges({});
  }, []);

  return (
    <DateRangeContext.Provider
      value={{
        // Active date range (untuk DateRangePicker)
        startDate: activeRange.startDate,
        endDate: activeRange.endDate,
        // Base & target ranges
        baseRange,
        targetRanges: isPPIC ? {} : targetRanges,
        getDateRangeFor,
        hasTargetRange,
        setDateRange,
        resetTargetRange,
        // Chart grouping
        chartGroupBy,
        setChartGroupBy: setChartGroupByPersist,
        // Filter target
        filterTarget: effectiveFilterTarget,
        setFilterTarget,
        isTargetFilterMaintenance: isPPIC,
        // Options management
        filterTargetOptions,
        registerPageFilters,
      }}
    >
      {children}
    </DateRangeContext.Provider>
  );
}

/** Hook — throws if used outside provider. */
export function useDateRange() {
  const ctx = useContext(DateRangeContext);
  if (!ctx) throw new Error("useDateRange must be used inside <DateRangeProvider>");
  return ctx;
}

/**
 * Hook helper untuk digunakan di dalam setiap komponen data (chart/tabel).
 *
 * @param {string} componentId - ID unik komponen ini (harus cocok dengan opsi di filterTargetOptions)
 * @returns {{ isActive: boolean, startDate: string, endDate: string }}
 *   isActive = true  → komponen ini HARUS bereaksi terhadap filter tanggal
 *   isActive = false → komponen ini mengabaikan filter, gunakan data default/full
 *
 * Contoh penggunaan:
 *   const { isActive, startDate, endDate } = useDateFilter("chart_stok");
 *   useEffect(() => {
 *     if (isActive) fetch(`/api?start=${startDate}&end=${endDate}`);
 *     else          fetch(`/api`);          // tanpa filter tanggal
 *   }, [isActive, startDate, endDate]);
 */
export function useDateFilter(componentId) {
  const { getDateRangeFor, hasTargetRange, filterTarget } = useDateRange();
  const range = getDateRangeFor(componentId);
  const isTargeted = filterTarget === componentId || hasTargetRange(componentId);
  return { ...range, isActive: true, isTargeted };
}

/**
 * Mengambil dan menyimpan data terpisah per rentang tanggal unik (baseRange + targetRanges)
 * sehingga mengubah tanggal pada satu target tidak memengaruhi kartu/komponen lain.
 */
export function useScopedRangesData(fetchFn) {
  const { baseRange, targetRanges, getDateRangeFor } = useDateRange();
  const [cacheState, setCacheState] = useState(() => ({ fn: fetchFn, map: {} }));
  const [loadingCount, setLoadingCount] = useState(0);
  const [error, setError] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const forceRef = useRef(false);

  const effectiveMap = useMemo(
    () => (cacheState.fn === fetchFn ? cacheState.map : {}),
    [cacheState, fetchFn]
  );
  const effectiveMapRef = useRef(effectiveMap);
  effectiveMapRef.current = effectiveMap;

  const activeRanges = useMemo(() => {
    const uniq = new Map();
    const add = (r) => {
      if (r?.startDate && r?.endDate) {
        uniq.set(`${r.startDate}_${r.endDate}`, { startDate: r.startDate, endDate: r.endDate });
      }
    };
    add(baseRange);
    Object.values(targetRanges || {}).forEach(add);
    return Array.from(uniq.entries());
  }, [baseRange, targetRanges]);

  useEffect(() => {
    const isForce = forceRef.current;
    forceRef.current = false;

    const toFetch = activeRanges.filter(([key]) => isForce || !effectiveMapRef.current[key]);
    if (toFetch.length === 0) return;

    const controller = new AbortController();
    setLoadingCount((c) => c + 1);
    setError(null);

    Promise.all(
      toFetch.map(([key, range]) =>
        fetchFn({
          startDate: range.startDate,
          endDate: range.endDate,
          signal: controller.signal,
          force: isForce,
        }).then((res) => [key, res])
      )
    )
      .then((entries) => {
        if (controller.signal.aborted) return;
        setCacheState((prev) => ({
          fn: fetchFn,
          map: {
            ...(prev.fn === fetchFn ? prev.map : {}),
            ...Object.fromEntries(entries),
          },
        }));
      })
      .catch((err) => {
        if (err?.name !== "AbortError") {
          setError(err?.message ?? "Gagal mengambil data");
        }
      })
      .finally(() => {
        setLoadingCount((c) => Math.max(0, c - 1));
      });

    return () => controller.abort();
  }, [activeRanges, fetchFn, refreshTick]);

  const reload = useCallback((force = false) => {
    forceRef.current = force;
    setRefreshTick((t) => t + 1);
  }, []);

  const getResultFor = useCallback(
    (componentId) => {
      const range = getDateRangeFor(componentId);
      const rangeKey = `${range.startDate}_${range.endDate}`;
      return {
        range,
        rangeKey,
        result: effectiveMap[rangeKey] ?? null,
      };
    },
    [getDateRangeFor, effectiveMap]
  );

  return {
    rangeCache: effectiveMap,
    activeRanges,
    loading: loadingCount > 0,
    error,
    reload,
    getResultFor,
    baseRange,
  };
}

