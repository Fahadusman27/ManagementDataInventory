import React, { useState } from "react";

const SIZE_CLASSES = {
  sm: "w-7 h-7 rounded-lg",
  md: "w-8 h-8 rounded-xl",
  lg: "w-12 h-12 rounded-2xl",
};

/**
 * BrandLogo — Komponen logo konsisten menggunakan aset /public/logo.webp
 * dengan bingkai squircle rapi dan background putih agar siluet gelombang tetap kontras di Light & Dark mode.
 */
export default function BrandLogo({
  size = "md",
  alt = "Dashboard Management Inventory",
  className = "",
}) {
  const [hidden, setHidden] = useState(false);

  if (hidden) return null;

  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;
  const px = size === "lg" ? 48 : size === "sm" ? 28 : 32;

  return (
    <div
      className={`inline-flex items-center justify-center flex-shrink-0 overflow-hidden bg-white ring-1 ring-slate-200/80 dark:ring-white/15 shadow-xs ${sizeClass} ${className}`}
    >
      <img
        src={`${import.meta.env.BASE_URL}logo.webp`}
        alt={alt}
        width={px}
        height={px}
        draggable={false}
        className="w-full h-full object-cover select-none"
        onError={() => setHidden(true)}
      />
    </div>
  );
}
