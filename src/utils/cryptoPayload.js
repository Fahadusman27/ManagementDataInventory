import { gcm } from "@noble/ciphers/aes.js";

const RAW_KEY = (import.meta.env.VITE_RESPONSE_ENCRYPTION_KEY || "").trim();

function hexToBytes(hex) {
  if (!/^[0-9a-fA-F]{64}$/.test(hex)) return null;
  const out = new Uint8Array(32);
  for (let i = 0; i < 32; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function base64ToBytes(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

let cachedKeyBytes = null;

async function getAesKeyBytes() {
  if (cachedKeyBytes) return cachedKeyBytes;
  if (!RAW_KEY) return null;

  const direct = hexToBytes(RAW_KEY);
  if (direct) {
    cachedKeyBytes = direct;
    return cachedKeyBytes;
  }

  if (globalThis.crypto?.subtle) {
    const encoded = new TextEncoder().encode(`app-response-v1:${RAW_KEY}`);
    const digest = await globalThis.crypto.subtle.digest("SHA-256", encoded);
    cachedKeyBytes = new Uint8Array(digest);
    return cachedKeyBytes;
  }

  throw new Error("VITE_RESPONSE_ENCRYPTION_KEY harus berupa 64 karakter hex pada environment HTTP.");
}

/**
 * Mendekripsi amplop JSON terenkripsi AES-256-GCM:
 * { encrypted: true, iv: "<base64>", cipher: "<base64>" }
 */
export async function decryptResponseEnvelope(envelope) {
  const key = await getAesKeyBytes();
  if (!key) {
    throw new Error("Kunci dekripsi respon (VITE_RESPONSE_ENCRYPTION_KEY) belum dikonfigurasi.");
  }
  const ivBytes = base64ToBytes(envelope.iv);
  const cipherBytes = base64ToBytes(envelope.cipher);
  const plainBytes = gcm(key, ivBytes).decrypt(cipherBytes);
  return new TextDecoder().decode(plainBytes);
}

/**
 * Membaca Response fetch; jika body berupa amplop JSON terenkripsi dari backend,
 * didekripsi transparan dan dikembalikan sebagai Response baru dengan body JSON plaintext.
 */
export async function unwrapEncryptedResponse(response) {
  if ([204, 205, 304].includes(response.status)) {
    return response;
  }

  const ct = (response.headers.get("content-type") || "").toLowerCase();
  if (!ct.includes("application/json")) {
    return response;
  }

  const rawText = await response.text();
  if (!rawText) {
    return new Response("", {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
    });
  }

  let finalBody = rawText;
  try {
    const parsed = JSON.parse(rawText);
    if (
      parsed &&
      parsed.encrypted === true &&
      typeof parsed.iv === "string" &&
      typeof parsed.cipher === "string"
    ) {
      finalBody = await decryptResponseEnvelope(parsed);
    }
  } catch (err) {
    if (err?.message?.includes("VITE_RESPONSE_ENCRYPTION_KEY") || rawText.includes('"encrypted":true')) {
      throw new Error(`Gagal mendekripsi respon server: ${err.message}`);
    }
  }

  const nextHeaders = new Headers(response.headers);
  nextHeaders.delete("content-length");
  nextHeaders.delete("content-encoding");

  return new Response(finalBody, {
    status: response.status,
    statusText: response.statusText,
    headers: nextHeaders,
  });
}
