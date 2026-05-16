<?php

return [
    /**
     * openai: DALL·E 3 via Images API (requires OPENAI_API_KEY).
     * stub:   deterministic GD placeholder (no API; for local testing only).
     */
    'provider' => env('PRODUCT_AI_IMAGE_PROVIDER', 'openai'),

    'openai' => [
        'api_key' => env('OPENAI_API_KEY'),
        'base_url' => rtrim((string) env('OPENAI_BASE_URL', 'https://api.openai.com/v1'), '/'),
        'model' => env('OPENAI_IMAGE_MODEL', 'dall-e-3'),
        'size' => env('OPENAI_IMAGE_SIZE', '1024x1024'),
        'quality' => env('OPENAI_IMAGE_QUALITY', 'hd'),
        'timeout' => (int) env('OPENAI_IMAGE_TIMEOUT', 180),
    ],

    /** Final square edge in pixels (cropped/resized for ecommerce cards). */
    'output' => [
        'size' => max(256, min(2048, (int) env('PRODUCT_AI_IMAGE_OUTPUT_SIZE', 1200))),
        'jpeg_quality' => max(60, min(95, (int) env('PRODUCT_AI_IMAGE_JPEG_QUALITY', 86))),
    ],

    'rate_limit_ms' => max(0, (int) env('PRODUCT_AI_IMAGE_DELAY_MS', 2000)),

    'http_verify' => filter_var(env('IMAGE_HTTP_VERIFY_SSL', true), FILTER_VALIDATE_BOOL),
];
