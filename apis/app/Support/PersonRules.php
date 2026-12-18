<?php

namespace App\Support;

use Illuminate\Http\Request;

/**
 * The one set of rules for people's names, mobile numbers and emails, used by every public and login
 * endpoint. Mirrored in frontend/src/lib/validation.ts and backend/src/lib/validation.ts.
 *   name  → letters (any language) and single spaces only
 *   phone → Indian mobile: exactly 10 digits starting 6–9, stored without +91
 *   email → name@domain.tld, stored in lower case
 */
final class PersonRules
{
    /** \p{M}: the vowel signs in Hindi names are combining marks, not letters. */
    public const NAME = '/^\p{L}[\p{L}\p{M}]*( \p{L}[\p{L}\p{M}]*)*$/u';

    public const MOBILE = '/^[6-9]\d{9}$/';

    public const EMAIL = '/^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/';

    public const MESSAGES = [
        'name.regex' => 'Use letters and spaces only — no numbers or symbols.',
        'phone.regex' => 'Enter a valid 10-digit Indian mobile number (starts with 6–9).',
        'email.regex' => 'Enter a valid email, e.g. name@example.com.',
        'email.email' => 'Enter a valid email, e.g. name@example.com.',
    ];

    public static function name(bool $required = true): array
    {
        return [$required ? 'required' : 'nullable', 'string', 'min:2', 'max:120', 'regex:' . self::NAME];
    }

    public static function phone(bool $required = true): array
    {
        return [$required ? 'required' : 'nullable', 'string', 'regex:' . self::MOBILE];
    }

    public static function email(string $check = 'email'): array
    {
        return ['required', 'string', $check, 'max:150', 'regex:' . self::EMAIL];
    }

    /** Tidy name, phone and email in the request, before validating them. */
    public static function normalise(Request $request): void
    {
        $clean = [
            'name' => fn (string $v) => preg_replace('/\s+/u', ' ', trim($v)),
            'phone' => self::cleanMobile(...),
            'email' => fn (string $v) => mb_strtolower(trim($v)),
        ];

        foreach ($clean as $field => $tidy) {
            $value = $request->input($field);
            if (is_string($value)) {
                $request->merge([$field => $tidy($value) ?: null]);
            }
        }
    }

    /** "+91 98765-43210" or "098765 43210" → "9876543210". Anything else is left for the rule to reject. */
    public static function cleanMobile(string $value): string
    {
        $digits = preg_replace('/[\s\-().]/', '', $value);

        return preg_replace('/^(?:\+91|0091|91(?=\d{10}$)|0(?=\d{10}$))/', '', $digits);
    }

    /** "9876543210" → "+91 98765 43210", for showing to people. */
    public static function displayMobile(?string $value): ?string
    {
        $digits = self::cleanMobile((string) $value);

        return preg_match(self::MOBILE, $digits) ? '+91 ' . substr($digits, 0, 5) . ' ' . substr($digits, 5) : $value;
    }
}
