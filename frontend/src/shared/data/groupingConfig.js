/**
 * Configuration Master Data Grouping / Kategori Standar
 *
 * Digunakan untuk standarisasi filtering dan grouping pada modul inventory:
 * - Bahan Baku (Tipe B)
 * - Bahan Penunjang (Tipe K)
 * - Energi & BBM (Tipe R)
 * - Material Kemas (Tipe P)
 */

/** @type {readonly string[]} Master Kategori Bahan Baku */
export const RAW_MATERIAL_GROUPS = [
  "Bahan Serat A",
  "Bahan Serat B",
  "Material Daur Ulang A",
  "Material Daur Ulang B",
  "Komponen Dasar A",
  "Komponen Dasar B",
  "Bahan Baku Primer",
  "Resin Industri",
];

/** @type {readonly string[]} Master Kategori Bahan Penunjang */
export const CHEMICAL_GROUPS = [
  "Aditif Proses",
  "Aditif Pelapis",
  "Agen Pembersih",
  "Agen Pemisah",
  "Penstabil pH",
  "Koagulan Utama",
  "Flokulan Sistem",
  "Pelarut Teknis",
  "Katalis Reaksi",
  "Penguat Struktur",
];

/** @type {readonly string[]} Master Kategori Energi & BBM */
export const FUEL_GROUPS = [
  "Bahan Bakar Cair",
  "Bahan Bakar Padat",
  "Energi Cadangan",
];

/** @type {readonly string[]} Master Kategori Material Kemas */
export const FINISHING_MATERIAL_GROUPS = [
  "Klem Pengikat",
  "Isolasi Kemas",
  "Pelindung Tepi",
  "Label Identitas",
  "Label Barcode",
  "Lembaran Pelapis",
  "Perekat Kemasan",
  "Palet Kayu",
  "Palet Standar",
  "Inti Gulungan",
  "Plastik Wrapping",
  "Tali Pengikat",
];

/**
 * Mapping dari Tipe/Halaman ke daftar Master Kategori yang sesuai.
 */
export const GROUPING_MAP = {
  // Berdasarkan kode tipe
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
 * @param {string | null | undefined} itemGroup
 * @param {string | string[] | null | undefined} selectedGroup
 * @returns {boolean}
 */
export function matchGroup(itemGroup, selectedGroup) {
  if (
    !selectedGroup ||
    selectedGroup === "ALL" ||
    selectedGroup === "" ||
    (Array.isArray(selectedGroup) && selectedGroup.length === 0)
  ) {
    return true;
  }

  const cleanItem = normalizeStr(itemGroup);

  if (Array.isArray(selectedGroup)) {
    return selectedGroup.some((g) => {
      if (g === "ALL" || !g) return true;
      return cleanItem === normalizeStr(g);
    });
  }

  return cleanItem === normalizeStr(selectedGroup);
}
