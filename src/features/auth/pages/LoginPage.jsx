import React, { useState, useEffect } from "react";
import {
  User,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ArrowLeft,
} from "lucide-react";
import { useAuth } from "../../../shared/context/AuthContext";
import localBg from "../../../assets/login-bg.webp";

/**
 * Modern Retail & Warehouse Inventory Login Page
 * 
 * Spesifikasi Autentikasi:
 * - Login hanya memerlukan Nomor ID dan Password.
 * - Sistem backend secara otomatis memverifikasi departemen akun dari database (adi_persons.dbo.Karyawan_copy1).
 * - Hanya akun dengan Kode Departemen 'PPIC' yang diizinkan masuk ke dashboard.
 * - Akun selain PPIC akan ditolak dengan pesan error yang jelas.
 */
export default function LoginPage({
  onLogin,
  onBackToDashboard,
  backgroundImage,
  companyName = "PT Adiprima Suraprinta",
  systemName = "Warehouse & Inventory System",
}) {
  const auth = useAuth();
  const [nomorID, setNomorID] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState(auth?.sessionExpiredMessage || "");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    if (auth?.sessionExpiredMessage) {
      setErrorMessage(auth.sessionExpiredMessage);
    }
  }, [auth?.sessionExpiredMessage]);

  const bgUrl = backgroundImage || localBg || `${import.meta.env.BASE_URL}login-bg.webp`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    // Validasi Nomor ID
    if (!nomorID.trim()) {
      setErrorMessage("Nomor ID wajib diisi.");
      return;
    }

    // Validasi Password
    if (!password) {
      setErrorMessage("Password wajib diisi.");
      return;
    }

    setIsLoading(true);

    try {
      const payload = {
        nomorID: nomorID.trim(),
        password,
      };

      if (typeof onLogin === "function") {
        await onLogin(payload);
      } else if (auth?.login) {
        await auth.login(payload);
      } else {
        await new Promise((resolve) => setTimeout(resolve, 800));
      }

      setSuccessMessage("Login berhasil! Mengalihkan ke dashboard...");
    } catch (err) {
      setErrorMessage(
        err?.message || "Gagal masuk. Periksa kembali ID dan Password Anda."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-4 sm:p-6 overflow-hidden select-none bg-slate-950 font-sans">
      {/* ── Background Image Layer (Aset lokal gudang/supermarket dengan blur) ── */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat scale-105 filter blur-xs sm:blur-sm transform transition-transform duration-1000"
        style={{ backgroundImage: `url(${bgUrl})` }}
        aria-hidden="true"
      />

      {/* ── Dark Overlay with Subtle Vignette & Aesthetic Backdrop Blur ── */}
      <div
        className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/60 to-black/85 backdrop-blur-[2px]"
        aria-hidden="true"
      />

      {/* ── Ambient Radial Glow Behind Card ── */}
      <div
        className="absolute w-96 h-96 rounded-full bg-blue-600/15 blur-3xl pointer-events-none"
        aria-hidden="true"
      />

      {/* ── Optional Back Button (if provided) ── */}
      {onBackToDashboard && (
        <button
          onClick={onBackToDashboard}
          className="absolute top-5 left-5 z-20 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md border border-white/15 text-white/80 hover:text-white text-xs font-medium transition-all cursor-pointer shadow-lg"
          title="Kembali ke Dashboard"
          aria-label="Kembali ke Dashboard"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Kembali ke Dashboard</span>
        </button>
      )}

      {/* ── Glassmorphism Card (Dark Translucent: bg-black/55 backdrop-blur-md) ── */}
      <div className="relative z-10 w-full max-w-[420px] bg-black/55 backdrop-blur-md border border-white/10 rounded-3xl p-7 sm:p-9 shadow-2xl shadow-black/80 text-white transition-all">

        {/* Top Highlight Sheen */}
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent" />

        {/* ── Title Header ── */}
        <div className="flex flex-col items-center mb-6 sm:mb-7 text-center">
          {/* Logo Tanpa Background Warna */}
          <div className="w-12 h-12 p-0.5 flex items-center justify-center mb-3 bg-transparent">
            <img
              src={`${import.meta.env.BASE_URL}logo.webp`}
              alt="PT Adiprima Suraprinta"
              width="48"
              height="48"
              className="w-full h-full object-contain rounded-xl"
              onError={(e) => { e.currentTarget.style.display = "none"; }}
            />
          </div>

          {/* "Admin Login" Title */}
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-wide">
            Admin Login
          </h1>

          {/* Red accent line kecil di bawah title */}
          <div className="w-12 h-1 bg-red-600 rounded-full mt-2 shadow-xs shadow-red-500/50" />

          {/* Subtitle / Company Context */}
          <p className="text-xs text-gray-300 mt-2.5 font-medium tracking-wide">
            {companyName}
          </p>
        </div>

        {/* ── Alert Feedback (Error / Success) ── */}
        {errorMessage && (
          <div className="mb-5 flex items-start gap-2.5 p-3 rounded-2xl bg-red-950/70 border border-red-500/40 text-red-200 text-xs animate-fade-in shadow-lg shadow-red-950/50">
            <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
            <span className="leading-snug">{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="mb-5 flex items-start gap-2.5 p-3 rounded-2xl bg-emerald-950/70 border border-emerald-500/40 text-emerald-200 text-xs animate-fade-in shadow-lg shadow-emerald-950/50">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
            <span className="leading-snug">{successMessage}</span>
          </div>
        )}

        {/* ── Form Inputs ── */}
        <form onSubmit={handleSubmit} noValidate className="space-y-4">

          {/* 1. Input Nomor ID */}
          <div>
            <label
              htmlFor="nomorID"
              className="text-xs font-medium text-gray-300 mb-1.5 block tracking-wide"
            >
              Nomor ID
            </label>
            <div className="relative flex items-center group">
              <div className="absolute left-4.5 text-gray-500 group-focus-within:text-blue-600 transition-colors pointer-events-none">
                <User className="w-5 h-5" aria-hidden="true" />
              </div>
              <input
                id="nomorID"
                type="text"
                autoComplete="username"
                value={nomorID}
                onChange={(e) => {
                  setNomorID(e.target.value);
                  if (errorMessage) {
                    setErrorMessage("");
                    auth?.clearSessionExpiredMessage?.();
                  }
                }}
                placeholder="Masukkan Nomor ID"
                disabled={isLoading}
                className="w-full bg-white text-gray-900 placeholder:text-gray-500 font-medium pl-12 pr-4 py-3 sm:py-3.5 text-sm rounded-full shadow-inner transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-blue-500/80 focus:shadow-md disabled:bg-gray-100 disabled:cursor-not-allowed"
              />
            </div>
          </div>

          {/* 2. Input Password */}
          <div>
            <label
              htmlFor="password"
              className="text-xs font-medium text-gray-300 mb-1.5 block tracking-wide"
            >
              Password
            </label>
            <div className="relative flex items-center group">
              <div className="absolute left-4.5 text-gray-500 group-focus-within:text-blue-600 transition-colors pointer-events-none">
                <Lock className="w-5 h-5" aria-hidden="true" />
              </div>
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errorMessage) {
                    setErrorMessage("");
                    auth?.clearSessionExpiredMessage?.();
                  }
                }}
                placeholder="Masukkan Password"
                disabled={isLoading}
                className="w-full bg-white text-gray-900 placeholder:text-gray-500 font-medium pl-12 pr-12 py-3 sm:py-3.5 text-sm rounded-full shadow-inner transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-blue-500/80 focus:shadow-md disabled:bg-gray-100 disabled:cursor-not-allowed"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                disabled={isLoading}
                title={showPassword ? "Sembunyikan password" : "Lihat password"}
                aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
                className="absolute right-3.5 p-1 text-gray-500 hover:text-gray-800 active:scale-95 transition-all rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <Eye className="w-5 h-5" aria-hidden="true" />
                )}
                <span className="sr-only">
                  {showPassword ? "Sembunyikan password" : "Lihat password"}
                </span>
              </button>
            </div>
          </div>

          {/* ── Tombol Login (Pill-shaped rounded-full biru terang) ── */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-full bg-blue-600 hover:bg-blue-700 active:scale-[0.98] disabled:opacity-75 disabled:cursor-not-allowed text-white font-bold py-3.5 px-6 shadow-lg shadow-blue-600/35 transition-all duration-200 flex items-center justify-center gap-2 tracking-wider text-sm sm:text-base cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                  <span>MEMPROSES...</span>
                </>
              ) : (
                <>
                  <span>LOGIN</span>
                  <LogIn className="w-4 h-4 ml-0.5" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </form>

        {/* ── Footer Info / System Brand ── */}
        <div className="mt-8 pt-4 border-t border-white/10 text-center">
          <p className="text-[11px] text-gray-300 font-medium">
            {systemName}
          </p>
          <p className="text-[10px] text-gray-400 mt-1">
            Akses resmi hanya untuk personil pergudangan & otorisasi internal.
          </p>
        </div>
      </div>
    </div>
  );
}
