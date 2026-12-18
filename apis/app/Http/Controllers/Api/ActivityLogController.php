<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Donor;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class ActivityLogController extends Controller
{
    /**
     * Record single or batch user activity events from frontend.
     */
    public function track(Request $request): JsonResponse
    {
        $payload = $request->all();
        if (empty($payload)) {
            $raw = $request->getContent();
            if ($raw) {
                $payload = json_decode($raw, true) ?: [];
            }
        }

        // Handle both single event and batch of events (capped to prevent abuse)
        $events = isset($payload['events']) && is_array($payload['events'])
            ? array_slice($payload['events'], 0, 25)
            : [$payload];

        $loggedCount = 0;
        $ip = $request->ip();
        $userAgent = substr((string) ($request->userAgent() ?? ''), 0, 500);
        $allowedStatuses = ['success', 'failed', 'dropped_off', 'warning', 'info'];

        foreach ($events as $event) {
            if (!is_array($event) || empty($event['event_action']) || empty($event['page_url']) || !is_string($event['event_action']) || !is_string($event['page_url'])) {
                continue;
            }

            $rawSession = is_string($event['session_id'] ?? null)
                ? $event['session_id']
                : ($request->header('X-Session-ID') ?? 'anon_' . bin2hex(random_bytes(8)));
            $sessionId = substr($rawSession, 0, 100);

            $rawEmail = is_string($event['email'] ?? null)
                ? $event['email']
                : (is_string($event['event_data']['email'] ?? null) ? $event['event_data']['email'] : null);
            $email = $rawEmail ? strtolower(trim($rawEmail)) : null;

            $rawName = is_string($event['name'] ?? null)
                ? $event['name']
                : (is_string($event['event_data']['name'] ?? null) ? $event['event_data']['name'] : null);
            $name = $rawName ? strip_tags(trim($rawName)) : null;

            $rawPhone = is_string($event['phone'] ?? null)
                ? $event['phone']
                : (is_string($event['event_data']['phone'] ?? null) ? $event['event_data']['phone'] : null);
            $phone = $rawPhone ? strip_tags(trim($rawPhone)) : null;

            // Validate donor_id against donors table so forged/stale IDs never trigger a FK violation
            $donorId = null;
            if (!empty($event['donor_id']) && is_numeric($event['donor_id'])) {
                $donorId = Donor::whereKey((int) $event['donor_id'])->value('id');
            }

            if (!$donorId && $email) {
                $donor = Donor::where('email', $email)->first();
                if ($donor) {
                    $donorId = $donor->id;
                    if (empty($name)) {
                        $name = $donor->name;
                    }
                    if (empty($phone)) {
                        $phone = $donor->phone;
                    }
                }
            }

            $rawStatus = is_string($event['status'] ?? null) ? $event['status'] : 'info';
            $status = in_array($rawStatus, $allowedStatuses, true) ? $rawStatus : 'info';
            $stepNumber = isset($event['step_number']) && is_numeric($event['step_number']) ? (int) $event['step_number'] : null;
            $eventData = isset($event['event_data']) && is_array($event['event_data']) ? $event['event_data'] : null;
            $rawUserType = is_string($event['user_type'] ?? null)
                ? $event['user_type']
                : ($donorId ? 'donor' : ($email ? 'identified_guest' : 'guest'));

            ActivityLog::create([
                'session_id' => $sessionId,
                'user_type' => substr($rawUserType, 0, 50),
                'donor_id' => $donorId,
                'email' => $email ? substr($email, 0, 150) : null,
                'name' => $name ? substr($name, 0, 150) : null,
                'phone' => $phone ? substr($phone, 0, 50) : null,
                'page_url' => substr($event['page_url'], 0, 500),
                'page_title' => !empty($event['page_title']) && is_string($event['page_title']) ? substr($event['page_title'], 0, 255) : null,
                'referrer' => !empty($event['referrer']) && is_string($event['referrer']) ? substr($event['referrer'], 0, 500) : null,
                'event_category' => substr(is_string($event['event_category'] ?? null) ? $event['event_category'] : 'interaction', 0, 100),
                'event_action' => substr($event['event_action'], 0, 100),
                'event_label' => !empty($event['event_label']) && is_string($event['event_label']) ? substr($event['event_label'], 0, 255) : null,
                'event_data' => $eventData,
                'step_number' => $stepNumber,
                'status' => $status,
                'error_message' => !empty($event['error_message']) && is_string($event['error_message']) ? substr($event['error_message'], 0, 2000) : null,
                'ip_address' => $ip,
                'user_agent' => $userAgent,
                'device_type' => substr(is_string($event['device_type'] ?? null) ? $event['device_type'] : $this->detectDevice($userAgent), 0, 50),
            ]);

            $loggedCount++;
        }

        return response()->json([
            'success' => true,
            'message' => 'Activity logged successfully.',
            'logged' => $loggedCount,
        ]);
    }

    /**
     * List activity logs with extensive filters for admin tracking.
     */
    public function index(Request $request): JsonResponse
    {
        $query = ActivityLog::with('donor:id,name,email,phone')->latest('id');

        if ($request->filled('session_id')) {
            $query->where('session_id', $request->input('session_id'));
        }

        if ($request->filled('email')) {
            $email = addcslashes(trim((string) $request->input('email')), '%_\\');
            $query->where(function ($q) use ($email) {
                $q->where('email', 'like', "%{$email}%")
                    ->orWhere('event_data->email', 'like', "%{$email}%")
                    ->orWhereHas('donor', function ($dq) use ($email) {
                        $dq->where('email', 'like', "%{$email}%");
                    });
            });
        }

        if ($request->filled('event_category')) {
            $query->where('event_category', $request->input('event_category'));
        }

        if ($request->filled('event_action')) {
            $query->where('event_action', $request->input('event_action'));
        }

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        if ($request->filled('search')) {
            $search = addcslashes(trim((string) $request->input('search')), '%_\\');
            $query->where(function ($q) use ($search) {
                $q->where('email', 'like', "%{$search}%")
                    ->orWhere('name', 'like', "%{$search}%")
                    ->orWhere('session_id', 'like', "%{$search}%")
                    ->orWhere('page_url', 'like', "%{$search}%")
                    ->orWhere('event_label', 'like', "%{$search}%")
                    ->orWhere('error_message', 'like', "%{$search}%")
                    ->orWhere('event_data->email', 'like', "%{$search}%")
                    ->orWhereHas('donor', function ($dq) use ($search) {
                        $dq->where('email', 'like', "%{$search}%")
                            ->orWhere('name', 'like', "%{$search}%");
                    });
            });
        }

        $validatedDates = Validator::make($request->only(['date_from', 'date_to']), [
            'date_from' => 'nullable|date_format:Y-m-d',
            'date_to' => 'nullable|date_format:Y-m-d',
        ])->validate();

        if (!empty($validatedDates['date_from'])) {
            $query->whereDate('created_at', '>=', $validatedDates['date_from']);
        }

        if (!empty($validatedDates['date_to'])) {
            $query->whereDate('created_at', '<=', $validatedDates['date_to']);
        }

        $perPage = min(max((int) $request->input('per_page', 25), 10), 100);
        $logs = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $logs->items(),
            'pagination' => [
                'current_page' => $logs->currentPage(),
                'last_page' => $logs->lastPage(),
                'per_page' => $logs->perPage(),
                'total' => $logs->total(),
            ],
        ]);
    }

    /**
     * Complete Donation Funnel & Drop-off Analysis.
     */
    public function funnel(Request $request): JsonResponse
    {
        $validatedDates = Validator::make($request->only(['date_from', 'date_to']), [
            'date_from' => 'nullable|date_format:Y-m-d',
            'date_to' => 'nullable|date_format:Y-m-d',
        ])->validate();

        $dateFrom = $validatedDates['date_from'] ?? now()->subDays(30)->toDateString();
        $dateTo = $validatedDates['date_to'] ?? now()->toDateString();

        $base = ActivityLog::whereDate('created_at', '>=', $dateFrom)
            ->whereDate('created_at', '<=', $dateTo);

        // Funnel steps counts (unique sessions)
        $totalSessions = (clone $base)->distinct('session_id')->count('session_id');
        
        $visitedDonate = (clone $base)->where('page_url', 'like', '%/donate%')
            ->distinct('session_id')->count('session_id');

        $enteredEmail = (clone $base)->whereIn('event_action', [
            'donate_email_entered',
            'first_time_welcome_sent',
            'existing_donor_detected'
        ])->distinct('session_id')->count('session_id');

        $openedCheckout = (clone $base)->where('event_action', 'payment_initiated')
            ->distinct('session_id')->count('session_id');

        $dismissedCheckout = (clone $base)->where('event_action', 'payment_dismissed')
            ->distinct('session_id')->count('session_id');

        $failedPayment = (clone $base)->where('event_action', 'payment_failed')
            ->distinct('session_id')->count('session_id');

        $successfulPayment = (clone $base)->where('event_action', 'payment_success')
            ->distinct('session_id')->count('session_id');

        // Recent drop-off logs
        $recentDropoffs = ActivityLog::whereIn('event_action', ['payment_dismissed', 'payment_failed'])
            ->latest('id')
            ->limit(10)
            ->get();

        return response()->json([
            'success' => true,
            'summary' => [
                'total_sessions' => $totalSessions,
                'visited_donate' => $visitedDonate,
                'entered_email' => $enteredEmail,
                'opened_checkout' => $openedCheckout,
                'dismissed_checkout' => $dismissedCheckout, // Drop-off before payment!
                'failed_payment' => $failedPayment, // Declined at bank!
                'successful_payment' => $successfulPayment, // Won!
                'conversion_rate' => $visitedDonate > 0 ? round(($successfulPayment / $visitedDonate) * 100, 2) : 0,
                'dropoff_rate' => $openedCheckout > 0 ? round(($dismissedCheckout / $openedCheckout) * 100, 2) : 0,
            ],
            'recent_issues' => $recentDropoffs,
        ]);
    }

    /**
     * Get chronologically ordered activity journey for a specific session.
     */
    public function sessionJourney(string $sessionId): JsonResponse
    {
        $timeline = ActivityLog::where('session_id', $sessionId)
            ->orderBy('id', 'asc')
            ->get();

        return response()->json([
            'success' => true,
            'session_id' => $sessionId,
            'timeline' => $timeline,
        ]);
    }

    private function detectDevice(?string $userAgent): string
    {
        if (!$userAgent) return 'desktop';
        if (preg_match('/(android|iphone|ipad|mobile)/i', $userAgent)) {
            return preg_match('/ipad/i', $userAgent) ? 'tablet' : 'mobile';
        }
        return 'desktop';
    }
}
