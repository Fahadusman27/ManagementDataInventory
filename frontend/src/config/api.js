/**
 * Konfigurasi Mode Standalone Frontend (Tanpa Koneksi Backend)
 * Seluruh data dan autentikasi dijalankan langsung menggunakan data dummy lokal.
 */

export const IS_STANDALONE_MODE = true;
export const TOKEN_STORAGE_KEY = "inventory_auth_token";

export const getApiBaseUrl = () => "";
export const API_BASE_URL = "";
export const apiUrl = (path) => (path.startsWith("/") ? path : `/${path}`);
export const getAuthToken = () => "";
export const getAuthHeaders = (customHeaders = {}) => ({ ...customHeaders });
