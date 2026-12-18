<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\GiftPay;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

class GiftPayController extends Controller
{
    /**
     * List gift cards. Public callers receive active cards; Admin can filter all/active/inactive.
     */
    public function index(Request $request): JsonResponse
    {
        $query = GiftPay::query();
        $isAdmin = $request->user() instanceof User;

        $status = $request->query('status');
        if ($isAdmin) {
            if ($status && in_array(strtolower($status), ['active', 'inactive'], true)) {
                $query->where('status', strtolower($status));
            }
        } else {
            $query->active();
        }

        if ($request->filled('search')) {
            $search = trim((string) $request->query('search'));
            $escaped = str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $search);
            $query->where(function ($q) use ($escaped) {
                $q->where('covers', 'LIKE', "%{$escaped}%")
                    ->orWhere('covers_hi', 'LIKE', "%{$escaped}%")
                    ->orWhere('programme_slug', 'LIKE', "%{$escaped}%")
                    ->orWhere('amount', 'LIKE', "%{$escaped}%");
            });
        }

        $items = $query->ordered()->get();

        return response()->json([
            'success' => true,
            'count' => $items->count(),
            'data' => $items,
        ], 200);
    }

    /**
     * Create a new gift card (Admin).
     */
    public function store(Request $request): JsonResponse
    {
        if ($request->filled('programme_slug') && is_string($request->input('programme_slug'))) {
            $request->merge(['programme_slug' => Str::slug($request->input('programme_slug'))]);
        }

        $minAmount = max(1, (int) config('ngo.donation.min', 100));
        $maxAmount = max($minAmount, (int) config('ngo.donation.max', 1000000));

        $validator = Validator::make($request->all(), [
            'amount' => "required|integer|min:{$minAmount}|max:{$maxAmount}",
            'covers' => 'required|string|max:500',
            'covers_hi' => 'nullable|string|max:500',
            'programme_slug' => 'required|string|max:100',
            'status' => 'nullable|in:active,inactive',
            'sort_order' => 'nullable|integer',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        $data = $validator->validated();
        $data['covers'] = trim(strip_tags($data['covers']));
        $data['covers_hi'] = isset($data['covers_hi']) && trim($data['covers_hi']) !== ''
            ? trim(strip_tags($data['covers_hi']))
            : null;
        $data['status'] = $data['status'] ?? 'active';
        $data['sort_order'] = $data['sort_order'] ?? ((int) GiftPay::max('sort_order') + 1);

        $item = GiftPay::create($data);

        AuditLog::record($request->user()?->id, 'GIFTPAY_CREATED', 'gift_pays', $item->id, [
            'amount' => $item->amount,
            'programme_slug' => $item->programme_slug,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'GiftPay card created successfully.',
            'data' => $item,
        ], 201);
    }

    /**
     * Update an existing gift card (Admin).
     */
    public function update(Request $request, $id): JsonResponse
    {
        $item = GiftPay::find($id);
        if (!$item) {
            return response()->json([
                'success' => false,
                'message' => 'GiftPay card not found.',
            ], 404);
        }

        if ($request->filled('programme_slug') && is_string($request->input('programme_slug'))) {
            $request->merge(['programme_slug' => Str::slug($request->input('programme_slug'))]);
        }

        $minAmount = max(1, (int) config('ngo.donation.min', 100));
        $maxAmount = max($minAmount, (int) config('ngo.donation.max', 1000000));

        $validator = Validator::make($request->all(), [
            'amount' => "sometimes|required|integer|min:{$minAmount}|max:{$maxAmount}",
            'covers' => 'sometimes|required|string|max:500',
            'covers_hi' => 'nullable|string|max:500',
            'programme_slug' => 'sometimes|required|string|max:100',
            'status' => 'sometimes|in:active,inactive',
            'sort_order' => 'sometimes|integer',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        $data = $validator->validated();
        if (isset($data['covers'])) {
            $data['covers'] = trim(strip_tags($data['covers']));
        }
        if (array_key_exists('covers_hi', $data)) {
            $data['covers_hi'] = isset($data['covers_hi']) && trim((string) $data['covers_hi']) !== ''
                ? trim(strip_tags((string) $data['covers_hi']))
                : null;
        }

        $item->update($data);

        AuditLog::record($request->user()?->id, 'GIFTPAY_UPDATED', 'gift_pays', $item->id, [
            'amount' => $item->amount,
            'programme_slug' => $item->programme_slug,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'GiftPay card updated successfully.',
            'data' => $item,
        ], 200);
    }

    /**
     * Toggle active/inactive status (Admin).
     */
    public function updateStatus(Request $request, $id): JsonResponse
    {
        $item = GiftPay::find($id);
        if (!$item) {
            return response()->json([
                'success' => false,
                'message' => 'GiftPay card not found.',
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'status' => 'required|in:active,inactive',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors(),
            ], 422);
        }

        $item->status = $request->input('status');
        $item->save();

        AuditLog::record($request->user()?->id, 'GIFTPAY_STATUS_CHANGED', 'gift_pays', $item->id, [
            'status' => $item->status,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'GiftPay status updated.',
            'data' => $item,
        ], 200);
    }

    /**
     * Soft delete a gift card (Admin).
     */
    public function destroy(Request $request, $id): JsonResponse
    {
        $item = GiftPay::find($id);
        if (!$item) {
            return response()->json([
                'success' => false,
                'message' => 'GiftPay card not found.',
            ], 404);
        }

        $item->delete();

        AuditLog::record($request->user()?->id, 'GIFTPAY_DELETED', 'gift_pays', $item->id, [
            'amount' => $item->amount,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'GiftPay card deleted successfully.',
        ], 200);
    }
}
