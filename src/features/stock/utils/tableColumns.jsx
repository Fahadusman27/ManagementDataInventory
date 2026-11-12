import React from "react";
import { getChemicalColumns } from "../chemical/chemicalColumns";
import { getRawMaterialColumns } from "../rawMaterial/rawMaterialColumns";
import { getFinishingColumns } from "../finishing/finishingColumns";
import { getGeneralColumns } from "../general/generalColumns";
import { getSparepartsColumns } from "../spareparts/sparepartsColumns";
import { getFuelColumns } from "../fuel/fuelColumns";
import { num } from "./stockHelpers";

export function getStockTableColumns({
  tipe,
  isChemical,
  isRawMaterial,
  isFinishing,
  isGeneral,
  isSpareparts,
  isFuel,
  hasSafetyStock,
  agingCategoryConfig,
  qtyLabel,
  valLabel,
  qty,
  fmtQty,
  fmtVal,
}) {
  if (isChemical) return getChemicalColumns();
  if (isRawMaterial) return getRawMaterialColumns();
  if (isFinishing) return getFinishingColumns();
  if (isGeneral) return getGeneralColumns();
  if (isSpareparts) return getSparepartsColumns();
  if (isFuel) return getFuelColumns();

  // Kolom Kategori Standar
  const baseCols = [
    { key: "itemId", label: "Item ID", type: "code" },
    { key: "nama", label: "Nama Barang", type: "text" },
    { key: "group", label: "Group PPIC", type: "badge" },
    {
      key: "beginQty",
      label: `Begin (${qtyLabel})`,
      type: "custom",
      render: (v) => fmtQty(v),
    },
    {
      key: "inQty",
      label: `In (${qtyLabel})`,
      type: "custom",
      render: (v) => fmtQty(v),
    },
    {
      key: "outQty",
      label: `Out (${qtyLabel})`,
      type: "custom",
      render: (v) => fmtQty(v),
    },
    {
      key: "endQty",
      label: `End Stock (${qtyLabel})`,
      type: "custom",
      render: (v) => fmtQty(v),
    },
    {
      key: "endRp",
      label: `Nilai (${valLabel})`,
      type: "custom",
      render: (v) => fmtVal(v),
    },
  ];

  // Gap + Status (ganti kolom Safety Stock / F1)
  if (hasSafetyStock) {
    baseCols.push({
      key: "gap",
      label: "Gap",
      type: "custom",
      render: (_, r) => {
        let ss = 0;
        if (tipe === "B" || tipe === "K") {
          if (r.flagSafetyStock === 1) ss = qty(r.safetyStock);
        } else {
          ss = qty(r.safetyStock);
        }
        const gap = qty(r.endQty) - ss;
        const isUnsafe = gap < -0.01;
        return (
          <span
            className={`font-bold tabular-nums ${
              isUnsafe ? "text-red-600 dark:text-red-400" : "text-blue-600 dark:text-blue-400"
            }`}
          >
            {gap.toLocaleString("id-ID", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </span>
        );
      },
    });
    baseCols.push({
      key: "statusGap",
      label: "Status",
      type: "custom",
      render: (_, r) => {
        let ss = 0;
        if (tipe === "B" || tipe === "K") {
          if (r.flagSafetyStock === 1) ss = qty(r.safetyStock);
        } else {
          ss = qty(r.safetyStock);
        }
        const isUnsafe = qty(r.endQty) - ss < -0.01;
        return (
          <span
            className={`inline-flex px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wide border ${
              isUnsafe
                ? "bg-red-100 dark:bg-red-950/50 text-red-600 dark:text-red-400 border-red-300 dark:border-red-800"
                : "bg-blue-100 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border-blue-300 dark:border-blue-800"
            }`}
          >
            {isUnsafe ? "Unsafe" : "Safe"}
          </span>
        );
      },
    });
  }

  // Tambahkan Kolom Aging Dinamis sesuai kategori
  if (agingCategoryConfig) {
    agingCategoryConfig.keys.forEach((k) => {
      baseCols.push({
        key: k,
        label: agingCategoryConfig.labels[k] || k,
        type: "custom",
        render: (_, r) => {
          const v = num(r.raw[k]);
          return v > 0 ? (
            <span className="font-semibold tabular-nums text-slate-700 dark:text-slate-200">
              {fmtQty(v)}
            </span>
          ) : (
            <span className="text-slate-400">–</span>
          );
        },
      });
    });
  }

  return baseCols;
}

