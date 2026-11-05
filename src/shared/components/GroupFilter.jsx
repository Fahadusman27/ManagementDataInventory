/**
 * GroupFilter — Reusable Dropdown Component dengan Fitur Search & Master Grouping
 *
 * Fitur:
 *  - Mengambil daftar master grouping dari `groupingConfig.js` otomatis berdasarkan `tipe` / `pageKey`.
 *  - Opsi "Semua Kategori" / "ALL" di urutan paling atas.
 *  - Search box responsif di dalam dropdown untuk memudahkan pencarian (misal Chemical 32 item).
 *  - Menghitung item count badge jika prop `data` disediakan.
 *  - Pencocokan string case-insensitive & whitespace tolerant via `normalizeStr` & `matchGroup`.
 *  - Komponen `GroupEmptyState` terintegrasi untuk tampilan tabel kosong yang informatif.
 */

import React, { useState, useRef, useEffect, useMemo } from "react";
import { Search, ChevronDown, Check, X, Filter, FolderOpen, RotateCcw } from "lucide-react";
import { getMasterGroups, normalizeStr } from "../data/groupingConfig";

/**
 * @typedef {Object} GroupFilterProps
 * @property {string} [pageKey] - Kode tipe ("B", "K", "R", "P") atau nama halaman ("Raw Material", "Chemical")
 * @property {string[]} [options] - Override manual list opsi (opsional, jika tidak memakai master)
 * @property {string | string[]} selected - Nilai grup yang sedang aktif ("ALL" atau string grup spesifik)
 * @property {(val: string | string[]) => void} onChange - Callback ketika pilihan berubah
 * @property {Array<any>} [data] - Array data untuk menghitung jumlah item per grup secara dinamis
 * @property {string} [groupKey="group"] - Nama field pada objek data yang menyimpan nama grup
 * @property {boolean} [isMulti=false] - Mode multi-select (default: single select dropdown)
 * @property {string} [label="Grup"] - Label dropdown
 * @property {string} [placeholder="Semua Kategori"] - Teks default opsi 'All'
 */
export default function GroupFilter({
  pageKey = "",
  options = null,
  selected = "ALL",
  onChange,
  data = [],
  groupKey = "group",
  isMulti = false,
  label = "Grup",
  placeholder = "Semua Kategori",
  hideIcon = false,
  hideLabel = false,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const dropdownRef = useRef(null);

  // 1. Ambil list opsi dari master config jika options tidak di-override
  const masterList = useMemo(() => {
    if (options && Array.isArray(options) && options.length > 0) {
      return options;
    }
    return getMasterGroups(pageKey, []);
  }, [pageKey, options]);

  // 2. Hitung jumlah item per grup dari data aktual (jika data disediakan)
  const itemCounts = useMemo(() => {
    if (!data || data.length === 0) return {};
    const counts = {};
    data.forEach((item) => {
      const g = item?.[groupKey];
      if (g) {
        const clean = normalizeStr(g);
        counts[clean] = (counts[clean] || 0) + 1;
      }
    });
    return counts;
  }, [data, groupKey]);

  // 3. Filter opsi berdasarkan input pencarian (Search box)
  const filteredOptions = useMemo(() => {
    if (!search.trim()) return masterList;
    const query = normalizeStr(search);
    return masterList.filter((opt) => normalizeStr(opt).includes(query));
  }, [masterList, search]);

  // 4. Tutup dropdown saat klik di luar (Click Outside)
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // 5. Helper Cek Status Selected
  const isAllSelected = useMemo(() => {
    if (!selected) return true;
    if (selected === "ALL" || selected === "") return true;
    if (Array.isArray(selected) && (selected.length === 0 || selected.includes("ALL"))) return true;
    return false;
  }, [selected]);

  const isSelected = (opt) => {
    if (opt === "ALL") return isAllSelected;
    if (Array.isArray(selected)) {
      return selected.some((s) => normalizeStr(s) === normalizeStr(opt));
    }
    return normalizeStr(selected) === normalizeStr(opt);
  };

  // 6. Handle Pemilihan Opsi
  const handleSelect = (opt) => {
    if (opt === "ALL") {
      onChange(isMulti ? [] : "ALL");
      setIsOpen(false);
      setSearch("");
      return;
    }

    if (isMulti) {
      const currentList = Array.isArray(selected) ? selected : selected === "ALL" ? [] : [selected];
      const exists = currentList.some((s) => normalizeStr(s) === normalizeStr(opt));
      let updated;
      if (exists) {
        updated = currentList.filter((s) => normalizeStr(s) !== normalizeStr(opt));
      } else {
        updated = [...currentList, opt];
      }
      onChange(updated);
    } else {
      onChange(opt);
      setIsOpen(false);
      setSearch("");
    }
  };

  // 7. Label display pada Trigger Button
  const displayText = useMemo(() => {
    if (isAllSelected) return placeholder;
    if (Array.isArray(selected)) {
      if (selected.length === 1) return selected[0];
      return `${selected.length} ${label} dipilih`;
    }
    return selected;
  }, [isAllSelected, selected, placeholder, label]);
  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      {/* ── Trigger Button ── */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-all shadow-2xs cursor-pointer select-none ${
          !isAllSelected
            ? "border-brand-blue/60 bg-brand-blue/10 dark:bg-brand-blue-dark/20 text-brand-blue dark:text-brand-blue-dark ring-2 ring-brand-blue/20 font-semibold"
            : "border-slate-200 dark:border-[#334155] bg-slate-50 dark:bg-[#1E293B] text-slate-700 dark:text-[#94A3B8] hover:bg-slate-100 dark:hover:bg-slate-800"
        }`}
      >
        {!hideIcon && (
          <Filter
            size={14}
            className={!isAllSelected ? "text-brand-blue dark:text-brand-blue-dark" : "text-slate-400"}
          />
        )}
        {!hideLabel && label && (
          <span className="font-semibold text-slate-500 dark:text-[#94A3B8] text-xs hidden sm:inline">
            {label}:
          </span>
        )}
        <span className="max-w-[160px] sm:max-w-[200px] truncate font-medium">
          {displayText}
        </span>
        {!isAllSelected && (
          <span
            onClick={(e) => {
              e.stopPropagation();
              handleSelect("ALL");
            }}
            title="Reset Kategori"
            className="p-0.5 rounded-full hover:bg-brand-blue/20 dark:hover:bg-brand-blue-dark/30 text-brand-blue dark:text-brand-blue-dark transition"
          >
            <X size={12} />
          </span>
        )}
        <ChevronDown
          size={14}
          className={`text-slate-400 transition-transform duration-200 ${
            isOpen ? "rotate-180 text-brand-blue dark:text-brand-blue-dark" : ""
          }`}
        />
      </button>

      {/* ── Dropdown Popover ── */}
      {isOpen && (
        <div className="absolute left-0 mt-2 w-72 sm:w-80 rounded-2xl border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#1E293B] shadow-2xl z-50 overflow-hidden animate-fade-in flex flex-col max-h-[380px]">
          {/* Header & Search Box */}
          <div className="p-2.5 border-b border-slate-200 dark:border-[#334155] bg-slate-50/50 dark:bg-[#12181F]/50">
            <div className="relative flex items-center">
              <Search size={14} className="absolute left-3 text-slate-400 pointer-events-none" />
              <input
                type="text"
                autoFocus
                placeholder={`Cari ${label.toLowerCase()}... (${masterList.length} item)`}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-8 py-1.5 rounded-xl border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#1E293B] text-xs sm:text-sm text-slate-800 dark:text-[#F8FAFC] placeholder:text-slate-400 dark:placeholder:text-[#94A3B8] focus:outline-hidden focus:ring-2 focus:ring-brand-blue/40"
              />
              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="absolute right-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>

          {/* List Options */}
          <div className="overflow-y-auto p-1.5 space-y-0.5 custom-scrollbar flex-1">
            {/* Opsi 1: SEMUA KATEGORI (Always at top) */}
            <button
              type="button"
              onClick={() => handleSelect("ALL")}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs sm:text-sm text-left transition cursor-pointer select-none ${
                isAllSelected
                  ? "bg-brand-blue dark:bg-brand-blue-dark text-white font-semibold shadow-xs"
                  : "hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-[#F8FAFC]"
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <FolderOpen size={14} className={isAllSelected ? "text-white" : "text-brand-blue dark:text-brand-blue-dark"} />
                <span className="truncate">{placeholder}</span>
              </div>
              <div className="flex items-center gap-1.5">
                {data.length > 0 && (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                      isAllSelected
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-[#94A3B8]"
                    }`}
                  >
                    {data.length}
                  </span>
                )}
                {isAllSelected && <Check size={14} className="flex-shrink-0" />}
              </div>
            </button>

            <div className="h-px bg-slate-200 dark:bg-[#334155] my-1" />

            {/* List Master Groupings */}
            {filteredOptions.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-400 dark:text-[#94A3B8] italic">
                Tidak ada grup yang cocok dengan "{search}"
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const active = isSelected(opt);
                const count = itemCounts[normalizeStr(opt)] || 0;

                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleSelect(opt)}
                    className={`w-full flex items-center justify-between px-3 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm text-left transition cursor-pointer select-none ${
                      active
                        ? "bg-brand-blue/10 dark:bg-brand-blue-dark/20 text-brand-blue dark:text-brand-blue-dark font-semibold"
                        : "hover:bg-slate-100 dark:hover:bg-slate-800/80 text-slate-700 dark:text-[#94A3B8]"
                    }`}
                  >
                    <span className="truncate pr-2">{opt}</span>

                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      {data.length > 0 && (
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded-md font-mono ${
                            count > 0
                              ? "bg-brand-blue/10 dark:bg-brand-blue-dark/20 text-brand-blue dark:text-brand-blue-dark font-medium"
                              : "bg-slate-100 dark:bg-slate-800/60 text-slate-400 dark:text-slate-500"
                          }`}
                          title={`${count} item dalam database`}
                        >
                          {count}
                        </span>
                      )}
                      {active && (
                        <Check size={14} className="text-brand-blue dark:text-brand-blue-dark" />
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Footer Info */}
          <div className="px-3 py-2 border-t border-slate-200 dark:border-[#334155] bg-slate-50/70 dark:bg-[#12181F]/70 text-[11px] text-slate-500 dark:text-[#94A3B8] flex items-center justify-between">
            <span>Total: {masterList.length} kategori</span>
            {!isAllSelected && (
              <button
                type="button"
                onClick={() => handleSelect("ALL")}
                className="text-brand-blue dark:text-brand-blue-dark hover:underline font-medium cursor-pointer"
              >
                Reset ke Semua
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Komponen Empty State Informatif ketika hasil filter grouping menghasilkan 0 baris data.
 */
export function GroupEmptyState({
  selectedGroup,
  onReset,
  title = "Tidak ada data untuk grup ini",
}) {
  const groupLabel = Array.isArray(selectedGroup)
    ? selectedGroup.join(", ")
    : selectedGroup;

  return (
    <div className="flex flex-col items-center justify-center p-8 sm:p-12 text-center rounded-2xl border-2 border-dashed border-slate-200 dark:border-[#334155] bg-white/50 dark:bg-[#1E293B]/40 my-4">
      <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-900 flex items-center justify-center text-amber-500 mb-3 shadow-xs">
        <FolderOpen size={22} />
      </div>
      <h4 className="text-sm sm:text-base font-bold text-slate-800 dark:text-[#F8FAFC]">
        {title}
      </h4>
      <p className="text-xs text-slate-500 dark:text-[#94A3B8] mt-1 max-w-sm">
        Tidak ditemukan transaksi untuk grup{" "}
        <span className="font-semibold text-brand-blue dark:text-brand-blue-dark">
          "{groupLabel}"
        </span>{" "}
        pada rentang tanggal yang dipilih.
      </p>
      {onReset && (
        <button
          type="button"
          onClick={onReset}
          className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-brand-blue hover:text-white dark:hover:bg-brand-blue-dark dark:hover:text-slate-900 text-slate-700 dark:text-[#94A3B8] text-xs font-semibold transition cursor-pointer"
        >
          <RotateCcw size={13} />
          <span>Tampilkan Semua Kategori</span>
        </button>
      )}
    </div>
  );
}
