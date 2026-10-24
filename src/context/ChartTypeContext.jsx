import React, { createContext, useContext, useState, useCallback } from "react";

/**
 * ChartTypeContext — state global untuk ganti tipe chart dari Topbar.
 *
 * Alur:
 *  1. Page mendaftarkan chart lewat registerChartSlots([...])
 *  2. User pilih "chart mana" di Topbar → setActiveSlot(id)
 *  3. User pilih "jenis chart" → setChartType(slotId, type)
 *  4. SwitchableChart membaca override via getChartType(slotId, defaultType)
 */

const ChartTypeContext = createContext(null);

/** Jenis chart ala Looker Studio (subset yang relevan + siap render) */
export const CHART_TYPE_OPTIONS = [
  // ── Bar ──
  { id: "stacked_bar",     label: "Stacked Bar",     group: "Bar",      icon: "📊", status: "ready" },
  { id: "grouped_bar",     label: "Grouped Bar",     group: "Bar",      icon: "📊", status: "ready" },
  { id: "bar",             label: "Bar Chart",   group: "Bar",      icon: "📊", status: "ready" },
  { id: "100_stacked_bar", label: "100% Stacked Bar",               group: "Bar",      icon: "📊", status: "ready" },
  { id: "horizontal_bar",  label: "Horizontal Bar",                 group: "Bar",      icon: "📶", status: "ready" },
  // ── Line / Area ──
  { id: "line",            label: "Line Chart",                     group: "Line",     icon: "📈", status: "ready" },
  { id: "smooth_line",     label: "Smooth Line",                    group: "Line",     icon: "📈", status: "ready" },
  { id: "area",            label: "Area Chart",                     group: "Line",     icon: "🌊", status: "ready" },
  { id: "stacked_area",    label: "Stacked Area",                   group: "Line",     icon: "🌊", status: "ready" },
  { id: "100_stacked_area",label: "100% Stacked Area",              group: "Line",     icon: "🌊", status: "ready" },
  // ── Combo ──
  { id: "combo",           label: "Combo (Bar + Line)",             group: "Combo",    icon: "🔀", status: "ready" },
  { id: "combo_area",      label: "Combo (Area + Line)",            group: "Combo",    icon: "🔀", status: "ready" },
  // ── Pie ──
  { id: "pie",             label: "Pie Chart",                      group: "Pie",      icon: "🥧", status: "ready" },
  { id: "donut",           label: "Donut Chart",                    group: "Pie",      icon: "🍩", status: "ready" },
  { id: "pie_bar",         label: "Pie → Horizontal Bar",           group: "Pie",      icon: "📊", status: "ready" },
  // ── Ranking / Table ──
  { id: "ranking_bar",     label: "Ranking Bar",                    group: "Ranking",  icon: "📊", status: "ready" },
  { id: "ranking_table",   label: "Ranking Table",                  group: "Ranking",  icon: "📋", status: "ready" },
  { id: "table",           label: "Data Table",                     group: "Table",    icon: "🗂", status: "ready" },
];

/** Kategori slot → tipe yang diizinkan (hanya yang cocok dengan bentuk data) */
export const SLOT_ALLOWED_TYPES = {
  movement: [
    "stacked_bar", "grouped_bar", "bar", "100_stacked_bar",
    "line", "smooth_line", "area", "stacked_area", "100_stacked_area",
    "horizontal_bar",
  ],
  trend: [
    "combo", "combo_area", "line", "smooth_line", "bar", "grouped_bar", "area",
  ],
  pie: [
    "pie", "donut", "pie_bar",
    "horizontal_bar", "bar", "ranking_bar", "ranking_table", "table",
  ],
  ranking: [
    "ranking_bar", "ranking_table", "horizontal_bar", "bar", "table",
    "pie", "donut",
  ],
  stacked: ["stacked_bar", "grouped_bar", "bar", "100_stacked_bar", "line", "area"],
  default: [
    "bar", "stacked_bar", "grouped_bar", "line", "area", "combo", "pie", "donut", "horizontal_bar",
  ],
};

export function ChartTypeProvider({ children }) {
  // slots: [{ id, label, category, defaultType }] — didaftarkan per page
  const [slots, setSlots] = useState([]);
  // activeSlot: id chart yang sedang dipilih di Topbar (null = belum pilih)
  const [activeSlot, setActiveSlot] = useState(null);
  // overrides: { [slotId]: chartTypeId }
  const [overrides, setOverrides] = useState({});

  const registerChartSlots = useCallback((list) => {
    setSlots(Array.isArray(list) ? list : []);
    setActiveSlot(null); // reset setiap pindah halaman
  }, []);

  const setChartType = useCallback((slotId, typeId) => {
    if (!slotId) return;
    setOverrides((prev) => ({ ...prev, [slotId]: typeId }));
  }, []);

  const getChartType = useCallback(
    (slotId, defaultType = "bar") => {
      if (!slotId) return defaultType;
      return overrides[slotId] ?? defaultType;
    },
    [overrides]
  );

  const clearOverride = useCallback((slotId) => {
    setOverrides((prev) => {
      const next = { ...prev };
      delete next[slotId];
      return next;
    });
  }, []);

  return (
    <ChartTypeContext.Provider
      value={{
        slots,
        registerChartSlots,
        activeSlot,
        setActiveSlot,
        overrides,
        setChartType,
        getChartType,
        clearOverride,
      }}
    >
      {children}
    </ChartTypeContext.Provider>
  );
}

export function useChartType() {
  const ctx = useContext(ChartTypeContext);
  if (!ctx) throw new Error("useChartType must be used inside <ChartTypeProvider>");
  return ctx;
}