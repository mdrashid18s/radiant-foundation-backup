<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\User;
use App\Support\PersonRules;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class AuthController extends Controller
{
    /**
     * Authenticate admin user and issue Sanctum token.
     * Protected against Brute Force with RateLimiter.
     */
    public function login(Request $request): JsonResponse
    {
        PersonRules::normalise($request);

        $throttleKey = 'login-attempt:' . Str::lower($request->input('email', '')) . '|' . $request->ip();

        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = RateLimiter::availableIn($throttleKey);
            AuditLog::record(null, 'LOGIN_RATE_LIMITED', 'users', null, [
                'email' => $request->input('email'),
                'seconds_remaining' => $seconds,
            ]);

            return response()->json([
                'success' => false,
                'message' => "Too many login attempts. Please try again in {$seconds} seconds.",
            ], 429);
        }

        $validated = $request->validate([
            'email' => PersonRules::email(),
            'password' => 'required|string|min:6',
        ], PersonRules::MESSAGES);

        $user = User::where('email', $validated['email'])->first();

        if (!$user || !Hash::check($validated['password'], $user->password)) {
            RateLimiter::hit($throttleKey, 60);

            AuditLog::record(null, 'LOGIN_FAILED', 'users', null, [
                'email' => $validated['email'],
                'ip' => $request->ip(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Invalid email or password credentials.',
            ], 401);
        }

        if (!$user->is_active) {
            return response()->json([
                'success' => false,
                'message' => 'This account has been deactivated. Please contact the administrator.',
            ], 403);
        }

        // Enforce administrative privileges
        if (!in_array($user->role, ['super_admin', 'admin', 'manager'])) {
            AuditLog::record($user->id, 'UNAUTHORIZED_ADMIN_LOGIN_ATTEMPT', 'users', $user->id, [
                'email' => $user->email,
                'role' => $user->role,
            ]);
            return response()->json([
                'success' => false,
                'message' => 'Access denied. Administrative credentials are required.',
            ], 403);
        }

        RateLimiter::clear($throttleKey);

        // Issue Sanctum token with ability claims
        $token = $user->createToken('admin-command-center', ['admin:*'])->plainTextToken;

        $user->update([
            'last_login_at' => now(),
            'last_login_ip' => $request->ip(),
        ]);

        AuditLog::record($user->id, 'LOGIN_SUCCESS', 'users', $user->id);

        return response()->json([
            'success' => true,
            'message' => 'Authentication successful.',
            'token' => $token,
            'user' => $this->serializeUser($user),
        ]);
    }

    private function serializeUser(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'address' => $user->address,
            'designation' => $user->designation,
            'bio' => $user->bio,
            'role' => $user->role,
            'last_login_at' => $user->last_login_at,
            'created_at' => $user->created_at,
        ];
    }

    /**
     * Get current authenticated user profile.
     */
    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'success' => true,
            'user' => $this->serializeUser($request->user()),
        ]);
    }

    /**
     * Update authenticated admin user's profile details.
     */
    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();
        PersonRules::normalise($request);

        $validated = $request->validate([
            'name' => 'required|string|min:2|max:100',
            'email' => ['required', 'email', 'max:150', Rule::unique('users', 'email')->ignore($user->id)],
            'phone' => 'nullable|string|max:30',
            'address' => 'nullable|string|max:500',
            'designation' => 'nullable|string|max:100',
            'bio' => 'nullable|string|max:500',
        ], PersonRules::MESSAGES);

        $user->update([
            'name' => strip_tags(trim($validated['name'])),
            'email' => strtolower(trim($validated['email'])),
            'phone' => isset($validated['phone']) && trim($validated['phone']) !== '' ? strip_tags(trim($validated['phone'])) : null,
            'address' => isset($validated['address']) && trim($validated['address']) !== '' ? strip_tags(trim($validated['address'])) : null,
            'designation' => isset($validated['designation']) && trim($validated['designation']) !== '' ? strip_tags(trim($validated['designation'])) : null,
            'bio' => isset($validated['bio']) && trim($validated['bio']) !== '' ? strip_tags(trim($validated['bio'])) : null,
        ]);

        AuditLog::record($user->id, 'ADMIN_PROFILE_UPDATED', 'users', $user->id);

        return response()->json([
            'success' => true,
            'message' => 'Profile details updated successfully.',
            'user' => $this->serializeUser($user->fresh()),
        ]);
    }

    /**
     * Change authenticated admin user's password after verifying current password.
     */
    public function changePassword(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'current_password' => 'required|string',
            'new_password' => 'required|string|min:6|confirmed',
        ]);

        if (!Hash::check($validated['current_password'], $user->password)) {
            return response()->json([
                'success' => false,
                'message' => 'Current password is incorrect.',
                'errors' => [
                    'current_password' => ['Current password is incorrect.'],
                ],
            ], 422);
        }

        if (Hash::check($validated['new_password'], $user->password)) {
            return response()->json([
                'success' => false,
                'message' => 'New password must be different from your current password.',
                'errors' => [
                    'new_password' => ['New password must be different from your current password.'],
                ],
            ], 422);
        }

        $user->update([
            'password' => $validated['new_password'],
        ]);

        AuditLog::record($user->id, 'ADMIN_PASSWORD_CHANGED', 'users', $user->id);

        return response()->json([
            'success' => true,
            'message' => 'Password changed successfully.',
        ]);
    }

    /**
     * Logout and revoke active Sanctum token.
     */
    public function logout(Request $request): JsonResponse
    {
        $user = $request->user();
        if ($user) {
            $user->currentAccessToken()?->delete();
            AuditLog::record($user->id, 'LOGOUT_SUCCESS', 'users', $user->id);
        }

        return response()->json([
            'success' => true,
            'message' => 'Logged out successfully.',
        ]);
    }

    /**
     * Send Forgot Password OTP & link.
     */
    public function forgotPassword(Request $request): JsonResponse
    {
        PersonRules::normalise($request);

        $throttleKey = 'forgot-pwd:' . Str::lower($request->input('email', '')) . '|' . $request->ip();

        if (RateLimiter::tooManyAttempts($throttleKey, 3)) {
            $seconds = RateLimiter::availableIn($throttleKey);
            return response()->json([
                'success' => false,
                'message' => "Too many OTP requests. Please wait {$seconds} seconds before requesting a new code.",
            ], 429);
        }

        $validated = $request->validate([
            'email' => PersonRules::email(),
        ], PersonRules::MESSAGES);

        $inputEmail = strtolower(trim($validated['email']));

        RateLimiter::hit($throttleKey, 300); // 5-minute cooldown window

        // Same answer whether or not the account exists, so nobody can find out which emails are admins
        $sent = response()->json([
            'success' => true,
            'message' => "If {$inputEmail} is an admin account, a 6-digit code has been sent to it. Please check the inbox and spam folder.",
            'email' => $inputEmail,
        ]);

        if (!User::where('email', $inputEmail)->exists()) {
            return $sent;
        }

        // Generate 6-digit cryptographic numeric OTP
        $otp = (string) random_int(100000, 999999);

        \Illuminate\Support\Facades\DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => $inputEmail],
            [
                'token' => Hash::make($otp),
                'created_at' => now(),
            ]
        );

        $resetUrl = config('ngo.admin_url') . '/login?reset_email=' . urlencode($inputEmail);

        // Send OTP directly to recipient email inbox via SMTP
        \App\Services\MailService::sendPasswordResetMail($inputEmail, $otp, $resetUrl);

        return $sent;
    }

    /**
     * Verify OTP and reset password.
     */
    public function resetPassword(Request $request): JsonResponse
    {
        PersonRules::normalise($request);

        $validated = $request->validate([
            'email' => PersonRules::email(),
            'otp' => 'required|string|digits:6',
            'password' => 'required|string|min:6',
        ], PersonRules::MESSAGES);

        $email = strtolower(trim($validated['email']));
        $throttleKey = 'reset-otp-attempt:' . $email . '|' . $request->ip();

        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = RateLimiter::availableIn($throttleKey);
            return response()->json([
                'success' => false,
                'message' => "Too many incorrect OTP attempts. Please wait {$seconds} seconds.",
            ], 429);
        }

        $user = User::where('email', $email)->first();
        $record = \Illuminate\Support\Facades\DB::table('password_reset_tokens')
            ->where('email', $email)
            ->first();

        if (!$user || !$record) {
            RateLimiter::hit($throttleKey, 300);
            return response()->json([
                'success' => false,
                'message' => 'Invalid or expired verification code. Please request a new code and try again.',
            ], 422);
        }

        if (\Carbon\Carbon::parse($record->created_at)->addMinutes(15)->isPast()) {
            \Illuminate\Support\Facades\DB::table('password_reset_tokens')->where('email', $email)->delete();
            return response()->json([
                'success' => false,
                'message' => 'The verification code has expired (validity: 15 minutes). Please request a new code.',
            ], 422);
        }

        if (!Hash::check($validated['otp'], $record->token)) {
            RateLimiter::hit($throttleKey, 300);
            return response()->json([
                'success' => false,
                'message' => 'Invalid verification code. Please check your email inbox/spam folder and enter the exact 6 digits.',
            ], 422);
        }

        $user->update([
            'password' => Hash::make($validated['password']),
        ]);

        // Security Defense: Revoke all existing Sanctum bearer tokens across devices upon password reset
        $user->tokens()->delete();

        \Illuminate\Support\Facades\DB::table('password_reset_tokens')->where('email', $email)->delete();
        RateLimiter::clear($throttleKey);

        AuditLog::record($user->id, 'PASSWORD_RESET_COMPLETED', 'users', $user->id, [
            'email' => $email,
            'ip' => $request->ip(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Password reset successfully! You can now sign in with your new password.',
        ]);
    }
}
