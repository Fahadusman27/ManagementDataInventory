import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { loginUser } from "../../features/auth/services/authService";

const AuthContext = createContext(null);

export const SESSION_COOKIE_NAME = "inventory_session";
export const STORAGE_KEY = "inventory_user_session";
export const LAST_ACTIVITY_KEY = "inventory_last_activity";

// Durasi sesi tanpa aktivitas: 30 menit
export const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000;
const THROTTLE_INTERVAL_MS = 30 * 1000;
const CHECK_INTERVAL_MS = 15 * 1000;

function encodeCookiePayload(obj) {
  const json = JSON.stringify(obj);
  const bytes = new TextEncoder().encode(json);
  let bin = "";
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin);
}

function decodeCookiePayload(encoded) {
  try {
    const bin = atob(encoded);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function writeSessionCookie(user) {
  if (typeof document === "undefined") return;
  const encoded = encodeCookiePayload({ data: user, createdAt: Date.now() });
  document.cookie = `${SESSION_COOKIE_NAME}=${encodeURIComponent(encoded)}; path=/; max-age=86400; SameSite=Lax`;
}

function readSessionCookie() {
  if (typeof document === "undefined") return null;
  const pairs = document.cookie ? document.cookie.split("; ") : [];
  for (const pair of pairs) {
    const eqIdx = pair.indexOf("=");
    if (eqIdx === -1) continue;
    const name = pair.slice(0, eqIdx).trim();
    if (name === SESSION_COOKIE_NAME) {
      const rawVal = decodeURIComponent(pair.slice(eqIdx + 1));
      const parsed = decodeCookiePayload(rawVal);
      if (parsed?.data?.nomorID) {
        return parsed.data;
      }
    }
  }
  return null;
}

function clearSessionCookie() {
  if (typeof document === "undefined") return;
  document.cookie = `${SESSION_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
}

function clearLegacyLocalStorage() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem("inventory_auth_token");
  } catch {
    // ignore
  }
}

export function AuthProvider({ children }) {
  const [sessionExpiredMessage, setSessionExpiredMessage] = useState("");
  const [user, setUser] = useState(() => {
    try {
      const lastActive = localStorage.getItem(LAST_ACTIVITY_KEY);
      if (lastActive) {
        const diff = Date.now() - parseInt(lastActive, 10);
        if (diff >= INACTIVITY_TIMEOUT_MS) {
          clearSessionCookie();
          localStorage.removeItem(LAST_ACTIVITY_KEY);
          clearLegacyLocalStorage();
          return null;
        }
      }
      return readSessionCookie();
    } catch {
      return readSessionCookie();
    }
  });
  const [isCheckingSession] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(false);

  const lastActivityRef = useRef(Date.now());
  const lastSavedRef = useRef(Date.now());

  const logout = useCallback((reasonMsg = "") => {
    clearSessionCookie();
    clearLegacyLocalStorage();
    setUser(null);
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
    const handleUserActivity = () => updateActivity();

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

    const handleFocus = () => checkTimeout();

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleFocus);

    const handleStorageChange = (e) => {
      if (e.key === LAST_ACTIVITY_KEY && e.newValue) {
        const val = parseInt(e.newValue, 10);
        if (!isNaN(val) && val > lastActivityRef.current) {
          lastActivityRef.current = val;
        }
      } else if (e.key === LAST_ACTIVITY_KEY && !e.newValue) {
        clearSessionCookie();
        setUser(null);
      }
    };
    window.addEventListener("storage", handleStorageChange);

    const intervalId = setInterval(checkTimeout, CHECK_INTERVAL_MS);

    return () => {
      events.forEach((evt) => {
        window.removeEventListener(evt, handleUserActivity);
      });
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("storage", handleStorageChange);
      clearInterval(intervalId);
    };
  }, [user, updateActivity, logout]);

  /**
   * Login Lokal (Standalone / Dummy Data tanpa koneksi backend)
   */
  const login = async ({ nomorID, password }) => {
    setIsLoadingAuth(true);
    try {
      const result = await loginUser(nomorID, password);
      const profile = result.data;
      writeSessionCookie(profile);
      clearLegacyLocalStorage();
      const now = Date.now();
      try {
        localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
      } catch {
        // ignore
      }
      lastActivityRef.current = now;
      lastSavedRef.current = now;
      setSessionExpiredMessage("");
      setUser(profile);
      return profile;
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
