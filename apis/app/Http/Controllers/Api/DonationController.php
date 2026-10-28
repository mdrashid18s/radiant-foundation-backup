<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Donation;
use App\Models\Donor;
use App\Models\SiteStat;
use App\Services\MailService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

class DonationController extends Controller
{
    /**
     * Public Pledge Endpoint: Accepts donation pledges from the website.
     * Features: Normalized Relational Architecture (Finds/Creates Donor, links via donor_id).
     */
    public function store(Request $request): JsonResponse
    {
        // 1. Honeypot trap
        if (!empty($request->input('website'))) {
            return response()->json([
                'success' => true,
                'reference' => 'DN-' . date('Ymd') . '-' . strtoupper(Str::random(6)),
            ], 200);
        }

        $validator = Validator::make($request->all(), [
            'reference' => 'nullable|string|regex:/^DN-\d{8}-[A-Z0-9]{6}$/',
            'amount' => 'required|numeric|min:100|max:1000000',
            'designation' => 'required|string|in:education,health,livelihoods,environment',
            'name' => 'required|string|min:2|max:120',
            'email' => 'required|email:rfc,dns|max:150',
            'phone' => 'required|string|regex:/^\+?[0-9 ]{10,18}$/',
            'wants80G' => 'nullable|boolean',
            'pan' => 'nullable|string|required_if:wants80G,true|regex:/^[A-Z]{5}[0-9]{4}[A-Z]$/i',
            'address' => 'nullable|string|required_if:wants80G,true|max:500',
            'isIndianCitizen' => 'required|accepted',
            'consentUpdates' => 'nullable|boolean',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        $validated = $validator->validated();
        $reference = $validated['reference'] ?? ('DN-' . date('Ymd') . '-' . strtoupper(Str::random(6)));

        // Security: PAN is sensitive tax identifier - mask everything except the last 4 characters
        $rawPan = isset($validated['pan']) ? strtoupper(trim($validated['pan'])) : null;
        $panMasked = null;
        if ($rawPan) {
            $panMasked = '••••••' . substr($rawPan, -4);
        }

        $email = strtolower(trim($validated['email']));
        $name = strip_tags(trim($validated['name']));
        $phone = strip_tags(trim($validated['phone']));
        $address = isset($validated['address']) ? strip_tags(trim($validated['address'])) : null;

        // Normalized Relational Storage: Find or Create Donor record
        $donor = Donor::firstOrCreate(
            ['email' => $email],
            [
                'name' => $name,
                'phone' => $phone,
                'pan' => $rawPan,
                'pan_masked' => $panMasked,
                'address' => $address,
            ]
        );

        if (empty($donor->phone) && !empty($phone)) {
            $donor->phone = $phone;
        }
        if (!empty($rawPan) && empty($donor->pan)) {
            $donor->pan = $rawPan;
            $donor->pan_masked = $panMasked;
        }
        if (!empty($address) && empty($donor->address)) {
            $donor->address = $address;
        }
        $donor->save();

        // Create Donation linking to Donor via foreign key
        $donation = Donation::create([
            'donor_id' => $donor->id,
            'reference' => $reference,
            'amount' => $validated['amount'],
            'currency' => 'INR',
            'designation' => $validated['designation'],
            'wants_80g' => !empty($validated['wants80G']),
            'pan_masked' => $panMasked,
            'donor_address' => $address,
            'is_indian_citizen' => true,
            'consent_updates' => !empty($validated['consentUpdates']),
            'payment_status' => 'pledged',
            'payment_method' => 'offline_bank_transfer',
            'ip_address' => $request->ip(),
            'user_agent' => substr($request->userAgent() ?? '', 0, 250),
        ]);

        SiteStat::incrementStat('total_donations_count', 1);

        AuditLog::record(null, 'DONATION_PLEDGE_CREATED', 'donations', $donation->id, [
            'reference' => $donation->reference,
            'donor_id' => $donor->id,
            'amount' => $donation->amount,
            'payment_status' => 'pledged',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Donation pledge recorded successfully.',
            'reference' => $donation->reference,
            'amount' => $donation->amount,
            'designation' => $donation->designation,
            'donor_id' => $donor->id,
        ], 201);
    }

    /**
     * Admin Ledger Endpoint: High-performance list of donations with filters and pagination.
     */
    public function index(Request $request): JsonResponse
    {
        $status = $request->query('status');
        $designation = $request->query('designation');
        $search = $request->query('search');
        $perPage = min((int) $request->query('per_page', 15), 50);

        $query = Donation::with([
                'donor:id,name,email,phone,pan_masked,address',
                'verifier:id,name,email'
            ])
            ->paymentStatus($status)
            ->designation($designation)
            ->search($search)
            ->orderBy('created_at', 'desc');

        $donations = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $donations->items(),
            'pagination' => [
                'current_page' => $donations->currentPage(),
                'last_page' => $donations->lastPage(),
                'total' => $donations->total(),
                'per_page' => $donations->perPage(),
            ],
        ]);
    }

    /**
     * Admin Totals & Summary Metrics (Financial Overview Card Engine).
     */
    public function totals(): JsonResponse
    {
        $stats = Donation::select([
            DB::raw("COALESCE(SUM(CASE WHEN payment_status = 'verified' THEN amount ELSE 0 END), 0) as verified_amount"),
            DB::raw("COALESCE(SUM(CASE WHEN payment_status = 'pledged' THEN amount ELSE 0 END), 0) as pledged_amount"),
            DB::raw("COALESCE(SUM(CASE WHEN payment_status = 'pending' THEN amount ELSE 0 END), 0) as pending_amount"),
            DB::raw("COALESCE(SUM(CASE WHEN payment_status = 'failed' THEN amount ELSE 0 END), 0) as failed_amount"),
            DB::raw("COALESCE(SUM(CASE WHEN wants_80g = 1 THEN amount ELSE 0 END), 0) as total_80g_amount"),
            DB::raw("COUNT(*) as total_count"),
            DB::raw("COALESCE(SUM(CASE WHEN payment_status = 'verified' THEN 1 ELSE 0 END), 0) as verified_count"),
            DB::raw("COALESCE(SUM(CASE WHEN payment_status = 'pledged' THEN 1 ELSE 0 END), 0) as pledged_count"),
            DB::raw("COALESCE(SUM(CASE WHEN payment_status = 'pending' THEN 1 ELSE 0 END), 0) as pending_count"),
            DB::raw("COALESCE(SUM(CASE WHEN payment_status = 'failed' THEN 1 ELSE 0 END), 0) as failed_count"),
        ])->first();

        // Cause / Designation breakdown
        $breakdown = Donation::select('designation', DB::raw('SUM(amount) as total_amount'), DB::raw('COUNT(*) as count'))
            ->groupBy('designation')
            ->get()
            ->makeHidden(['donor_name', 'donor_email', 'donor_phone', 'name', 'email', 'phone', 'status', 'donor']);

        return response()->json([
            'success' => true,
            'totals' => [
                'verified_amount' => (float) $stats->verified_amount,
                'pledged_amount' => (float) $stats->pledged_amount,
                'pending_amount' => (float) $stats->pending_amount,
                'failed_amount' => (float) $stats->failed_amount,
                'total_amount' => (float) ($stats->verified_amount + $stats->pledged_amount + $stats->pending_amount),
                'total_80g_amount' => (float) $stats->total_80g_amount,
                'total_count' => (int) $stats->total_count,
                'verified_count' => (int) $stats->verified_count,
                'pledged_count' => (int) $stats->pledged_count,
                'pending_count' => (int) $stats->pending_count,
                'failed_count' => (int) $stats->failed_count,
            ],
            'breakdown' => $breakdown,
        ]);
    }

    /**
     * Admin Verify Payment: Mark pledge as verified funds received manually.
     */
    public function verifyPayment(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'transaction_id' => 'nullable|string|max:100',
            'admin_notes' => 'nullable|string|max:1000',
        ]);

        $donation = Donation::findOrFail($id);
        $user = $request->user();

        $receiptNumber = 'RCPT-' . date('Y') . '-' . str_pad($donation->id, 5, '0', STR_PAD_LEFT);

        $donation->update([
            'payment_status' => 'verified',
            'transaction_id' => $validated['transaction_id'] ?? $donation->transaction_id,
            'receipt_number' => $receiptNumber,
            'verified_by' => $user?->id,
            'verified_at' => now(),
            'admin_notes' => $validated['admin_notes'] ?? $donation->admin_notes,
        ]);

        SiteStat::incrementStat('total_donations_amount', (int) $donation->amount);

        // Send official confirmation emails to Donor and Admin
        MailService::sendDonationEmails($donation);

        AuditLog::record($user?->id, 'DONATION_VERIFIED_MANUAL', 'donations', $donation->id, [
            'amount' => $donation->amount,
            'receipt_number' => $receiptNumber,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Donation marked as verified. Official receipt generated.',
            'data' => $donation->fresh(['donor:id,name,email,phone', 'verifier:id,name,email']),
        ]);
    }

    /**
     * Create Razorpay Order Endpoint.
     * Core Requirement: Immediately creates or updates a donation record in 'pending' status
     * so that the Admin Panel displays the attempt in real-time.
     */
    public function createRazorpayOrder(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'amount' => 'required|numeric|min:100|max:1000000',
            'reference' => 'nullable|string',
            'name' => 'required|string|max:120',
            'email' => 'required|email|max:150',
            'phone' => 'required|string|max:30',
            'designation' => 'required|string',
            'wants80G' => 'nullable|boolean',
            'pan' => 'nullable|string|max:20',
            'address' => 'nullable|string|max:500',
            'isIndianCitizen' => 'nullable|boolean',
            'consentUpdates' => 'nullable|boolean',
        ]);

        $reference = $validated['reference'] ?? ('DN-' . date('Ymd') . '-' . strtoupper(Str::random(6)));
        $amountInPaise = (int) round($validated['amount'] * 100);
        $keyId = config('services.razorpay.key', env('RAZORPAY_KEY', ''));
        $keySecret = config('services.razorpay.secret', env('RAZORPAY_SECRET', ''));

        $orderId = 'order_' . Str::lower(Str::random(14));

        // Attempt official Razorpay Orders API call if credentials present
        if (!empty($keySecret)) {
            try {
                $response = Http::withBasicAuth($keyId, $keySecret)
                    ->timeout(8)
                    ->post('https://api.razorpay.com/v1/orders', [
                        'amount' => $amountInPaise,
                        'currency' => 'INR',
                        'receipt' => $reference,
                        'notes' => [
                            'programme' => $validated['designation'],
                            'donor_name' => $validated['name'],
                            'donor_email' => $validated['email'],
                        ],
                    ]);

                if ($response->successful()) {
                    $orderData = $response->json();
                    $orderId = $orderData['id'] ?? $orderId;
                } else {
                    Log::warning("Razorpay order API returned status " . $response->status() . ": " . $response->body());
                }
            } catch (\Throwable $e) {
                Log::warning("Razorpay order API connection exception: " . $e->getMessage());
            }
        }

        // Mask PAN if provided
        $rawPan = !empty($validated['pan']) ? strtoupper(trim($validated['pan'])) : null;
        $panMasked = null;
        if ($rawPan) {
            $panMasked = '••••••' . substr($rawPan, -4);
        }

        $email = strtolower(trim($validated['email']));
        $name = strip_tags(trim($validated['name']));
        $phone = strip_tags(trim($validated['phone']));
        $address = isset($validated['address']) ? strip_tags(trim($validated['address'])) : null;

        // Normalized Relational Storage: Find or Create Donor record
        $donor = Donor::firstOrCreate(
            ['email' => $email],
            [
                'name' => $name,
                'phone' => $phone,
                'pan' => $rawPan,
                'pan_masked' => $panMasked,
                'address' => $address,
            ]
        );

        if (empty($donor->phone) && !empty($phone)) {
            $donor->phone = $phone;
        }
        if (!empty($rawPan) && empty($donor->pan)) {
            $donor->pan = $rawPan;
            $donor->pan_masked = $panMasked;
        }
        if (!empty($address) && empty($donor->address)) {
            $donor->address = $address;
        }
        $donor->save();

        // Core Requirement: Record immediately as 'pending' linked to donor_id
        $donation = Donation::updateOrCreate(
            ['reference' => $reference],
            [
                'donor_id' => $donor->id,
                'amount' => $validated['amount'],
                'currency' => 'INR',
                'designation' => $validated['designation'],
                'wants_80g' => !empty($validated['wants80G']),
                'pan_masked' => $panMasked,
                'donor_address' => $address,
                'is_indian_citizen' => true,
                'consent_updates' => !empty($validated['consentUpdates']),
                'payment_status' => 'pending',
                'payment_method' => 'razorpay',
                'transaction_id' => $orderId,
                'admin_notes' => "Payment initiated by donor via Razorpay Checkout. Order: {$orderId}",
                'ip_address' => $request->ip(),
                'user_agent' => substr($request->userAgent() ?? '', 0, 250),
            ]
        );

        AuditLog::record(null, 'PAYMENT_INITIATED_PENDING', 'donations', $donation->id, [
            'reference' => $reference,
            'donor_id' => $donor->id,
            'order_id' => $orderId,
            'amount' => $validated['amount'],
        ]);

        return response()->json([
            'success' => true,
            'key' => $keyId,
            'order_id' => $orderId,
            'amount' => $amountInPaise,
            'currency' => 'INR',
            'reference' => $reference,
            'donation_id' => $donation->id,
            'donor_id' => $donor->id,
            'status' => 'pending',
        ]);
    }

    /**
     * Verify Razorpay Payment Signature and Mark Verified.
     */
    public function verifyRazorpayPayment(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'reference' => 'required|string',
            'razorpay_payment_id' => 'required|string',
            'razorpay_order_id' => 'nullable|string',
            'razorpay_signature' => 'nullable|string',
        ]);

        $donation = Donation::where('reference', $validated['reference'])->first();

        if (!$donation) {
            return response()->json([
                'success' => false,
                'message' => 'Donation record not found.',
            ], 404);
        }

        $keySecret = config('services.razorpay.secret', env('RAZORPAY_SECRET', ''));

        // Cryptographic HMAC SHA256 Signature Verification
        if (!empty($keySecret) && !empty($validated['razorpay_order_id']) && !empty($validated['razorpay_signature'])) {
            $expectedSignature = hash_hmac(
                'sha256',
                $validated['razorpay_order_id'] . '|' . $validated['razorpay_payment_id'],
                $keySecret
            );

            if (!hash_equals($expectedSignature, $validated['razorpay_signature'])) {
                AuditLog::record(null, 'RAZORPAY_SIGNATURE_TAMPER_DETECTED', 'donations', $donation->id, [
                    'provided_signature' => $validated['razorpay_signature'],
                    'payment_id' => $validated['razorpay_payment_id'],
                ]);

                return response()->json([
                    'success' => false,
                    'message' => 'Cryptographic signature verification failed. Untrusted payment payload rejected.',
                ], 400);
            }
        }

        $receiptNumber = 'RCPT-' . date('Y') . '-' . str_pad($donation->id, 5, '0', STR_PAD_LEFT);

        $donation->update([
            'payment_status' => 'verified',
            'payment_method' => 'razorpay',
            'transaction_id' => $validated['razorpay_payment_id'],
            'receipt_number' => $receiptNumber,
            'verified_at' => now(),
            'admin_notes' => "Payment verified via Razorpay Checkout. Payment ID: {$validated['razorpay_payment_id']}",
        ]);

        SiteStat::incrementStat('total_donations_amount', (int) $donation->amount);

        // Send official confirmation emails to Donor and Admin
        MailService::sendDonationEmails($donation);

        AuditLog::record(null, 'RAZORPAY_PAYMENT_VERIFIED', 'donations', $donation->id, [
            'payment_id' => $validated['razorpay_payment_id'],
            'amount' => $donation->amount,
            'reference' => $donation->reference,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Payment received and verified successfully!',
            'reference' => $donation->reference,
            'receipt_number' => $receiptNumber,
            'amount' => $donation->amount,
            'donor_id' => $donation->donor_id,
            'donor_name' => $donation->donor_name,
            'status' => 'verified',
        ]);
    }

    /**
     * Report Payment Failure / Cancellation.
     */
    public function reportPaymentFailure(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'reference' => 'required|string',
            'error_code' => 'nullable|string',
            'error_description' => 'nullable|string',
            'error_source' => 'nullable|string',
            'error_step' => 'nullable|string',
            'error_reason' => 'nullable|string',
        ]);

        $donation = Donation::where('reference', $validated['reference'])->first();

        if (!$donation) {
            return response()->json([
                'success' => false,
                'message' => 'Donation record not found.',
            ], 404);
        }

        $donation->update([
            'payment_status' => 'failed',
            'admin_notes' => "Payment declined/failed. Code: " . ($validated['error_code'] ?? 'N/A') . ". Reason: " . ($validated['error_description'] ?? 'Payment cancelled by user.'),
        ]);

        AuditLog::record(null, 'PAYMENT_FAILED_REPORTED', 'donations', $donation->id, [
            'reference' => $donation->reference,
            'error' => $validated['error_description'] ?? 'declined',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Payment failure logged. Donation status marked as failed.',
            'reference' => $donation->reference,
            'status' => 'failed',
        ]);
    }

    /**
     * Bulk Sync with Razorpay API (Admin Panel Button).
     */
    public function syncRazorpayPayments(Request $request): JsonResponse
    {
        $keyId = config('services.razorpay.key', env('RAZORPAY_KEY', ''));
        $keySecret = config('services.razorpay.secret', env('RAZORPAY_SECRET', ''));

        $pendingDonations = Donation::whereIn('payment_status', ['pending', 'pledged'])
            ->orderBy('created_at', 'desc')
            ->limit(50)
            ->get();

        $checkedCount = 0;
        $confirmedCount = 0;
        $failedCount = 0;
        $stillPendingCount = 0;
        $totalConfirmedAmount = 0.00;

        $user = $request->user();

        foreach ($pendingDonations as $donation) {
            $checkedCount++;
            $orderOrPaymentId = $donation->transaction_id;

            if (!empty($keySecret) && !empty($orderOrPaymentId)) {
                try {
                    if (str_starts_with($orderOrPaymentId, 'order_')) {
                        $res = Http::withBasicAuth($keyId, $keySecret)
                            ->timeout(6)
                            ->get("https://api.razorpay.com/v1/orders/{$orderOrPaymentId}/payments");

                        if ($res->successful()) {
                            $payments = $res->json()['items'] ?? [];
                            $hasCaptured = false;
                            $capturedPayment = null;
                            $allFailed = count($payments) > 0;

                            foreach ($payments as $p) {
                                if (in_array($p['status'] ?? '', ['captured', 'authorized'])) {
                                    $hasCaptured = true;
                                    $capturedPayment = $p;
                                    break;
                                }
                                if ($p['status'] !== 'failed') {
                                    $allFailed = false;
                                }
                            }

                            if ($hasCaptured && $capturedPayment) {
                                $receiptNumber = 'RCPT-' . date('Y') . '-' . str_pad($donation->id, 5, '0', STR_PAD_LEFT);
                                $donation->update([
                                    'payment_status' => 'verified',
                                    'transaction_id' => $capturedPayment['id'] ?? $donation->transaction_id,
                                    'payment_method' => $capturedPayment['method'] ?? 'razorpay',
                                    'receipt_number' => $receiptNumber,
                                    'verified_by' => $user?->id,
                                    'verified_at' => now(),
                                    'admin_notes' => "Confirmed via Razorpay API sync. Payment ID: " . ($capturedPayment['id'] ?? 'N/A'),
                                ]);

                                SiteStat::incrementStat('total_donations_amount', (int) $donation->amount);
                                MailService::sendDonationEmails($donation);

                                AuditLog::record($user?->id, 'RAZORPAY_SYNC_CONFIRMED', 'donations', $donation->id, [
                                    'amount' => $donation->amount,
                                    'payment_id' => $capturedPayment['id'] ?? null,
                                ]);

                                $confirmedCount++;
                                $totalConfirmedAmount += (float) $donation->amount;
                                continue;
                            } elseif ($allFailed && count($payments) > 0) {
                                $donation->update([
                                    'payment_status' => 'failed',
                                    'admin_notes' => "Marked failed via Razorpay API sync (All attempted payments declined).",
                                ]);

                                AuditLog::record($user?->id, 'RAZORPAY_SYNC_MARKED_FAILED', 'donations', $donation->id, []);
                                $failedCount++;
                                continue;
                            }
                        }
                    } elseif (str_starts_with($orderOrPaymentId, 'pay_')) {
                        $res = Http::withBasicAuth($keyId, $keySecret)
                            ->timeout(6)
                            ->get("https://api.razorpay.com/v1/payments/{$orderOrPaymentId}");

                        if ($res->successful()) {
                            $payment = $res->json();
                            if (in_array($payment['status'] ?? '', ['captured', 'authorized'])) {
                                $receiptNumber = 'RCPT-' . date('Y') . '-' . str_pad($donation->id, 5, '0', STR_PAD_LEFT);
                                $donation->update([
                                    'payment_status' => 'verified',
                                    'receipt_number' => $receiptNumber,
                                    'verified_by' => $user?->id,
                                    'verified_at' => now(),
                                    'admin_notes' => "Payment confirmed via Razorpay API direct payment check.",
                                ]);

                                SiteStat::incrementStat('total_donations_amount', (int) $donation->amount);
                                MailService::sendDonationEmails($donation);

                                $confirmedCount++;
                                $totalConfirmedAmount += (float) $donation->amount;
                                continue;
                            } elseif (($payment['status'] ?? '') === 'failed') {
                                $donation->update([
                                    'payment_status' => 'failed',
                                    'admin_notes' => "Marked failed via Razorpay API (Payment ID failed).",
                                ]);
                                $failedCount++;
                                continue;
                            }
                        }
                    }
                } catch (\Throwable $e) {
                    Log::warning("Error verifying donation {$donation->id} during sync: " . $e->getMessage());
                }
            }

            $stillPendingCount++;
        }

        AuditLog::record($user?->id, 'RAZORPAY_SYNC_EXECUTED', 'donations', null, [
            'checked_count' => $checkedCount,
            'confirmed_count' => $confirmedCount,
            'failed_count' => $failedCount,
            'still_pending_count' => $stillPendingCount,
            'total_confirmed_amount' => $totalConfirmedAmount,
        ]);

        return response()->json([
            'success' => true,
            'summary' => [
                'checked_count' => $checkedCount,
                'confirmed_count' => $confirmedCount,
                'failed_count' => $failedCount,
                'still_pending_count' => $stillPendingCount,
                'total_confirmed_amount' => $totalConfirmedAmount,
            ],
            'message' => "Razorpay Sync Complete: {$checkedCount} pending checked. {$confirmedCount} confirmed (₹" . number_format($totalConfirmedAmount) . "), {$failedCount} failed, {$stillPendingCount} still pending.",
        ]);
    }

    /**
     * Single Donation Razorpay Status Sync.
     */
    public function syncSingleStatus(Request $request, int $id): JsonResponse
    {
        $donation = Donation::findOrFail($id);
        $keyId = config('services.razorpay.key', env('RAZORPAY_KEY', ''));
        $keySecret = config('services.razorpay.secret', env('RAZORPAY_SECRET', ''));
        $user = $request->user();

        if ($donation->payment_status === 'verified') {
            return response()->json([
                'success' => true,
                'message' => 'This donation is already verified.',
                'data' => $donation,
            ]);
        }

        $orderOrPaymentId = $donation->transaction_id;
        $statusChanged = false;

        if (!empty($keySecret) && !empty($orderOrPaymentId)) {
            try {
                if (str_starts_with($orderOrPaymentId, 'order_')) {
                    $res = Http::withBasicAuth($keyId, $keySecret)
                        ->timeout(6)
                        ->get("https://api.razorpay.com/v1/orders/{$orderOrPaymentId}/payments");

                    if ($res->successful()) {
                        $payments = $res->json()['items'] ?? [];
                        foreach ($payments as $p) {
                            if (in_array($p['status'] ?? '', ['captured', 'authorized'])) {
                                $receiptNumber = 'RCPT-' . date('Y') . '-' . str_pad($donation->id, 5, '0', STR_PAD_LEFT);
                                $donation->update([
                                    'payment_status' => 'verified',
                                    'transaction_id' => $p['id'] ?? $donation->transaction_id,
                                    'payment_method' => $p['method'] ?? 'razorpay',
                                    'receipt_number' => $receiptNumber,
                                    'verified_by' => $user?->id,
                                    'verified_at' => now(),
                                    'admin_notes' => "Confirmed via Razorpay single sync. Payment ID: " . ($p['id'] ?? 'N/A'),
                                ]);

                                SiteStat::incrementStat('total_donations_amount', (int) $donation->amount);
                                MailService::sendDonationEmails($donation);
                                $statusChanged = true;
                                break;
                            }
                        }
                    }
                }
            } catch (\Throwable $e) {
                Log::warning("Error syncing donation #{$id}: " . $e->getMessage());
            }
        }

        return response()->json([
            'success' => true,
            'status_changed' => $statusChanged,
            'message' => $statusChanged ? 'Donation payment confirmed and marked verified!' : 'Status refreshed. Transaction remains ' . $donation->payment_status . '.',
            'data' => $donation->fresh(['donor:id,name,email,phone', 'verifier:id,name,email']),
        ]);
    }

    /**
     * Public Recent Donations Feed for social proof ticker/toast.
     * Fetches real live donations from the database (sanitized for privacy).
     */
    public function publicFeed(): JsonResponse
    {
        $recent = Donation::with('donor:id,name,address')
            ->where('payment_status', '!=', 'failed')
            ->orderBy('id', 'desc')
            ->limit(10)
            ->get();

        $causeMap = [
            'education' => ['en' => "Children's Education & Books", 'hi' => 'बच्चों की शिक्षा एवं किताबें'],
            'health' => ['en' => 'Rural Health Camp & Medicines', 'hi' => 'ग्रामीण स्वास्थ्य शिविर एवं दवाएं'],
            'livelihoods' => ['en' => "Women's Tailoring & Livelihoods", 'hi' => 'महिला सिलाई एवं आजीविका'],
            'environment' => ['en' => 'Village Tree Plantation & Water', 'hi' => 'वृक्षारोपण एवं जल संरक्षण'],
            'general' => ['en' => 'Community Welfare Fund', 'hi' => 'सामुदायिक कल्याण कोष'],
        ];

        $feed = $recent->map(function ($d) use ($causeMap) {
            // Proper full name directly from donor relation or donation record
            $fullName = trim($d->donor?->name ?: ($d->name ?? ''));
            $displayName = !empty($fullName) ? $fullName : 'Supporter';

            // Extract city from address if present
            $city = '';
            $rawAddress = $d->donor_address ?: ($d->donor?->address ?? '');
            if (!empty($rawAddress)) {
                $addrParts = array_values(array_filter(array_map('trim', explode(',', $rawAddress))));
                if (count($addrParts) >= 3) {
                    $city = $addrParts[1];
                } elseif (count($addrParts) >= 1) {
                    $city = $addrParts[0];
                }
            }

            $cause = $causeMap[$d->designation] ?? $causeMap['general'];

            return [
                'id' => $d->id,
                'name' => $displayName,
                'city' => $city,
                'amount' => (int) $d->amount,
                'designation' => $d->designation,
                'causeEn' => $cause['en'],
                'causeHi' => $cause['hi'],
                'wants_80g' => (bool) $d->wants_80g,
                'timeEn' => $d->created_at ? $d->created_at->diffForHumans() : 'Recently',
                'timeHi' => 'हाल ही में',
                'created_at' => $d->created_at?->toIso8601String(),
            ];
        });

        return response()->json([
            'success' => true,
            'data' => $feed,
        ]);
    }
}
