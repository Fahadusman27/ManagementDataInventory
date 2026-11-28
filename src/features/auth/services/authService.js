/**
 * Auth Service (Mode Dummy Frontend Standalone)
 * Menangani autentikasi lokal tanpa koneksi ke server backend.
 */

const DEMO_USERS = {
  "DEMO-01": { nama: "Andi Pratama", kodeDepartemen: "Inventory" },
  "1001": { nama: "Budi Santoso", kodeDepartemen: "Warehouse" },
  "ADMIN": { nama: "Rina Kusuma", kodeDepartemen: "Operasional" },
};

export async function loginUser(nomorID, password) {
  const cleanId = String(nomorID || "").trim();
  const cleanPass = String(password || "").trim();

  if (!cleanId || !cleanPass) {
    throw new Error("Nomor ID dan Password wajib diisi.");
  }
  if (cleanId.length < 2) {
    throw new Error("Nomor ID minimal 2 karakter.");
  }
  if (cleanPass.length < 3) {
    throw new Error("Password minimal 3 karakter.");
  }

  const preset = DEMO_USERS[cleanId.toUpperCase()];
  const user = {
    nomorID: cleanId,
    nama: preset?.nama || `Operator ${cleanId}`,
    kodeDepartemen: preset?.kodeDepartemen || "Inventory",
  };

  return {
    status: "success",
    message: `Login berhasil! Selamat datang, ${user.nama}`,
    data: user,
  };
}
