import {
  RAW_MATERIAL_GROUPS,
  CHEMICAL_GROUPS,
  FUEL_GROUPS,
  FINISHING_MATERIAL_GROUPS,
} from "../shared/data/groupingConfig.js";

// ── Seeded Deterministic PRNG & Date Utilities ─────────────────────────────
function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createSeededRng(seedStr) {
  let s = hashString(seedStr) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function toIso(d) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function getDateList(startDate, endDate) {
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    return [toIso(new Date())];
  }
  const list = [];
  const cur = new Date(start);
  let guard = 0;
  while (cur <= end && guard < 370) {
    list.push(toIso(cur));
    cur.setDate(cur.getDate() + 1);
    guard++;
  }
  return list;
}

function shiftDate(isoDate, deltaDays) {
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  d.setDate(d.getDate() + deltaDays);
  return toIso(d);
}

// ── Dummy Data Generator: Produk Jadi A (fg-roll compatible schema) ────────
export function getMockFGRollResponse({ startDate, endDate }) {
  const dates = getDateList(startDate, endDate);
  const pricePerKg = 14500;

  const catalog = [
    {
      noRoll: "BTC-A1001",
      kode: "SKU-PA-01",
      nama: "Produk Alpha Standard",
      pm: "Line-01",
      market: "Domestik",
      jenis: "Grade A",
      kategori: "A",
      lokasi: "ZONA-A1-01",
      grammature: 70,
      lebar: 120,
      brightness: 92.5,
      baseKg: 185000,
      ageDays: 45,
      kategoriSale: "Reguler",
    },
    {
      noRoll: "BTC-A1002",
      kode: "SKU-PA-02",
      nama: "Produk Beta Premium",
      pm: "Line-02",
      market: "Ekspor",
      jenis: "Grade A",
      kategori: "B",
      lokasi: "ZONA-A2-03",
      grammature: 80,
      lebar: 140,
      brightness: 94.0,
      baseKg: 210000,
      ageDays: 110,
      kategoriSale: "Kontrak",
    },
    {
      noRoll: "BTC-A1003",
      kode: "SKU-PA-03",
      nama: "Produk Gamma Heavy",
      pm: "Line-03",
      market: "Domestik",
      jenis: "Grade B",
      kategori: "Cw",
      lokasi: "ZONA-B1-02",
      grammature: 100,
      lebar: 110,
      brightness: 88.2,
      baseKg: 152000,
      ageDays: 210,
      kategoriSale: "Reguler",
    },
    {
      noRoll: "BTC-A1004",
      kode: "SKU-PA-04",
      nama: "Produk Delta Light",
      pm: "Line-01",
      market: "Ekspor",
      jenis: "Grade A",
      kategori: "Cs",
      lokasi: "ZONA-B2-04",
      grammature: 60,
      lebar: 100,
      brightness: 91.0,
      baseKg: 164000,
      ageDays: 310,
      kategoriSale: "Kontrak",
    },
    {
      noRoll: "BTC-A1005",
      kode: "SKU-PA-05",
      nama: "Produk Omega Arsip",
      pm: "Line-02",
      market: "Domestik",
      jenis: "Reject Hold",
      kategori: "R",
      lokasi: "ZONA-C1-01",
      grammature: 90,
      lebar: 125,
      brightness: 82.0,
      baseKg: 68000,
      ageDays: 420, // > 1 tahun agar Aging > 1 Thn terisi realistis
      kategoriSale: "Non-Sale",
    },
  ];

  const rows = [];
  const stateKg = catalog.map((c) => c.baseKg);

  dates.forEach((dateStr, dIdx) => {
    catalog.forEach((item, iIdx) => {
      const rng = createSeededRng(`fg_roll:${dateStr}:${item.noRoll}`);
      const beginKg = stateKg[iIdx];

      const inPRD = Math.round((8000 + rng() * 14000) / 10) * 10;
      const inUDG = Math.round((1200 + rng() * 2500) / 10) * 10;
      const inPOT = rng() > 0.6 ? Math.round((600 + rng() * 1400) / 10) * 10 : 0;
      const inRET = rng() > 0.8 ? Math.round((300 + rng() * 700) / 10) * 10 : 0;

      const outSALE = Math.round((7500 + rng() * 12500) / 10) * 10;
      const outUDG = Math.round((1000 + rng() * 2200) / 10) * 10;
      const outPOT = rng() > 0.65 ? Math.round((500 + rng() * 1200) / 10) * 10 : 0;
      const outBON = rng() > 0.75 ? Math.round((200 + rng() * 600) / 10) * 10 : 0;

      const totalIn = inPRD + inUDG + inPOT + inRET;
      const totalOut = outSALE + outUDG + outPOT + outBON;
      const endKg = Math.max(0, beginKg + totalIn - totalOut);
      stateKg[iIdx] = endKg;

      const unitPrice = pricePerKg + iIdx * 650;
      const totalAge = item.ageDays + dIdx;
      const usiaLabel =
        totalAge > 365
          ? "> 1 Tahun"
          : totalAge > 180
            ? "7-12 Bulan"
            : totalAge > 90
              ? "3-6 Bulan"
              : "1-3 Bulan";

      rows.push({
        Tanggal: dateStr,
        NoRoll: item.noRoll,
        NoLHP: `LHP-${dateStr.replaceAll("-", "").slice(2)}-${String(iIdx + 1).padStart(2, "0")}`,
        TglLHP: shiftDate(dateStr, -item.ageDays),
        KodeKertas: item.kode,
        Market: item.market,
        Jenis: item.jenis,
        Tipe: "Batch",
        Kategori: item.kategori,
        PM: item.pm,
        NamaProdukPPIC: item.nama,
        Brightness: item.brightness,
        Grammature: item.grammature,
        Lebar: item.lebar,
        SatLebar: "cm",
        BeginStock: beginKg,
        In_PRD: inPRD,
        In_UDG: inUDG,
        In_POT: inPOT,
        In_RET: inRET,
        Out_SALE: outSALE,
        Out_UDG: outUDG,
        Out_POT: outPOT,
        Out_BON: outBON,
        EndStock: endKg,
        BeginStockRp: beginKg * unitPrice,
        In_PRDRp: inPRD * unitPrice,
        In_UDGRp: inUDG * unitPrice,
        In_POTRp: inPOT * unitPrice,
        In_RETRp: inRET * unitPrice,
        Out_SALERp: outSALE * unitPrice,
        Out_UDGRp: outUDG * unitPrice,
        Out_POTRp: outPOT * unitPrice,
        Out_BONRp: outBON * unitPrice,
        EndStockRp: endKg * unitPrice,
        LokasiRoll: item.lokasi,
        DiaCore: 76,
        SatDiaCore: "mm",
        KodeStock: 100 + iIdx,
        KodeKhusus: "STD",
        KodeProblem: item.kategori === "R" ? "PRB-02" : "-",
        Problem: item.kategori === "R" ? "Hold Inspeksi" : "-",
        DetailProblem: item.kategori === "R" ? "Menunggu verifikasi kualitas" : "-",
        Description: `Stok ${item.nama}`,
        Disclaimer: "-",
        Disposisi: item.kategori === "R" ? "Hold" : "Release",
        Sheeter: 0,
        UsiaStock: usiaLabel,
        KategoriSale: item.kategoriSale,
      });
    });
  });

  const lastDate = dates[dates.length - 1];
  const lastRows = rows.filter((r) => r.Tanggal === lastDate);
  const totalEndTon = lastRows.reduce((s, r) => s + r.EndStock, 0) / 1000;
  const maxCapacityTon = 5000;
  const utilPct = (totalEndTon / maxCapacityTon) * 100;

  return {
    data: rows,
    warehouseUtil: {
      tipe: "Produk Jadi A",
      targetDate: lastDate,
      maxCapacityTon,
      totalEndStockTon: totalEndTon,
      utilizationPct: utilPct,
      status: utilPct >= 100 ? "Overcapacity" : utilPct >= 90 ? "Warning" : "Normal",
    },
  };
}

// ── Dummy Data Generator: Produk Jadi B (fg-sheeter compatible schema) ─────
export function getMockFGSheeterResponse({ startDate, endDate }) {
  const dates = getDateList(startDate, endDate);
  const kgPerPack = 25;
  const packPerPallet = 40;
  const kgPerPallet = kgPerPack * packPerPallet; // 1000 kg / pallet
  const pricePerKg = 15800;

  const catalog = [
    {
      kodeKemas: "KMS-B201",
      nama: "Kemasan Pack Alpha",
      mesin: "Mesin-01",
      lokasi: "ZONA-S1-01",
      market: "Domestik",
      jenis: "Box A",
      grammature: 75,
      lebar: 85,
      basePallet: 140,
      ageDays: 40,
    },
    {
      kodeKemas: "KMS-B202",
      nama: "Kemasan Pack Beta",
      mesin: "Mesin-02",
      lokasi: "ZONA-S2-02",
      market: "Ekspor",
      jenis: "Box B",
      grammature: 90,
      lebar: 100,
      basePallet: 165,
      ageDays: 120,
    },
    {
      kodeKemas: "KMS-B203",
      nama: "Kemasan Pack Gamma",
      mesin: "Mesin-03",
      lokasi: "ZONA-S3-01",
      market: "Domestik",
      jenis: "Palet C",
      grammature: 110,
      lebar: 120,
      basePallet: 115,
      ageDays: 230,
    },
    {
      kodeKemas: "KMS-B204",
      nama: "Kemasan Pack Delta",
      mesin: "Mesin-01",
      lokasi: "ZONA-S1-04",
      market: "Ekspor",
      jenis: "Box A",
      grammature: 80,
      lebar: 90,
      basePallet: 88,
      ageDays: 400, // > 1 tahun
    },
  ];

  const rows = [];
  const statePallet = catalog.map((c) => c.basePallet);

  dates.forEach((dateStr, dIdx) => {
    catalog.forEach((item, iIdx) => {
      const rng = createSeededRng(`fg_sheeter:${dateStr}:${item.kodeKemas}`);
      const beginPallet = statePallet[iIdx];

      const inPRD_P = Math.round(4 + rng() * 10);
      const inUDG_P = Math.round(1 + rng() * 4);
      const inRET_P = rng() > 0.75 ? 1 : 0;

      const outSALE_P = Math.round(4 + rng() * 9);
      const outUDG_P = Math.round(1 + rng() * 3);

      const endPallet = Math.max(0, beginPallet + inPRD_P + inUDG_P + inRET_P - outSALE_P - outUDG_P);
      statePallet[iIdx] = endPallet;

      const toPack = (p) => p * packPerPallet;
      const toKg = (p) => p * kgPerPallet;
      const unitPrice = pricePerKg + iIdx * 700;
      const toRp = (p) => toKg(p) * unitPrice;

      const totalAge = item.ageDays + dIdx;
      const usiaLabel =
        totalAge > 365
          ? "> 1 Tahun"
          : totalAge > 180
            ? "7-12 Bulan"
            : totalAge > 90
              ? "3-6 Bulan"
              : "1-3 Bulan";

      rows.push({
        Tanggal: dateStr,
        KodeKemas: item.kodeKemas,
        NoLHP: `LHP-K-${dateStr.replaceAll("-", "").slice(2)}-${iIdx + 1}`,
        TglLHP: shiftDate(dateStr, -item.ageDays),
        KodeKertas: `SKU-PB-0${iIdx + 1}`,
        PM: item.mesin,
        Mesin: item.mesin,
        NamaProdukPPIC: item.nama,
        Market: item.market,
        LokasiRoll: item.lokasi,
        Jenis: item.jenis,
        Tipe: "Kemasan",
        TipePacking: "Palet Standar",
        Grammature: item.grammature,
        Lebar: item.lebar,
        Panjang: 120,
        UsiaStock: usiaLabel,
        KategoriSale: "Reguler",

        BeginStock_Pallet: beginPallet,
        BeginStock_Pack: toPack(beginPallet),
        BeginStock_Kg: toKg(beginPallet),
        BeginStock_Rp: toRp(beginPallet),

        InPRD_Pallet: inPRD_P,
        InPRD_Pack: toPack(inPRD_P),
        InPRD_Kg: toKg(inPRD_P),
        InPRD_Rp: toRp(inPRD_P),

        InRET_Pallet: inRET_P,
        InRET_Pack: toPack(inRET_P),
        InRET_Kg: toKg(inRET_P),
        InRET_Rp: toRp(inRET_P),

        InUDG_Pallet: inUDG_P,
        InUDG_Pack: toPack(inUDG_P),
        InUDG_Kg: toKg(inUDG_P),
        InUDG_Rp: toRp(inUDG_P),

        OutSALE_Pallet: outSALE_P,
        OutSALE_Pack: toPack(outSALE_P),
        OutSALE_Kg: toKg(outSALE_P),
        OutSALE_Rp: toRp(outSALE_P),

        OutUDG_Pallet: outUDG_P,
        OutUDG_Pack: toPack(outUDG_P),
        OutUDG_Kg: toKg(outUDG_P),
        OutUDG_Rp: toRp(outUDG_P),

        EndStock_Pallet: endPallet,
        EndStock_Pack: toPack(endPallet),
        EndStock_Kg: toKg(endPallet),
        EndStock_Rp: toRp(endPallet),
      });
    });
  });

  const lastDate = dates[dates.length - 1];
  const lastRows = rows.filter((r) => r.Tanggal === lastDate);
  const totalEndTon = lastRows.reduce((s, r) => s + r.EndStock_Kg, 0) / 1000;
  const maxCapacityTon = 5000;
  const utilPct = (totalEndTon / maxCapacityTon) * 100;

  return {
    data: rows,
    warehouseUtil: {
      tipe: "Produk Jadi B",
      targetDate: lastDate,
      maxCapacityTon,
      totalEndStockTon: totalEndTon,
      utilizationPct: utilPct,
      status: utilPct >= 100 ? "Overcapacity" : utilPct >= 90 ? "Warning" : "Normal",
    },
  };
}

// ── Dummy Data Generator: 6 Modul Stok Material (B, K, R, P, A, S) ─────────
export function getMockStockResponse({ tipe, startDate, endDate }) {
  const upperType = String(tipe || "B").toUpperCase();
  const rng = createSeededRng(`stock:${upperType}:${startDate}:${endDate}`);

  if (upperType === "K") {
    return buildChemicalMockData(startDate, endDate, rng);
  }

  const groupPoolMap = {
    B: RAW_MATERIAL_GROUPS,
    R: FUEL_GROUPS,
    P: FINISHING_MATERIAL_GROUPS,
    A: ["Perlengkapan Kantor", "Material Kebersihan", "Keselamatan Kerja", "Alat Tulis", "Kemasan Pendukung"],
    S: ["Bearing & Seal", "Sabuk Penggerak", "Katup & Pipa", "Sensor Industri", "Komponen Listrik"],
  };

  const namePrefixes = {
    B: ["Bahan Serat", "Material Inti", "Komponen Dasar", "Resin Industri"],
    R: ["Solar Industri", "Biomassa Padat", "Gas Operasional"],
    P: ["Klem Pengikat", "Plastik Wrapping", "Label Barcode", "Palet Kayu", "Perekat Kemas"],
    A: ["Sarung Tangan Safety", "Helm Proyek", "Kertas Administrasi", "Pembersih Lantai", "Lakban Industri"],
    S: ["Bearing Heavy Duty", "V-Belt Industri", "Solenoid Valve", "Sensor Proximity", "Contactor Panel"],
  };

  const groups = groupPoolMap[upperType] || RAW_MATERIAL_GROUPS;
  const prefixes = namePrefixes[upperType] || namePrefixes.B;
  const count = upperType === "R" ? 6 : 12;
  const rows = [];

  for (let i = 0; i < count; i++) {
    const group = groups[i % groups.length];
    const prefix = prefixes[i % prefixes.length];
    const itemName = `${prefix} ${String.fromCharCode(65 + (i % 6))}-${i + 1}`;
    const dept = `ZONA-${String.fromCharCode(65 + (i % 4))}${1 + (i % 3)}`;

    const scale = upperType === "B" ? 450 : upperType === "R" ? 280 : 120;
    const unitPrice = upperType === "B" ? 6_500_000 : upperType === "R" ? 11_200_000 : 185_000;

    const beginU = Math.round((0.6 + rng() * 1.4) * scale);
    const inBPB = Math.round((0.3 + rng() * 0.8) * scale);
    const inNota = Math.round((0.05 + rng() * 0.2) * scale);
    const inRET = Math.round((0.02 + rng() * 0.08) * scale);
    const outUSE = Math.round((0.25 + rng() * 0.75) * scale);
    const outNota = Math.round((0.02 + rng() * 0.12) * scale);
    const endU = Math.max(10, beginU + inBPB + inNota + inRET - outUSE - outNota);

    const hasSafety = upperType === "B" || upperType === "R" || upperType === "P";
    // Buat sebagian item berada di bawah safety stock agar indikator & filter Below Safety tampil aktif
    const safetyStock = hasSafety
      ? i % 3 === 0
        ? Math.round(endU * 1.35)
        : Math.round(endU * 0.65)
      : 0;
    const flagSafety = hasSafety ? 1 : 0;

    const row = {
      ItemID: `MAT-${upperType}-${String(1001 + i)}`,
      Nama: itemName,
      Tipe: upperType,
      GroupPPIC: group,
      DeptID_SPI: dept,
      SafetyStock: safetyStock,
      FlagSafetyStock: flagSafety,
      TanggalUpdate: endDate,
      Periode: endDate.slice(0, 7),

      BeginStock_Unit: beginU,
      BeginStock_Rp: beginU * unitPrice,
      InBPB_Unit: inBPB,
      InBPB_Rp: inBPB * unitPrice,
      InNota_Unit: inNota,
      InNota_Rp: inNota * unitPrice,
      InRET_Unit: inRET,
      InRET_Rp: inRET * unitPrice,
      OutUSE_Unit: outUSE,
      OutUSE_Rp: outUSE * unitPrice,
      OutNota_Unit: outNota,
      OutNota_Rp: outNota * unitPrice,
      EndStock_Unit: endU,
      EndStock_Rp: endU * unitPrice,
    };

    // Distribusi bucket Aging sesuai kategori tipe (B, P, R, A, S)
    const u1 = Math.round(endU * 0.45);
    const u2 = Math.round(endU * 0.25);
    const u3 = Math.round(endU * 0.15);
    const u4 = Math.round(endU * 0.10);
    const u5 = Math.max(0, endU - u1 - u2 - u3 - u4);

    if (upperType === "B") {
      Object.assign(row, {
        Aging_1_6Month: u1 + u2,
        Aging_7_12Month: u3,
        Aging_Over1Year: u4,
        Aging_Undefined: u5,
        Aging_1_6MonthRp: (u1 + u2) * unitPrice,
        Aging_7_12MonthRp: u3 * unitPrice,
        Aging_Over1YearRp: u4 * unitPrice,
        Aging_UndefinedRp: u5 * unitPrice,
      });
    } else if (upperType === "P" || upperType === "R") {
      Object.assign(row, {
        Aging_1_2Month: u1,
        Aging_3_6Month: u2,
        Aging_Over6Month: u3,
        Aging_Over1Year: u4,
        Aging_Undefined: u5,
        Aging_1_2MonthRp: u1 * unitPrice,
        Aging_3_6MonthRp: u2 * unitPrice,
        Aging_Over6MonthRp: u3 * unitPrice,
        Aging_Over1YearRp: u4 * unitPrice,
        Aging_UndefinedRp: u5 * unitPrice,
      });
    } else if (upperType === "A") {
      Object.assign(row, {
        Aging_1_9Month: u1 + u2 + u3,
        Aging_10_12Month: u4,
        Aging_Over1Year: Math.round(u5 * 0.6),
        Aging_Undefined: u5 - Math.round(u5 * 0.6),
        Aging_1_9MonthRp: (u1 + u2 + u3) * unitPrice,
        Aging_10_12MonthRp: u4 * unitPrice,
        Aging_Over1YearRp: Math.round(u5 * 0.6) * unitPrice,
        Aging_UndefinedRp: (u5 - Math.round(u5 * 0.6)) * unitPrice,
      });
    } else if (upperType === "S") {
      Object.assign(row, {
        Aging_1_3Month: u1,
        Aging_4_6Month: u2,
        Aging_7_9Month: Math.round(u3 * 0.6),
        Aging_10_12Month: u3 - Math.round(u3 * 0.6),
        Aging_Over1Year: u4,
        Aging_Undefined: u5,
        Aging_1_3MonthRp: u1 * unitPrice,
        Aging_4_6MonthRp: u2 * unitPrice,
        Aging_7_9MonthRp: Math.round(u3 * 0.6) * unitPrice,
        Aging_10_12MonthRp: (u3 - Math.round(u3 * 0.6)) * unitPrice,
        Aging_Over1YearRp: u4 * unitPrice,
        Aging_UndefinedRp: u5 * unitPrice,
      });
    }

    rows.push(row);
  }

  let warehouseUtil = null;
  if (upperType === "B") {
    const totalEndTon = rows.reduce((s, r) => s + r.EndStock_Unit, 0);
    const maxCapacityTon = 24500;
    const utilPct = (totalEndTon / maxCapacityTon) * 100;
    warehouseUtil = {
      tipe: "B",
      category: "Bahan Baku",
      maxCapacityTon,
      totalEndStock: totalEndTon,
      utilizationPct: utilPct,
      status: utilPct >= 100 ? "Overcapacity" : utilPct >= 90 ? "Warning" : "Normal",
    };
  }

  return {
    data: rows,
    overOneYearAlerts: [],
    columns: Object.keys(rows[0] || {}),
    categoryName: upperType,
    warehouseUtil,
  };
}

function buildChemicalMockData(startDate, endDate, rng) {
  const locations = [
    { kd: "LOC-A1", nm: "Zona Gudang A1" },
    { kd: "LOC-B1", nm: "Zona Gudang B1" },
    { kd: "LOC-U1", nm: "Unit Utilitas" },
    { kd: "LOC-P1", nm: "Area Proses 1" },
  ];
  const statuses = [
    { label: "Expired", daysOffset: -20, aging: "> 1 Tahun" },
    { label: "<=30 Hari", daysOffset: 15, aging: "7-12 Bulan" },
    { label: "31-90 Hari", daysOffset: 60, aging: "3-6 Bulan" },
    { label: ">90 Hari", daysOffset: 180, aging: "1-3 Bulan" },
  ];

  const rows = [];
  for (let i = 0; i < 12; i++) {
    const group = CHEMICAL_GROUPS[i % CHEMICAL_GROUPS.length];
    const loc = locations[i % locations.length];
    const st = statuses[i % statuses.length];
    const unitPrice = 9_200_000 + i * 450_000;

    const begin = Math.round((12 + rng() * 25) * 10) / 10;
    const inBPB = Math.round((5 + rng() * 14) * 10) / 10;
    const inNota = Math.round((1 + rng() * 3) * 10) / 10;
    const outUSE = Math.round((4 + rng() * 12) * 10) / 10;
    const outNota = Math.round((0.5 + rng() * 2) * 10) / 10;
    const end = Math.max(1, Math.round((begin + inBPB + inNota - outUSE - outNota) * 10) / 10);
    const safety = i % 3 === 0 ? Math.round(end * 1.4) : Math.round(end * 0.6);

    rows.push({
      NoBrg: `BCH-${2026}-${String(i + 1).padStart(3, "0")}`,
      NoBPBP: `RCV-${endDate.slice(2, 7).replace("-", "")}-${String(i + 1).padStart(3, "0")}`,
      TglBPB: startDate,
      KdBrg: `CHM-${100 + i}`,
      NmBrg: `${group} Grade ${String.fromCharCode(65 + (i % 3))}`,
      Sat: "Ton",
      JmlKemas: Math.round(end * 4),
      BeginStock: begin,
      BeginStock_Rp: begin * unitPrice,
      InBPB: inBPB,
      InBPB_Rp: inBPB * unitPrice,
      InNota: inNota,
      InNota_Rp: inNota * unitPrice,
      OutUSE: outUSE,
      OutUSE_Rp: outUSE * unitPrice,
      OutNota: outNota,
      OutNota_Rp: outNota * unitPrice,
      EndStock: end,
      EndStock_Rp: end * unitPrice,
      TglExpired: shiftDate(endDate, st.daysOffset),
      Kategori: group,
      KdLokasi: loc.kd,
      NmLokasi: loc.nm,
      NoOPB: `REQ-${400 + i}`,
      NoSPPB: `REF-${700 + i}`,
      GroupID: group,
      Nama: group,
      Aging: st.aging,
      ExpiredStatus: st.label,
      SisaHari: st.daysOffset,
      SafetyStock: safety,
      FlagSafetyStock: 1,
      TanggalUpdate: endDate,
      Periode: endDate.slice(0, 7),
    });
  }

  return {
    data: rows,
    overOneYearAlerts: rows.filter((r) => r.Aging === "> 1 Tahun"),
    columns: Object.keys(rows[0] || {}),
    categoryName: "Bahan Penunjang",
    warehouseUtil: null,
  };
}
