import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { authFetch, TOKEN_STORAGE_KEY } from "../../config/api";

const AuthContext = createContext(null);

export const STORAGE_KEY = "inventory_user_session";
export const LAST_ACTIVITY_KEY = "inventory_last_activity";

// Durasi sesi tanpa aktivitas: 30 menit (30 * 60 * 1000 = 1.800.000 ms)
export const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000;
// Throttle penyimpanan timestamp aktivitas ke localStorage (setiap 30 detik)
const THROTTLE_INTERVAL_MS = 30 * 1000;
// Interval pengecekan keaktifan sesi (setiap 15 detik)
const CHECK_INTERVAL_MS = 15 * 1000;

function clearLegacyLocalAuthStorage() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function AuthProvider({ children }) {
  const [sessionExpiredMessage, setSessionExpiredMessage] = useState("");
  // Data profil user disimpan hanya di memori React (bukan localStorage); token & data disimpan di HttpOnly encrypted cookie
  const [user, setUser] = useState(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [isLoadingAuth, setIsLoadingAuth] = useState(false);

  const lastActivityRef = useRef(Date.now());
  const lastSavedRef = useRef(Date.now());

  const fetchSessionProfile = useCallback(async () => {
    const res = await authFetch("/api/v1/auth/me", {
      method: "GET",
      headers: { Accept: "application/json" },
      skipUnauthorizedEvent: true,
    });
    if (!res.ok) {
      return null;
    }
    const payload = await res.json().catch(() => null);
    if (payload?.status === "success" && payload?.data?.nomorID) {
      return payload.data;
    }
    return null;
  }, []);

  // Pulihkan sesi dari HttpOnly encrypted cookie saat pertama kali aplikasi dibuka
  useEffect(() => {
    let cancelled = false;
    clearLegacyLocalAuthStorage();

    (async () => {
      try {
        const lastActive = localStorage.getItem(LAST_ACTIVITY_KEY);
        if (lastActive) {
          const diff = Date.now() - parseInt(lastActive, 10);
          if (diff >= INACTIVITY_TIMEOUT_MS) {
            localStorage.removeItem(LAST_ACTIVITY_KEY);
            await authFetch("/api/v1/auth/logout", {
              method: "POST",
              skipUnauthorizedEvent: true,
            }).catch(() => {});
            if (!cancelled) {
              setUser(null);
              setIsCheckingSession(false);
            }
            return;
          }
        }

        const profile = await fetchSessionProfile();
        if (!cancelled) {
          if (profile) {
            const now = Date.now();
            lastActivityRef.current = now;
            lastSavedRef.current = now;
            try {
              localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
            } catch {
              // ignore
            }
          }
          setUser(profile);
        }
      } catch {
        if (!cancelled) {
          setUser(null);
        }
      } finally {
        if (!cancelled) {
          setIsCheckingSession(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [fetchSessionProfile]);

  /**
   * Fungsi Logout
   * Mencabut token & menghapus HttpOnly encrypted cookie di server, lalu membersihkan state lokal.
   */
  const logout = useCallback((reasonMsg = "", skipServerRevoke = false) => {
    if (!skipServerRevoke) {
      authFetch("/api/v1/auth/logout", {
        method: "POST",
        keepalive: true,
        skipUnauthorizedEvent: true,
      }).catch(() => {});
    }

    setUser(null);
    clearLegacyLocalAuthStorage();
    try {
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

    const events = ["mousedown", "mousemove", "keydown", "scroll", "touchstart", "click", "wheel"];
    const handleUserActivity = () => {
      updateActivity();
    };

    events.forEach((evt) => {
      window.addEventListener(evt, handleUserActivity, { passive: true });
    });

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

    const handleStorageChange = (e) => {
      if (e.key === LAST_ACTIVITY_KEY && e.newValue) {
        const val = parseInt(e.newValue, 10);
        if (!isNaN(val) && val > lastActivityRef.current) {
          lastActivityRef.current = val;
        }
      } else if (e.key === LAST_ACTIVITY_KEY && !e.newValue) {
        setUser(null);
      }
    };
    window.addEventListener("storage", handleStorageChange);

    const handleUnauthorized = () => {
      logout("Sesi otentikasi telah berakhir. Silakan login kembali.", true);
    };
    window.addEventListener("app:unauthorized", handleUnauthorized);

    const intervalId = setInterval(checkTimeout, CHECK_INTERVAL_MS);

    return () => {
      events.forEach((evt) => {
        window.removeEventListener(evt, handleUserActivity);
      });
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("app:unauthorized", handleUnauthorized);
      clearInterval(intervalId);
    };
  }, [user, updateActivity, logout]);

  /**
   * Fungsi Login:
   * Response login hanya mengembalikan status & message (terenkripsi), sedangkan data & token masuk ke HttpOnly encrypted cookie.
   * Profil user kemudian dimuat ke state memori lewat GET /api/v1/auth/me.
   */
  const login = async ({ nomorID, password }) => {
    setIsLoadingAuth(true);
    try {
      const response = await authFetch("/api/v1/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        skipUnauthorizedEvent: true,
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
            ? "Akses ditolak: Akun Anda tidak memiliki otorisasi untuk mengakses dashboard ini."
            : "Gagal melakukan autentikasi server.");
        throw new Error(errorMsg);
      }

      if (result?.status === "success") {
        const profile = await fetchSessionProfile();
        if (!profile) {
          throw new Error("Cookie sesi tidak terdeteksi atau gagal memuat profil pengguna.");
        }
        const now = Date.now();
        try {
          clearLegacyLocalAuthStorage();
          localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
        } catch {
          // ignore
        }
        lastActivityRef.current = now;
        lastSavedRef.current = now;
        setSessionExpiredMessage("");
        setUser(profile);
        return profile;
      }

      throw new Error(result?.message || "Format respon login tidak valid.");
    } catch (err) {
      if (err.name === "TypeError" && err.message?.includes("fetch")) {
        throw new Error(
          "Tidak dapat terhubung ke server backend Go. Pastikan server backend sedang berjalan dan dapat diakses."
        );
      }
      throw err;
    } finally {
      setIsLoadingAuth(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isCheckingSession,
        isLoadingAuth,
        sessionExpiredMessage,
        clearSessionExpiredMessage,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth harus digunakan di dalam <AuthProvider>");
  }
  return ctx;
}
