import React, { useEffect } from "react";

/**
 * SEO Component
 * Mengelola dynamic Document Title dan Meta Description secara reaktif.
 * Kompatibel dengan fitur native Document Metadata React 19 serta fallback DOM updater.
 */
export default function SEO({
  title,
  description = "Sistem Informasi Manajemen Inventaris Pergudangan PPIC PT Adiprima Suraprinta. Monitoring stok roll, sheeter, dan material pabrik secara real-time.",
}) {
  const fullTitle = title
    ? `${title} · PT Adiprima Suraprinta`
    : "PT Adiprima Suraprinta · PPIC Inventory Dashboard";

  useEffect(() => {
    // 1. Update Title Dokumen
    document.title = fullTitle;

    // 2. Update atau Buat <meta name="description">
    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement("meta");
      metaDesc.name = "description";
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute("content", description);
  }, [fullTitle, description]);

  return (
    <>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
    </>
  );
}
