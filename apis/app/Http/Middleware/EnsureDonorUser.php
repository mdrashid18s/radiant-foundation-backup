<?php

namespace App\Http\Middleware;

use App\Models\Donor;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Ensures the Sanctum-authenticated principal is a verified Donor account
 * with donor profile abilities (blocks unauthenticated or cross-donor access).
 */
class EnsureDonorUser
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (!$user instanceof Donor || !$user->tokenCan('donor:profile')) {
            return response()->json([
                'success' => false,
                'message' => 'Donor authentication required. Please verify via OTP.',
            ], 403);
        }

        return $next($request);
    }
}
