<?php

namespace App\Casts;

use App\Support\AesCipher;
use Illuminate\Contracts\Database\Eloquent\CastsAttributes;
use Illuminate\Database\Eloquent\Model;

/**
 * Transparent Eloquent cast that stores sensitive attributes encrypted with AES-256-GCM
 * while remaining backwards-compatible with any pre-existing plaintext rows.
 */
class AesEncryptedCast implements CastsAttributes
{
    public function get(Model $model, string $key, mixed $value, array $attributes): mixed
    {
        if ($value === null) {
            return null;
        }

        try {
            return AesCipher::decrypt((string) $value);
        } catch (\Throwable) {
            return null;
        }
    }

    public function set(Model $model, string $key, mixed $value, array $attributes): mixed
    {
        if ($value === null || $value === '') {
            return null;
        }

        return AesCipher::encrypt((string) $value);
    }
}
