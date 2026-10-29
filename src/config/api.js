/**
 * Konfigurasi Base URL REST API Golang
 * 
 * Mekanisme Penentuan URL Backend:
 * 1. Jika ada environment variable VITE_API_BASE_URL di file .env -> gunakan nilai tersebut.
 * 2. Mode Pengembangan (npm run dev) -> gunakan string kosong "" agar otomatis diteruskan
 *    oleh dev-proxy Vite di vite.config.js (http://localhost:8080).
 * 3. Mode Produksi (akses via Apache/Laragon/LAN) -> tembak LANGSUNG port backend Golang (8080)
 *    berdasarkan hostname saat ini (misalnya: http://172.16.1.7:8080 atau http://localhost:8080).
 *    Dengan cara ini, frontend TIDAK PERLU lagi melewati proxy Apache / file .htaccess!
 */

export const getApiBaseUrl = () => {
  // 1. Cek environment variable kustom
  if (import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL.replace(/\/+$/, "");
  }

  // 2. Jika running di Vite Dev Server (localhost:5173), gunakan relative path proxy
  if (import.meta.env.DEV) {
    return "";
  }

  // 3. Jika production build diakses via browser:
  // window.location.hostname otomatis mendeteksi apakah diakses dari "localhost", "127.0.0.1", atau IP LAN "172.16.1.7"
  const protocol = window.location.protocol || "http:";
  const hostname = window.location.hostname || "localhost";
  const backendPort = import.meta.env.VITE_BACKEND_PORT || "8080";

  return `${protocol}//${hostname}:${backendPort}`;
};

export const API_BASE_URL = getApiBaseUrl();

/**
 * Helper untuk menyusun endpoint URL lengkap
 * @param {string} path - path endpoint, misalnya "/api/v1/auth/login"
 * @returns {string} - URL lengkap, misalnya "http://172.16.1.7:8080/api/v1/auth/login"
 */
export const apiUrl = (path) => {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${cleanPath}`;
};
