<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Radiant Foundation Organisation Config (Single Source of Truth for APIs/Emails)
    |--------------------------------------------------------------------------
    */
    'name' => 'Radiant India Foundation',
    'legal_name' => 'Radiant India Foundation Charitable Trust',
    'address' => env('NGO_ADDRESS', 'At Gairpur, Post Loam, Via Muria, District Darbhanga, Bihar 847115'),
    'phone' => env('NGO_PHONE', '+91 98100 00000'),
    'email' => env('NGO_CONTACT_EMAIL', 'hello@radiantfoundation.org'),
    'website' => rtrim((string) env('FRONTEND_URL', 'https://areezsoftware.com/ngo'), '/'),
    'admin_url' => rtrim((string) env('BACKEND_URL', 'http://localhost:3003'), '/'),
    // Gets the donation and enquiry alerts
    'admin_email' => env('ADMIN_EMAIL') ?: env('MAIL_FROM_ADDRESS'),
    'registration_summary' => 'Reg: IV-1402/2014 • Darpan: ' . env('NGO_DARPAN', 'BR/2014/0000000') . ' • Section 12A Certified',

    // Rupees. The donate form has the same limits in frontend/src/lib/donation.ts.
    'donation' => [
        'min' => (int) env('DONATION_MIN_AMOUNT', 100),
        'max' => (int) env('DONATION_MAX_AMOUNT', 1000000),
    ],

    // Donor portal donation history limits & pagination (matching frontend/src/config/site.ts -> donorHistory).
    'donor_history' => [
        'initial_limit' => max(1, (int) env('DONOR_HISTORY_INITIAL_LIMIT', 3)),
        'per_page' => max(1, (int) env('DONOR_HISTORY_PER_PAGE', 10)),
        'default_batch_limit' => max(1, (int) env('DONOR_HISTORY_BATCH_LIMIT', 25)),
        'max_batch_limit' => max(1, (int) env('DONOR_HISTORY_MAX_LIMIT', 50)),
    ],
];
