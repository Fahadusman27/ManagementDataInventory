/**
 * Dashboard Service
 * Mengambil ringkasan metrik analitik overview dari backend Go API
 */

import { apiUrl } from "../../../config/api";

export async function fetchDashboardSummary({ startDate, endDate, signal } = {}) {
  const params = new URLSearchParams();
  if (startDate) params.set("dari_tanggal", startDate);
  if (endDate) params.set("sampai_tanggal", endDate);

  const query = params.toString() ? `?${params.toString()}` : "";
  const url = apiUrl(`/api/v1/dashboard-summary${query}`);
  const response = await fetch(url, { signal });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || errorData.message || `HTTP error ${response.status}`);
  }

  const result = await response.json();
  return result.data || result;
}
