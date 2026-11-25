/**
 * Configuration Master Data Grouping / Kategori Standard Perusahaan
 *
 * Digunakan untuk standarisasi filtering dan grouping pada modul inventory:
 * - Raw Material (Bahan Baku - Tipe B)
 * - Chemical (Bahan Kimia - Tipe K)
 * - Fuel (Bahan Bakar - Tipe R)
 * - Finishing Material (Tipe P)
 */

/** @type {readonly string[]} Master Kategori Raw Material (23 item) */
export const RAW_MATERIAL_GROUPS = [
  "BCTMP HARDWOOD",
  "BCTMP SOFTWOOD",
  "Box Lokal",
  "Box Sortir",
  "DSOCC",
  "DSOCC SORTIR",
  "DSOCC WASTE",
  "Duplex Lokal",
  "MIXED",
  "NDLKCA",
  "OCC",
  "OINP",
  "OMG",
  "OMG Lokal",
  "ONP",
  "ONP Lokal",
  "ONP Lokal A",
  "ONP Sortir",
  "Pulp LBKP",
  "SOP Lokal",
  "SWL",
  "SWL Lokal A",
  "SWL Lokal B",
];

/** @type {readonly string[]} Master Kategori Chemical (32 item) */
export const CHEMICAL_GROUPS = [
  "ADITIVE BRIGTNESS",
  "ADITIVE FILLER",
  "ANTI SCALE",
  "BIOCIDE",
  "BLEACHING",
  "BOIL OUT",
  "CANVAS CLEANING",
  "CATO",
  "CHELATING AGENT",
  "CHEMICAL P",
  "CHLOTING CLEANING",
  "CLEANING",
  "CS 2011 H",
  "DAF CHEMICAL",
  "DEFOAMER",
  "DEINKING AGENT",
  "DRYER CONDITIONING",
  "DYES",
  "EKSTERNAL SIZING",
  "EKSTERNAL SIZING (PRINTABILITY)",
  "ENZIM ANTISTICKIES",
  "ENZIM PULPING",
  "FELT CLEANING",
  "FLOKULAN DAF",
  "FLOKULAN WWT",
  "GENERAL",
  "INTERNAL SIZING",
  "KOAGULAN DAF",
  "PULPING CHEM",
  "RETENTION",
  "SIZE PRESS",
  "WIRE CONDITIONING",
];

/** @type {readonly string[]} Master Kategori Fuel (3 item) */
export const FUEL_GROUPS = [
  "Arang",
  "Baru Bara",
  "Solar",
];

/** @type {readonly string[]} Master Kategori Finishing Material (19 item) */
export const FINISHING_MATERIAL_GROUPS = [
  "Clem Tali Strapping",
  "Isolasi",
  "Kraft Linier",
  "Kraft Samping",
  "Label",
  "Label Barcode",
  "Layer",
  "Lem Kertas",
  "Opp Tape",
  "Palet Kayu uk. 94 x 140 cm",
  "Pallet",
  "Paper Core",
  "Penanda Roll",
  "Stempel",
  "Sticker Label",
  "Stretch Film",
  "Sumbat Core",
  "Tali Ratchet",
  "Tali Strapping",
];

/**
 * Mapping dari Tipe/Halaman ke daftar Master Kategori yang sesuai.
 */
export const GROUPING_MAP = {
  // Berdasarkan kode tipe database
  B: RAW_MATERIAL_GROUPS,
  K: CHEMICAL_GROUPS,
  R: FUEL_GROUPS,
  P: FINISHING_MATERIAL_GROUPS,

  // Berdasarkan slug halaman
  "raw-material": RAW_MATERIAL_GROUPS,
  "bahan-baku": RAW_MATERIAL_GROUPS,
  "chemical": CHEMICAL_GROUPS,
  "bahan-penunjang": CHEMICAL_GROUPS,
  "fuel": FUEL_GROUPS,
  "energi-bbm": FUEL_GROUPS,
  "finishing-material": FINISHING_MATERIAL_GROUPS,
  "material-kemas": FINISHING_MATERIAL_GROUPS,

  // Berdasarkan Title
  "Raw Material": RAW_MATERIAL_GROUPS,
  "Bahan Baku": RAW_MATERIAL_GROUPS,
  "Chemical": CHEMICAL_GROUPS,
  "Bahan Penunjang": CHEMICAL_GROUPS,
  "Fuel": FUEL_GROUPS,
  "Energi & BBM": FUEL_GROUPS,
  "Finishing Material": FINISHING_MATERIAL_GROUPS,
  "Material Kemas": FINISHING_MATERIAL_GROUPS,
};

/**
 * Normalisasi string: lowercase, trim whitespace di awal/akhir,
 * dan kompresi multiple whitespace menjadi 1 spasi.
 * @param {string | null | undefined} str
 * @returns {string}
 */
export function normalizeStr(str) {
  if (!str) return "";
  return String(str).toLowerCase().trim().replace(/\s+/g, " ");
}

/**
 * Mengambil master array grouping berdasarkan tipe / halaman.
 * Jika tidak ditemukan di master, fungsi ini akan mengembalikan fallback (misal dari data aktual).
 * @param {string} pageOrTipe
 * @param {string[]} [fallback=[]]
 * @returns {string[]}
 */
export function getMasterGroups(pageOrTipe, fallback = []) {
  if (!pageOrTipe) return fallback;
  return GROUPING_MAP[pageOrTipe] ?? fallback;
}

/**
 * Memeriksa apakah suatu item cocok dengan filter grouping yang dipilih.
 * Tahan terhadap perbedaan huruf besar/kecil (case-insensitive) dan spasi berlebih.
 *
 * @param {string | null | undefined} itemGroup - Nilai group pada data item
 * @param {string | string[] | null | undefined} selectedGroup - Grup yang dipilih ("ALL", string tunggal, atau array)
 * @returns {boolean}
 */
export function matchGroup(itemGroup, selectedGroup) {
  // Jika tidak ada filter yang dipilih atau memilih "ALL" / "Semua Kategori"
  if (
    !selectedGroup ||
    selectedGroup === "ALL" ||
    selectedGroup === "" ||
    (Array.isArray(selectedGroup) && selectedGroup.length === 0)
  ) {
    return true;
  }

  const cleanItem = normalizeStr(itemGroup);

  // Jika selectedGroup berupa array (multi-select)
  if (Array.isArray(selectedGroup)) {
    return selectedGroup.some((g) => {
      if (g === "ALL" || !g) return true;
      return cleanItem === normalizeStr(g);
    });
  }

  // Single select string
  return cleanItem === normalizeStr(selectedGroup);
}
