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
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'unsplash' => [
        'access_key' => env('UNSPLASH_ACCESS_KEY'),
    ],

    'pexels' => [
        'api_key' => env('PEXELS_API_KEY'),
    ],

    /*
    | Flask ML chatbot (NLP + catalog orchestration). Laravel POST /api/chatbot proxies here.
    */
    'chatbot' => [
        'url' => env('CHATBOT_SERVICE_URL', 'http://127.0.0.1:5000'),
    ],

    /*
    | HTTP client for image APIs and URL validation (TLS, timeouts).
    | Set IMAGE_HTTP_VERIFY_SSL=false only if PHP cannot verify certificates (e.g. missing CA bundle).
    */
    'image_fetch' => [
        'verify_ssl' => filter_var(env('IMAGE_HTTP_VERIFY_SSL', true), FILTER_VALIDATE_BOOLEAN),
        'timeout' => (int) env('IMAGE_HTTP_TIMEOUT', 25),
        'validate_timeout' => (int) env('IMAGE_VALIDATE_TIMEOUT', 20),
        // Wikimedia and many CDNs block generic Guzzle UA; use a descriptive string with contact hint.
        'user_agent' => env(
            'IMAGE_HTTP_USER_AGENT',
            'OpticPrecision/1.0 (product catalog; local dev) PHP/'.PHP_MAJOR_VERSION.'.'.PHP_MINOR_VERSION,
        ),
    ],

];
