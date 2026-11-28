/**
 * SwitchableChart — ganti tipe dari Topbar.
 * Kalau tipe tidak cocok dengan data → banner kuning + fallback.
 */
import React, { useState, useEffect, useMemo } from "react";
import {
  BarChart, Bar, Cell, LineChart, Line, AreaChart, Area,
  ComposedChart, PieChart, Pie,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  ReferenceLine, LabelList,
} from "recharts";
import { AlertTriangle } from "lucide-react";
import { CHART_COLORS, fmtShort, CustomDateTick, aggregateByGrouping } from "./charts/chartUtils";
import ChartCard from "./charts/ChartCard";
import { useTheme } from "../context/ThemeContext";

/** Angka spesifik (bukan singkatan K/M) untuk tooltip & legend */
function fmtExact(n) {
  const v = Math.abs(Number(n) || 0);
  return v.toLocaleString("id-ID", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

const SharedTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white/95 dark:bg-[#1E293B]/95 backdrop-blur-sm border border-slate-200 dark:border-[#334155] rounded-lg p-1.5 shadow-xl min-w-[110px] max-w-[220px] animate-fade-in">
      <div className="text-[8px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8] mb-1 truncate">{label}</div>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-1.5 text-[9px] mb-0.5 last:mb-0 min-w-0">
          <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: p.color ?? p.fill }} />
          <span className="text-slate-600 dark:text-[#94A3B8] flex-1 truncate">{p.name}</span>
          <span className="font-bold text-slate-800 dark:text-[#F8FAFC] tabular-nums flex-shrink-0 text-[9px]">
            {fmtExact(p.value)}
          </span>
        </div>
      ))}
    </div>
  );
};

/**
 * Legend Movement: baris 1 = In (atas chart), baris 2 = Out (bawah chart).
 * Bullet Out tidak ikut menumpuk di atas.
 */
function MovementLegend({ payload, series }) {
  if (!payload?.length) return null;
  const inKeys = new Set((series?.in || []).map((s) => s.key));
  const outKeys = new Set((series?.out || []).map((s) => s.key));
  const isOut = (entry) => {
    const dk = entry.dataKey ?? entry.value;
    if (outKeys.has(dk)) return true;
    if (inKeys.has(dk)) return false;
    const n = String(entry.value || entry.dataKey || "").toLowerCase();
    return n.includes("out") || n.includes("bawah") || n.includes("sale") || n.includes("bon");
  };
  const tops = payload.filter((e) => !isOut(e));
  const bottoms = payload.filter((e) => isOut(e));
  const chip = (entry) => (
    <span
      key={String(entry.value || entry.dataKey)}
      className="inline-flex items-center gap-0.5 text-[8px] text-slate-600 dark:text-[#94A3B8] whitespace-nowrap"
    >
      <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: entry.color }} />
      <span className="font-medium">{entry.value}</span>
    </span>
  );
  // Satu baris horizontal; mobile: scroll horizontal jika overflow
  return (
    <div className="w-full overflow-x-auto overflow-y-hidden pt-0.5 pb-0.5">
      <div className="flex flex-nowrap items-center justify-start sm:justify-center gap-x-1.5 min-w-min px-0.5">
        {tops.length > 0 && (
          <>
            <span className="text-[7px] font-bold uppercase tracking-wide text-slate-400 dark:text-[#64748B] flex-shrink-0">In</span>
            {tops.map(chip)}
          </>
        )}
        {tops.length > 0 && bottoms.length > 0 && (
          <span className="text-slate-300 dark:text-slate-600 flex-shrink-0 text-[8px]">|</span>
        )}
        {bottoms.length > 0 && (
          <>
            <span className="text-[7px] font-bold uppercase tracking-wide text-slate-400 dark:text-[#64748B] flex-shrink-0">Out</span>
            {bottoms.map(chip)}
          </>
        )}
      </div>
    </div>
  );
}

/** Banner: data / tipe tidak mendukung */
function UnsupportedTypeBanner({ requestedLabel, fallbackLabel }) {
  return (
    <div className="mb-3 flex items-start gap-2.5 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40 px-3 py-2.5 text-xs text-amber-800 dark:text-amber-200">
      <AlertTriangle size={14} className="flex-shrink-0 mt-0.5 text-amber-500" />
      <div className="min-w-0">
        <p className="font-semibold leading-snug">
          Data tidak mendukung tipe &quot;{requestedLabel}&quot;
        </p>
        <p className="text-amber-700/80 dark:text-amber-300/80 mt-0.5 leading-snug">
          Menampilkan <span className="font-semibold">{fallbackLabel}</span> sebagai fallback.
          Pilih tipe lain dari Topbar (tanpa badge &quot;soon&quot;).
        </p>
      </div>
    </div>
  );
}

/** Empty state terpusat untuk semua card chart yang tidak memiliki data pada periode filter */
export function ChartEmptyState({ message = "Tidak ada data untuk periode ini", minHeight = 120 }) {
  return (
    <div
      className="flex-1 w-full h-full flex flex-col items-center justify-center text-center p-4 my-auto"
      style={{ minHeight }}
    >
      <p className="text-[11px] text-slate-400 dark:text-[#64748B] italic leading-relaxed max-w-xs mx-auto">
        {message}
      </p>
    </div>
  );
}

function RankingTableView({ data, colors, valueLabel = "Nilai", total: totalProp }) {
  const sorted = [...data].sort((a, b) => b.value - a.value);
  const total =
    totalProp ?? sorted.reduce((s, r) => s + (Number(r.value) || 0), 0);
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-[#334155]">
      <table className="w-full text-xs">
        <thead>
          <tr className="bg-slate-50 dark:bg-slate-800/60 text-left">
            <th className="px-2 sm:px-3 py-2 font-semibold text-slate-500 dark:text-[#94A3B8] uppercase tracking-wider w-7">#</th>
            <th className="px-2 sm:px-3 py-2 font-semibold text-slate-500 dark:text-[#94A3B8] uppercase tracking-wider">Item</th>
            <th className="px-2 sm:px-3 py-2 font-semibold text-slate-500 dark:text-[#94A3B8] uppercase tracking-wider text-right whitespace-nowrap">{valueLabel}</th>
            <th className="px-2 sm:px-3 py-2 font-semibold text-slate-500 dark:text-[#94A3B8] uppercase tracking-wider w-24 sm:w-28">Proporsi</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((row, i) => {
            const val = Number(row.value) || 0;
            const pct =
              total > 0
                ? ((val / total) * 100).toLocaleString("id-ID", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })
                : "0,00";
            const label = row.name ?? row.label ?? "–";
            return (
              <tr key={i} className="border-t border-slate-200 dark:border-[#334155] hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition">
                <td className="px-2 sm:px-3 py-1.5 font-bold tabular-nums text-slate-400 dark:text-[#94A3B8]">{i + 1}</td>
                <td className="px-2 sm:px-3 py-1.5 font-medium text-slate-800 dark:text-[#F8FAFC] truncate max-w-[120px] sm:max-w-[180px]" title={label}>{label}</td>
                <td className={`px-2 sm:px-3 py-1.5 text-right font-bold tabular-nums text-slate-800 dark:text-[#F8FAFC] ${Math.abs(val) >= 10000 ? "text-[10px] sm:text-xs" : ""}`}>
                  {val.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td className="px-2 sm:px-3 py-1.5">
                  <div className="flex items-center gap-1.5">
                    <div className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(100, Number(pct.replace(",", ".")))}%`, background: row.color || colors[i % colors.length] }} />
                    </div>
                    <span className="text-slate-500 dark:text-[#94A3B8] w-12 text-right tabular-nums text-[10px]">{pct}%</span>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
        {total > 0 && (
          <tfoot>
            <tr className="border-t-2 border-slate-200 dark:border-[#334155] bg-slate-50/80 dark:bg-slate-800/40">
              <td className="px-2 sm:px-3 py-1.5" colSpan={2}>
                <span className="font-bold text-slate-600 dark:text-[#94A3B8] uppercase tracking-wide text-[10px]">Total</span>
              </td>
              <td className={`px-2 sm:px-3 py-1.5 text-right font-bold tabular-nums text-slate-800 dark:text-[#F8FAFC] ${Math.abs(total) >= 10000 ? "text-[10px] sm:text-xs" : ""}`}>
                {total.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </td>
              <td className="px-2 sm:px-3 py-1.5 text-right text-[10px] font-semibold text-slate-500 dark:text-[#94A3B8]">
                100,00%
              </td>
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

// ── 1. MovementChart ───────────────────────────────────────
export function MovementChart({
  data = [],
  dataKeys: _dataKeys = ["inQty", "outQty"],
  colors = [CHART_COLORS[0], CHART_COLORS[1]],
  xKey = "label",
  title,
  subtitle,
  height = 100,
  slotId = "chart-movement",
  series = null, // ← { in: [...], out: [...] }
  groupBy = "day",   // "day" | "week" | "month"
  startDate = null,  // ISO string, dipakai untuk perhitungan minggu
  actions = null,    // score badge di header (Avg In PRD / Out SALE, dll.)
  emptyMessage,
}) {
  const { theme } = useTheme();
  const type = "stacked";
  const showWarning = false;
  const optMeta = null;
  const FALLBACK_LABEL = "";

  // ── Agregasi berdasarkan groupBy ────────────────────────
  const groupedData = useMemo(() => {
    return aggregateByGrouping(data, groupBy, startDate);
  }, [data, groupBy, startDate]);

  const hasData = useMemo(() => {
    if (!groupedData || !groupedData.length) return false;
    return groupedData.some((row) => {
      if (series && (series.in?.length || series.out?.length)) {
        const inHas = (series.in || []).some((s) => Math.abs(Number(row[s.key]) || 0) > 0);
        const outHas = (series.out || []).some((s) => Math.abs(Number(row[s.key]) || 0) > 0);
        if (inHas || outHas) return true;
      }
      return (
        Math.abs(Number(row.inQty) || 0) > 0 ||
        Math.abs(Number(row.outQty) || 0) > 0 ||
        Math.abs(Number(row.totalMovement) || 0) > 0 ||
        Math.abs(Number(row.inTotal) || 0) > 0 ||
        Math.abs(Number(row.outTotal) || 0) > 0
      );
    });
  }, [groupedData, series]);

  const inColor = colors[0] ?? "#119BDE";
  const outColor = colors[1] ?? "#EF4444";
  const gridStroke = theme === "dark" ? "#334155" : "#E2E8F0";
  const zeroStroke = theme === "dark" ? "#475569" : "#94a3b8";
  const cursorFill = theme === "dark" ? "rgba(148,163,184,0.08)" : "rgba(148,163,184,0.06)";
  const n = groupedData?.length || 0;

  // Day banyak (>31 / lintas bulan) → interval biar tidak numpuk
  // Week / Month biasanya sedikit → tampil semua
  const xInterval =
    n <= 16 ? 0 :
      n <= 31 ? 0 :
        n <= 45 ? 1 :
          n <= 62 ? 2 :
            3;

  const axisProps = {
    tick: <CustomDateTick theme={theme} dataLength={n} />,
    axisLine: false,
    tickLine: false,
    interval: xInterval,
    minTickGap: 2,
    height: 18,
  };

  const renderXAxis = () => (
    <XAxis dataKey={xKey} {...axisProps} />
  );

  const useSeries = series && (series.in?.length || series.out?.length);

  // 1. Data Stacked (In Positif ke Atas, Out Negatif ke Bawah)
  const stackedData = React.useMemo(() => {
    if (!useSeries) {
      return groupedData.map((row) => ({
        ...row,
        inQty: Math.abs(Number(row.inQty) || 0),
        outQty: -Math.abs(Number(row.outQty) || 0),
      }));
    }
    return groupedData.map((row) => {
      const next = { ...row };
      (series.out || []).forEach(({ key }) => {
        next[key] = -Math.abs(Number(row[key]) || 0);
      });
      (series.in || []).forEach(({ key }) => {
        next[key] = Math.abs(Number(row[key]) || 0);
      });
      return next;
    });
  }, [groupedData, series, useSeries]);

  // 2. Data Positive (Untuk Grouped Bar Berdampingan & Single Bar 1 Batang)
  const positiveData = React.useMemo(() => {
    return groupedData.map((row) => {
      const next = { ...row };
      let inTotal = 0;
      let outTotal = 0;
      if (useSeries) {
        (series.in || []).forEach(({ key }) => {
          const v = Math.abs(Number(row[key]) || 0);
          next[key] = v;
          inTotal += v;
        });
        (series.out || []).forEach(({ key }) => {
          const v = Math.abs(Number(row[key]) || 0);
          next[key] = v;
          outTotal += v;
        });
      } else {
        inTotal = Math.abs(Number(row.inQty) || 0);
        outTotal = Math.abs(Number(row.outQty) || 0);
        next.inQty = inTotal;
        next.outQty = outTotal;
      }
      next.totalMovement = inTotal + outTotal;
      next.inTotal = inTotal;
      next.outTotal = outTotal;
      return next;
    });
  }, [groupedData, series, useSeries]);

  // 3. Data Persentase (Untuk 100% Stacked Bar & 100% Stacked Area)
  const pctData = React.useMemo(() => {
    return groupedData.map((row) => {
      const next = { ...row };
      let inTotal = 0;
      let outTotal = 0;
      if (useSeries) {
        (series.in || []).forEach(({ key }) => { inTotal += Math.abs(Number(row[key]) || 0); });
        (series.out || []).forEach(({ key }) => { outTotal += Math.abs(Number(row[key]) || 0); });
      } else {
        inTotal = Math.abs(Number(row.inQty) || 0);
        outTotal = Math.abs(Number(row.outQty) || 0);
      }
      const sum = inTotal + outTotal;
      next.inPct = sum > 0 ? Number(((inTotal / sum) * 100).toFixed(1)) : 0;
      next.outPct = sum > 0 ? Number(((outTotal / sum) * 100).toFixed(1)) : 0;
      next.inRaw = inTotal;
      next.outRaw = outTotal;
      return next;
    });
  }, [groupedData, series, useSeries]);


  const renderChart = () => {
    // ── Opsi A: Stacked Bar (Dua Batang Atas Bawah Sejajar) ──
    if (type === "stacked") {
      return (
        <BarChart data={stackedData} margin={{ top: 4, right: 8, left: -8, bottom: 4 }} maxBarSize={22} stackOffset="sign">
          <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
          {renderXAxis()}
          <YAxis tickFormatter={(v) => fmtShort(Math.abs(v))} tick={{ fill: theme === "dark" ? "#94A3B8" : "#64748B", fontSize: 8 }} axisLine={false} tickLine={false} width={38} />
          <Tooltip
            content={<SharedTooltip />}
            formatter={(value, name) => [Number(Math.abs(value)).toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 }), name]}
            cursor={{ fill: cursorFill }}
          />
          <Legend
            wrapperStyle={{ paddingTop: 2, fontSize: 8, width: "100%" }}
            content={(props) => <MovementLegend {...props} series={series} />}
          />
          <ReferenceLine y={0} stroke={zeroStroke} strokeWidth={1} />
          {useSeries ? (
            <>
              {(series.in || []).map((s, i, arr) => (
                <Bar
                  key={s.key}
                  dataKey={s.key}
                  name={s.name}
                  stackId="movement"
                  fill={s.color}
                  radius={i === arr.length - 1 ? [3, 3, 0, 0] : [0, 0, 0, 0]}
                />
              ))}
              {(series.out || []).map((s, i, arr) => (
                <Bar
                  key={s.key}
                  dataKey={s.key}
                  name={s.name}
                  stackId="movement"
                  fill={s.color}
                  radius={i === arr.length - 1 ? [0, 0, 3, 3] : [0, 0, 0, 0]}
                />
              ))}
            </>
          ) : (
            <>
              <Bar dataKey="inQty" name="Stock In (Atas)" stackId="movement" fill={inColor} radius={[3, 3, 0, 0]} />
              <Bar dataKey="outQty" name="Stock Out (Bawah)" stackId="movement" fill={outColor} radius={[0, 0, 3, 3]} />
            </>
          )}
        </BarChart>
      );
    }

    // ── Opsi B: Grouped Bar (Dua Batang Berdiri Berdampingan Menjulang ke Atas) ──
    if (type === "grouped") {
      return (
        <BarChart data={positiveData} margin={{ top: 4, right: 8, left: -12, bottom: 4 }} maxBarSize={18}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
          {renderXAxis()}
          <YAxis tickFormatter={fmtShort} tick={{ fill: theme === "dark" ? "#94A3B8" : "#64748B", fontSize: 8 }} axisLine={false} tickLine={false} width={38} />
          <Tooltip
            content={<SharedTooltip />}
            formatter={(value, name) => [Number(value).toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 }), name]}
            cursor={{ fill: cursorFill }}
          />
          <Legend wrapperStyle={{ paddingTop: 2, fontSize: 8 }} />
          {useSeries ? (
            <>
              {(series.in || []).map((s) => (
                <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color} radius={[3, 3, 0, 0]} />
              ))}
              {(series.out || []).map((s) => (
                <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color} radius={[3, 3, 0, 0]} />
              ))}
            </>
          ) : (
            <>
              <Bar dataKey="inQty" name="Stock In" fill={inColor} radius={[3, 3, 0, 0]} />
              <Bar dataKey="outQty" name="Stock Out" fill={outColor} radius={[3, 3, 0, 0]} />
            </>
          )}
        </BarChart>
      );
    }

    // ── Opsi C: Bar Chart Standar (Hanya 1 Batang Tunggal Menjulang ke Atas) ──
    if (type === "bar") {
      return (
        <BarChart data={positiveData} margin={{ top: 4, right: 8, left: -12, bottom: 4 }} maxBarSize={22}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
          {renderXAxis()}
          <YAxis tickFormatter={fmtShort} tick={{ fill: theme === "dark" ? "#94A3B8" : "#64748B", fontSize: 8 }} axisLine={false} tickLine={false} width={38} />
          <Tooltip
            content={<SharedTooltip />}
            formatter={(value, name) => [Number(value).toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 }), name]}
            cursor={{ fill: cursorFill }}
          />
          <Legend wrapperStyle={{ paddingTop: 2, fontSize: 8 }} />
          <Bar
            dataKey="totalMovement"
            name="Total Aktivitas (In + Out)"
            fill={inColor}
            radius={[3, 3, 0, 0]}
          />
        </BarChart>
      );
    }

    // ── Opsi D: 100% Stacked Bar (Menumpuk Penuh 100%) ──
    if (type === "100_stacked") {
      return (
        <BarChart data={pctData} margin={{ top: 4, right: 8, left: -12, bottom: 4 }} maxBarSize={22}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
          {renderXAxis()}
          <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fill: theme === "dark" ? "#94A3B8" : "#64748B", fontSize: 8 }} axisLine={false} tickLine={false} width={38} />
          <Tooltip
            content={<SharedTooltip />}
            formatter={(value, name) => [`${value}%`, name]}
            cursor={{ fill: cursorFill }}
          />
          <Legend wrapperStyle={{ paddingTop: 2, fontSize: 8 }} />
          <Bar dataKey="inPct" name="Stock In (%)" stackId="pct" fill={inColor} />
          <Bar dataKey="outPct" name="Stock Out (%)" stackId="pct" fill={outColor} radius={[3, 3, 0, 0]} />
        </BarChart>
      );
    }

    // ── Opsi E: Horizontal Bar ──
    if (type === "horizontal") {
      return (
        <BarChart data={positiveData} layout="vertical" margin={{ top: 4, right: 8, left: 44, bottom: 0 }} maxBarSize={14}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
          <XAxis type="number" tickFormatter={fmtShort} tick={{ fill: theme === "dark" ? "#94A3B8" : "#64748B", fontSize: 8 }} axisLine={false} tickLine={false} />
          <YAxis dataKey={xKey} type="category" tick={{ fill: theme === "dark" ? "#94A3B8" : "#64748B", fontSize: 8 }} axisLine={false} tickLine={false} width={44} />
          <Tooltip content={<SharedTooltip />} cursor={{ fill: cursorFill }} />
          <Legend wrapperStyle={{ paddingTop: 2, fontSize: 8 }} />
          <Bar dataKey="inQty" name="Stock In" fill={inColor} radius={[0, 3, 3, 0]} />
          <Bar dataKey="outQty" name="Stock Out" fill={outColor} radius={[0, 3, 3, 0]} />
        </BarChart>
      );
    }

    // ── Opsi F: Line & Smooth Line ──
    if (type === "line" || type === "smooth") {
      return (
        <LineChart data={positiveData} margin={{ top: 4, right: 8, left: -12, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
          {renderXAxis()}
          <YAxis tickFormatter={fmtShort} tick={{ fill: theme === "dark" ? "#94A3B8" : "#64748B", fontSize: 8 }} axisLine={false} tickLine={false} width={38} />
          <Tooltip content={<SharedTooltip />} />
          <Legend wrapperStyle={{ paddingTop: 2, fontSize: 8 }} />
          <Line type={type === "smooth" ? "monotone" : "linear"} dataKey="inQty" name="Stock In"
            stroke={inColor} strokeWidth={2} dot={false} activeDot={{ r: 3.5 }} />
          <Line type={type === "smooth" ? "monotone" : "linear"} dataKey="outQty" name="Stock Out"
            stroke={outColor} strokeWidth={2} dot={false} activeDot={{ r: 3.5 }} />
        </LineChart>
      );
    }

    // ── Opsi G: 100% Stacked Area ──
    if (type === "100_stacked_area") {
      return (
        <AreaChart data={pctData} margin={{ top: 4, right: 8, left: -12, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
          {renderXAxis()}
          <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fill: theme === "dark" ? "#94A3B8" : "#64748B", fontSize: 8 }} axisLine={false} tickLine={false} width={38} />
          <Tooltip content={<SharedTooltip />} formatter={(value, name) => [`${value}%`, name]} />
          <Legend wrapperStyle={{ paddingTop: 2, fontSize: 8 }} />
          <Area dataKey="inPct" name="Stock In (%)" stroke={inColor} strokeWidth={2} fill={inColor} fillOpacity={0.4} stackId="a" />
          <Area dataKey="outPct" name="Stock Out (%)" stroke={outColor} strokeWidth={2} fill={outColor} fillOpacity={0.4} stackId="a" />
        </AreaChart>
      );
    }

    // ── Opsi H: Area & Stacked Area ──
    return (
      <AreaChart data={positiveData} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
        <defs>
          <linearGradient id="mvmt-in" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={inColor} stopOpacity={0.35} />
            <stop offset="95%" stopColor={inColor} stopOpacity={0} />
          </linearGradient>
          <linearGradient id="mvmt-out" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={outColor} stopOpacity={0.35} />
            <stop offset="95%" stopColor={outColor} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
        {renderXAxis()}
        <YAxis tickFormatter={fmtShort} tick={{ fill: theme === "dark" ? "#94A3B8" : "#64748B", fontSize: 8 }} axisLine={false} tickLine={false} width={38} />
        <Tooltip content={<SharedTooltip />} />
        <Legend wrapperStyle={{ paddingTop: 2, fontSize: 8 }} />
        <Area dataKey="inQty" name="Stock In" stroke={inColor} strokeWidth={2}
          fill="url(#mvmt-in)" stackId={type === "stacked_area" ? "a" : undefined} />
        <Area dataKey="outQty" name="Stock Out" stroke={outColor} strokeWidth={2}
          fill="url(#mvmt-out)" stackId={type === "stacked_area" ? "a" : undefined} />
      </AreaChart>
    );
  };

  return (
    <ChartCard title={title} subtitle={subtitle} actions={actions}>
      {showWarning && (
        <UnsupportedTypeBanner requestedLabel={optMeta?.label || ext} fallbackLabel={FALLBACK_LABEL} />
      )}
      {!hasData ? (
        <ChartEmptyState message={emptyMessage || "Tidak ada data pergerakan untuk periode ini"} minHeight={height} />
      ) : (
        <ResponsiveContainer width="100%" height={height}>{renderChart()}</ResponsiveContainer>
      )}
    </ChartCard>
  );
}

// ── 2. TrendChart ──────────────────────────────────────────
export function TrendChart({
  data = [],
  barKeys = ["changeQty"],
  lineKeys = ["endQty"],
  xKey = "label",
  colors = CHART_COLORS,
  title,
  subtitle,
  dualAxis = true,
  height = 100,
  slotId = "chart-trend",
  groupBy = "day",   // "day" | "week" | "month"
  startDate = null,
  emptyMessage,
}) {
  const { theme } = useTheme();
  const type = "combo";
  const showWarning = false;
  const optMeta = null;
  const FALLBACK_LABEL = "";

  // ── Agregasi berdasarkan groupBy ────────────────────────
  const groupedData = useMemo(() => {
    return aggregateByGrouping(data, groupBy, startDate);
  }, [data, groupBy, startDate]);

  const hasData = useMemo(() => {
    if (!groupedData || !groupedData.length) return false;
    const allKeys = [...barKeys, ...lineKeys];
    return groupedData.some((row) =>
      allKeys.some((k) => Math.abs(Number(row[k]) || 0) > 0)
    );
  }, [groupedData, barKeys, lineKeys]);

  const gridStroke = theme === "dark" ? "#334155" : "#E2E8F0";
  const cursorFill = theme === "dark" ? "rgba(148,163,184,0.08)" : "rgba(148,163,184,0.06)";
  const n = groupedData?.length || 0;

  // Day banyak (>31 / lintas bulan) → interval biar tidak numpuk
  // Week / Month biasanya sedikit → tampil semua
  const xInterval =
    n <= 16 ? 0 :
      n <= 31 ? 0 :
        n <= 45 ? 1 :
          n <= 62 ? 2 :
            3;

  const axisProps = {
    tick: <CustomDateTick theme={theme} dataLength={n} />,
    axisLine: false,
    tickLine: false,
    interval: xInterval,
    minTickGap: 2,
    height: 18,
  };

  const renderXAxis = () => (
    <XAxis dataKey={xKey} {...axisProps} />
  );

  const renderChart = () => {
    if (type === "line" || type === "smooth") {
      return (
        <LineChart data={groupedData} margin={{ top: 4, right: 8, left: -12, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
          {renderXAxis()}
          <YAxis tickFormatter={fmtShort} tick={{ fill: theme === "dark" ? "#94A3B8" : "#64748B", fontSize: 8 }} axisLine={false} tickLine={false} width={38} />
          <Tooltip content={<SharedTooltip />} />
          <Legend wrapperStyle={{ paddingTop: 2, fontSize: 8 }} />
          {[...barKeys, ...lineKeys].map((k, i) => (
            <Line key={k} type={type === "smooth" ? "monotone" : "linear"} dataKey={k}
              stroke={colors[i % colors.length]} strokeWidth={2} dot={false} activeDot={{ r: 3.5 }} />
          ))}
        </LineChart>
      );
    }
    if (type === "area") {
      return (
        <AreaChart data={groupedData} margin={{ top: 4, right: 8, left: -12, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
          {renderXAxis()}
          <YAxis tickFormatter={fmtShort} tick={{ fill: theme === "dark" ? "#94A3B8" : "#64748B", fontSize: 8 }} axisLine={false} tickLine={false} width={38} />
          <Tooltip content={<SharedTooltip />} />
          <Legend wrapperStyle={{ paddingTop: 2, fontSize: 8 }} />
          {[...barKeys, ...lineKeys].map((k, i) => (
            <Area key={k} dataKey={k} stroke={colors[i % colors.length]} strokeWidth={2} fill={colors[i % colors.length]} fillOpacity={0.3} />
          ))}
        </AreaChart>
      );
    }
    if (type === "bar" || type === "grouped") {
      return (
        <BarChart data={groupedData} margin={{ top: 4, right: 8, left: -12, bottom: 4 }} maxBarSize={22}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
          {renderXAxis()}
          <YAxis tickFormatter={fmtShort} tick={{ fill: theme === "dark" ? "#94A3B8" : "#64748B", fontSize: 8 }} axisLine={false} tickLine={false} width={38} />
          <Tooltip content={<SharedTooltip />} cursor={{ fill: cursorFill }} />
          <Legend wrapperStyle={{ paddingTop: 2, fontSize: 8 }} />
          {barKeys.map((k, i) => (
            <Bar key={k} dataKey={k} fill={colors[i % colors.length]} radius={[3, 3, 0, 0]} />
          ))}
        </BarChart>
      );
    }
    return (
      <ComposedChart data={groupedData} margin={{ top: 4, right: dualAxis ? 28 : 8, left: -12, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
        {renderXAxis()}
        <YAxis yAxisId="left" tickFormatter={fmtShort} tick={{ fill: theme === "dark" ? "#94A3B8" : "#64748B", fontSize: 8 }} axisLine={false} tickLine={false} width={38} />
        {dualAxis && (
          <YAxis yAxisId="right" orientation="right" tickFormatter={fmtShort} tick={{ fill: theme === "dark" ? "#94A3B8" : "#64748B", fontSize: 8 }} axisLine={false} tickLine={false} width={38} />
        )}
        <Tooltip content={<SharedTooltip />} cursor={{ fill: cursorFill }} />
        <Legend wrapperStyle={{ paddingTop: 2, fontSize: 8 }} />
        {barKeys.map((k, i) => (
          <Bar key={k} dataKey={k} yAxisId="left" fill={colors[i % colors.length]} radius={[3, 3, 0, 0]} maxBarSize={22} />
        ))}
        {lineKeys.map((k, i) => (
          <Line key={k} type="monotone" dataKey={k} yAxisId={dualAxis ? "right" : "left"}
            stroke={colors[(barKeys.length + i) % colors.length]} strokeWidth={2}
            dot={{ r: 2.5, strokeWidth: 0 }} activeDot={{ r: 4 }} />
        ))}
      </ComposedChart>
    );
  };


  return (
    <ChartCard title={title} subtitle={subtitle}>
      {showWarning && (
        <UnsupportedTypeBanner requestedLabel={optMeta?.label || ext} fallbackLabel={FALLBACK_LABEL} />
      )}
      {!hasData ? (
        <ChartEmptyState message={emptyMessage || "Tidak ada data tren untuk periode ini"} minHeight={height} />
      ) : (
        <ResponsiveContainer width="100%" height={height}>{renderChart()}</ResponsiveContainer>
      )}
    </ChartCard>
  );
}

// ── 3. DistributionChart ───────────────────────────────────
function fmtCompVal(v, unit) {
  const n = Number(v) || 0;
  const s = n.toLocaleString("id-ID", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return unit ? `${s} ${unit}` : s;
}

/** Label di dalam slice dinonaktifkan — keterangan persen tidak diperlukan */
function InnerPctLabel({ cx, cy, midAngle, innerRadius, outerRadius, percent }) {
  // Satu angka persen di dalam slice (hindari dua angka / label ganda)
  if (percent == null || percent < 0.04) return null; // sembunyikan slice < 4%
  const RADIAN = Math.PI / 180;
  const radius = innerRadius + (outerRadius - innerRadius) * 0.55;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  const pct = Math.round(percent * 100);
  return (
    <text
      x={x}
      y={y}
      fill="#fff"
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={9}
      fontWeight={700}
      style={{ textShadow: "0 1px 2px rgba(0,0,0,0.35)" }}
    >
      {pct}%
    </text>
  );
}

/**
 * Batasi data komposisi: Top N + Lainnya (agar pie & keterangan selalu muat 1 layar)
 */
function limitCompositionRows(data, maxItems = 5) {
  const sorted = [...(data || [])]
    .filter((d) => (Number(d.value) || 0) > 0)
    .sort((a, b) => b.value - a.value);
  if (sorted.length <= maxItems) return sorted;
  const top = sorted.slice(0, maxItems - 1);
  const rest = sorted.slice(maxItems - 1);
  const otherVal = rest.reduce((s, r) => s + (Number(r.value) || 0), 0);
  return [...top, { name: `Lainnya (${rest.length})`, value: otherVal }];
}

/**
 * Panel keterangan tetap (max 6 baris) — tanpa scroll, nama lengkap + nilai (tanpa %)
 */
function CompositionRankPanel({ data, colors, total: totalProp, onItemClick = null, selectedLabel = null }) {
  if (!data?.length) return null;
  const total = totalProp ?? data.reduce((s, r) => s + (Number(r.value) || 0), 0);
  return (
    <div className="flex flex-col justify-center gap-0.5 min-w-0 w-full sm:w-[48%] sm:max-w-[220px] flex-shrink-0">
      {data.map((row, i) => {
        const value = Number(row.value) || 0;
        const pct = total > 0
          ? ((value / total) * 100 > 0 && (value / total) * 100 < 0.5 ? "<1" : Math.round((value / total) * 100))
          : 0;
        const isSelected = selectedLabel != null && selectedLabel === row.name;
        return (
          <div
            key={`${row.name}-${i}`}
            onClick={onItemClick ? () => onItemClick(row.name) : undefined}
            className={`flex items-center gap-1.5 text-[9px] sm:text-[10px] leading-tight min-w-0 px-1 py-0.5 rounded transition ${
              onItemClick ? "cursor-pointer" : ""
            } ${
              isSelected
                ? "bg-brand-blue/15 font-bold"
                : onItemClick
                  ? "hover:bg-slate-100 dark:hover:bg-slate-800"
                  : ""
            }`}
          >
            <span
              className="w-2 h-2 rounded-full flex-shrink-0"
              style={{ background: row.color || colors[i % colors.length] }}
            />
            <span
              className="flex-1 min-w-0 truncate font-medium text-slate-700 dark:text-[#E2E8F0]"
              title={row.name}
            >
              {row.name}
            </span>
            <span className="tabular-nums font-bold text-slate-500 dark:text-[#94A3B8] flex-shrink-0 w-8 text-right">
              {pct}%
            </span>
            <span className="tabular-nums font-bold text-slate-800 dark:text-[#F8FAFC] flex-shrink-0">
              {fmtCompVal(value, null)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** Tooltip komposisi: nilai + satuan (tanpa %) */
function CompositionTooltip({ active, payload, unit }) {
  if (!active || !payload?.length) return null;
  const p = payload[0];
  const name = p.name ?? p.payload?.name ?? "–";
  const value = Number(p.value) || 0;
  return (
    <div className="bg-white/95 dark:bg-[#1E293B]/95 backdrop-blur-sm border border-slate-200 dark:border-[#334155] rounded-xl p-2.5 shadow-xl min-w-[150px] animate-fade-in">
      <div className="text-[10px] font-bold text-slate-800 dark:text-[#F8FAFC] mb-1.5 leading-snug">
        {name}
      </div>
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="text-slate-500 dark:text-[#94A3B8]">Nilai</span>
        <span className="font-bold tabular-nums text-slate-800 dark:text-[#F8FAFC]">
          {fmtCompVal(value, unit)}
        </span>
      </div>
    </div>
  );
}



export function DistributionChart({
  data = [],
  colors = CHART_COLORS,
  title,
  subtitle,
  height = 100,
  slotId = "chart-pie",
  unit = "",
  actions = null,
  emptyMessage,
  /** false = jangan gabung sisa ke "Lainnya" (tampil semua item) */
  mergeOthers = true,
  maxItems = 5,
  /** false = pertahankan urutan data sesuai array input (jangan di-sort descending berdasarkan nilai) */
  sortByValue = true,
  /** true = jangan buang item yang bernilai 0 (tampilkan semua item/kategori di legenda & grafik) */
  allowZeroValues = false,
  onItemClick = null,
  selectedLabel = null,
}) {
  const { theme } = useTheme();
  const type = "pie";
  const showWarning = false;
  const optMeta = null;
  const FALLBACK_LABEL = "";

  const gridStroke = theme === "dark" ? "#334155" : "#E2E8F0";
  const cursorFill = theme === "dark" ? "rgba(148,163,184,0.08)" : "rgba(148,163,184,0.06)";
  const axisProps = {
    tick: { fill: theme === "dark" ? "#94A3B8" : "#64748B", fontSize: 8 },
    axisLine: false,
    tickLine: false,
  };

  // Top N + Lainnya (opsional) → panel samping
  const sorted = useMemo(() => {
    if (mergeOthers) return limitCompositionRows(data, maxItems);
    const list = allowZeroValues
      ? [...(data || [])]
      : [...(data || [])].filter((d) => (Number(d.value) || 0) > 0);
    return sortByValue ? list.sort((a, b) => b.value - a.value) : list;
  }, [data, mergeOthers, maxItems, sortByValue, allowZeroValues]);
  const total = useMemo(
    () => sorted.reduce((s, d) => s + (Number(d.value) || 0), 0),
    [sorted]
  );
  const isPie = type === "pie" || type === "donut";

  const renderChart = () => {
    if (!sorted.length) return null;
    if (type === "table") {
      return <RankingTableView data={sorted} colors={colors} valueLabel={unit || "Nilai"} total={total} />;
    }
    if (type === "vbar") {
      return (
        <BarChart data={sorted} margin={{ top: 4, right: 8, left: -12, bottom: 4 }} maxBarSize={18}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
          <XAxis dataKey="name" {...axisProps} interval={0} tick={{ fontSize: 8 }} />
          <YAxis tickFormatter={fmtShort} {...axisProps} width={36} />
          <Tooltip content={<CompositionTooltip unit={unit} total={total} />} cursor={{ fill: cursorFill }} />
          <Bar dataKey="value" name={unit || "Nilai"} radius={[3, 3, 0, 0]}>
            {sorted.map((d, i) => <Cell key={i} fill={d.color || colors[i % colors.length]} />)}
          </Bar>
        </BarChart>
      );
    }
    if (type === "hbar") {
      return (
        <BarChart data={sorted} layout="vertical" margin={{ top: 2, right: 10, left: 2, bottom: 2 }} maxBarSize={14}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} vertical />
          <XAxis type="number" tickFormatter={fmtShort} {...axisProps} />
          <YAxis dataKey="name" type="category" {...axisProps} width={78} tick={{ fontSize: 8 }} />
          <Tooltip content={<CompositionTooltip unit={unit} total={total} />} cursor={{ fill: cursorFill }} />
          <Bar dataKey="value" name={unit || "Nilai"} radius={[0, 3, 3, 0]}>
            {sorted.map((d, i) => <Cell key={i} fill={d.color || colors[i % colors.length]} />)}
          </Bar>
        </BarChart>
      );
    }
    // Pie/Donut: % di dalam slice (tanpa label luar yang terpotong)
    const pieSlices = sorted.filter((d) => (Number(d.value) || 0) > 0);
    const activePieData = pieSlices.length > 0 ? pieSlices : sorted;
    return (
      <PieChart margin={{ top: 2, right: 2, left: 2, bottom: 2 }}>
        <Pie
          data={activePieData}
          cx="50%"
          cy="50%"
          innerRadius={type === "pie" ? 0 : "38%"}
          outerRadius="72%"
          paddingAngle={0}
          dataKey="value"
          nameKey="name"
          labelLine={false}
          label={<InnerPctLabel />}
          onClick={(data) => {
            if (onItemClick) {
              const name = data?.name ?? data?.payload?.name;
              if (name) onItemClick(name);
            }
          }}
        >
          {activePieData.map((d, i) => {
            const isSelected = selectedLabel != null && selectedLabel === d.name;
            return (
              <Cell
                key={i}
                fill={d.color || colors[i % colors.length]}
                stroke="transparent"
                cursor={onItemClick ? "pointer" : undefined}
                opacity={!selectedLabel ? 1 : isSelected ? 1 : 0.3}
              />
            );
          })}
        </Pie>
        <Tooltip content={<CompositionTooltip unit={unit} total={total} />} />
      </PieChart>
    );
  };

  const fullSubtitle = (() => {
    if (!(sorted.length > 0 && total > 0)) return subtitle;
    const unitStr = String(unit || "");
    const isJuta =
      /juta/i.test(unitStr) ||
      unitStr === "Jt" ||
      unitStr.toLowerCase().includes("juta rp");
    const totalPart = isJuta
      ? `Total Rp ${fmtCompVal(total, null)} juta`
      : `Total ${fmtCompVal(total, unit)}`;
    // Jangan tampilkan "Top N"
    if (subtitle) return `${subtitle} · ${totalPart}`;
    return totalPart;
  })();

  const hasData = sorted.length > 0 && (allowZeroValues || total > 0);

  return (
    <ChartCard title={title} subtitle={fullSubtitle} actions={actions}>
      {showWarning && (
        <UnsupportedTypeBanner requestedLabel={optMeta?.label || ext} fallbackLabel={FALLBACK_LABEL} />
      )}
      {!hasData ? (
        <ChartEmptyState message={emptyMessage || "Tidak ada data komposisi untuk periode ini"} minHeight={Math.max(height, 140)} />
      ) : isPie ? (
        <div className="flex flex-col sm:flex-row items-stretch gap-2 sm:gap-3 w-full flex-1">
          <div className="flex-1 min-w-0" style={{ height: Math.max(height, 160), minHeight: Math.max(height, 160) }}>
            <ResponsiveContainer width="100%" height={Math.max(height, 160)}>{renderChart()}</ResponsiveContainer>
          </div>
          <CompositionRankPanel
            data={sorted}
            colors={colors}
            total={total}
            onItemClick={onItemClick}
            selectedLabel={selectedLabel}
          />
        </div>
      ) : type === "table" ? (
        renderChart()
      ) : (
        <ResponsiveContainer width="100%" height={height}>{renderChart()}</ResponsiveContainer>
      )}
    </ChartCard>
  );
}

function RankingTruncTick({ x, y, payload, fill, maxLen = 22 }) {
  const raw = String(payload?.value ?? "");
  const shown = raw.length > maxLen ? raw.slice(0, maxLen - 1) + "…" : raw;
  return (
    <text
      x={x}
      y={y}
      dy={3}
      textAnchor="end"
      fill={fill}
      fontSize={9}
      fontWeight={600}
      style={{ userSelect: "none" }}
    >
      <title>{raw}</title>
      {shown}
    </text>
  );
}

// ── 4. RankingChart ────────────────────────────────────────
export function RankingChart({
  data = [],
  colors = CHART_COLORS,
  title,
  subtitle,
  height = 140,
  valueLabel = "Nilai",
  slotId = "chart-top5",
  emptyMessage,
  showCapacity = false,
  onBarClick = null,
  /** label item yang sedang dipilih — border hanya di bar ini */
  selectedLabel = null,
  /** lebar area label Y (px) — naikkan jika nama item panjang */
  labelWidth = null,
  /** max karakter label sebelum ellipsis */
  labelMaxLen = null,
  actions = null,
  maxBars = 12,
  scrollable = false,
}) {
  const { theme } = useTheme();
  const type = "hbar";
  const showWarning = false;
  const optMeta = null;
  const FALLBACK_LABEL = "";

  const gridStroke = theme === "dark" ? "#334155" : "#E2E8F0";
  const tickColor = theme === "dark" ? "#94A3B8" : "#64748B";
  const axisProps = {
    tick: { fill: tickColor, fontSize: 8 },
    axisLine: false,
    tickLine: false,
  };

  const sorted = useMemo(() => {
    const list = [...(data || [])]
      .map((d) => {
        const value = Number(d.value) || 0;
        const capacity = Number(d.capacity) || 0;
        let utilPct = d.utilPct;
        if (utilPct == null && capacity > 0) {
          utilPct = (value / capacity) * 100;
        }
        // Default 0% bila data kapasitas belum ada
        if (utilPct == null || !Number.isFinite(Number(utilPct))) {
          utilPct = 0;
        } else {
          utilPct = Number(utilPct);
        }
        const baseLabel = d.label ?? d.name ?? "–";
        // Persen di kiri label: "85%  Gdg A"
        const displayLabel = showCapacity
          ? `${Math.round(utilPct)}%  ${baseLabel}`
          : baseLabel;
        return {
          ...d,
          label: displayLabel,
          rawLabel: baseLabel,
          value,
          capacity: capacity > 0 ? capacity : undefined,
          utilPct,
          capacityBar: capacity > 0 ? capacity : value,
        };
      })
      .sort((a, b) => b.value - a.value);

    return maxBars != null && maxBars > 0 ? list.slice(0, maxBars) : list;
  }, [data, showCapacity, maxBars]);

  const hasCapacity = showCapacity && sorted.some((d) => d.capacity != null && d.capacity > 0);
  // Rata-rata utilisasi dari SEMUA persen util per gudang; 0% jika belum ada data
  const avgUtil = useMemo(() => {
    if (!showCapacity || !sorted.length) return 0;
    // Prefer gudang yang punya kapasitas; kalau belum ada sama sekali → 0
    const withCap = sorted.filter((d) => d.capacity != null && d.capacity > 0);
    const pool = withCap.length ? withCap : sorted;
    if (!pool.length) return 0;
    // Weighted by capacity bila ada, else simple average
    const totalCap = withCap.reduce((s, d) => s + (Number(d.capacity) || 0), 0);
    if (totalCap > 0) {
      return withCap.reduce((s, d) => s + (Number(d.utilPct) || 0) * (Number(d.capacity) || 0), 0) / totalCap;
    }
    const sum = pool.reduce((s, d) => s + (Number(d.utilPct) || 0), 0);
    return sum / pool.length;
  }, [sorted, showCapacity]);

  const utilStatus = avgUtil >= 100 ? "over" : avgUtil >= 90 ? "warn" : avgUtil > 0 ? "ok" : "none";

  const utilBadge = showCapacity ? (
    <span
      className={`inline-flex items-center justify-center px-2 sm:px-2.5 py-0.5 rounded-full border text-[9px] sm:text-[10px] font-bold uppercase tracking-wide shadow-xs ${utilStatus === "over"
          ? "bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800"
          : utilStatus === "warn"
            ? "bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800"
            : utilStatus === "ok"
              ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800"
              : "bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-[#94A3B8] border-slate-200 dark:border-[#334155]"
        }`}
      title="Utilisasi kapasitas gudang"
    >
      Utils {Math.round(avgUtil)}%
    </span>
  ) : null;

  const asPie = sorted.map((d) => ({ name: d.rawLabel ?? d.label, value: d.value }));
  const hasData = sorted.some((d) => Math.abs(Number(d.value) || 0) > 0);

  const CapacityTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const row = payload[0]?.payload || {};
    return (
      <div className="bg-white/95 dark:bg-[#1E293B]/95 backdrop-blur-sm border border-slate-200 dark:border-[#334155] rounded-xl p-2.5 shadow-xl min-w-[140px] animate-fade-in">
        <div className="text-[10px] font-bold text-slate-800 dark:text-[#F8FAFC] mb-1.5">
          {row.rawLabel ?? row.label ?? "–"}
        </div>
        <div className="flex justify-between gap-3 text-xs mb-0.5">
          <span className="text-slate-500 dark:text-[#94A3B8]">Stok</span>
          <span className="font-bold tabular-nums text-slate-800 dark:text-[#F8FAFC]">
            {Number(row.value || 0).toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        </div>
        {row.capacity != null && row.capacity > 0 && (
          <div className="flex justify-between gap-3 text-xs mb-0.5">
            <span className="text-slate-500 dark:text-[#94A3B8]">Kapasitas</span>
            <span className="font-bold tabular-nums text-slate-800 dark:text-[#F8FAFC]">
              {Number(row.capacity).toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        )}
        <div className="flex justify-between gap-3 text-xs">
          <span className="text-slate-500 dark:text-[#94A3B8]">Utilisasi</span>
          <span
            className={`font-bold tabular-nums ${(row.utilPct || 0) >= 100
                ? "text-red-500"
                : (row.utilPct || 0) >= 90
                  ? "text-amber-500"
                  : (row.utilPct || 0) >= 80
                    ? "text-sky-500"
                    : "text-emerald-600 dark:text-emerald-400"
              }`}
          >
            {(Number(row.utilPct) || 0).toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
          </span>
        </div>
      </div>
    );
  };

  const renderChart = () => {
    if (type === "table") {
      return <RankingTableView data={asPie} colors={colors} valueLabel={valueLabel} />;
    }
    if (type === "vbar") {
      return (
        <BarChart data={sorted} margin={{ top: 4, right: 8, left: -12, bottom: 0 }} maxBarSize={18}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
          <XAxis dataKey="rawLabel" {...axisProps} />
          <YAxis tickFormatter={fmtShort} {...axisProps} width={38} />
          <Tooltip content={hasCapacity ? <CapacityTooltip /> : <SharedTooltip />} cursor={false} />
          {hasCapacity && (
            <Bar dataKey="capacityBar" name="Kapasitas" fill={theme === "dark" ? "#334155" : "#E2E8F0"} radius={[3, 3, 0, 0]} />
          )}
          {threshold != null && (
            <ReferenceLine y={threshold} stroke="#EF4444" strokeDasharray="3 3" label={{ value: `${thresholdLabel}: ${fmtShort(threshold)}`, fill: "#EF4444", fontSize: 8, position: "top" }} />
          )}
          <Bar dataKey="value" name={valueLabel} radius={[3, 3, 0, 0]}>
            {showDataLabels && (
              <LabelList dataKey="value" position="top" formatter={fmtShort} fill={theme === "dark" ? "#94A3B8" : "#64748B"} fontSize={8} />
            )}
            {sorted.map((row, i) => {
              const u = row.utilPct;
              let fill = colors[i % colors.length];
              if (hasCapacity && u != null) {
                if (u >= 100) fill = "#EF4444";
                else if (u >= 90) fill = "#F59E0B";
                else if (u >= 80) fill = "#38BDF8";
              }
              return <Cell key={i} fill={fill} />;
            })}
          </Bar>
        </BarChart>
      );
    }
    if (type === "pie" || type === "donut") {
      return (
        <PieChart margin={{ top: 4, right: 40, left: 40, bottom: 4 }}>
          <Pie
            data={asPie}
            cx="50%"
            cy="50%"
            innerRadius={type === "pie" ? 0 : "42%"}
            outerRadius="64%"
            paddingAngle={0}
            dataKey="value"
            nameKey="name"
            labelLine={false}
            label={<OuterPieLabel theme={theme} />}
          >
            {asPie.map((_, i) => (
              <Cell key={i} fill={colors[i % colors.length]} stroke="transparent" />
            ))}
          </Pie>
          <Tooltip content={<SharedTooltip />} />
        </PieChart>
      );
    }
    // Horizontal bar — label lebih lebar & terbaca; ellipsis + tooltip full name
    const yWidth = labelWidth != null ? labelWidth : showCapacity ? 88 : 108;
    const yMaxLen = labelMaxLen != null ? labelMaxLen : showCapacity ? 14 : 20;
    return (
      <BarChart
        data={sorted}
        layout="vertical"
        margin={{ top: 2, right: 10, left: 4, bottom: 2 }}
        maxBarSize={12}
        barCategoryGap="14%"
      >
        <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} vertical />
        <XAxis type="number" tickFormatter={fmtShort} {...axisProps} tick={{ fill: tickColor, fontSize: 9 }} />
        <YAxis
          dataKey="label"
          type="category"
          width={yWidth}
          axisLine={false}
          tickLine={false}
          interval={0}
          tick={<RankingTruncTick fill={tickColor} maxLen={yMaxLen} />}
        />
        <Tooltip content={showCapacity ? <CapacityTooltip /> : <SharedTooltip />} cursor={false} />
        {hasCapacity && (
          <Bar
            dataKey="capacityBar"
            name="Kapasitas"
            fill={theme === "dark" ? "#334155" : "#E2E8F0"}
            radius={[0, 3, 3, 0]}
            barSize={14}
          />
        )}
        <Bar
          dataKey="value"
          name={valueLabel}
          radius={[0, 3, 3, 0]}
          barSize={hasCapacity ? 10 : 12}
          cursor={onBarClick ? "pointer" : undefined}
          activeBar={false}
          background={false}
          onClick={(data) => {
            if (!onBarClick) return;
            const row = data?.payload ?? data;
            const label = row?.rawLabel ?? row?.label ?? data?.rawLabel ?? data?.label;
            if (label) onBarClick(String(label));
          }}
        >
          {sorted.map((row, i) => {
            const u = row.utilPct;
            let fill = row.color || colors[i % colors.length];
            if (showCapacity && u != null) {
              if (u >= 100) fill = "#EF4444";
              else if (u >= 90) fill = "#F59E0B";
              else if (u >= 80) fill = "#38BDF8";
            }
            const isSelected =
              selectedLabel != null &&
              (String(row.rawLabel) === String(selectedLabel) ||
                String(row.label) === String(selectedLabel));
            // Tanpa border sama sekali: yang diklik penuh warna, lain samar
            return (
              <Cell
                key={i}
                fill={fill}
                stroke="none"
                strokeWidth={0}
                opacity={!selectedLabel ? 1 : isSelected ? 1 : 0.22}
              />
            );
          })}
        </Bar>
      </BarChart>
    );
  };

  const isScrollable = Boolean(scrollable);
  const barCount = sorted.length;
  const chartHeight = isScrollable ? Math.max(height, barCount * 28 + 24) : height;

  return (
    <ChartCard title={title} subtitle={subtitle} actions={actions || utilBadge}>
      {showWarning && (
        <UnsupportedTypeBanner requestedLabel={optMeta?.label || ext} fallbackLabel={FALLBACK_LABEL} />
      )}
      {!hasData ? (
        <ChartEmptyState message={emptyMessage || "Tidak ada data untuk periode ini"} minHeight={height} />
      ) : type === "table" ? (
        renderChart()
      ) : isScrollable ? (
        <div className="w-full flex-1 overflow-y-auto min-h-0 custom-scrollbar pr-1 outline-none [&_svg]:outline-none [&_.recharts-wrapper]:outline-none [&_.recharts-surface]:outline-none">
          <div style={{ height: chartHeight, minHeight: "100%", width: "100%" }}>
            <ResponsiveContainer width="100%" height={chartHeight}>
              {renderChart()}
            </ResponsiveContainer>
          </div>
        </div>
      ) : (
        <div className="w-full h-full outline-none [&_svg]:outline-none [&_.recharts-wrapper]:outline-none [&_.recharts-surface]:outline-none">
          <ResponsiveContainer width="100%" height={height}>{renderChart()}</ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  );
}