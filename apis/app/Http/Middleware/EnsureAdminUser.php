<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Ensures the Sanctum-authenticated principal is an active Admin User
 * with admin token abilities (blocks donor tokens from admin endpoints).
 */
class EnsureAdminUser
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (
            !$user instanceof User ||
            !$user->is_active ||
            !in_array($user->role, ['super_admin', 'admin', 'manager'], true) ||
            !$user->tokenCan('admin:*')
        ) {
            return response()->json([
                'success' => false,
                'message' => 'Administrative access required.',
            ], 403);
        }

        return $next($request);
    }
}
