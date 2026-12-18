/**
 * Browser Web Crypto AES-256-GCM helper for protecting sensitive client-side session payloads
 * stored in sessionStorage/localStorage (with graceful plaintext fallback if crypto.subtle
 * is unavailable on non-HTTPS local LAN origins).
 */

const AES_PREFIX = "aesgcm:v1:";
const KEY_STORAGE_KEY = "ngo_client_aes_key_jwk";

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

async function getSessionAesKey(): Promise<CryptoKey | null> {
  if (typeof window === "undefined" || !window.crypto?.subtle) {
    return null;
  }

  try {
    const existing = window.sessionStorage.getItem(KEY_STORAGE_KEY);
    if (existing) {
      const jwk = JSON.parse(existing) as JsonWebKey;
      return await window.crypto.subtle.importKey(
        "jwk",
        jwk,
        { name: "AES-GCM", length: 256 },
        true,
        ["encrypt", "decrypt"],
      );
    }

    const generated = await window.crypto.subtle.generateKey(
      { name: "AES-GCM", length: 256 },
      true,
      ["encrypt", "decrypt"],
    );
    const exported = await window.crypto.subtle.exportKey("jwk", generated);
    window.sessionStorage.setItem(KEY_STORAGE_KEY, JSON.stringify(exported));
    return generated;
  } catch {
    return null;
  }
}

export async function aesEncryptJson(value: unknown): Promise<string> {
  const plaintext = JSON.stringify(value);
  const key = await getSessionAesKey();
  if (!key || typeof window === "undefined") {
    return plaintext;
  }

  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);
  const cipherBuffer = await window.crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encoded,
  );
  const cipherBytes = new Uint8Array(cipherBuffer);
  const combined = new Uint8Array(iv.length + cipherBytes.length);
  combined.set(iv, 0);
  combined.set(cipherBytes, iv.length);
  return `${AES_PREFIX}${toBase64(combined)}`;
}

export async function aesDecryptJson<T = unknown>(raw: string | null): Promise<T | null> {
  if (!raw) return null;
  if (!raw.startsWith(AES_PREFIX)) {
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  const key = await getSessionAesKey();
  if (!key) return null;

  try {
    const combined = fromBase64(raw.slice(AES_PREFIX.length));
    if (combined.length <= 12) return null;
    const iv = combined.slice(0, 12);
    const ciphertext = combined.slice(12);
    const plainBuffer = await window.crypto.subtle.decrypt(
      { name: "AES-GCM", iv },
      key,
      ciphertext,
    );
    const plaintext = new TextDecoder().decode(plainBuffer);
    return JSON.parse(plaintext) as T;
  } catch {
    return null;
  }
}
