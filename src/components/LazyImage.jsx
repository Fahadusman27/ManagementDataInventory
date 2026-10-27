import React, { useState } from "react";

/**
 * LazyImage Component
 * Komponen optimasi gambar untuk elemen below-the-fold:
 * - Menggunakan native loading="lazy" untuk menunda unduhan sebelum masuk viewport
 * - Menggunakan decoding="async" agar proses decode tidak memblokir main thread
 * - Rasio aspek eksplisit & skeleton placeholder untuk mengeliminasi Layout Shift (CLS: 0)
 * - Transisi fade-in halus saat gambar selesai dimuat
 */
export default function LazyImage({
  src,
  alt = "",
  width,
  height,
  className = "",
  aspectRatio = "aspect-video",
  fallbackSrc = `${import.meta.env.BASE_URL}logo.webp`,
  ...props
}) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  return (
    <div
      className={`relative overflow-hidden bg-slate-100 dark:bg-slate-800 ${
        aspectRatio ? aspectRatio : ""
      } ${className}`}
      style={{
        width: width ? (typeof width === "number" ? `${width}px` : width) : undefined,
        height: height ? (typeof height === "number" ? `${height}px` : height) : undefined,
      }}
    >
      {/* Skeleton Shimmer Placeholder saat proses unduh/decode belum selesai */}
      {!isLoaded && !hasError && (
        <div
          className="absolute inset-0 bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200 dark:from-slate-800 dark:via-slate-700 dark:to-slate-800 animate-pulse"
          aria-hidden="true"
        />
      )}

      {/* Gambar dengan native lazy loading & asynchronous decoding */}
      <img
        src={hasError ? fallbackSrc : src}
        alt={alt}
        width={width}
        height={height}
        loading="lazy"
        decoding="async"
        onLoad={() => setIsLoaded(true)}
        onError={() => {
          setHasError(true);
          setIsLoaded(true);
        }}
        className={`w-full h-full object-cover transition-opacity duration-300 ease-out ${
          isLoaded ? "opacity-100" : "opacity-0"
        }`}
        {...props}
      />
    </div>
  );
}
