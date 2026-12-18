<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\DonationController;
use App\Http\Controllers\Api\DonorController;
use App\Http\Controllers\Api\EnquiryController;
use App\Http\Middleware\EnsureAdminUser;
use App\Http\Middleware\EnsureDonorUser;
use App\Http\Middleware\VerifyCaptcha;
use App\Support\Captcha;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes — Enterprise 50-Year Architecture
|--------------------------------------------------------------------------
| Versioned under /v1 with strict rate limiting, Sanctum auth,
| and defense-in-depth security.
*/

Route::prefix('v1')->group(function () {

    // Healthcheck
    Route::get('/health', function () {
        return response()->json([
            'status' => 'operational',
            'version' => '1.0.0',
            'timestamp' => now()->toIso8601String(),
        ]);
    });

    // Captcha picture for the forms below. Counted apart ("captcha"), so loading one does not use up login attempts.
    Route::get('/captcha', fn () => response()
        ->json(['success' => true, 'data' => Captcha::issue()])
        ->header('Cache-Control', 'no-store'))
        ->middleware('throttle:30,1,captcha');

    // Public Rate-Limited Endpoints
    Route::middleware('throttle:30,1')->group(function () {
        // Enquiries (Contact/Volunteer/CSR/Partner)
        Route::post('/enquiries', [EnquiryController::class, 'store'])->middleware(VerifyCaptcha::class);

        // Donation Pledges & Cashfree / Legacy Razorpay Order/Verification/Failure
        Route::get('/donations/public-feed', [DonationController::class, 'publicFeed']);
        Route::post('/donations', [DonationController::class, 'store'])->middleware(VerifyCaptcha::class);
        Route::post('/donations/cashfree-order', [DonationController::class, 'createCashfreeOrder'])->middleware(VerifyCaptcha::class);
        Route::post('/donations/cashfree-verify', [DonationController::class, 'verifyCashfreePayment']);
        Route::post('/donations/razorpay-order', [DonationController::class, 'createRazorpayOrder'])->middleware(VerifyCaptcha::class);
        Route::post('/donations/razorpay-verify', [DonationController::class, 'verifyRazorpayPayment']);
        Route::post('/donations/payment-failed', [DonationController::class, 'reportPaymentFailure']);

        // Donor Identity Onboarding (Public pre-login OTP & welcome — stricter throttle against email spam/enumeration)
        Route::post('/donors/check-email', [DonorController::class, 'checkEmail'])->middleware('throttle:15,1,donor-check');
        Route::post('/donors/send-welcome', [DonorController::class, 'sendWelcome'])->middleware('throttle:5,1,donor-welcome');
        Route::post('/donors/send-otp', [DonorController::class, 'sendOtp'])->middleware('throttle:5,1,donor-otp');
        Route::post('/donors/verify-otp', [DonorController::class, 'verifyOtp'])->middleware('throttle:10,1,donor-verify');

        // User Website Activity Tracking (Write-only public telemetry)
        Route::post('/activity/track', [\App\Http\Controllers\Api\ActivityLogController::class, 'track']);

        // Foundation Programmes (Public read-only listing)
        Route::get('/programs', [\App\Http\Controllers\Api\ProgramController::class, 'index']);
        Route::get('/programs/{identifier}', [\App\Http\Controllers\Api\ProgramController::class, 'show']);

        // GiftPay impact cards (Public read-only listing)
        Route::get('/gift-pays', [\App\Http\Controllers\Api\GiftPayController::class, 'index']);

        // Testimonials (Public read-only listing)
        Route::get('/testimonials', [\App\Http\Controllers\Api\TestimonialController::class, 'index']);

        // Organisation Receipt, Statutory & Trustee Settings (Public read-only)
        Route::get('/site-settings', [\App\Http\Controllers\Api\SiteSettingController::class, 'show']);
    });

    // Protected Donor Self-Service Routes (Requires Verified Donor Sanctum Token)
    Route::middleware(['auth:sanctum', EnsureDonorUser::class])->group(function () {
        Route::get('/donors/profile', [DonorController::class, 'profile']);
        Route::post('/donors/profile', [DonorController::class, 'profile']);
        Route::get('/donors/donations', [DonorController::class, 'donations']);
        Route::post('/donors/logout', [DonorController::class, 'logout']);
    });

    // Authentication & Password Recovery: Separate rate-limit buckets so login lockouts do not block recovery
    Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:10,1,admin-login');
    Route::middleware('throttle:5,1,admin-recovery')->group(function () {
        Route::post('/auth/forgot-password', [AuthController::class, 'forgotPassword']);
        Route::post('/auth/reset-password', [AuthController::class, 'resetPassword']);
    });

    // Protected Admin Routes (Requires Admin User + Sanctum Bearer Token)
    Route::middleware(['auth:sanctum', EnsureAdminUser::class])->group(function () {
        // Auth session & profile management
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::put('/auth/profile', [AuthController::class, 'updateProfile']);
        Route::post('/auth/change-password', [AuthController::class, 'changePassword']);
        Route::post('/auth/logout', [AuthController::class, 'logout']);

        // Executive Dashboard
        Route::get('/dashboard/overview', [DashboardController::class, 'overview']);

        // Inquiries Management
        Route::get('/enquiries', [EnquiryController::class, 'index']);
        Route::get('/enquiries/{id}', [EnquiryController::class, 'show']);
        Route::patch('/enquiries/{id}/status', [EnquiryController::class, 'updateStatus']);

        // Donations & Amounts Management
        Route::get('/donations', [DonationController::class, 'index']);
        Route::get('/donations/totals', [DonationController::class, 'totals']);
        Route::patch('/donations/{id}/verify', [DonationController::class, 'verifyPayment']);
        Route::post('/donations/sync-cashfree', [DonationController::class, 'syncCashfreePayments']);
        Route::post('/donations/sync-razorpay', [DonationController::class, 'syncRazorpayStatus']);
        Route::post('/donations/{id}/sync-status', [DonationController::class, 'syncSingleStatus']);

        // Analytics & Activity Funnel (Admin-only)
        Route::get('/activity/logs', [\App\Http\Controllers\Api\ActivityLogController::class, 'index']);
        Route::get('/activity/funnel', [\App\Http\Controllers\Api\ActivityLogController::class, 'funnel']);
        Route::get('/activity/sessions/{sessionId}', [\App\Http\Controllers\Api\ActivityLogController::class, 'sessionJourney']);

        // Foundation Programmes Management (Admin-only)
        Route::get('/admin/programs', [\App\Http\Controllers\Api\ProgramController::class, 'index']);
        Route::post('/admin/programs', [\App\Http\Controllers\Api\ProgramController::class, 'store']);
        Route::put('/admin/programs/{id}', [\App\Http\Controllers\Api\ProgramController::class, 'update']);
        Route::patch('/admin/programs/{id}/status', [\App\Http\Controllers\Api\ProgramController::class, 'updateStatus']);
        Route::delete('/admin/programs/{id}', [\App\Http\Controllers\Api\ProgramController::class, 'destroy']);

        // GiftPay Cards Management (Admin-only)
        Route::get('/admin/gift-pays', [\App\Http\Controllers\Api\GiftPayController::class, 'index']);
        Route::post('/admin/gift-pays', [\App\Http\Controllers\Api\GiftPayController::class, 'store']);
        Route::put('/admin/gift-pays/{id}', [\App\Http\Controllers\Api\GiftPayController::class, 'update']);
        Route::patch('/admin/gift-pays/{id}/status', [\App\Http\Controllers\Api\GiftPayController::class, 'updateStatus']);
        Route::delete('/admin/gift-pays/{id}', [\App\Http\Controllers\Api\GiftPayController::class, 'destroy']);

        // Receipt, Statutory & Trustee Settings (Admin-only)
        Route::get('/admin/site-settings', [\App\Http\Controllers\Api\SiteSettingController::class, 'show']);
        Route::put('/admin/site-settings', [\App\Http\Controllers\Api\SiteSettingController::class, 'update']);

        // Testimonials Management (Admin-only)
        Route::get('/admin/testimonials', [\App\Http\Controllers\Api\TestimonialController::class, 'index']);
        Route::post('/admin/testimonials', [\App\Http\Controllers\Api\TestimonialController::class, 'store']);
        Route::put('/admin/testimonials/{id}', [\App\Http\Controllers\Api\TestimonialController::class, 'update']);
        Route::patch('/admin/testimonials/{id}/status', [\App\Http\Controllers\Api\TestimonialController::class, 'updateStatus']);
        Route::delete('/admin/testimonials/{id}', [\App\Http\Controllers\Api\TestimonialController::class, 'destroy']);
    });
});
