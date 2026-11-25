import { authFetch } from "../../../config/api";

/**
 * Auth Service
 * Menangani panggilan login ke endpoint Go backend (HttpOnly encrypted cookie + encrypted JSON response)
 */

export async function loginUser(nomorID, password) {
  const response = await authFetch("/api/v1/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    skipUnauthorizedEvent: true,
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
