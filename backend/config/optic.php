<?php

$emails = env('ADMIN_EMAILS', 'admin@opticprecision.test');

return [
    'admin_api_key' => env('ADMIN_API_KEY'),
    'default_admin_email' => env('DEFAULT_ADMIN_EMAIL'),
    'default_admin_password' => env('DEFAULT_ADMIN_PASSWORD'),

    /*
    | Comma-separated list of emails allowed to use the admin API (JWT).
    | Only these accounts in the `admin` MongoDB collection can obtain admin tokens.
    */
    'admin_emails' => array_values(array_filter(array_map('trim', explode(',', (string) $emails)))),
];
