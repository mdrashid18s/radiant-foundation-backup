<?php

namespace App\Http\Middleware;

use App\Support\Captcha;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Stops the request unless it carries a correctly solved captcha (GET /api/v1/captcha). */
class VerifyCaptcha
{
    public function handle(Request $request, Closure $next): Response
    {
        if (!Captcha::verify($request->input('captcha_token'), $request->input('captcha_answer'))) {
            $message = 'The captcha code was wrong or has expired. Please enter the new code.';

            return response()->json([
                'success' => false,
                'message' => $message,
                'errors' => ['captcha' => [$message]],
            ], 422);
        }

        return $next($request);
    }
}
