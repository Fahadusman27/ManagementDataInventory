import { unwrapEncryptedResponse } from "../utils/cryptoPayload";

/**
 * Konfigurasi Base URL REST API Golang
 * 
 * Mekanisme Penentuan URL Backend:
 * 1. Mode Pengembangan (npm run dev):
 *    Secara default mengembalikan string kosong "" agar request /api melewati
 *    Vite Dev Proxy di vite.config.js. Ini mencegah masalah CORS dan network failure
 *    antar-komputer di jaringan lokal (LAN).
 * 
 * 2. Mode Produksi (npm run build / web server):
 *    - Jika VITE_API_BASE_URL diatur di .env -> gunakan URL tersebut (misal: http://localhost:9988).
 *    - Jika VITE_API_BASE_URL dikosongkan atau VITE_USE_PROXY=true -> gunakan relative path ""
 *      (sangat direkomendasikan saat dideploy di Apache/Nginx dengan SSL yang me-reverse proxy /api).
 *    - Fallback: otomatis mendeteksi protokol dan hostname browser dengan port backend.
 */

export const getApiBaseUrl = () => {
  // 1. Mode Pengembangan (npm run dev)
  if (import.meta.env.DEV) {
    // Jika developer ingin menembak langsung tanpa melewati proxy Vite dev:
    if (import.meta.env.VITE_DIRECT_API === "true" && import.meta.env.VITE_API_BASE_URL) {
      return import.meta.env.VITE_API_BASE_URL.trim().replace(/\/+$/, "");
    }
    // Default mode dev: gunakan relative path agar ditangani proxy Vite di vite.config.js
    return "";
  }

  // 2. Mode Produksi: Cek environment variable kustom
  if (typeof import.meta.env.VITE_API_BASE_URL === "string" && import.meta.env.VITE_API_BASE_URL.trim() !== "") {
    return import.meta.env.VITE_API_BASE_URL.trim().replace(/\/+$/, "");
  }

  // 3. Mode Produksi: Jika diset string kosong atau mode proxy diaktifkan
  if (import.meta.env.VITE_API_BASE_URL === "" || import.meta.env.VITE_USE_PROXY === "true") {
    return "";
  }

  // 4. Fallback otomatis jika tidak ada file .env
  const protocol = window.location.protocol || "http:";
  const hostname = import.meta.env.VITE_BACKEND_HOST || window.location.hostname || "localhost";
  const backendPort = import.meta.env.VITE_BACKEND_PORT || "8080";

  return `${protocol}//${hostname}:${backendPort}`;
};

export const API_BASE_URL = getApiBaseUrl();

/**
 * Helper untuk menyusun endpoint URL lengkap
 * @param {string} path - path endpoint, misalnya "/api/v1/auth/login"
 * @returns {string} - URL lengkap atau relative path
 */
export const apiUrl = (path) => {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${cleanPath}`;
};

export const TOKEN_STORAGE_KEY = "inventory_auth_token";

/**
 * Mengambil token autentikasi (sekarang dikelola di HttpOnly encrypted cookie)
 * @returns {string}
 */
export const getAuthToken = () => "";

/**
 * Helper untuk menyusun header request API
 * @param {Record<string, string>} customHeaders 
 * @returns {Record<string, string>}
 */
export const getAuthHeaders = (customHeaders = {}) => ({ ...customHeaders });

/**
 * Wrapper fetch terotentikasi via HttpOnly encrypted cookie (credentials: "include"),
 * sekaligus mendekripsi response JSON terenkripsi dari backend secara transparan.
 * @param {string} pathOrUrl 
 * @param {RequestInit & { skipUnauthorizedEvent?: boolean }} options 
 * @returns {Promise<Response>}
 */
export const authFetch = async (pathOrUrl, options = {}) => {
  const { skipUnauthorizedEvent = false, headers: customHeaders, ...fetchOptions } = options;
  const url =
    pathOrUrl.startsWith("http://") || pathOrUrl.startsWith("https://")
      ? pathOrUrl
      : apiUrl(pathOrUrl);

  const headers = getAuthHeaders(customHeaders);
  const rawResponse = await fetch(url, {
    ...fetchOptions,
    credentials: fetchOptions.credentials ?? "include",
    headers,
  });

  const response = await unwrapEncryptedResponse(rawResponse);

  if (response.status === 401 && !skipUnauthorizedEvent && typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("app:unauthorized"));
  }

  return response;
};
