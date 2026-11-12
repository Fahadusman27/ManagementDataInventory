import React from "react";
import { getExpiredStatusBadge } from "./chemicalUtils";

export function getChemicalColumns() {
  return [
    { key: "NoBrg", label: "NoBrg", type: "code" },
    { key: "NoBPBP", label: "NoBPBP", type: "code" },
    { key: "TglBPB", label: "TglBPB", type: "text" },
    { key: "KdBrg", label: "KdBrg", type: "code" },
    { key: "NmBrg", label: "NmBrg", type: "text" },
    { key: "Sat", label: "Sat", type: "text" },
    { key: "JmlKemas", label: "JmlKemas", type: "number" },
    { key: "BeginStock", label: "BeginStock", type: "number" },
    { key: "BeginStock_Rp", label: "BeginStock_Rp", type: "number" },
    { key: "InBPBP", label: "InBPBP", type: "number" },
    { key: "InBPBP_Rp", label: "InBPBP_Rp", type: "number" },
    { key: "InNota", label: "InNota", type: "number" },
    { key: "InNota_Rp", label: "InNota_Rp", type: "number" },
    { key: "OutUSE", label: "OutUSE", type: "number" },
    { key: "OutUSE_Rp", label: "OutUSE_Rp", type: "number" },
    { key: "OutNota", label: "OutNota", type: "number" },
    { key: "OutNota_Rp", label: "OutNota_Rp", type: "number" },
    { key: "EndStock", label: "EndStock", type: "number" },
    { key: "EndStock_Rp", label: "EndStock_Rp", type: "number" },
    { key: "TglExpired", label: "TglExpired", type: "text" },
    { key: "Kategori", label: "Kategori", type: "badge" },
    { key: "KdLokasi", label: "KdLokasi", type: "code" },
    { key: "NmLokasi", label: "NmLokasi", type: "text" },
    { key: "NoOPB", label: "NoOPB", type: "code" },
    { key: "NoSPPB", label: "NoSPPB", type: "code" },
    { key: "GroupID", label: "GroupID", type: "code" },
    { key: "Nama", label: "Nama", type: "text" },
    { key: "Aging", label: "Aging", type: "badge" },
    {
      key: "ExpiredStatus",
      label: "ExpiredStatus",
      type: "custom",
      align: "left",
      render: (v) => {
        const badge = getExpiredStatusBadge(v);
        if (!badge) return <span className="text-slate-400">–</span>;
        return (
          <span
            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide ${badge.className}`}
          >
            {badge.label}
          </span>
        );
      },
    },
  ];
}

