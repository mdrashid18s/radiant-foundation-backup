<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\DonationController;
use App\Http\Controllers\Api\DonorController;
use App\Http\Controllers\Api\EnquiryController;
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

    // Public Rate-Limited Endpoints
    Route::middleware('throttle:30,1')->group(function () {
        // Enquiries (Contact/Volunteer/CSR/Partner)
        Route::post('/enquiries', [EnquiryController::class, 'store']);

        // Donation Pledges & Razorpay Order/Verification/Failure
        Route::get('/donations/public-feed', [DonationController::class, 'publicFeed']);
        Route::post('/donations', [DonationController::class, 'store']);
        Route::post('/donations/razorpay-order', [DonationController::class, 'createRazorpayOrder']);
        Route::post('/donations/razorpay-verify', [DonationController::class, 'verifyRazorpayPayment']);
        Route::post('/donations/payment-failed', [DonationController::class, 'reportPaymentFailure']);

        // Donor Identity & Self-Service Portal (First-time welcome, OTP auth, profile)
        Route::post('/donors/check-email', [DonorController::class, 'checkEmail']);
        Route::post('/donors/send-welcome', [DonorController::class, 'sendWelcome']);
        Route::post('/donors/send-otp', [DonorController::class, 'sendOtp']);
        Route::post('/donors/verify-otp', [DonorController::class, 'verifyOtp']);
        Route::match(['get', 'post'], '/donors/profile', [DonorController::class, 'profile']);

        // User Website Activity & Drop-off Journey Tracking
        Route::post('/activity/track', [\App\Http\Controllers\Api\ActivityLogController::class, 'track']);
        Route::get('/activity/logs', [\App\Http\Controllers\Api\ActivityLogController::class, 'index']);
        Route::get('/activity/funnel', [\App\Http\Controllers\Api\ActivityLogController::class, 'funnel']);
        Route::get('/activity/sessions/{sessionId}', [\App\Http\Controllers\Api\ActivityLogController::class, 'sessionJourney']);
        // Foundation Programmes (Public view & listing)
        Route::get('/programs', [\App\Http\Controllers\Api\ProgramController::class, 'index']);
        Route::get('/programs/{identifier}', [\App\Http\Controllers\Api\ProgramController::class, 'show']);
        // Direct support for programs management in local dev environment
        Route::post('/programs', [\App\Http\Controllers\Api\ProgramController::class, 'store']);
        Route::put('/programs/{id}', [\App\Http\Controllers\Api\ProgramController::class, 'update']);
        Route::patch('/programs/{id}/status', [\App\Http\Controllers\Api\ProgramController::class, 'updateStatus']);
        Route::delete('/programs/{id}', [\App\Http\Controllers\Api\ProgramController::class, 'destroy']);
    });

    // Authentication & Password Recovery: Rate-limited to prevent brute force
    Route::middleware('throttle:5,1')->group(function () {
        Route::post('/auth/login', [AuthController::class, 'login']);
        Route::post('/auth/forgot-password', [AuthController::class, 'forgotPassword']);
        Route::post('/auth/reset-password', [AuthController::class, 'resetPassword']);
    });

    // Protected Admin Routes (Requires Laravel Sanctum Bearer Token)
    Route::middleware('auth:sanctum')->group(function () {
        // Auth session management
        Route::get('/auth/me', [AuthController::class, 'me']);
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
        Route::post('/donations/sync-razorpay', [DonationController::class, 'syncRazorpayStatus']);
        Route::post('/donations/{id}/sync-status', [DonationController::class, 'syncSingleStatus']);

        // Foundation Programmes Management (Sanctum protected)
        Route::post('/admin/programs', [\App\Http\Controllers\Api\ProgramController::class, 'store']);
        Route::put('/admin/programs/{id}', [\App\Http\Controllers\Api\ProgramController::class, 'update']);
        Route::patch('/admin/programs/{id}/status', [\App\Http\Controllers\Api\ProgramController::class, 'updateStatus']);
        Route::delete('/admin/programs/{id}', [\App\Http\Controllers\Api\ProgramController::class, 'destroy']);
    });
});
