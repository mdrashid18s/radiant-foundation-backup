<?php

namespace App\Support;

use RuntimeException;

/**
 * Authenticated AES-256-GCM cipher for protecting sensitive PII and payloads at rest.
 *
 * Wire format: aesgcm:v1:<base64(iv[12] || tag[16] || ciphertext)>
 * Key derivation: HKDF-SHA256 from Laravel APP_KEY with domain separation.
 * Supports transparent reading of legacy plaintext rows stored prior to encryption rollout.
 */
final class AesCipher
{
    public const PREFIX = 'aesgcm:v1:';
    private const CIPHER = 'aes-256-gcm';
    private const IV_LENGTH = 12;
    private const TAG_LENGTH = 16;

    public static function isEncrypted(?string $value): bool
    {
        return is_string($value) && str_starts_with($value, self::PREFIX);
    }

    /**
     * Encrypt a plaintext string using AES-256-GCM with optional Additional Authenticated Data (AAD).
     */
    public static function encrypt(?string $plaintext, string $aad = ''): ?string
    {
        if ($plaintext === null || $plaintext === '') {
            return $plaintext;
        }

        if (self::isEncrypted($plaintext)) {
            return $plaintext;
        }

        $key = self::deriveKey();
        $iv = random_bytes(self::IV_LENGTH);
        $tag = '';

        $ciphertext = openssl_encrypt(
            $plaintext,
            self::CIPHER,
            $key,
            OPENSSL_RAW_DATA,
            $iv,
            $tag,
            $aad,
            self::TAG_LENGTH
        );

        if ($ciphertext === false || strlen($tag) !== self::TAG_LENGTH) {
            throw new RuntimeException('AES-256-GCM encryption failed.');
        }

        return self::PREFIX . base64_encode($iv . $tag . $ciphertext);
    }

    /**
     * Decrypt an AES-256-GCM string. Legacy plaintext values without prefix are returned as-is.
     */
    public static function decrypt(?string $value, string $aad = ''): ?string
    {
        if ($value === null || $value === '') {
            return $value;
        }

        if (!self::isEncrypted($value)) {
            return $value;
        }

        $encoded = substr($value, strlen(self::PREFIX));
        $binary = base64_decode($encoded, true);

        if ($binary === false || strlen($binary) <= (self::IV_LENGTH + self::TAG_LENGTH)) {
            throw new RuntimeException('Malformed AES-256-GCM ciphertext.');
        }

        $iv = substr($binary, 0, self::IV_LENGTH);
        $tag = substr($binary, self::IV_LENGTH, self::TAG_LENGTH);
        $ciphertext = substr($binary, self::IV_LENGTH + self::TAG_LENGTH);

        $plaintext = openssl_decrypt(
            $ciphertext,
            self::CIPHER,
            self::deriveKey(),
            OPENSSL_RAW_DATA,
            $iv,
            $tag,
            $aad
        );

        if ($plaintext === false) {
            throw new RuntimeException('AES-256-GCM integrity verification failed.');
        }

        return $plaintext;
    }

    /**
     * Seal an associative array into a tamper-proof AES-256-GCM token.
     */
    public static function encryptJson(array $payload, string $aad = ''): string
    {
        $json = json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
        return (string) self::encrypt($json, $aad);
    }

    /**
     * Unseal and verify an AES-256-GCM JSON token.
     */
    public static function decryptJson(string $token, string $aad = ''): array
    {
        $plaintext = self::decrypt($token, $aad);
        if ($plaintext === null) {
            throw new RuntimeException('Empty encrypted JSON payload.');
        }
        $decoded = json_decode($plaintext, true, 512, JSON_THROW_ON_ERROR);
        if (!is_array($decoded)) {
            throw new RuntimeException('Invalid JSON structure in decrypted payload.');
        }
        return $decoded;
    }

    /**
     * Derive a dedicated 256-bit key using HKDF-SHA256 from APP_KEY.
     */
    private static function deriveKey(): string
    {
        $rawKey = (string) config('app.key', '');
        if ($rawKey === '') {
            throw new RuntimeException('Application key is not configured for AES-256-GCM.');
        }

        if (str_starts_with($rawKey, 'base64:')) {
            $decoded = base64_decode(substr($rawKey, 7), true);
            $rawKey = $decoded !== false ? $decoded : $rawKey;
        }

        return hash_hkdf('sha256', $rawKey, 32, 'radiant-foundation-aes-256-gcm-v1');
    }
}
