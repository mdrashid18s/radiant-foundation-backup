<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Program;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

class ProgramController extends Controller
{
    /**
     * List programmes.
     * Public requests default to active programmes.
     * Admin/query can specify status=all|active|inactive and search query.
     */
    public function index(Request $request): JsonResponse
    {
        $query = Program::query();
        $isAdmin = $request->user() instanceof \App\Models\User;

        // Status filtering: non-admin callers can only read active programmes
        $status = $request->query('status');
        if ($isAdmin) {
            if ($status && in_array(strtolower($status), ['active', 'inactive'], true)) {
                $query->where('status', strtolower($status));
            }
        } else {
            $query->active();
        }

        // Search filtering by title, summary, tagline, slug (escape SQL LIKE wildcards)
        if ($request->filled('search')) {
            $search = addcslashes(trim((string) $request->query('search')), '%_\\');
            $query->where(function ($q) use ($search) {
                $q->where('title', 'LIKE', "%{$search}%")
                  ->orWhere('tagline', 'LIKE', "%{$search}%")
                  ->orWhere('slug', 'LIKE', "%{$search}%")
                  ->orWhere('where_location', 'LIKE', "%{$search}%");
            });
        }

        $programmes = $query->ordered()->get();

        return response()->json([
            'success' => true,
            'count' => $programmes->count(),
            'data' => $programmes,
        ], 200);
    }

    /**
     * Fetch a single programme by ID or Slug.
     */
    public function show(Request $request, $identifier): JsonResponse
    {
        $program = ctype_digit((string) $identifier)
            ? Program::find((int) $identifier)
            : Program::where('slug', Str::slug((string) $identifier))->first();

        if (!$program || ($program->status !== 'active' && !($request->user() instanceof \App\Models\User))) {
            return response()->json([
                'success' => false,
                'message' => 'Programme not found.',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => $program,
        ], 200);
    }

    /**
     * Create a new programme (Admin).
     */
    public function store(Request $request): JsonResponse
    {
        if ($request->filled('slug') && is_string($request->input('slug'))) {
            $request->merge(['slug' => Str::slug($request->input('slug'))]);
        }

        $validator = Validator::make($request->all(), [
            'title' => 'required|string|max:255',
            'slug' => 'nullable|string|max:100|unique:programms,slug',
            'tagline' => 'required|string|max:255',
            'summary' => 'required|string',
            'problem' => 'nullable|string',
            'where_location' => 'nullable|string|max:255',
            'since_year' => 'nullable|string|max:50',
            'image' => ['nullable', 'string', 'max:500', 'regex:/^(\/|https?:\/\/)/i'],
            'image_alt' => 'nullable|string|max:255',
            'approach' => 'nullable',
            'gallery' => 'nullable',
            'facts' => 'nullable',
            'gift_examples' => 'nullable',
            'story' => 'nullable',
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

        // Automatically slugify title if slug not provided
        if (empty($data['slug'])) {
            $baseSlug = Str::slug($data['title']);
            $slug = $baseSlug;
            $counter = 1;
            while (Program::where('slug', $slug)->exists()) {
                $slug = $baseSlug . '-' . $counter++;
            }
            $data['slug'] = $slug;
        } else {
            $data['slug'] = Str::slug($data['slug']);
        }

        // Parse JSON fields if received as string
        foreach (['approach', 'gallery', 'facts', 'gift_examples', 'story'] as $field) {
            if (isset($data[$field]) && is_string($data[$field])) {
                $decoded = json_decode($data[$field], true);
                if (json_last_error() !== JSON_ERROR_NONE || !is_array($decoded)) {
                    return response()->json([
                        'success' => false,
                        'errors' => [$field => ["Invalid JSON structure for {$field}."]],
                    ], 422);
                }
                $data[$field] = $decoded;
            }
        }

        $data['status'] = $data['status'] ?? 'active';
        $data['sort_order'] = $data['sort_order'] ?? (Program::max('sort_order') + 1);

        $program = Program::create($data);

        $user = $request->user();
        if (class_exists(AuditLog::class)) {
            AuditLog::record($user?->id, 'PROGRAMME_CREATED', 'programms', $program->id, [
                'title' => $program->title,
                'slug' => $program->slug,
            ]);
        }

        return response()->json([
            'success' => true,
            'message' => 'Programme created successfully.',
            'data' => $program,
        ], 201);
    }

    /**
     * Update an existing programme (Admin).
     */
    public function update(Request $request, int $id): JsonResponse
    {
        $program = Program::find($id);
        if (!$program) {
            return response()->json([
                'success' => false,
                'message' => 'Programme not found.',
            ], 404);
        }

        if ($request->filled('slug') && is_string($request->input('slug'))) {
            $request->merge(['slug' => Str::slug($request->input('slug'))]);
        }

        $validator = Validator::make($request->all(), [
            'title' => 'sometimes|required|string|max:255',
            'slug' => 'sometimes|required|string|max:100|unique:programms,slug,' . $id,
            'tagline' => 'sometimes|required|string|max:255',
            'summary' => 'sometimes|required|string',
            'problem' => 'nullable|string',
            'where_location' => 'nullable|string|max:255',
            'since_year' => 'nullable|string|max:50',
            'image' => ['nullable', 'string', 'max:500', 'regex:/^(\/|https?:\/\/)/i'],
            'image_alt' => 'nullable|string|max:255',
            'approach' => 'nullable',
            'gallery' => 'nullable',
            'facts' => 'nullable',
            'gift_examples' => 'nullable',
            'story' => 'nullable',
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

        if (isset($data['slug'])) {
            $data['slug'] = Str::slug($data['slug']);
        }

        // Parse JSON fields if received as string
        foreach (['approach', 'gallery', 'facts', 'gift_examples', 'story'] as $field) {
            if (isset($data[$field]) && is_string($data[$field])) {
                $decoded = json_decode($data[$field], true);
                if (json_last_error() !== JSON_ERROR_NONE || !is_array($decoded)) {
                    return response()->json([
                        'success' => false,
                        'errors' => [$field => ["Invalid JSON structure for {$field}."]],
                    ], 422);
                }
                $data[$field] = $decoded;
            }
        }

        $program->update($data);

        $user = $request->user();
        if (class_exists(AuditLog::class)) {
            AuditLog::record($user?->id, 'PROGRAMME_UPDATED', 'programms', $program->id, [
                'updated_fields' => array_keys($data),
            ]);
        }

        return response()->json([
            'success' => true,
            'message' => 'Programme updated successfully.',
            'data' => $program,
        ], 200);
    }

    /**
     * Toggle programme status (active <-> inactive).
     */
    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $program = Program::find($id);
        if (!$program) {
            return response()->json([
                'success' => false,
                'message' => 'Programme not found.',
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

        $program->status = $request->input('status');
        $program->save();

        $user = $request->user();
        if (class_exists(AuditLog::class)) {
            AuditLog::record($user?->id, 'PROGRAMME_STATUS_UPDATED', 'programms', $program->id, [
                'new_status' => $program->status,
            ]);
        }

        return response()->json([
            'success' => true,
            'message' => "Programme status set to {$program->status}.",
            'data' => $program,
        ], 200);
    }

    /**
     * Delete programme (soft delete).
     */
    public function destroy(Request $request, int $id): JsonResponse
    {
        $program = Program::find($id);
        if (!$program) {
            return response()->json([
                'success' => false,
                'message' => 'Programme not found.',
            ], 404);
        }

        $title = $program->title;
        $program->delete();

        $user = $request->user();
        if (class_exists(AuditLog::class)) {
            AuditLog::record($user?->id, 'PROGRAMME_DELETED', 'programms', $id, [
                'title' => $title,
            ]);
        }

        return response()->json([
            'success' => true,
            'message' => "Programme '{$title}' has been deleted successfully.",
        ], 200);
    }
}
