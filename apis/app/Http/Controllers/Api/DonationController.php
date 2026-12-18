<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Donation;
use App\Models\Donor;
use App\Models\Program;
use App\Models\SiteStat;
use App\Services\MailService;
use App\Support\PersonRules;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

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

        PersonRules::normalise($request);

        $validator = Validator::make(
            $request->all(),
            $this->donationRules(),
            PersonRules::MESSAGES + [
                'pan.regex' => 'Enter a valid 10-character PAN, e.g. ABCDE1234F.',
            ]
        );

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        $validated = $validator->validated();
        $reference = $validated['reference'] ?? $this->generateUniqueReference();

        if (!empty($validated['reference']) && Donation::where('reference', $reference)->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'This donation reference already exists. Please start a fresh donation.',
            ], 409);
        }

        $rawPan = !empty($validated['pan']) ? strtoupper(trim($validated['pan'])) : null;
        $panMasked = $rawPan ? ('••••••' . substr($rawPan, -4)) : null;
        $address = isset($validated['address']) ? strip_tags(trim($validated['address'])) : null;

        $donor = $this->upsertDonorFromPayload($validated, $rawPan, $panMasked, $address);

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
        $perPage = min(max((int) $request->query('per_page', 15), 1), 50);

        $query = Donation::with([
                'donor:id,name,email,phone,pan_masked,address',
                'verifier:id,name,email'
            ])
            ->paymentStatus($status)
            ->designation($designation)
            ->search($search)
            ->orderBy('created_at', 'desc')
            ->orderBy('id', 'desc'); // same-second rows must not move between pages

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

        $user = $request->user();
        $cleanTx = isset($validated['transaction_id']) ? strip_tags(trim($validated['transaction_id'])) : null;
        $cleanNotes = isset($validated['admin_notes']) ? strip_tags(trim($validated['admin_notes'])) : null;

        $result = DB::transaction(function () use ($id, $user, $cleanTx, $cleanNotes) {
            $locked = Donation::whereKey($id)->lockForUpdate()->firstOrFail();

            if ($locked->payment_status === 'verified') {
                return ['already_verified' => true, 'donation' => $locked, 'receipt_number' => $locked->receipt_number];
            }

            $receiptNumber = $locked->receiptNumber();

            $locked->update([
                'payment_status' => 'verified',
                'transaction_id' => $cleanTx ?: $locked->transaction_id,
                'receipt_number' => $receiptNumber,
                'verified_by' => $user?->id,
                'verified_at' => now(),
                'admin_notes' => $cleanNotes ?: $locked->admin_notes,
            ]);

            SiteStat::incrementStat('total_donations_amount', (int) $locked->amount);

            return ['already_verified' => false, 'donation' => $locked, 'receipt_number' => $receiptNumber];
        });

        $donation = $result['donation'];
        $receiptNumber = $result['receipt_number'];

        if (!$result['already_verified']) {
            // Send official confirmation emails to Donor and Admin outside DB lock
            MailService::sendDonationEmails($donation->fresh('donor'));

            AuditLog::record($user?->id, 'DONATION_VERIFIED_MANUAL', 'donations', $donation->id, [
                'amount' => $donation->amount,
                'receipt_number' => $receiptNumber,
            ]);
        }

        return response()->json([
            'success' => true,
            'message' => $result['already_verified']
                ? 'Donation is already verified.'
                : 'Donation marked as verified. Official receipt generated.',
            'data' => $donation->fresh(['donor:id,name,email,phone', 'verifier:id,name,email']),
        ]);
    }

    private function donationRules(): array
    {
        $coreSlugs = ['general', 'education', 'health', 'livelihoods', 'environment'];
        try {
            $dbSlugs = Program::active()->pluck('slug')->filter()->all();
        } catch (\Throwable) {
            $dbSlugs = [];
        }
        $allowedDesignations = array_values(array_unique(array_merge($coreSlugs, $dbSlugs)));

        return [
            'reference' => 'nullable|string|regex:/^DN-\d{8}-[A-Z0-9]{6}$/',
            'amount' => $this->amountRule(),
            'designation' => ['required', 'string', 'max:100', Rule::in($allowedDesignations)],
            'name' => PersonRules::name(),
            'email' => PersonRules::email(),
            'phone' => PersonRules::phone(),
            'wants80G' => 'nullable|boolean',
            'pan' => 'nullable|string|required_if:wants80G,true|regex:/^[A-Z]{5}[0-9]{4}[A-Z]$/i',
            'address' => 'nullable|string|required_if:wants80G,true|max:500',
            'isIndianCitizen' => 'required|accepted',
            'consentUpdates' => 'nullable|boolean',
        ];
    }

    private function generateUniqueReference(): string
    {
        do {
            $ref = 'DN-' . date('Ymd') . '-' . strtoupper(Str::random(6));
        } while (Donation::where('reference', $ref)->exists());

        return $ref;
    }

    private function upsertDonorFromPayload(array $validated, ?string $rawPan, ?string $panMasked, ?string $address): Donor
    {
        $email = strtolower(trim($validated['email']));
        $name = strip_tags(trim($validated['name']));
        $phone = strip_tags(trim($validated['phone']));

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

        if ((empty($donor->name) || in_array($donor->name, ['Supporter', 'Valued Supporter'], true)) && !empty($name)) {
            $donor->name = $name;
        }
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

        return $donor;
    }

    private function amountRule(): string
    {
        return 'required|numeric|min:' . config('ngo.donation.min') . '|max:' . config('ngo.donation.max');
    }

    private function cashfreeBaseUrl(): string
    {
        $env = strtolower((string) config('services.cashfree.env', 'sandbox'));
        return $env === 'production'
            ? 'https://api.cashfree.com/pg'
            : 'https://sandbox.cashfree.com/pg';
    }

    private function cashfreeHeaders(): array
    {
        return [
            'x-client-id' => (string) config('services.cashfree.app_id', ''),
            'x-client-secret' => (string) config('services.cashfree.secret_key', ''),
            'x-api-version' => (string) config('services.cashfree.api_version', '2023-08-01'),
            'Content-Type' => 'application/json',
            'Accept' => 'application/json',
        ];
    }

    private function normalizeIndianPhone(string $phone): string
    {
        $digits = preg_replace('/\D+/', '', $phone) ?? '';
        if (strlen($digits) === 12 && str_starts_with($digits, '91')) {
            $digits = substr($digits, 2);
        } elseif (strlen($digits) > 10) {
            $digits = substr($digits, -10);
        }
        return strlen($digits) === 10 ? $digits : '9999999999';
    }

    private function markDonationVerified(
        Donation $donation,
        string $transactionId,
        string $paymentMethod,
        ?int $verifiedById,
        string $adminNotes
    ): array {
        $result = DB::transaction(function () use ($donation, $transactionId, $paymentMethod, $verifiedById, $adminNotes) {
            $locked = Donation::whereKey($donation->id)->lockForUpdate()->firstOrFail();

            if ($locked->payment_status === 'verified') {
                return [
                    'already_verified' => true,
                    'receipt_number' => $locked->receipt_number ?: $locked->receiptNumber(),
                    'donation' => $locked,
                ];
            }

            $receiptNumber = $locked->receiptNumber();

            $locked->update([
                'payment_status' => 'verified',
                'payment_method' => $paymentMethod,
                'transaction_id' => $transactionId,
                'receipt_number' => $receiptNumber,
                'verified_by' => $verifiedById ?? $locked->verified_by,
                'verified_at' => $locked->verified_at ?? now(),
                'admin_notes' => $adminNotes,
            ]);

            SiteStat::incrementStat('total_donations_amount', (int) $locked->amount);

            return [
                'already_verified' => false,
                'receipt_number' => $receiptNumber,
                'donation' => $locked,
            ];
        });

        if (!$result['already_verified']) {
            MailService::sendDonationEmails($result['donation']->fresh('donor'));
        }

        return $result;
    }

    /**
     * Evaluate a Cashfree order and its payments, returning ['state' => 'verified'|'failed'|'pending', ...].
     */
    private function checkCashfreeOrderStatus(string $orderId): array
    {
        $appId = (string) config('services.cashfree.app_id', '');
        $secretKey = (string) config('services.cashfree.secret_key', '');

        if (empty($appId) || empty($secretKey) || empty($orderId)) {
            return ['state' => 'pending', 'reason' => 'Missing Cashfree credentials or order ID.'];
        }

        $headers = $this->cashfreeHeaders();
        $baseUrl = $this->cashfreeBaseUrl();

        $orderRes = Http::withHeaders($headers)->timeout(8)->get("{$baseUrl}/orders/{$orderId}");
        $paymentsRes = Http::withHeaders($headers)->timeout(8)->get("{$baseUrl}/orders/{$orderId}/payments");

        $orderData = $orderRes->successful() ? ($orderRes->json() ?? []) : [];
        $payments = $paymentsRes->successful() && is_array($paymentsRes->json()) ? $paymentsRes->json() : [];

        $orderStatus = strtoupper((string) ($orderData['order_status'] ?? ''));

        // Prefer an explicit SUCCESS payment record for exact cf_payment_id & method details
        $successPayment = null;
        $failedPayment = null;
        $hasPendingAttempt = false;

        foreach ($payments as $payment) {
            $pStatus = strtoupper((string) ($payment['payment_status'] ?? ''));
            if ($pStatus === 'SUCCESS') {
                $successPayment = $payment;
                break;
            }
            if ($pStatus === 'PENDING' || $pStatus === 'NOT_ATTEMPTED') {
                $hasPendingAttempt = true;
            } elseif (in_array($pStatus, ['FAILED', 'USER_DROPPED', 'CANCELLED', 'VOID'], true)) {
                // Keep the latest failed attempt, so the donor sees why the most recent one failed
                if (!$failedPayment || strcmp((string) ($payment['payment_time'] ?? ''), (string) ($failedPayment['payment_time'] ?? '')) > 0) {
                    $failedPayment = $payment;
                }
            }
        }

        if ($successPayment || $orderStatus === 'PAID') {
            $cfPaymentId = (string) ($successPayment['cf_payment_id'] ?? $orderData['cf_order_id'] ?? $orderId);
            $paymentGroup = $successPayment['payment_group'] ?? null;
            $bankRef = $successPayment['bank_reference'] ?? null;
            $orderAmount = isset($orderData['order_amount']) ? (float) $orderData['order_amount'] : (isset($successPayment['order_amount']) ? (float) $successPayment['order_amount'] : null);
            $orderCurrency = $orderData['order_currency'] ?? ($successPayment['payment_currency'] ?? 'INR');
            return [
                'state' => 'verified',
                'payment_id' => $cfPaymentId,
                'payment_group' => $paymentGroup,
                'bank_reference' => $bankRef,
                'order_amount' => $orderAmount,
                'order_currency' => $orderCurrency,
            ];
        }

        if (!$hasPendingAttempt && ($failedPayment || in_array($orderStatus, ['EXPIRED', 'TERMINATED'], true))) {
            $wasDropped = in_array(strtoupper((string) ($failedPayment['payment_status'] ?? '')), ['USER_DROPPED', 'CANCELLED'], true);
            $errMsg = $failedPayment['error_details']['error_description']
                ?? ($wasDropped ? 'Payment was cancelled before it was completed' : null)
                ?? $failedPayment['payment_message']
                ?? ($orderStatus ? "Order {$orderStatus}" : 'Payment declined or cancelled.');
            // Cashfree's default text says nothing useful, so add the bank's: "Payment has been declined (Invalid transaction)"
            $bankMsg = trim((string) ($failedPayment['error_details']['error_description_raw'] ?? ''));
            $errMsg = ucfirst(rtrim(trim((string) $errMsg), '.'));
            if ($bankMsg !== '' && strcasecmp($errMsg, 'Payment has been declined') === 0) {
                $errMsg .= " ({$bankMsg})";
            }
            $errCode = $failedPayment['error_details']['error_code']
                ?? ($failedPayment['payment_status'] ?? $orderStatus ?: 'PAYMENT_FAILED');
            return [
                'state' => 'failed',
                'error_code' => $errCode,
                'reason' => $errMsg,
            ];
        }

        return ['state' => 'pending', 'reason' => 'Awaiting payment completion in Cashfree.'];
    }

    /**
     * Create Cashfree Order Endpoint.
     * Immediately creates or updates a donation record in 'pending' status
     * so that the Admin Panel displays the attempt in real-time.
     */
    public function createCashfreeOrder(Request $request): JsonResponse
    {
        PersonRules::normalise($request);

        $validated = $request->validate(
            $this->donationRules(),
            PersonRules::MESSAGES + [
                'pan.regex' => 'Enter a valid 10-character PAN, e.g. ABCDE1234F.',
            ]
        );

        $appId = (string) config('services.cashfree.app_id', '');
        $secretKey = (string) config('services.cashfree.secret_key', '');
        $cashfreeEnv = strtolower((string) config('services.cashfree.env', 'sandbox')) === 'production'
            ? 'production'
            : 'sandbox';

        if (empty($appId) || empty($secretKey)) {
            return response()->json([
                'success' => false,
                'message' => 'Cashfree payment gateway credentials are not configured on the server.',
            ], 500);
        }

        $reference = $validated['reference'] ?? $this->generateUniqueReference();

        if (!empty($validated['reference']) && Donation::where('reference', $reference)->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'This donation reference already exists. Please start a fresh donation.',
            ], 409);
        }

        $rawPan = !empty($validated['pan']) ? strtoupper(trim($validated['pan'])) : null;
        $panMasked = $rawPan ? ('••••••' . substr($rawPan, -4)) : null;

        $email = strtolower(trim($validated['email']));
        $name = strip_tags(trim($validated['name']));
        $phone = strip_tags(trim($validated['phone']));
        $address = isset($validated['address']) ? strip_tags(trim($validated['address'])) : null;

        $donor = $this->upsertDonorFromPayload($validated, $rawPan, $panMasked, $address);

        // Cashfree order_id allows alphanumeric, '_' and '-' (<= 50 chars)
        $orderId = 'cf_' . $reference . '_' . Str::lower(Str::random(4));
        // Cashfree fills in {order_id} itself (never expose amount in URL)
        $returnUrl = config('services.cashfree.return_url')
            . '?ref=' . urlencode($reference)
            . '&order_id={order_id}';

        $paymentSessionId = null;
        $cfOrderId = null;

        try {
            $response = Http::withHeaders($this->cashfreeHeaders())
                ->timeout(10)
                ->post($this->cashfreeBaseUrl() . '/orders', [
                    'order_id' => $orderId,
                    'order_amount' => round((float) $validated['amount'], 2),
                    'order_currency' => 'INR',
                    'customer_details' => [
                        'customer_id' => 'donor_' . $donor->id,
                        'customer_name' => $name,
                        'customer_email' => $email,
                        'customer_phone' => $this->normalizeIndianPhone($phone),
                    ],
                    'order_meta' => [
                        'return_url' => $returnUrl,
                    ],
                    'order_note' => 'Donation towards ' . strtoupper($validated['designation']) . ' Programme (' . $reference . ')',
                    'order_tags' => [
                        'reference' => $reference,
                        'programme' => $validated['designation'],
                    ],
                ]);

            if (!$response->successful()) {
                Log::warning('Cashfree order API returned status ' . $response->status() . ': ' . $response->body());
                return response()->json([
                    'success' => false,
                    'message' => $response->json('message') ?? 'Unable to create Cashfree payment order.',
                ], 502);
            }

            $orderData = $response->json() ?? [];
            $orderId = $orderData['order_id'] ?? $orderId;
            $cfOrderId = $orderData['cf_order_id'] ?? null;
            $paymentSessionId = $orderData['payment_session_id'] ?? null;

            if (empty($paymentSessionId)) {
                Log::warning('Cashfree order response missing payment_session_id: ' . $response->body());
                return response()->json([
                    'success' => false,
                    'message' => 'Cashfree did not return a payment session ID.',
                ], 502);
            }
        } catch (\Throwable $e) {
            Log::warning('Cashfree order API connection exception: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Failed to connect to Cashfree payment gateway.',
            ], 502);
        }

        // Core Requirement: Record immediately as 'pending' linked to donor_id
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
            'payment_status' => 'pending',
            'payment_method' => 'cashfree',
            'transaction_id' => $orderId,
            'admin_notes' => "Payment initiated by donor via Cashfree Checkout ({$cashfreeEnv}). Order: {$orderId}",
            'ip_address' => $request->ip(),
            'user_agent' => substr($request->userAgent() ?? '', 0, 250),
        ]);

        AuditLog::record(null, 'PAYMENT_INITIATED_PENDING', 'donations', $donation->id, [
            'gateway' => 'cashfree',
            'env' => $cashfreeEnv,
            'reference' => $reference,
            'donor_id' => $donor->id,
            'order_id' => $orderId,
            'cf_order_id' => $cfOrderId,
            'amount' => $validated['amount'],
        ]);

        return response()->json([
            'success' => true,
            'gateway' => 'cashfree',
            'env' => $cashfreeEnv,
            'order_id' => $orderId,
            'cf_order_id' => $cfOrderId,
            'payment_session_id' => $paymentSessionId,
            'return_url' => str_replace('{order_id}', urlencode($orderId), $returnUrl),
            'amount' => round((float) $validated['amount'], 2),
            'currency' => 'INR',
            'reference' => $reference,
            'donation_id' => $donation->id,
            'donor_id' => $donor->id,
            'status' => 'pending',
        ]);
    }

    /**
     * Verify Cashfree Payment via Cashfree Orders/Payments API and Mark Verified.
     */
    public function verifyCashfreePayment(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'reference' => 'nullable|string|required_without:order_id',
            'order_id' => 'nullable|string|required_without:reference',
        ]);

        $donation = null;
        if (!empty($validated['reference'])) {
            $donation = Donation::where('reference', $validated['reference'])->first();
        }
        if (!$donation && !empty($validated['order_id'])) {
            $donation = Donation::where('transaction_id', $validated['order_id'])->first();
        }

        if (!$donation) {
            return response()->json([
                'success' => false,
                'message' => 'Donation record not found.',
            ], 404);
        }

        // Idempotent response if already verified
        if ($donation->payment_status === 'verified') {
            return response()->json([
                'success' => true,
                'message' => 'Payment already verified.',
                'reference' => $donation->reference,
                'receipt_number' => $donation->receipt_number,
                'payment_id' => $donation->transaction_id,
                'amount' => $donation->amount,
                'donor_id' => $donation->donor_id,
                'donor_name' => $donation->donor_name,
                'status' => 'verified',
            ]);
        }

        // If both reference and order_id are supplied, verify order_id belongs to this donation
        if (
            !empty($validated['reference']) &&
            !empty($validated['order_id']) &&
            !empty($donation->transaction_id) &&
            $donation->transaction_id !== $validated['order_id']
        ) {
            AuditLog::record(null, 'CASHFREE_ORDER_MISMATCH', 'donations', $donation->id, [
                'expected_order_id' => $donation->transaction_id,
                'provided_order_id' => $validated['order_id'],
            ]);
            return response()->json([
                'success' => false,
                'message' => 'Order ID does not match this donation reference.',
            ], 400);
        }

        $orderId = (string) ($donation->transaction_id ?: ($validated['order_id'] ?? ''));

        try {
            $check = $this->checkCashfreeOrderStatus($orderId);
        } catch (\Throwable $e) {
            Log::warning("Cashfree verification error for order {$orderId}: " . $e->getMessage());
            return response()->json([
                'success' => false,
                'status' => 'pending',
                'message' => 'Could not reach Cashfree to verify payment status.',
            ], 502);
        }

        if ($check['state'] === 'verified') {
            $orderAmount = $check['order_amount'] ?? null;
            $orderCurrency = strtoupper((string) ($check['order_currency'] ?? 'INR'));
            if ($orderAmount !== null && (abs($orderAmount - (float) $donation->amount) >= 0.01 || $orderCurrency !== 'INR')) {
                AuditLog::record(null, 'CASHFREE_AMOUNT_MISMATCH', 'donations', $donation->id, [
                    'expected_amount' => (float) $donation->amount,
                    'gateway_amount' => $orderAmount,
                    'gateway_currency' => $orderCurrency,
                    'order_id' => $orderId,
                ]);
                return response()->json([
                    'success' => false,
                    'message' => 'Payment amount mismatch detected. Verification rejected.',
                ], 400);
            }

            $cfPaymentId = $check['payment_id'];
            $groupNote = !empty($check['payment_group']) ? " via {$check['payment_group']}" : '';
            $verification = $this->markDonationVerified(
                $donation,
                $cfPaymentId,
                'cashfree',
                null,
                "Payment verified via Cashfree Checkout{$groupNote}. Order: {$orderId}, Payment ID: {$cfPaymentId}"
            );
            $receiptNumber = $verification['receipt_number'];

            if (!$verification['already_verified']) {
                AuditLog::record(null, 'CASHFREE_PAYMENT_VERIFIED', 'donations', $donation->id, [
                    'order_id' => $orderId,
                    'payment_id' => $cfPaymentId,
                    'payment_group' => $check['payment_group'] ?? null,
                    'amount' => $donation->amount,
                    'reference' => $donation->reference,
                ]);
            }

            return response()->json([
                'success' => true,
                'message' => 'Payment received and verified successfully!',
                'reference' => $donation->reference,
                'receipt_number' => $receiptNumber,
                'payment_id' => $cfPaymentId,
                'amount' => $donation->amount,
                'donor_id' => $donation->donor_id,
                'donor_name' => $donation->donor_name,
                'status' => 'verified',
            ]);
        }

        if ($check['state'] === 'failed') {
            $donation->update([
                'payment_status' => 'failed',
                'admin_notes' => 'Cashfree payment declined/cancelled. Code: ' . ($check['error_code'] ?? 'FAILED') . '. Reason: ' . ($check['reason'] ?? 'Transaction failed'),
            ]);

            AuditLog::record(null, 'CASHFREE_PAYMENT_FAILED', 'donations', $donation->id, [
                'order_id' => $orderId,
                'reason' => $check['reason'] ?? 'failed',
            ]);

            return response()->json([
                'success' => false,
                'status' => 'failed',
                'reference' => $donation->reference,
                'amount' => $donation->amount,
                'message' => $check['reason'] ?? 'Payment failed or was cancelled.',
            ], 400);
        }

        return response()->json([
            'success' => false,
            'status' => 'pending',
            'reference' => $donation->reference,
            'amount' => $donation->amount,
            'message' => $check['reason'] ?? 'Payment is still pending confirmation.',
        ], 202);
    }

    /**
     * Create Razorpay Order Endpoint (legacy compatibility).
     * Core Requirement: Immediately creates or updates a donation record in 'pending' status
     * so that the Admin Panel displays the attempt in real-time.
     */
    public function createRazorpayOrder(Request $request): JsonResponse
    {
        PersonRules::normalise($request);

        $validated = $request->validate(
            $this->donationRules(),
            PersonRules::MESSAGES + [
                'pan.regex' => 'Enter a valid 10-character PAN, e.g. ABCDE1234F.',
            ]
        );

        $keyId = (string) config('services.razorpay.key', '');
        $keySecret = (string) config('services.razorpay.secret', '');
        if (empty($keyId) || empty($keySecret)) {
            return response()->json([
                'success' => false,
                'message' => 'Razorpay payment gateway is not configured on the server.',
            ], 410);
        }

        $reference = $validated['reference'] ?? $this->generateUniqueReference();

        if (!empty($validated['reference']) && Donation::where('reference', $reference)->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'This donation reference already exists. Please start a fresh donation.',
            ], 409);
        }

        $amountInPaise = (int) round($validated['amount'] * 100);
        $orderId = null;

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

            if (!$response->successful()) {
                Log::warning("Razorpay order API returned status " . $response->status() . ": " . $response->body());
                return response()->json([
                    'success' => false,
                    'message' => 'Unable to create Razorpay payment order.',
                ], 502);
            }

            $orderData = $response->json() ?? [];
            $orderId = $orderData['id'] ?? null;
            if (empty($orderId)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Razorpay did not return an order ID.',
                ], 502);
            }
        } catch (\Throwable $e) {
            Log::warning("Razorpay order API connection exception: " . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Failed to connect to Razorpay payment gateway.',
            ], 502);
        }

        $rawPan = !empty($validated['pan']) ? strtoupper(trim($validated['pan'])) : null;
        $panMasked = $rawPan ? ('••••••' . substr($rawPan, -4)) : null;
        $address = isset($validated['address']) ? strip_tags(trim($validated['address'])) : null;

        $donor = $this->upsertDonorFromPayload($validated, $rawPan, $panMasked, $address);

        // Core Requirement: Record immediately as 'pending' linked to donor_id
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
            'payment_status' => 'pending',
            'payment_method' => 'razorpay',
            'transaction_id' => $orderId,
            'admin_notes' => "Payment initiated by donor via Razorpay Checkout. Order: {$orderId}",
            'ip_address' => $request->ip(),
            'user_agent' => substr($request->userAgent() ?? '', 0, 250),
        ]);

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
            'razorpay_order_id' => 'required|string',
            'razorpay_signature' => 'required|string',
        ]);

        $donation = Donation::where('reference', $validated['reference'])->first();

        if (!$donation) {
            return response()->json([
                'success' => false,
                'message' => 'Donation record not found.',
            ], 404);
        }

        if ($donation->payment_status === 'verified') {
            return response()->json([
                'success' => true,
                'message' => 'Payment already verified.',
                'reference' => $donation->reference,
                'receipt_number' => $donation->receipt_number,
                'amount' => $donation->amount,
                'donor_id' => $donation->donor_id,
                'donor_name' => $donation->donor_name,
                'status' => 'verified',
            ]);
        }

        $keySecret = config('services.razorpay.secret', '');
        if (empty($keySecret)) {
            return response()->json([
                'success' => false,
                'message' => 'Razorpay gateway is not active.',
            ], 410);
        }

        // Verify that the Razorpay order ID matches the order created for this donation
        if (
            !empty($donation->transaction_id) &&
            str_starts_with($donation->transaction_id, 'order_') &&
            $donation->transaction_id !== $validated['razorpay_order_id']
        ) {
            AuditLog::record(null, 'RAZORPAY_ORDER_MISMATCH', 'donations', $donation->id, [
                'expected_order_id' => $donation->transaction_id,
                'provided_order_id' => $validated['razorpay_order_id'],
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Order ID does not match this donation reference.',
            ], 400);
        }

        // Cryptographic HMAC SHA256 Signature Verification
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

        $verification = $this->markDonationVerified(
            $donation,
            $validated['razorpay_payment_id'],
            'razorpay',
            null,
            "Payment verified via Razorpay Checkout. Payment ID: {$validated['razorpay_payment_id']}"
        );
        $receiptNumber = $verification['receipt_number'];

        if (!$verification['already_verified']) {
            AuditLog::record(null, 'RAZORPAY_PAYMENT_VERIFIED', 'donations', $donation->id, [
                'payment_id' => $validated['razorpay_payment_id'],
                'amount' => $donation->amount,
                'reference' => $donation->reference,
            ]);
        }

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
            'reference' => 'required|string|regex:/^DN-\d{8}-[A-Z0-9]{6}$/',
            'order_id' => 'nullable|string|max:100',
            'error_code' => 'nullable|string|max:100',
            'error_description' => 'nullable|string|max:500',
            'error_source' => 'nullable|string|max:100',
            'error_step' => 'nullable|string|max:100',
            'error_reason' => 'nullable|string|max:250',
        ]);

        $donation = Donation::where('reference', $validated['reference'])->first();

        if (!$donation) {
            return response()->json([
                'success' => false,
                'message' => 'Donation record not found.',
            ], 404);
        }

        if ($donation->payment_status === 'verified') {
            return response()->json([
                'success' => true,
                'message' => 'Payment is already verified.',
                'reference' => $donation->reference,
                'status' => 'verified',
            ]);
        }

        // Prevent unauthenticated status tampering on donations without matching gateway order_id
        if (empty($donation->transaction_id) || empty($validated['order_id']) || $donation->transaction_id !== $validated['order_id']) {
            return response()->json([
                'success' => false,
                'message' => 'Valid matching order ID is required to report payment failure.',
            ], 403);
        }

        if ($donation->payment_method === 'cashfree' || str_starts_with($donation->transaction_id, 'cf_')) {
            try {
                $check = $this->checkCashfreeOrderStatus($donation->transaction_id);
                if ($check['state'] === 'verified') {
                    return response()->json([
                        'success' => false,
                        'message' => 'Payment is verified at gateway; cannot mark as failed.',
                    ], 409);
                }
            } catch (\Throwable) {
                // Fall through if gateway check unavailable
            }
        }

        $errCode = strip_tags(trim((string) ($validated['error_code'] ?? 'N/A')));
        $errDesc = strip_tags(trim((string) ($validated['error_description'] ?? 'Payment cancelled by user.')));

        $donation->update([
            'payment_status' => 'failed',
            'admin_notes' => "Payment declined/failed. Code: {$errCode}. Reason: {$errDesc}",
        ]);

        AuditLog::record(null, 'PAYMENT_FAILED_REPORTED', 'donations', $donation->id, [
            'reference' => $donation->reference,
            'error' => $errDesc,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Payment failure logged. Donation status marked as failed.',
            'reference' => $donation->reference,
            'status' => 'failed',
        ]);
    }

    /**
     * Bulk Sync with Cashfree (and legacy Razorpay) API (Admin Panel Button).
     */
    public function syncCashfreePayments(Request $request): JsonResponse
    {
        $keyId = config('services.razorpay.key', '');
        $keySecret = config('services.razorpay.secret', '');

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
            $orderOrPaymentId = (string) ($donation->transaction_id ?? '');

            if (!empty($orderOrPaymentId) && ($donation->payment_method === 'cashfree' || str_starts_with($orderOrPaymentId, 'cf_'))) {
                try {
                    $check = $this->checkCashfreeOrderStatus($orderOrPaymentId);
                    if ($check['state'] === 'verified') {
                        $orderAmount = $check['order_amount'] ?? null;
                        $orderCurrency = strtoupper((string) ($check['order_currency'] ?? 'INR'));
                        if ($orderAmount !== null && (abs($orderAmount - (float) $donation->amount) >= 0.01 || $orderCurrency !== 'INR')) {
                            AuditLog::record($user?->id, 'CASHFREE_AMOUNT_MISMATCH', 'donations', $donation->id, [
                                'expected_amount' => (float) $donation->amount,
                                'gateway_amount' => $orderAmount,
                                'order_id' => $orderOrPaymentId,
                            ]);
                            $stillPendingCount++;
                            continue;
                        }
                        $cfPaymentId = $check['payment_id'];
                        $groupNote = !empty($check['payment_group']) ? " via {$check['payment_group']}" : '';
                        $verification = $this->markDonationVerified(
                            $donation,
                            $cfPaymentId,
                            'cashfree',
                            $user?->id,
                            "Confirmed via Cashfree API sync{$groupNote}. Order: {$orderOrPaymentId}, Payment ID: {$cfPaymentId}"
                        );

                        if (!$verification['already_verified']) {
                            AuditLog::record($user?->id, 'CASHFREE_SYNC_CONFIRMED', 'donations', $donation->id, [
                                'amount' => $donation->amount,
                                'order_id' => $orderOrPaymentId,
                                'payment_id' => $cfPaymentId,
                            ]);

                            $confirmedCount++;
                            $totalConfirmedAmount += (float) $donation->amount;
                        }
                        continue;
                    } elseif ($check['state'] === 'failed') {
                        $donation->update([
                            'payment_status' => 'failed',
                            'admin_notes' => 'Marked failed via Cashfree API sync (' . ($check['reason'] ?? 'declined') . ').',
                        ]);

                        AuditLog::record($user?->id, 'CASHFREE_SYNC_MARKED_FAILED', 'donations', $donation->id, []);
                        $failedCount++;
                        continue;
                    }
                } catch (\Throwable $e) {
                    Log::warning("Error verifying Cashfree donation {$donation->id} during sync: " . $e->getMessage());
                }
            } elseif (!empty($keySecret) && !empty($orderOrPaymentId)) {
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
                                $this->markDonationVerified(
                                    $donation,
                                    $capturedPayment['id'] ?? $donation->transaction_id,
                                    $capturedPayment['method'] ?? 'razorpay',
                                    $user?->id,
                                    'Confirmed via Razorpay API sync. Payment ID: ' . ($capturedPayment['id'] ?? 'N/A')
                                );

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
                                $this->markDonationVerified(
                                    $donation,
                                    $orderOrPaymentId,
                                    $donation->payment_method ?: 'razorpay',
                                    $user?->id,
                                    'Payment confirmed via Razorpay API direct payment check.'
                                );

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

        AuditLog::record($user?->id, 'CASHFREE_SYNC_EXECUTED', 'donations', null, [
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
            'message' => "Cashfree Sync Complete: {$checkedCount} pending checked. {$confirmedCount} confirmed (₹" . number_format($totalConfirmedAmount) . "), {$failedCount} failed, {$stillPendingCount} still pending.",
        ]);
    }

    /**
     * Legacy alias for sync-razorpay route compatibility.
     */
    public function syncRazorpayStatus(Request $request): JsonResponse
    {
        return $this->syncCashfreePayments($request);
    }

    /**
     * Single Donation Gateway Status Sync (Cashfree & legacy Razorpay).
     */
    public function syncSingleStatus(Request $request, int $id): JsonResponse
    {
        $donation = Donation::findOrFail($id);
        $keyId = config('services.razorpay.key', '');
        $keySecret = config('services.razorpay.secret', '');
        $user = $request->user();

        if ($donation->payment_status === 'verified') {
            return response()->json([
                'success' => true,
                'message' => 'This donation is already verified.',
                'data' => $donation,
            ]);
        }

        $orderOrPaymentId = (string) ($donation->transaction_id ?? '');
        $statusChanged = false;

        if (!empty($orderOrPaymentId) && ($donation->payment_method === 'cashfree' || str_starts_with($orderOrPaymentId, 'cf_'))) {
            try {
                $check = $this->checkCashfreeOrderStatus($orderOrPaymentId);
                if ($check['state'] === 'verified') {
                    $orderAmount = $check['order_amount'] ?? null;
                    $orderCurrency = strtoupper((string) ($check['order_currency'] ?? 'INR'));
                    if ($orderAmount !== null && (abs($orderAmount - (float) $donation->amount) >= 0.01 || $orderCurrency !== 'INR')) {
                        AuditLog::record($user?->id, 'CASHFREE_AMOUNT_MISMATCH', 'donations', $donation->id, [
                            'expected_amount' => (float) $donation->amount,
                            'gateway_amount' => $orderAmount,
                            'order_id' => $orderOrPaymentId,
                        ]);
                    } else {
                        $cfPaymentId = $check['payment_id'];
                        $groupNote = !empty($check['payment_group']) ? " via {$check['payment_group']}" : '';
                        $verification = $this->markDonationVerified(
                            $donation,
                            $cfPaymentId,
                            'cashfree',
                            $user?->id,
                            "Confirmed via Cashfree single sync{$groupNote}. Order: {$orderOrPaymentId}, Payment ID: {$cfPaymentId}"
                        );
                        $statusChanged = !$verification['already_verified'];
                    }
                } elseif ($check['state'] === 'failed') {
                    $donation->update([
                        'payment_status' => 'failed',
                        'admin_notes' => 'Marked failed via Cashfree single sync (' . ($check['reason'] ?? 'declined') . ').',
                    ]);
                    $statusChanged = true;
                }
            } catch (\Throwable $e) {
                Log::warning("Error syncing Cashfree donation #{$id}: " . $e->getMessage());
            }
        } elseif (!empty($keySecret) && !empty($orderOrPaymentId)) {
            try {
                if (str_starts_with($orderOrPaymentId, 'order_')) {
                    $res = Http::withBasicAuth($keyId, $keySecret)
                        ->timeout(6)
                        ->get("https://api.razorpay.com/v1/orders/{$orderOrPaymentId}/payments");

                    if ($res->successful()) {
                        $payments = $res->json()['items'] ?? [];
                        foreach ($payments as $p) {
                            if (in_array($p['status'] ?? '', ['captured', 'authorized'])) {
                                $this->markDonationVerified(
                                    $donation,
                                    $p['id'] ?? $donation->transaction_id,
                                    $p['method'] ?? 'razorpay',
                                    $user?->id,
                                    'Confirmed via Razorpay single sync. Payment ID: ' . ($p['id'] ?? 'N/A')
                                );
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
            'message' => $statusChanged ? 'Donation status updated from payment gateway!' : 'Status refreshed. Transaction remains ' . $donation->payment_status . '.',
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
            ->where('payment_status', 'verified')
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

        $dynamicProgramTitles = [];
        try {
            $dynamicProgramTitles = Program::active()->pluck('title', 'slug')->all();
        } catch (\Throwable) {
            $dynamicProgramTitles = [];
        }

        $feed = $recent->map(function ($d) use ($causeMap, $dynamicProgramTitles) {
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

            $cause = $causeMap[$d->designation] ?? (
                isset($dynamicProgramTitles[$d->designation])
                    ? ['en' => $dynamicProgramTitles[$d->designation], 'hi' => $dynamicProgramTitles[$d->designation]]
                    : $causeMap['general']
            );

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
