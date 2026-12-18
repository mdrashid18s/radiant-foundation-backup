<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Applies defense-in-depth HTTP security headers to API responses and prevents
 * caching on authenticated/sensitive endpoints.
 */
class SecurityHeaders
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        $response->headers->set('X-Content-Type-Options', 'nosniff');
        $response->headers->set('X-Frame-Options', 'DENY');
        $response->headers->set('Referrer-Policy', 'strict-origin-when-cross-origin');
        $response->headers->set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
        $response->headers->set('Cross-Origin-Resource-Policy', 'same-site');
        $response->headers->set('X-XSS-Protection', '0');

        if ($request->is('api/*')) {
            $response->headers->set('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
        }

        if ($this->isSensitiveRoute($request)) {
            $response->headers->set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
            $response->headers->set('Pragma', 'no-cache');
        }

        return $response;
    }

    private function isSensitiveRoute(Request $request): bool
    {
        return $request->is(
            'api/v1/auth/*',
            'api/v1/donors/*',
            'api/v1/admin/*',
            'api/v1/donations',
            'api/v1/donations/totals',
            'api/v1/donations/*',
            'api/v1/enquiries',
            'api/v1/enquiries/*',
            'api/v1/activity/*',
            'api/v1/dashboard/*'
        );
    }
}
