import React from "react";

/**
 * Universal card wrapper untuk semua chart & table.
 */
export default function ChartCard({
  title,
  subtitle,
  icon,
  className = "",
  style,
  children,
  noPad = false,
  actions,
}) {
  return (
    <div
      className={`flex flex-col h-full rounded-xl border border-slate-200 dark:border-[#334155] bg-white dark:bg-[#1E293B] shadow-xs hover:shadow-sm hover:border-slate-300 dark:hover:border-slate-700 transition-all overflow-hidden ${className}`}
      style={style}
    >
      {(title || actions) && (
        <div className="flex flex-col gap-1 px-2 sm:px-2.5 py-1 border-b border-slate-200 dark:border-[#334155] flex-shrink-0">
          <div className="flex items-start justify-between gap-1.5 min-w-0">
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              {icon && <span className="text-xs sm:text-sm opacity-85 flex-shrink-0">{icon}</span>}
              <div className="min-w-0 flex-1">
                {title && (
                  <div className="font-bold text-[9px] text-slate-800 dark:text-[#F8FAFC] leading-tight tracking-tight truncate">
                    {title}
                  </div>
                )}
                {subtitle && (
                  <div className="text-[8px] text-slate-500 dark:text-[#94A3B8] mt-0.5 leading-snug truncate">
                    {subtitle}
                  </div>
                )}
              </div>
            </div>
            {actions && (
              <div className="flex items-center gap-1 sm:gap-1.5 flex-shrink-0 flex-nowrap justify-end">
                {actions}
              </div>
            )}
          </div>
        </div>
      )}
      <div className={`flex-1 min-h-0 flex flex-col ${noPad ? "" : "p-1 sm:p-1.5"}`}>{children}</div>
    </div>
  );
}
