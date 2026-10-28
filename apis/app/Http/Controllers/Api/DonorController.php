<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Donation;
use App\Models\Donor;
use App\Services\MailService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

class DonorController extends Controller
{
    /**
     * Check if an email belongs to an existing registered donor.
     */
    public function checkEmail(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|email|max:150',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        $email = strtolower(trim($request->input('email')));

        // Check donors table
        $donor = Donor::where('email', $email)->first();

        // If not in donors table, check if any previous donation exists
        if (!$donor) {
            $pastDonation = Donation::where('donor_email', $email)
                ->orWhere('email', $email)
                ->latest()
                ->first();

            if ($pastDonation) {
                // Auto-create donor record from past donation
                $donor = Donor::create([
                    'name' => $pastDonation->donor_name ?: $pastDonation->name,
                    'email' => $email,
                    'phone' => $pastDonation->donor_phone ?: $pastDonation->phone,
                    'pan_masked' => $pastDonation->pan_masked,
                    'address' => $pastDonation->donor_address ?: $pastDonation->address,
                ]);
            }
        }

        $exists = (bool) $donor;
        $donorData = $donor ? [
            'id' => $donor->id,
            'name' => $donor->name,
            'email' => $donor->email,
            'phone' => $donor->phone,
            'pan' => $donor->pan,
            'pan_masked' => $donor->pan_masked,
            'address' => $donor->address,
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
        $validator = Validator::make($request->all(), [
            'email' => 'required|email|max:150',
            'name' => 'nullable|string|max:120',
            'phone' => 'nullable|string|max:30',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        $email = strtolower(trim($request->input('email')));
        $name = strip_tags(trim($request->input('name', '')));
        $phone = strip_tags(trim($request->input('phone', '')));

        $donor = Donor::where('email', $email)->first();

        // Check if an existing donor account or previous donations exist
        $hasDonations = Donation::where('donor_email', $email)
            ->orWhere('email', $email)
            ->exists();

        // If donor account already exists or previous donations exist, NEVER resend welcome email
        if ($donor || $hasDonations) {
            if (!$donor && $hasDonations) {
                // Ensure a donor row exists without resending welcome email
                $donor = Donor::create([
                    'name' => $name ?: null,
                    'email' => $email,
                    'phone' => $phone ?: null,
                    'welcome_email_sent_at' => now(),
                ]);
            }

            $donorData = [
                'id' => $donor->id,
                'name' => $donor->name,
                'email' => $donor->email,
                'phone' => $donor->phone,
                'pan' => $donor->pan,
                'pan_masked' => $donor->pan_masked,
                'address' => $donor->address,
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

        // Truly first-time donor: create record and send Welcome email
        $donor = Donor::create([
            'name' => $name ?: null,
            'email' => $email,
            'phone' => $phone ?: null,
            'welcome_email_sent_at' => now(),
        ]);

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
            'pan' => $donor->pan,
            'pan_masked' => $donor->pan_masked,
            'address' => $donor->address,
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
        $validator = Validator::make($request->all(), [
            'email' => 'required|email|max:150',
            'name' => 'nullable|string|max:120',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        $email = strtolower(trim($request->input('email')));
        $donor = Donor::where('email', $email)->first();

        if (!$donor) {
            // Find past donation if available
            $past = Donation::where('donor_email', $email)->orWhere('email', $email)->latest()->first();
            $donor = Donor::create([
                'name' => $request->input('name') ?: ($past?->donor_name ?: 'Supporter'),
                'email' => $email,
                'phone' => $past?->donor_phone,
                'pan_masked' => $past?->pan_masked,
                'address' => $past?->donor_address,
            ]);
        }

        // Generate 6-digit cryptographic OTP
        $otp = (string) random_int(100000, 999999);
        $donor->otp_code = $otp;
        $donor->otp_expires_at = now()->addMinutes(10);
        $donor->save();

        // Dispatch OTP Email
        MailService::sendDonorOtpMail($donor, $otp);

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
        $validator = Validator::make($request->all(), [
            'email' => 'required|email|max:150',
            'otp' => 'required|string|size:6',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        $email = strtolower(trim($request->input('email')));
        $otp = trim($request->input('otp'));

        $donor = Donor::where('email', $email)->first();

        if (!$donor || !$donor->otp_code) {
            return response()->json([
                'success' => false,
                'message' => 'No active OTP verification session found for this email. Please request a new code.',
            ], 400);
        }

        if ($donor->otp_expires_at && $donor->otp_expires_at->isPast()) {
            return response()->json([
                'success' => false,
                'message' => 'Verification code has expired. Please request a new code.',
            ], 400);
        }

        if ($donor->otp_code !== $otp) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid verification code. Please check your email and try again.',
            ], 400);
        }

        // Mark OTP as used and update last login
        $donor->otp_code = null;
        $donor->otp_expires_at = null;
        $donor->last_login_at = now();
        $donor->save();

        // Fetch all donations associated with this donor (excluding pending/pledged) via relationship
        $donations = $donor->donations()
            ->whereNotIn('payment_status', ['pending', 'created', 'initiated', 'pledged'])
            ->orderBy('created_at', 'desc')
            ->get();

        AuditLog::record(null, 'DONOR_LOGIN_SUCCESS', 'donors', $donor->id, [
            'email' => $donor->email,
        ]);

        $donorData = [
            'id' => $donor->id,
            'name' => $donor->name,
            'email' => $donor->email,
            'phone' => $donor->phone,
            'pan' => $donor->pan,
            'pan_masked' => $donor->pan_masked,
            'address' => $donor->address,
            'created_at' => $donor->created_at ? $donor->created_at->toIso8601String() : null,
        ];

        return response()->json([
            'success' => true,
            'message' => 'Identity successfully verified. Welcome back!',
            'donor' => $donorData,
            'donations' => $donations,
            'data' => [
                'donor' => $donorData,
                'donations' => $donations,
            ],
        ]);
    }

    /**
     * Get or update donor profile.
     */
    public function profile(Request $request): JsonResponse
    {
        $email = strtolower(trim($request->input('email', $request->query('email', ''))));

        if (!$email) {
            return response()->json([
                'success' => false,
                'message' => 'Donor email is required.',
            ], 422);
        }

        $donor = Donor::where('email', $email)->first();

        if ($request->isMethod('post') || $request->isMethod('patch') || $request->isMethod('put')) {
            $validator = Validator::make($request->all(), [
                'name' => 'nullable|string|max:120',
                'phone' => 'nullable|string|max:30',
                'pan' => 'nullable|string|max:20',
                'address' => 'nullable|string|max:1000',
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'success' => false,
                    'errors' => $validator->errors(),
                ], 422);
            }

            if (!$donor) {
                $donor = Donor::create(['email' => $email]);
            }

            if ($request->has('name')) $donor->name = strip_tags(trim($request->input('name')));
            if ($request->has('phone')) $donor->phone = strip_tags(trim($request->input('phone')));
            if ($request->has('address')) $donor->address = strip_tags(trim($request->input('address')));
            if ($request->has('pan')) {
                $rawPan = strtoupper(trim($request->input('pan')));
                $donor->pan = $rawPan;
                $donor->pan_masked = strlen($rawPan) >= 4 ? '••••••' . substr($rawPan, -4) : null;
            }

            $donor->save();

            AuditLog::record(null, 'DONOR_PROFILE_UPDATED', 'donors', $donor->id, [
                'email' => $donor->email,
            ]);
        }

        if (!$donor) {
            return response()->json([
                'success' => false,
                'message' => 'Donor not found.',
            ], 404);
        }

        // Fetch donations history (excluding pending/pledged) via relationship
        $donations = $donor->donations()
            ->whereNotIn('payment_status', ['pending', 'created', 'initiated', 'pledged'])
            ->orderBy('created_at', 'desc')
            ->get();

        $donorData = [
            'id' => $donor->id,
            'name' => $donor->name,
            'email' => $donor->email,
            'phone' => $donor->phone,
            'pan' => $donor->pan,
            'pan_masked' => $donor->pan_masked,
            'address' => $donor->address,
            'created_at' => $donor->created_at ? $donor->created_at->toIso8601String() : null,
        ];

        return response()->json([
            'success' => true,
            'donor' => $donorData,
            'donations' => $donations,
            'data' => [
                'donor' => $donorData,
                'donations' => $donations,
            ],
        ]);
    }
}
