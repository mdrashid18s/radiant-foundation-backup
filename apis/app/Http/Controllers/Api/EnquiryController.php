<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Enquiry;
use App\Models\SiteStat;
use App\Support\PersonRules;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class EnquiryController extends Controller
{
    /**
     * Public Submission Endpoint: Handles enquiry form submissions.
     * Features: Honeypot trap, sanitization, rate-limiting, and validation.
     */
    public function store(Request $request): JsonResponse
    {
        // 1. Honeypot check: Bots fill hidden "website" field
        if (!empty($request->input('website'))) {
            // Silently return success to mislead the bot
            return response()->json([
                'success' => true,
                'message' => 'Thank you for contacting us.',
            ], 200);
        }

        PersonRules::normalise($request);

        $validator = Validator::make($request->all(), [
            'type' => 'required|string|in:general,volunteer,partner,csr',
            'name' => PersonRules::name(),
            'email' => PersonRules::email('email:rfc,dns'),
            'phone' => PersonRules::phone(required: false),
            'message' => 'required|string|min:5|max:3000',
            'consent' => 'nullable|boolean',
        ], PersonRules::MESSAGES);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        $validated = $validator->validated();

        $email = strtolower(trim($validated['email']));
        $donor = \App\Models\Donor::where('email', $email)->first();

        // 2. Strict sanitization of text inputs and optional donor relationship linking
        $enquiry = Enquiry::create([
            'donor_id' => $donor?->id,
            'type' => $validated['type'],
            'name' => strip_tags(trim($validated['name'])),
            'email' => $email,
            'phone' => isset($validated['phone']) ? strip_tags(trim($validated['phone'])) : null,
            'message' => strip_tags(trim($validated['message'])),
            'consent_given' => !empty($validated['consent']) ? 1 : 0,
            'status' => 'new',
            'ip_address' => $request->ip(),
            'user_agent' => substr($request->userAgent() ?? '', 0, 250),
        ]);

        SiteStat::incrementStat('total_enquiries_count', 1);

        // Send enquiry notification email to Admin
        \App\Services\MailService::sendEnquiryNotification($enquiry);

        return response()->json([
            'success' => true,
            'message' => 'Your message has been received. Our team will contact you shortly.',
            'id' => $enquiry->id,
        ], 201);
    }

    /**
     * Admin Listing Endpoint: High-performance filtered and paginated enquiries list.
     */
    public function index(Request $request): JsonResponse
    {
        $status = $request->query('status');
        $type = $request->query('type');
        $search = $request->query('search');
        $perPage = min(max((int) $request->query('per_page', 15), 1), 50);

        $query = Enquiry::with(['resolver:id,name,email', 'donor:id,name,email,phone'])
            ->status($status)
            ->search($search)
            ->orderBy('created_at', 'desc');

        if ($type && $type !== 'all') {
            $query->where('type', $type);
        }

        $enquiries = $query->paginate($perPage);

        // Counts by status for tabs
        $statusCounts = [
            'all' => Enquiry::count(),
            'new' => Enquiry::where('status', 'new')->count(),
            'reviewed' => Enquiry::where('status', 'reviewed')->count(),
            'in_progress' => Enquiry::where('status', 'in_progress')->count(),
            'resolved' => Enquiry::where('status', 'resolved')->count(),
        ];

        return response()->json([
            'success' => true,
            'data' => $enquiries->items(),
            'pagination' => [
                'current_page' => $enquiries->currentPage(),
                'last_page' => $enquiries->lastPage(),
                'total' => $enquiries->total(),
                'per_page' => $enquiries->perPage(),
            ],
            'meta' => [
                'counts' => $statusCounts,
            ],
        ]);
    }

    /**
     * Admin Detail Endpoint: View a specific enquiry.
     */
    public function show(int $id): JsonResponse
    {
        $enquiry = Enquiry::with('resolver:id,name,email')->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $enquiry,
        ]);
    }

    /**
     * Admin Status Update: Transition status with notes and audit log.
     */
    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'status' => 'required|string|in:new,reviewed,in_progress,resolved,archived',
            'admin_notes' => 'nullable|string|max:2000',
        ]);

        $enquiry = Enquiry::findOrFail($id);
        $user = $request->user();

        $updateData = [
            'status' => $validated['status'],
        ];

        if (isset($validated['admin_notes'])) {
            $updateData['admin_notes'] = strip_tags($validated['admin_notes']);
        }

        if ($validated['status'] === 'resolved') {
            $updateData['resolved_by'] = $user?->id;
            $updateData['resolved_at'] = now();
        }

        $enquiry->update($updateData);

        AuditLog::record($user?->id, 'ENQUIRY_STATUS_UPDATED', 'enquiries', $enquiry->id, [
            'new_status' => $validated['status'],
        ]);

        return response()->json([
            'success' => true,
            'message' => "Enquiry status updated to '{$validated['status']}'.",
            'data' => $enquiry->fresh(['resolver:id,name,email']),
        ]);
    }
}
