<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'token' => env('POSTMARK_TOKEN'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'resend' => [
        'key' => env('RESEND_KEY'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'razorpay' => [
        'key' => env('RAZORPAY_KEY', ''),
        'secret' => env('RAZORPAY_SECRET', ''),
    ],

    'cashfree' => [
        'app_id' => env('CASHFREE_APP_ID', ''),
        'secret_key' => env('CASHFREE_SECRET_KEY', ''),
        'env' => env('CASHFREE_ENV', 'sandbox'),
        'api_version' => env('CASHFREE_API_VERSION', '2023-08-01'),
        // Page the donor lands on after paying. ?ref= and &order_id= are added to it.
        // A double slash (FRONTEND_URL ending in /) would be a 404, so it becomes a single one.
        'return_url' => preg_replace('#(?<!:)/{2,}#', '/', env('CASHFREE_RETURN_URL')
            ?: env('FRONTEND_URL', 'http://localhost:3002/ngo') . '/donate/thank-you/'),
    ],

];
