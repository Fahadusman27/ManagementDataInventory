import { apiUrl } from "../../../config/api";

/**
 * Auth Service
 * Menangani panggilan login ke endpoint Go backend
 */

export async function loginUser(nomorID, password) {
  const response = await fetch(apiUrl("/api/v1/auth/login"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      nomorID: String(nomorID).trim(),
      password: String(password).trim(),
    }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Gagal melakukan login.");
  }

  return data;
}
