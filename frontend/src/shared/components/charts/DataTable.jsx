import React, { useState, useEffect, useMemo } from "react";
import { Search, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, RotateCcw } from "lucide-react";
import { fmt } from "./chartUtils";
import ChartCard from "./ChartCard";

/**
 * DataTable — mendukung dua mode:
 *
 * Mode A — Client-side (default, backward-compatible):
 *   Kirim semua `data`, tidak set `serverSide`. Filter, search, dan opsional pagination (paginate={true}) dilakukan di browser.
 *
 * Mode B — Server-side pagination:
 *   Set `serverSide={true}`, `totalRows`, `currentPage`, `totalPages`,
 *   `onPageChange(page)`, dan opsional `onSearchChange(q)` & `onPageSizeChange(size)`.
 *   DataTable hanya merender row yang diterima, pagination dikirim ke induk.
 */
export default function DataTable({
  // Data
  data = [],
  columns = [],
  title,
  subtitle,

  // Client-side search/filter
  searchKeys = [],
  filters = [],
  maxValues = {},
  barColors = {},
  defaultBarColor = "#119BDE",

  // Pagination config
  paginate = false,
  pageSizeOptions = [25, 50, 100],
  defaultPageSize = 25,
  pageSize = null,

  // Server-side mode
  serverSide = false,
  totalRows = 0,
  currentPage = 1,
  totalPages = 1,
  hasNext = false,
  hasPrev = false,
  onPageChange = null,    // (page: number) => void
  onSearchChange = null,  // (q: string) => void  — opsional (server search)
  onPageSizeChange = null,// (size: number) => void — opsional (server limit change)
  loadingTable = false,
}) {
  const [search, setSearch] = useState("");
  // Dropdown 1: Kolom yang dipilih ("ALL" = semua kolom)
  const [selectedColumn, setSelectedColumn] = useState("ALL");
  // Dropdown 2: Nilai/isi kolom yang dipilih ("" = semua nilai)
  const [selectedValue, setSelectedValue] = useState("");
  const [filterVals, setFilterVals] = useState({});
  const [clientPage, setClientPage] = useState(1);
  const [clientPageSize, setClientPageSize] = useState(defaultPageSize || 25);
  // Sort: default number/bar columns dari terbesar → terkecil
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState("desc"); // desc = besar → kecil

  // Sync clientPageSize if defaultPageSize changes
  useEffect(() => {
    if (defaultPageSize) {
      setClientPageSize(defaultPageSize);
    }
  }, [defaultPageSize]);

  // Reset ke halaman 1 saat data berubah di mode client-side
  useEffect(() => {
    if (!serverSide) {
      setClientPage(1);
    }
  }, [serverSide, data]);

  // ── Search handler ─────────────────────────────────────────
  const handleSearch = (e) => {
    const q = e.target.value;
    setSearch(q);
    if (!serverSide) {
      setClientPage(1);
    }
    if (serverSide && onSearchChange) {
      onSearchChange(q);
    }
  };

  // ── 1) Daftar Kolom Tabel untuk Dropdown ke-1 (Pilih Kolom) ──
  // Mengikuti seluruh kolom tabel (columns) pada halaman FG Roll & FG Sheeter
  const columnOptions = useMemo(() => {
    const list = [];
    const seen = new Set();

    (columns || []).forEach((c) => {
      if (!c.key || seen.has(c.key)) return;
      seen.add(c.key);
      list.push({
        key: c.key,
        label: c.label || c.key,
      });
    });

    // Tambahkan searchKeys yang belum ada di columns jika ada
    (searchKeys || []).forEach((k) => {
      if (!k || seen.has(k)) return;
      seen.add(k);
      const formatted = k.replace(/([A-Z])/g, " $1").trim();
      const prettyLabel = formatted.charAt(0).toUpperCase() + formatted.slice(1);
      list.push({
        key: k,
        label: prettyLabel,
      });
    });

    return list;
  }, [columns, searchKeys]);

  const activeColumnDef = useMemo(() => {
    if (!selectedColumn || selectedColumn === "ALL") return null;
    return columnOptions.find((c) => c.key === selectedColumn) || null;
  }, [selectedColumn, columnOptions]);

  const activeColumnLabel = activeColumnDef?.label || selectedColumn;

  // ── 2) Nilai Unik untuk Dropdown ke-2 (Isi Kolom) ──
  // Isinya otomatis & dinamis mengikuti kolom tabel yang dipilih di Dropdown ke-1
  const uniqueColumnValues = useMemo(() => {
    if (!selectedColumn || selectedColumn === "ALL" || !data || data.length === 0) return [];

    const set = new Set();
    data.forEach((r) => {
      const v = r[selectedColumn];
      if (
        v != null &&
        String(v).trim() !== "" &&
        String(v) !== "–" &&
        String(v) !== "-" &&
        String(v) !== "null" &&
        String(v) !== "undefined"
      ) {
        set.add(String(v).trim());
      }
    });

    return [...set]
      .sort((a, b) => a.localeCompare(b, "id-ID", { numeric: true, sensitivity: "base" }))
      .slice(0, 300); // Batasi max 300 opsi agar dropdown tetap responsif
  }, [data, selectedColumn]);

  // Keys yang dipakai saat search di semua kolom
  const effectiveSearchKeys = useMemo(() => {
    const list = columnOptions.map((c) => c.key);
    if (list.length > 0) return list;
    return searchKeys || [];
  }, [columnOptions, searchKeys]);

  // ── Reset filter handler ──────────────────────────────────
  const isFilterActive =
    (selectedColumn && selectedColumn !== "ALL") ||
    Boolean(selectedValue) ||
    Boolean(search.trim()) ||
    Object.values(filterVals).some(Boolean);

  const handleResetFilters = () => {
    setSelectedColumn("ALL");
    setSelectedValue("");
    setSearch("");
    setFilterVals({});
    setClientPage(1);
    if (serverSide && onSearchChange) {
      onSearchChange("");
    }
  };

  // ── Filtering: client-side only ───────────────────────────
  const filteredRows = useMemo(() => {
    if (serverSide) return data;
    const q = search.toLowerCase().trim();

    return data.filter((row) => {
      // 1. Filter nilai dari Dropdown ke-2 jika kolom & nilai dipilih
      if (selectedColumn && selectedColumn !== "ALL" && selectedValue) {
        const cellVal = String(row[selectedColumn] ?? "").trim().toLowerCase();
        const targetVal = String(selectedValue).trim().toLowerCase();
        if (cellVal !== targetVal) return false;
      }

      // 2. Filter input text search
      if (q) {
        if (selectedColumn && selectedColumn !== "ALL") {
          const cellVal = String(row[selectedColumn] ?? "").toLowerCase();
          if (!cellVal.includes(q)) return false;
        } else {
          const matchAny = effectiveSearchKeys.some((k) =>
            String(row[k] ?? "")
              .toLowerCase()
              .includes(q)
          );
          if (!matchAny) return false;
        }
      }

      // 3. Filter manual jika ada props `filters`
      if (filters && filters.length > 0) {
        const matchManual = filters.every(
          (f) => !filterVals[f.key] || String(row[f.key] ?? "") === String(filterVals[f.key])
        );
        if (!matchManual) return false;
      }

      return true;
    });
  }, [serverSide, data, selectedColumn, selectedValue, search, effectiveSearchKeys, filters, filterVals]);

  // ── Sort: default terbesar → terkecil untuk kolom angka ───
  const sortedRows = useMemo(() => {
    if (serverSide) return filteredRows;
    const rows = [...filteredRows];
    const key = sortKey;
    if (!key) {
      // default: kolom number/bar pertama desc
      const numCol = (columns || []).find((c) => c.type === "number" || c.type === "bar");
      if (!numCol) return rows;
      const k = numCol.key;
      return rows.sort((a, b) => {
        const va = Number(a[k]) || 0;
        const vb = Number(b[k]) || 0;
        return vb - va; // besar → kecil
      });
    }
    const col = (columns || []).find((c) => c.key === key);
    const isNum = col && (col.type === "number" || col.type === "bar" || col.type === "custom");
    const dir = sortDir === "asc" ? 1 : -1;
    return rows.sort((a, b) => {
      const va = a[key];
      const vb = b[key];
      if (isNum || (typeof va === "number" && typeof vb === "number")) {
        return ((Number(va) || 0) - (Number(vb) || 0)) * dir;
      }
      return String(va ?? "").localeCompare(String(vb ?? ""), "id-ID", { numeric: true }) * dir;
    });
  }, [serverSide, filteredRows, sortKey, sortDir, columns]);

  // ── Auto-calc max for bar columns (client-side only) ───────
  const computedMax = useMemo(() => {
    const maxMap = { ...maxValues };
    if (!serverSide) {
      columns.forEach((col) => {
        if (col.type === "bar" && !maxMap[col.key]) {
          maxMap[col.key] = Math.max(
            ...filteredRows.map((r) => Number(r[col.key]) || 0),
            1
          );
        }
      });
    }
    return maxMap;
  }, [maxValues, serverSide, columns, filteredRows]);

  // ── Pagination calculations ────────────────────────────────
  const activePageSize = pageSize || (serverSide ? defaultPageSize : clientPageSize);
  const totalRowsCount = serverSide ? totalRows : sortedRows.length;
  const totalPagesCount = serverSide
    ? Math.max(1, totalPages)
    : Math.max(1, Math.ceil(totalRowsCount / activePageSize));

  const currentPageNum = serverSide
    ? currentPage
    : Math.min(Math.max(1, clientPage), totalPagesCount);

  // Row slicing
  const displayRows = serverSide
    ? data
    : paginate
      ? sortedRows.slice((currentPageNum - 1) * activePageSize, currentPageNum * activePageSize)
      : sortedRows;

  const fromRow =
    totalRowsCount === 0
      ? 0
      : (currentPageNum - 1) * activePageSize + 1;
  const toRow = Math.min(currentPageNum * activePageSize, totalRowsCount);

  const activeHasPrev = serverSide ? hasPrev : currentPageNum > 1;
  const activeHasNext = serverSide ? hasNext : currentPageNum < totalPagesCount;

  const showPagination =
    (serverSide && Boolean(onPageChange)) ||
    (paginate && totalRowsCount > 0);

  const showPageSizeSelect =
    Boolean(pageSizeOptions && pageSizeOptions.length > 0) &&
    (paginate || (serverSide && Boolean(onPageSizeChange)));

  const handlePageChange = (p) => {
    const target = Math.max(1, Math.min(p, totalPagesCount));
    if (serverSide && onPageChange) {
      onPageChange(target);
    } else {
      setClientPage(target);
    }
  };

  const handlePageSizeChange = (newSize) => {
    setClientPageSize(newSize);
    if (serverSide && onPageSizeChange) {
      onPageSizeChange(newSize);
    } else {
      setClientPage(1);
    }
  };

  // ── Actions bar ───────────────────────────────────────────
  const actions = (
    <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap w-full sm:w-auto">
      {/* ── Dropdown 1: Pilih Kolom (mengikuti seluruh kolom tabel) ── */}
      {!serverSide && columnOptions.length > 0 && (
        <div className="relative">
          <select
            value={selectedColumn}
            onChange={(e) => {
              setSelectedColumn(e.target.value || "ALL");
              setSelectedValue("");
              setClientPage(1);
            }}
            className="max-w-[130px] sm:max-w-[160px] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#1E293B] text-[11px] font-semibold text-slate-700 dark:text-[#F8FAFC] focus:outline-hidden focus:ring-2 focus:ring-brand-blue/40 cursor-pointer truncate shadow-2xs"
            title="Pilih kolom tabel untuk difilter"
            aria-label="Pilih Kolom"
          >
            <option value="ALL">Semua Kolom</option>
            {columnOptions.map((o) => (
              <option key={o.key} value={o.key}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* ── Dropdown 2: Pilih Nilai / Isi (mengikuti kolom terpilih) ── */}
      {!serverSide && (
        <div className="relative">
          <select
            value={selectedValue}
            onChange={(e) => {
              setSelectedValue(e.target.value);
              setClientPage(1);
            }}
            disabled={selectedColumn === "ALL"}
            className={`max-w-[130px] sm:max-w-[170px] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#1E293B] text-[11px] focus:outline-hidden focus:ring-2 focus:ring-brand-blue/40 truncate shadow-2xs ${selectedColumn === "ALL"
                ? "opacity-50 cursor-not-allowed text-slate-400 dark:text-slate-500 font-normal"
                : "cursor-pointer text-slate-800 dark:text-[#F8FAFC] font-semibold"
              }`}
            title={
              selectedColumn === "ALL"
                ? "Pilih kolom terlebih dahulu untuk memilih nilai"
                : `Pilih nilai dari kolom ${activeColumnLabel}`
            }
            aria-label="Pilih Nilai Kolom"
          >
            <option value="">
              {selectedColumn === "ALL" ? "Semua Nilai" : `Semua ${activeColumnLabel}`}
            </option>
            {uniqueColumnValues.map((val) => (
              <option key={val} value={val}>
                {val}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* ── Kotak Pencarian Teks ── */}
      {(searchKeys.length > 0 || (serverSide && onSearchChange)) && (
        <div className="relative flex items-center flex-1 sm:flex-initial min-w-[120px] sm:min-w-[150px]">
          <Search size={13} className="absolute left-2.5 text-slate-400 pointer-events-none" />
          <input
            className="w-full sm:w-36 md:w-44 pl-8 pr-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#1E293B] text-[11px] text-slate-800 dark:text-[#F8FAFC] placeholder:text-slate-400 dark:placeholder:text-[#94A3B8] focus:outline-hidden focus:ring-2 focus:ring-brand-blue/40 shadow-2xs"
            placeholder={
              selectedColumn !== "ALL"
                ? `Cari ${activeColumnLabel}...`
                : "Cari..."
            }
            value={search}
            onChange={handleSearch}
          />
        </div>
      )}

      {/* ── Tombol Reset jika Filter Aktif ── */}
      {isFilterActive && (
        <button
          type="button"
          onClick={handleResetFilters}
          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#1E293B] text-[11px] text-slate-500 dark:text-[#94A3B8] hover:text-brand-blue dark:hover:text-brand-blue-dark hover:bg-slate-100 dark:hover:bg-slate-800 font-medium transition cursor-pointer shadow-2xs"
          title="Reset filter dan pencarian tabel"
        >
          <RotateCcw size={11} />
          <span className="hidden sm:inline">Reset</span>
        </button>
      )}

      {/* Filter manual jika dikirim via props `filters` */}
      {!serverSide &&
        filters &&
        filters.length > 0 &&
        filters.map((f) => (
          <select
            key={f.key}
            className="max-w-[130px] sm:max-w-[150px] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#1E293B] text-[11px] text-slate-700 dark:text-[#94A3B8] focus:outline-hidden focus:ring-2 focus:ring-brand-blue/40 cursor-pointer truncate shadow-2xs"
            value={filterVals[f.key] ?? ""}
            onChange={(e) => {
              setFilterVals((v) => ({ ...v, [f.key]: e.target.value }));
              setClientPage(1);
            }}
            title={`Filter ${f.label}`}
            aria-label={`Filter ${f.label}`}
          >
            <option value="">Semua {f.label}</option>
            {f.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        ))}

      {/* Page size dropdown in header actions */}
      {showPageSizeSelect && (
        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-[#94A3B8] ml-auto sm:ml-0">
          <span className="hidden sm:inline text-slate-400 dark:text-slate-500 text-[10px]">Tampilkan:</span>
          <select
            value={activePageSize}
            onChange={(e) => handlePageSizeChange(Number(e.target.value))}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#1E293B] text-[11px] font-semibold text-slate-700 dark:text-[#F8FAFC] focus:outline-hidden focus:ring-2 focus:ring-brand-blue/40 cursor-pointer shadow-2xs"
            title="Tampilkan per 25, 50, atau 100 data"
            aria-label="Tampilkan per 25, 50, atau 100 data"
          >
            {pageSizeOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt} / hal
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );

  return (
    <ChartCard title={title} subtitle={subtitle} noPad actions={actions}>
      {/* ── Table ──────────────────────────────────────────── */}
      <div className="overflow-x-auto max-h-[460px] relative">
        {/* Loading overlay (server-side) */}
        {loadingTable && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-white/60 dark:bg-[#1E293B]/60 backdrop-blur-xs rounded-b-2xl">
            <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-[#94A3B8]">
              <span className="w-4 h-4 border-2 border-brand-blue dark:border-brand-blue-dark border-t-transparent rounded-full animate-spin" />
              Memuat data...
            </div>
          </div>
        )}

        <table className="w-full text-left border-collapse text-[11px] md:text-sm">
          <thead>
            <tr>
              {columns.map((col) => {
                const isSorted = sortKey === col.key;
                const isNumCol = col.type === "number" || col.type === "bar" || col.type === "custom";
                const alignCls =
                  col.align === "left"
                    ? "text-left"
                    : col.align === "center"
                      ? "text-center"
                      : col.align === "right" || (!col.align && isNumCol)
                        ? "text-right"
                        : "text-left";
                return (
                  <th
                    key={col.key}
                    onClick={() => {
                      if (serverSide) return;
                      if (sortKey === col.key) {
                        setSortDir((d) => (d === "desc" ? "asc" : "desc"));
                      } else {
                        setSortKey(col.key);
                        // angka default besar → kecil
                        setSortDir(isNumCol ? "desc" : "asc");
                      }
                      setClientPage(1);
                    }}
                    className={`sticky top-0 z-10 px-3.5 sm:px-4 py-2.5 sm:py-3 bg-slate-50/95 dark:bg-[#1E293B]/95 backdrop-blur-xs font-bold text-[10px] sm:text-[11px] uppercase tracking-wider text-slate-500 dark:text-[#94A3B8] border-b border-slate-200 dark:border-[#334155] select-none whitespace-nowrap ${alignCls} ${serverSide ? "" : "cursor-pointer hover:text-brand-blue dark:hover:text-brand-blue-dark"
                      }`}
                    title={serverSide ? col.label : `Urutkan ${col.label}`}
                  >
                    <span className="inline-flex items-center gap-1">
                      {col.label}
                      {isSorted && (
                        <span className="text-brand-blue dark:text-brand-blue-dark text-[9px]">
                          {sortDir === "desc" ? "↓" : "↑"}
                        </span>
                      )}
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-[#334155]">
            {displayRows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="text-center text-slate-400 dark:text-[#94A3B8] py-10 text-[11px] sm:text-[12px] italic"
                >
                  {loadingTable ? "Memuat..." : "Tidak ada data untuk periode ini."}
                </td>
              </tr>
            ) : (
              displayRows.map((row, ri) => (
                <tr
                  key={row.id ?? ri}
                  className={`hover:bg-brand-blue/5 dark:hover:bg-brand-blue-dark/10 transition-colors ${ri % 2 !== 0 ? "bg-slate-50/50 dark:bg-[#12181F]/30" : "bg-transparent"
                    }`}
                >
                  {columns.map((col) => {
                    const val = row[col.key];
                    const num = Number(val) || 0;
                    const pct =
                      col.type === "bar"
                        ? Math.min(100, (num / (computedMax[col.key] || 1)) * 100)
                        : 0;
                    const barColor = barColors[col.key] ?? defaultBarColor;

                    return (
                      <td
                        key={col.key}
                        className={`px-3.5 sm:px-4 py-2.5 sm:py-3 align-middle whitespace-nowrap ${col.align === "left"
                            ? "text-left font-medium text-slate-800 dark:text-[#F8FAFC]"
                            : col.align === "center"
                              ? "text-center font-medium text-slate-800 dark:text-[#F8FAFC]"
                              : col.align === "right" || (!col.align && (col.type === "number" || col.type === "bar" || col.type === "custom"))
                                ? "text-right font-bold text-slate-800 dark:text-[#F8FAFC] tabular-nums"
                                : col.type === "code"
                                  ? "font-mono font-semibold text-brand-blue dark:text-brand-blue-dark text-xs"
                                  : col.type === "muted"
                                    ? "text-slate-500 dark:text-[#94A3B8]"
                                    : col.type === "faint"
                                      ? "text-slate-400 dark:text-slate-500 text-xs"
                                      : "text-slate-800 dark:text-[#F8FAFC] font-medium"
                          }`}
                        style={col.style}
                      >
                        {col.type === "badge" ? (
                          col.hideDot ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-[#94A3B8]">
                              {val}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-[#94A3B8]">
                              <span className="w-1.5 h-1.5 rounded-full bg-brand-blue dark:bg-brand-blue-dark" />
                              {val}
                            </span>
                          )
                        ) : col.type === "bar" ? (
                          <div className="flex flex-col items-end gap-1 min-w-[75px] sm:min-w-[90px]">
                            <span className="text-[11px] sm:text-[12px] font-bold text-slate-800 dark:text-[#F8FAFC] tabular-nums">
                              {fmt(num)}
                            </span>
                            <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all duration-500"
                                style={{ width: `${pct}%`, background: barColor }}
                              />
                            </div>
                          </div>
                        ) : col.type === "custom" && col.render ? (
                          col.render(val, row)
                        ) : col.type === "number" ? (
                          fmt(num)
                        ) : (
                          val
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* ── Pagination Bar ─────────────────── */}
      {showPagination && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 px-4 py-2.5 border-t border-slate-200 dark:border-[#334155] bg-slate-50/70 dark:bg-[#12181F]/50 rounded-b-2xl">
          {/* Info */}
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap text-[11px] text-slate-500 dark:text-[#94A3B8]">
            <span>
              Menampilkan{" "}
              <span className="font-semibold text-slate-800 dark:text-[#F8FAFC] tabular-nums">
                {fromRow}
              </span>
              –
              <span className="font-semibold text-slate-800 dark:text-[#F8FAFC] tabular-nums">
                {toRow}
              </span>{" "}
              dari{" "}
              <span className="font-semibold text-slate-800 dark:text-[#F8FAFC] tabular-nums">
                {totalRowsCount.toLocaleString("id-ID")}
              </span>{" "}
              data
            </span>
            <span className="text-slate-300 dark:text-slate-600 hidden sm:inline">•</span>
            <span className="text-slate-500 dark:text-[#94A3B8]">
              Hal. <span className="font-semibold text-slate-700 dark:text-slate-300">{currentPageNum}</span> / {totalPagesCount}
            </span>
            {showPageSizeSelect && (
              <div className="hidden md:flex items-center gap-1.5 ml-1">
                <span className="text-slate-400 dark:text-slate-500 text-[10px]">Per hal:</span>
                <select
                  value={activePageSize}
                  onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                  className="px-2 py-0.5 rounded-md border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#1E293B] text-[11px] font-semibold text-slate-700 dark:text-[#F8FAFC] focus:outline-hidden focus:ring-2 focus:ring-brand-blue/40 cursor-pointer shadow-2xs"
                  aria-label="Pilih per 25, 50, atau 100 data"
                >
                  {pageSizeOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt} baris
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Buttons */}
          <div className="flex items-center gap-1">
            <PagBtn
              onClick={() => handlePageChange(1)}
              disabled={!activeHasPrev}
              title="Halaman pertama"
            >
              <ChevronsLeft size={13} />
            </PagBtn>
            <PagBtn
              onClick={() => handlePageChange(currentPageNum - 1)}
              disabled={!activeHasPrev}
              title="Halaman sebelumnya"
            >
              <ChevronLeft size={13} />
            </PagBtn>

            {/* Page number pills */}
            {buildPageNumbers(currentPageNum, totalPagesCount).map((p, i) =>
              p === "…" ? (
                <span
                  key={`ellipsis-${i}`}
                  className="px-1.5 text-[11px] text-slate-400 dark:text-slate-500 select-none"
                >
                  …
                </span>
              ) : (
                <PagBtn
                  key={p}
                  onClick={() => handlePageChange(p)}
                  active={p === currentPageNum}
                >
                  {p}
                </PagBtn>
              )
            )}

            <PagBtn
              onClick={() => handlePageChange(currentPageNum + 1)}
              disabled={!activeHasNext}
              title="Halaman berikutnya"
            >
              <ChevronRight size={13} />
            </PagBtn>
            <PagBtn
              onClick={() => handlePageChange(totalPagesCount)}
              disabled={!activeHasNext}
              title="Halaman terakhir"
            >
              <ChevronsRight size={13} />
            </PagBtn>
          </div>
        </div>
      )}
    </ChartCard>
  );
}

// ── Helpers ───────────────────────────────────────────────────
function PagBtn({ children, onClick, disabled, active, title }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`min-w-[28px] h-7 flex items-center justify-center rounded-lg text-[10px] font-semibold transition-all cursor-pointer select-none
        ${active
          ? "bg-brand-blue dark:bg-brand-blue-dark text-white shadow-xs"
          : disabled
            ? "text-slate-300 dark:text-slate-600 cursor-not-allowed"
            : "text-slate-600 dark:text-[#94A3B8] hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-[#F8FAFC]"
        }`}
    >
      {children}
    </button>
  );
}

/** Hasilkan array halaman dengan ellipsis, misal [1, "…", 4, 5, 6, "…", 20] */
function buildPageNumbers(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = [];
  const add = (n) => { if (!pages.includes(n)) pages.push(n); };
  add(1);
  if (current > 3) pages.push("…");
  for (let p = Math.max(2, current - 1); p <= Math.min(total - 1, current + 1); p++) add(p);
  if (current < total - 2) pages.push("…");
  add(total);
  return pages;
}
