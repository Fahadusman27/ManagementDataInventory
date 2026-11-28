import React from "react";
import { getExpiredStatusBadge } from "./chemicalUtils";

export function getChemicalColumns() {
  return [
    { key: "NoBrg", label: "No Item", type: "code" },
    { key: "NoBPBP", label: "No Penerimaan", type: "code" },
    { key: "TglBPB", label: "Tgl Terima", type: "text" },
    { key: "KdBrg", label: "Kode Barang", type: "code" },
    { key: "NmBrg", label: "Nama Barang", type: "text" },
    { key: "Sat", label: "Satuan", type: "text" },
    { key: "JmlKemas", label: "Jml Kemasan", type: "number" },
    { key: "BeginStock", label: "Stok Awal", type: "number" },
    { key: "BeginStock_Rp", label: "Nilai Awal", type: "number" },
    { key: "InBPB", label: "Masuk Terima", type: "number" },
    { key: "InBPB_Rp", label: "Nilai Terima", type: "number" },
    { key: "InNota", label: "Masuk Nota", type: "number" },
    { key: "InNota_Rp", label: "Nilai Nota", type: "number" },
    { key: "OutUSE", label: "Keluar Pakai", type: "number" },
    { key: "OutUSE_Rp", label: "Nilai Pakai", type: "number" },
    { key: "OutNota", label: "Keluar Nota", type: "number" },
    { key: "OutNota_Rp", label: "Nilai Out Nota", type: "number" },
    { key: "EndStock", label: "Stok Akhir", type: "number" },
    { key: "EndStock_Rp", label: "Nilai Akhir", type: "number" },
    { key: "TglExpired", label: "Tgl Kadaluarsa", type: "text" },
    { key: "Kategori", label: "Kategori", type: "badge" },
    { key: "KdLokasi", label: "Kode Lokasi", type: "code" },
    { key: "NmLokasi", label: "Nama Lokasi", type: "text" },
    { key: "NoOPB", label: "No Permintaan", type: "code" },
    { key: "NoSPPB", label: "No Referensi", type: "code" },
    { key: "GroupID", label: "Kode Group", type: "code" },
    { key: "Nama", label: "Nama", type: "text" },
    { key: "Aging", label: "Usia Stok", type: "badge" },
    {
      key: "ExpiredStatus",
      label: "Status Kadaluarsa",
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
