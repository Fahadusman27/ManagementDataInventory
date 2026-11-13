import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { apiUrl, TOKEN_STORAGE_KEY } from "../../config/api";

const AuthContext = createContext(null);

export const STORAGE_KEY = "adiprima_inventory_user";
export const LAST_ACTIVITY_KEY = "adiprima_inventory_last_activity";

// Durasi sesi tanpa aktivitas: 30 menit (30 * 60 * 1000 = 1.800.000 ms)
export const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000;
// Throttle penyimpanan timestamp ke localStorage (setiap 30 detik)
const THROTTLE_INTERVAL_MS = 30 * 1000;
// Interval pengecekan keaktifan sesi (setiap 15 detik)
const CHECK_INTERVAL_MS = 15 * 1000;

export function AuthProvider({ children }) {
  // Pengecekan awal saat aplikasi pertama kali dimuat
  // Bersihkan data sesi lama secara senyap (silent) tanpa memunculkan pesan error merah saat baru buka website
  const [sessionExpiredMessage, setSessionExpiredMessage] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const lastActive = localStorage.getItem(LAST_ACTIVITY_KEY);
      if (saved && lastActive) {
        const diff = Date.now() - parseInt(lastActive, 10);
        if (diff >= INACTIVITY_TIMEOUT_MS) {
          localStorage.removeItem(STORAGE_KEY);
          localStorage.removeItem(TOKEN_STORAGE_KEY);
          localStorage.removeItem(LAST_ACTIVITY_KEY);
          return "";
        }
      }
    } catch {
      // ignore
    }
    return "";
  });

  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const lastActive = localStorage.getItem(LAST_ACTIVITY_KEY);
      if (!saved) return null;

      if (lastActive) {
        const diff = Date.now() - parseInt(lastActive, 10);
        if (diff >= INACTIVITY_TIMEOUT_MS) {
          return null;
        }
      }
      const parsed = JSON.parse(saved);
      if (parsed?.nomorID === "ADM-001" || parsed?.role === "admin") {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        localStorage.removeItem(LAST_ACTIVITY_KEY);
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  });

  const [isLoadingAuth, setIsLoadingAuth] = useState(false);

  // Ref untuk melacak aktivitas terakhir secara in-memory untuk performa tinggi
  const lastActivityRef = useRef(Date.now());
  const lastSavedRef = useRef(Date.now());

  // Simpan perubahan user ke localStorage
  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
        if (user.token) {
          localStorage.setItem(TOKEN_STORAGE_KEY, user.token);
        }
        if (!localStorage.getItem(LAST_ACTIVITY_KEY)) {
          localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
        }
      } else {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        localStorage.removeItem(LAST_ACTIVITY_KEY);
      }
    } catch (e) {
      console.warn("Gagal menyimpan session user ke localStorage:", e);
    }
  }, [user]);

  /**
   * Fungsi Logout
   * Menerima opsional pesan alasan logout (misal timeout sesi)
   */
  const logout = useCallback((reasonMsg = "") => {
    setUser(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(LAST_ACTIVITY_KEY);
    } catch {
      // ignore
    }
    if (typeof reasonMsg === "string" && reasonMsg) {
      setSessionExpiredMessage(reasonMsg);
    } else {
      setSessionExpiredMessage("");
    }
  }, []);

  const clearSessionExpiredMessage = useCallback(() => {
    setSessionExpiredMessage("");
  }, []);

  /**
   * Memperbarui timestamp aktivitas terakhir
   */
  const updateActivity = useCallback(() => {
    const now = Date.now();
    lastActivityRef.current = now;

    // Throttle penulisan ke localStorage agar tidak membebani browser saat mouse move cepat
    if (now - lastSavedRef.current > THROTTLE_INTERVAL_MS) {
      lastSavedRef.current = now;
      try {
        localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
      } catch {
        // ignore
      }
    }
  }, []);

  /**
   * Listener aktivitas user & timer auto-logout 30 menit jika tidak ada aktivitas
   */
  useEffect(() => {
    if (!user) return;

    const now = Date.now();
    lastActivityRef.current = now;
    lastSavedRef.current = now;
    try {
      localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
    } catch {
      // ignore
    }

    const checkTimeout = () => {
      let lastActive = lastActivityRef.current;
      try {
        const stored = localStorage.getItem(LAST_ACTIVITY_KEY);
        if (stored) {
          const parsed = parseInt(stored, 10);
          if (!isNaN(parsed) && parsed > lastActive) {
            lastActive = parsed;
            lastActivityRef.current = parsed;
          }
        }
      } catch {
        // ignore
      }

      if (Date.now() - lastActive >= INACTIVITY_TIMEOUT_MS) {
        logout("Sesi Anda telah berakhir karena tidak ada aktivitas selama 30 menit. Silakan login kembali.");
      }
    };

    // Daftar interaksi user yang dianggap sebagai aktivitas aktif
    const events = ["mousedown", "mousemove", "keydown", "scroll", "touchstart", "click", "wheel"];

    const handleUserActivity = () => {
      updateActivity();
    };

    events.forEach((evt) => {
      window.addEventListener(evt, handleUserActivity, { passive: true });
    });

    // Validasi saat tab kembali difokuskan / dibuka
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        checkTimeout();
        if (Date.now() - lastActivityRef.current < INACTIVITY_TIMEOUT_MS) {
          updateActivity();
        }
      }
    };

    const handleFocus = () => {
      checkTimeout();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleFocus);

    // Sinkronisasi lintas tab browser (jika user aktif di tab lain)
    const handleStorageChange = (e) => {
      if (e.key === LAST_ACTIVITY_KEY && e.newValue) {
        const val = parseInt(e.newValue, 10);
        if (!isNaN(val) && val > lastActivityRef.current) {
          lastActivityRef.current = val;
        }
      } else if (e.key === STORAGE_KEY && !e.newValue) {
        // User logout dari tab lain
        setUser(null);
      }
    };
    window.addEventListener("storage", handleStorageChange);

    // Handler untuk event otomatis logout saat respons API 401 Unauthorized
    const handleUnauthorized = () => {
      logout("Sesi otentikasi telah berakhir. Silakan login kembali.");
    };
    window.addEventListener("adiprima:unauthorized", handleUnauthorized);

    // Heartbeat interval check secara berkala
    const intervalId = setInterval(checkTimeout, CHECK_INTERVAL_MS);

    return () => {
      events.forEach((evt) => {
        window.removeEventListener(evt, handleUserActivity);
      });
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("adiprima:unauthorized", handleUnauthorized);
      clearInterval(intervalId);
    };
  }, [user, updateActivity, logout]);

  /**
   * Fungsi Login
   * Mengirim request ke endpoint Go backend /api/v1/auth/login
   */
  const login = async ({ nomorID, password }) => {
    setIsLoadingAuth(true);
    try {
      // ── Login melalui backend ──
      const response = await fetch(apiUrl("/api/v1/auth/login"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          nomorID: nomorID ? nomorID.trim() : "",
          password: password || "",
        }),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        const errorMsg =
          result?.message ||
          (response.status === 401
            ? "Nomor ID atau Password salah."
            : response.status === 403
            ? "Akses ditolak: Hanya personil PPIC yang diizinkan login."
            : "Gagal melakukan autentikasi server.");
        throw new Error(errorMsg);
      }

      if (result?.status === "success" && result?.data) {
        const now = Date.now();
        try {
          localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
          if (result.token) {
            localStorage.setItem(TOKEN_STORAGE_KEY, result.token);
          }
        } catch {
          // ignore
        }
        lastActivityRef.current = now;
        lastSavedRef.current = now;
        setSessionExpiredMessage("");
        const userObj = {
          ...result.data,
          token: result.token,
        };
        setUser(userObj);
        return userObj;
      } else {
        throw new Error(result?.message || "Format respon login tidak valid.");
      }
    } catch (err) {
      if (err.name === "TypeError" && err.message?.includes("fetch")) {
        throw new Error(
          `Tidak dapat terhubung ke server backend Go (${apiUrl("/api/v1/auth/login")}). Pastikan server backend sedang berjalan dan dapat diakses dari jaringan ini.`
        );
      }
      throw err;
    } finally {
      setIsLoadingAuth(false);
    }
  };

  const value = {
    user,
    isAuthenticated: Boolean(user),
    isLoadingAuth,
    sessionExpiredMessage,
    clearSessionExpiredMessage,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth harus digunakan di dalam <AuthProvider>");
  }
  return context;
}
