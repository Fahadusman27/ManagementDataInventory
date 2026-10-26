import React from "react";
import { Lock, ShieldAlert, AlertTriangle } from "lucide-react";

export default function MaintenanceState({
  title = "Halaman",
  description = "Halaman ini sedang dalam pemeliharaan sistem untuk role PPIC.",
}) {
  return (
    <div className="w-full h-full min-h-[480px] flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8 animate-fade-in select-none">
      <div className="relative w-full max-w-lg bg-white/90 dark:bg-[#1E293B]/90 backdrop-blur-md rounded-2xl border border-amber-200/80 dark:border-amber-500/30 shadow-2xl shadow-amber-500/5 p-6 sm:p-8 text-center overflow-hidden">
        {/* Glow ambient background effect */}
        <div className="absolute -top-16 -left-16 w-48 h-48 bg-amber-400/20 dark:bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -right-16 w-48 h-48 bg-amber-500/15 dark:bg-amber-600/10 rounded-full blur-3xl pointer-events-none" />

        {/* Gambar Gembok / Lock Graphic */}
        <div className="relative mx-auto mb-5 w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center">
          {/* Ring luar glowing */}
          <div className="absolute inset-0 rounded-2xl bg-amber-100 dark:bg-amber-950/60 border-2 border-amber-300/80 dark:border-amber-600/60 rotate-6 transition-transform duration-300" />
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-amber-500/20 to-amber-600/10 dark:from-amber-400/20 dark:to-amber-500/5 -rotate-3 backdrop-blur-xs" />
          
          {/* Ikon Gembok Utama */}
          <div className="relative z-10 w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-400 text-white flex items-center justify-center shadow-lg shadow-amber-500/30">
            <Lock className="w-7 h-7 sm:w-8 sm:h-8 drop-shadow-sm" strokeWidth={2.3} />
          </div>

          {/* Badge Alert Kecil */}
          <div className="absolute -bottom-1 -right-1 z-20 w-6 h-6 rounded-full bg-amber-600 text-white flex items-center justify-center border-2 border-white dark:border-[#1E293B] shadow-sm">
            <AlertTriangle className="w-3.5 h-3.5" strokeWidth={2.5} />
          </div>
        </div>

        {/* Label Maintenance Badge */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/70 border border-amber-300 dark:border-amber-700/70 text-amber-700 dark:text-amber-300 text-xs font-bold uppercase tracking-wider mb-3">
          <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
          Maintenance
        </div>

        {/* Heading */}
        <h2 className="text-xl sm:text-2xl font-bold text-slate-800 dark:text-[#F8FAFC] tracking-tight mb-2">
          {title} Ditutup Sementara
        </h2>

        {/* Deskripsi */}
        <p className="text-sm text-slate-600 dark:text-[#94A3B8] leading-relaxed max-w-md mx-auto mb-6">
          {description}
        </p>

        {/* Detail Box */}
        <div className="bg-slate-50 dark:bg-[#12181F]/70 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 sm:p-4 text-left text-xs space-y-2">
          <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
              Status Akses
            </span>
            <span className="font-semibold text-amber-600 dark:text-amber-400">
              Sedang Maintenance
            </span>
          </div>

          <div className="h-px bg-slate-200 dark:bg-slate-800/80" />

          <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
            <span>Pembatasan Role</span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Role PPIC Dibatasi
            </span>
          </div>

          <div className="h-px bg-slate-200 dark:bg-slate-800/80" />

          <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
            <span>Izin Akses Penuh</span>
            <span className="font-semibold text-brand-blue dark:text-brand-blue-dark">
              Hanya Administrator
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
