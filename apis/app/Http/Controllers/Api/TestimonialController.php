<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Testimonial;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class TestimonialController extends Controller
{
    /**
     * Clean optional Hindi string or normalize to null when empty.
     */
    private function cleanNullable(?string $value): ?string
    {
        if ($value === null) {
            return null;
        }
        $clean = trim(strip_tags($value));
        return $clean !== '' ? $clean : null;
    }

    /**
     * List testimonials. Public callers receive active items; Admin can filter all/active/inactive.
     */
    public function index(Request $request): JsonResponse
    {
        $query = Testimonial::query();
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
                $q->where('name', 'LIKE', "%{$escaped}%")
                    ->orWhere('name_hi', 'LIKE', "%{$escaped}%")
                    ->orWhere('role', 'LIKE', "%{$escaped}%")
                    ->orWhere('role_hi', 'LIKE', "%{$escaped}%")
                    ->orWhere('quote', 'LIKE', "%{$escaped}%")
                    ->orWhere('quote_hi', 'LIKE', "%{$escaped}%");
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
     * Create a new testimonial (Admin).
     */
    public function store(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:120',
            'name_hi' => 'nullable|string|max:120',
            'role' => 'required|string|max:180',
            'role_hi' => 'nullable|string|max:180',
            'quote' => 'required|string|max:1000',
            'quote_hi' => 'nullable|string|max:1000',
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
        $data['name'] = trim(strip_tags($data['name']));
        $data['name_hi'] = $this->cleanNullable($data['name_hi'] ?? null);
        $data['role'] = trim(strip_tags($data['role']));
        $data['role_hi'] = $this->cleanNullable($data['role_hi'] ?? null);
        $data['quote'] = trim(strip_tags($data['quote']));
        $data['quote_hi'] = $this->cleanNullable($data['quote_hi'] ?? null);
        $data['status'] = $data['status'] ?? 'active';
        $data['sort_order'] = $data['sort_order'] ?? ((int) Testimonial::max('sort_order') + 1);

        $item = Testimonial::create($data);

        AuditLog::record($request->user()?->id, 'TESTIMONIAL_CREATED', 'testimonials', $item->id, [
            'name' => $item->name,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Testimonial created successfully.',
            'data' => $item,
        ], 201);
    }

    /**
     * Update an existing testimonial (Admin).
     */
    public function update(Request $request, $id): JsonResponse
    {
        $item = Testimonial::find($id);
        if (!$item) {
            return response()->json([
                'success' => false,
                'message' => 'Testimonial not found.',
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'name' => 'sometimes|required|string|max:120',
            'name_hi' => 'nullable|string|max:120',
            'role' => 'sometimes|required|string|max:180',
            'role_hi' => 'nullable|string|max:180',
            'quote' => 'sometimes|required|string|max:1000',
            'quote_hi' => 'nullable|string|max:1000',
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
        foreach (['name', 'role', 'quote'] as $requiredField) {
            if (isset($data[$requiredField])) {
                $data[$requiredField] = trim(strip_tags($data[$requiredField]));
            }
        }
        foreach (['name_hi', 'role_hi', 'quote_hi'] as $nullableField) {
            if (array_key_exists($nullableField, $data)) {
                $data[$nullableField] = $this->cleanNullable($data[$nullableField]);
            }
        }

        $item->update($data);

        AuditLog::record($request->user()?->id, 'TESTIMONIAL_UPDATED', 'testimonials', $item->id, [
            'name' => $item->name,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Testimonial updated successfully.',
            'data' => $item,
        ], 200);
    }

    /**
     * Toggle active/inactive status (Admin).
     */
    public function updateStatus(Request $request, $id): JsonResponse
    {
        $item = Testimonial::find($id);
        if (!$item) {
            return response()->json([
                'success' => false,
                'message' => 'Testimonial not found.',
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

        AuditLog::record($request->user()?->id, 'TESTIMONIAL_STATUS_CHANGED', 'testimonials', $item->id, [
            'status' => $item->status,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Testimonial status updated.',
            'data' => $item,
        ], 200);
    }

    /**
     * Soft delete a testimonial (Admin).
     */
    public function destroy(Request $request, $id): JsonResponse
    {
        $item = Testimonial::find($id);
        if (!$item) {
            return response()->json([
                'success' => false,
                'message' => 'Testimonial not found.',
            ], 404);
        }

        $item->delete();

        AuditLog::record($request->user()?->id, 'TESTIMONIAL_DELETED', 'testimonials', $item->id, [
            'name' => $item->name,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Testimonial deleted successfully.',
        ], 200);
    }
}
