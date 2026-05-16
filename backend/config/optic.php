<?php

$defaultAdmin = strtolower(trim((string) env('DEFAULT_ADMIN_EMAIL', 'admin@gmail.com')));
$configured = trim((string) env('ADMIN_EMAILS', ''));
$emails = $configured !== '' ? $configured : $defaultAdmin;

return [
    'admin_api_key' => env('ADMIN_API_KEY'),
    'default_admin_email' => env('DEFAULT_ADMIN_EMAIL', 'admin@gmail.com'),
    'default_admin_password' => env('DEFAULT_ADMIN_PASSWORD', 'admin123'),

    /*
    | Comma-separated list of emails allowed to use the admin API (JWT).
    */
    'admin_emails' => array_values(array_filter(array_map(
        fn (string $e) => strtolower(trim($e)),
        explode(',', (string) $emails)
    ))),
];
