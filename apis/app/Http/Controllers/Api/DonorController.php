<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Donor;
use App\Services\MailService;
use App\Support\PersonRules;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Validator;

class DonorController extends Controller
{
    /**
     * Check if an email belongs to an existing registered donor.
     */
    public function checkEmail(Request $request): JsonResponse
    {
        PersonRules::normalise($request);

        $validator = Validator::make($request->all(), [
            'email' => PersonRules::email(),
        ], PersonRules::MESSAGES);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        $email = strtolower(trim($request->input('email')));

        $donor = Donor::where('email', $email)->first();

        // Only treat as an existing returning donor if they have donated, logged in before, or saved tax/address details.
        // A welcome-only stub created during first-time checkout should not block the donor with an OTP prompt.
        $exists = false;
        if ($donor) {
            $exists = $donor->last_login_at !== null
                || !empty($donor->pan)
                || !empty($donor->address)
                || $donor->donations()->exists();
        }

        $donorData = $exists ? [
            'id' => $donor->id,
            'email' => $donor->email,
        ] : null;

        return response()->json([
            'success' => true,
            'exists' => $exists,
            'message' => $exists ? 'Existing donor found for this email.' : 'First-time donor email. Ready for account creation.',
            'donor' => $donorData,
            'data' => [
                'exists' => $exists,
                'donor' => $donorData,
            ],
        ]);
    }

    /**
     * Send Welcome Email to a first-time donor and create their account.
     */
    public function sendWelcome(Request $request): JsonResponse
    {
        PersonRules::normalise($request);

        $validator = Validator::make($request->all(), [
            'email' => PersonRules::email(),
            'name' => PersonRules::name(required: false),
            'phone' => PersonRules::phone(required: false),
        ], PersonRules::MESSAGES);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        $email = strtolower(trim($request->input('email')));
        $name = strip_tags(trim((string) $request->input('name', '')));
        $phone = strip_tags(trim((string) $request->input('phone', '')));

        $donor = Donor::where('email', $email)->first();
        $hasDonations = $donor ? $donor->donations()->exists() : false;

        // If donor account already exists or previous donations exist, NEVER resend welcome email
        if ($donor || $hasDonations) {
            $donorData = [
                'id' => $donor->id,
                'email' => $donor->email,
            ];

            return response()->json([
                'success' => true,
                'message' => 'Donor account already exists. Welcome email is only sent on first-time account creation.',
                'already_exists' => true,
                'mail_sent' => false,
                'donor' => $donorData,
                'data' => [
                    'already_exists' => true,
                    'mail_sent' => false,
                    'donor' => $donorData,
                ],
            ]);
        }

        // Truly first-time donor: create atomically (handles concurrent requests safely)
        $donor = Donor::firstOrCreate(
            ['email' => $email],
            [
                'name' => $name ?: null,
                'phone' => $phone ?: null,
                'welcome_email_sent_at' => now(),
            ]
        );

        if (!$donor->wasRecentlyCreated) {
            $donorData = [
                'id' => $donor->id,
                'email' => $donor->email,
            ];

            return response()->json([
                'success' => true,
                'message' => 'Donor account already exists. Welcome email is only sent on first-time account creation.',
                'already_exists' => true,
                'mail_sent' => false,
                'donor' => $donorData,
                'data' => [
                    'already_exists' => true,
                    'mail_sent' => false,
                    'donor' => $donorData,
                ],
            ]);
        }

        $mailSent = MailService::sendDonorWelcomeMail($donor);

        AuditLog::record(null, 'DONOR_WELCOME_TRIGGERED', 'donors', $donor->id, [
            'email' => $donor->email,
            'first_time' => true,
            'mail_sent' => $mailSent,
        ]);

        $donorData = [
            'id' => $donor->id,
            'name' => $donor->name,
            'email' => $donor->email,
            'phone' => $donor->phone,
        ];

        return response()->json([
            'success' => true,
            'message' => 'Welcome email dispatched successfully.',
            'mail_sent' => $mailSent,
            'donor' => $donorData,
            'data' => [
                'donor' => $donorData,
                'mail_sent' => $mailSent,
            ],
        ]);
    }

    /**
     * Send 6-digit OTP to donor's email for identity verification.
     */
    public function sendOtp(Request $request): JsonResponse
    {
        PersonRules::normalise($request);

        $validator = Validator::make($request->all(), [
            'email' => PersonRules::email(),
            'name' => PersonRules::name(required: false),
        ], PersonRules::MESSAGES);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        $email = strtolower(trim($request->input('email')));
        $sendKey = 'donor-otp-send:' . $email . '|' . $request->ip();

        if (RateLimiter::tooManyAttempts($sendKey, 3)) {
            $seconds = RateLimiter::availableIn($sendKey);
            return response()->json([
                'success' => false,
                'message' => "Too many OTP requests. Please wait {$seconds} seconds before requesting a new code.",
            ], 429);
        }

        RateLimiter::hit($sendKey, 300);

        $cleanName = strip_tags(trim((string) $request->input('name', '')));
        $donor = Donor::firstOrCreate(
            ['email' => $email],
            ['name' => $cleanName !== '' ? $cleanName : null]
        );

        // Generate 6-digit cryptographic OTP (stored hashed)
        try {
            $otp = (string) random_int(100000, 999999);
            $donor->otp_code = Hash::make($otp);
            $donor->otp_expires_at = now()->addMinutes(10);
            $donor->save();
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::error('Failed to store donor OTP: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Unable to generate verification code right now. Please try again.',
            ], 500);
        }

        // Dispatch OTP Email
        $mailSent = MailService::sendDonorOtpMail($donor, $otp);
        if (!$mailSent) {
            return response()->json([
                'success' => false,
                'message' => 'Unable to send verification email right now. Please try again shortly.',
            ], 502);
        }

        AuditLog::record(null, 'DONOR_OTP_GENERATED', 'donors', $donor->id, [
            'email' => $donor->email,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Verification code sent to your email.',
            'email' => $email,
            'data' => [
                'email' => $email,
            ],
        ]);
    }

    /**
     * Verify OTP and log donor into their portal session.
     */
    public function verifyOtp(Request $request): JsonResponse
    {
        PersonRules::normalise($request);

        $validator = Validator::make($request->all(), [
            'email' => PersonRules::email(),
            'otp' => 'required|string|digits:6',
        ], PersonRules::MESSAGES);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        $email = strtolower(trim($request->input('email')));
        $otp = trim($request->input('otp'));
        $attemptKey = 'donor-otp-attempt:' . $email . '|' . $request->ip();
        $emailFailKey = 'donor-otp-email-fail:' . $email;

        if (RateLimiter::tooManyAttempts($attemptKey, 5)) {
            $seconds = RateLimiter::availableIn($attemptKey);
            return response()->json([
                'success' => false,
                'message' => "Too many incorrect verification attempts. Please wait {$seconds} seconds.",
            ], 429);
        }

        $donor = Donor::where('email', $email)->first();

        if (!$donor || !$donor->otp_code) {
            return response()->json([
                'success' => false,
                'message' => 'No active OTP verification session found for this email. Please request a new code.',
            ], 400);
        }

        if ($donor->otp_expires_at && $donor->otp_expires_at->isPast()) {
            $donor->otp_code = null;
            $donor->otp_expires_at = null;
            $donor->save();
            return response()->json([
                'success' => false,
                'message' => 'Verification code has expired. Please request a new code.',
            ], 400);
        }

        if (!Hash::check($otp, $donor->otp_code)) {
            RateLimiter::hit($attemptKey, 300);
            RateLimiter::hit($emailFailKey, 600);

            // Invalidate OTP after 5 wrong guesses on this email across any IPs (blocks distributed brute-force)
            if (RateLimiter::attempts($emailFailKey) >= 5) {
                $donor->otp_code = null;
                $donor->otp_expires_at = null;
                $donor->save();
                RateLimiter::clear($emailFailKey);
                return response()->json([
                    'success' => false,
                    'message' => 'Too many incorrect verification attempts. This code has been invalidated — please request a new code.',
                ], 429);
            }

            return response()->json([
                'success' => false,
                'message' => 'Invalid verification code. Please check your email and try again.',
            ], 400);
        }

        RateLimiter::clear($attemptKey);
        RateLimiter::clear($emailFailKey);
 
        // Mark OTP as used, update last login, and issue scoped Sanctum donor token
        $donor->otp_code = null;
        $donor->otp_expires_at = null;
        $donor->last_login_at = now();
        $donor->save();

        $token = $donor->createToken('donor-portal', ['donor:profile'])->plainTextToken;

        // Fetch only the configured initial donations on login; older records load on demand via GET /donors/donations
        $summary = $this->donationSummary($donor);
        $donations = $this->initialDonations($donor);

        AuditLog::record(null, 'DONOR_LOGIN_SUCCESS', 'donors', $donor->id, [
            'email' => $donor->email,
        ]);

        $donorData = $this->serializeDonor($donor);

        return response()->json([
            'success' => true,
            'message' => 'Identity successfully verified. Welcome back!',
            'token' => $token,
            'donor' => $donorData,
            'donations' => $donations,
            'donation_summary' => $summary,
            'data' => [
                'token' => $token,
                'donor' => $donorData,
                'donations' => $donations,
                'donation_summary' => $summary,
            ],
        ]);
    }

    /**
     * Get or update authenticated donor profile (uses Sanctum Donor principal, never URL email).
     */
    public function profile(Request $request): JsonResponse
    {
        PersonRules::normalise($request);

        /** @var Donor|null $donor */
        $donor = $request->user();

        if (!$donor instanceof Donor) {
            return response()->json([
                'success' => false,
                'message' => 'Donor authentication required.',
            ], 401);
        }

        if ($request->isMethod('post') || $request->isMethod('patch') || $request->isMethod('put')) {
            if ($request->has('pan') && is_string($request->input('pan')) && trim($request->input('pan')) === '') {
                $request->merge(['pan' => null]);
            }

            $validator = Validator::make($request->all(), [
                'name' => PersonRules::name(required: false),
                'phone' => PersonRules::phone(required: false),
                'pan' => 'nullable|string|regex:/^[A-Z]{5}[0-9]{4}[A-Z]$/i',
                'address' => 'nullable|string|max:1000',
            ], PersonRules::MESSAGES + [
                'pan.regex' => 'Enter a valid 10-character PAN, e.g. ABCDE1234F.',
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'success' => false,
                    'errors' => $validator->errors(),
                ], 422);
            }

            if ($request->has('name')) {
                $cleanName = strip_tags(trim((string) $request->input('name')));
                $donor->name = $cleanName !== '' ? $cleanName : null;
            }
            if ($request->has('phone')) {
                $cleanPhone = strip_tags(trim((string) $request->input('phone')));
                $donor->phone = $cleanPhone !== '' ? $cleanPhone : null;
            }
            if ($request->has('address')) {
                $cleanAddress = strip_tags(trim((string) $request->input('address')));
                $donor->address = $cleanAddress !== '' ? $cleanAddress : null;
            }
            if ($request->has('pan')) {
                $rawPan = $request->input('pan') !== null ? strtoupper(trim((string) $request->input('pan'))) : null;
                $donor->pan = $rawPan ?: null;
                $donor->pan_masked = $rawPan && strlen($rawPan) >= 4 ? '••••••' . substr($rawPan, -4) : null;
            }

            $donor->save();

            AuditLog::record(null, 'DONOR_PROFILE_UPDATED', 'donors', $donor->id, [
                'email' => $donor->email,
            ]);
        }

        // Fetch SQL-aggregated summary + configured initial donations; older records load on demand via GET /donors/donations
        $summary = $this->donationSummary($donor);
        $donations = $this->initialDonations($donor);

        $donorData = $this->serializeDonor($donor);

        return response()->json([
            'success' => true,
            'donor' => $donorData,
            'donations' => $donations,
            'donation_summary' => $summary,
            'data' => [
                'donor' => $donorData,
                'donations' => $donations,
                'donation_summary' => $summary,
            ],
        ]);
    }

    /**
     * Fetch paginated, filterable donation history on demand.
     */
    public function donations(Request $request): JsonResponse
    {
        /** @var Donor|null $donor */
        $donor = $request->user();

        if (!$donor instanceof Donor) {
            return response()->json([
                'success' => false,
                'message' => 'Donor authentication required.',
            ], 401);
        }

        $defaultPerPage = max(1, (int) config('ngo.donor_history.per_page', 10));
        $defaultLimit = max(1, (int) config('ngo.donor_history.default_batch_limit', 25));
        $maxLimit = max($defaultLimit, (int) config('ngo.donor_history.max_batch_limit', 50));

        if ($request->has('page')) {
            $page = max(1, (int) $request->query('page', 1));
            $limit = max(1, min($maxLimit, (int) $request->query('per_page', $request->query('limit', $defaultPerPage))));
            $offset = ($page - 1) * $limit;
        } else {
            $offset = max(0, (int) $request->query('offset', 0));
            $limit = max(1, min($maxLimit, (int) $request->query('limit', $defaultLimit)));
        }

        $baseQuery = $donor->donations()
            ->whereNotIn('payment_status', ['pending', 'created', 'initiated', 'pledged']);

        $status = strtolower(trim((string) $request->query('status', 'all')));
        if ($status === 'verified') {
            $baseQuery->whereIn('payment_status', ['paid', 'verified', 'success']);
        } elseif ($status === 'cancelled') {
            $baseQuery->whereIn('payment_status', ['failed', 'cancelled', 'canceled', 'refunded']);
        }

        if ($request->filled('search')) {
            $rawSearch = trim((string) $request->query('search'));
            $escaped = str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $rawSearch);
            $baseQuery->where(function ($q) use ($escaped) {
                $q->where('reference', 'LIKE', "%{$escaped}%")
                    ->orWhere('designation', 'LIKE', "%{$escaped}%")
                    ->orWhere('transaction_id', 'LIKE', "%{$escaped}%")
                    ->orWhere('receipt_number', 'LIKE', "%{$escaped}%")
                    ->orWhere('amount', 'LIKE', "%{$escaped}%");
            });
        }

        $totalCount = (clone $baseQuery)->count();
        $donations = (clone $baseQuery)
            ->orderBy('created_at', 'desc')
            ->orderBy('id', 'desc')
            ->skip($offset)
            ->take($limit)
            ->get();
        $donations->each->setRelation('donor', $donor);

        $hasMore = ($offset + $donations->count()) < $totalCount;

        return response()->json([
            'success' => true,
            'donations' => $donations,
            'total_count' => $totalCount,
            'has_more' => $hasMore,
            'data' => [
                'donations' => $donations,
                'total_count' => $totalCount,
                'has_more' => $hasMore,
            ],
        ]);
    }

    private function initialDonations(Donor $donor)
    {
        $initialLimit = max(1, (int) config('ngo.donor_history.initial_limit', 3));
        $donations = $donor->donations()
            ->whereNotIn('payment_status', ['pending', 'created', 'initiated', 'pledged'])
            ->orderBy('created_at', 'desc')
            ->orderBy('id', 'desc')
            ->limit($initialLimit)
            ->get();
        $donations->each->setRelation('donor', $donor);

        return $donations;
    }

    private function serializeDonor(Donor $donor): array
    {
        return [
            'id' => $donor->id,
            'name' => $donor->name,
            'email' => $donor->email,
            'phone' => $donor->phone,
            'pan' => $donor->pan,
            'pan_masked' => $donor->pan_masked,
            'address' => $donor->address,
            'created_at' => $donor->created_at ? $donor->created_at->toIso8601String() : null,
        ];
    }

    private function donationSummary(Donor $donor): array
    {
        $baseQuery = $donor->donations()
            ->whereNotIn('payment_status', ['pending', 'created', 'initiated', 'pledged']);

        $totalCount = (clone $baseQuery)->count();

        $paidQuery = (clone $baseQuery)->whereIn('payment_status', ['paid', 'verified', 'success']);
        $totalContributed = (int) (clone $paidQuery)->sum('amount');

        $hasPan = !empty($donor->pan);
        $total80gEligible = (int) (clone $paidQuery)
            ->where(function ($q) use ($hasPan) {
                $q->where('wants_80g', true);
                if ($hasPan) {
                    $q->orWhereNull('wants_80g');
                }
            })
            ->sum('amount');

        return [
            'total_count' => $totalCount,
            'total_contributed' => $totalContributed,
            'total_80g_eligible' => $total80gEligible,
            'total_tax_saved_80g' => (int) round($total80gEligible * 0.5),
        ];
    }

    /**
     * Revoke the current donor Sanctum token on sign out.
     */
    public function logout(Request $request): JsonResponse
    {
        $donor = $request->user();
        if ($donor instanceof Donor) {
            $donor->currentAccessToken()?->delete();
        }

        return response()->json([
            'success' => true,
            'message' => 'Signed out successfully.',
        ]);
    }
}
