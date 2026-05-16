<?php

$int = static fn (string $key, string $legacyKey, int $default): int => (int) env($key, env($legacyKey, $default));
$float = static fn (string $key, string $legacyKey, float $default): float => (float) env($key, env($legacyKey, $default));

return [
    'catalog_max_products' => $int('SECURLED_CATALOG_MAX_PRODUCTS', 'VISIONSECUR_CATALOG_MAX_PRODUCTS', 60),
    'monthly_revenue_goal' => $float('SECURLED_MONTHLY_REVENUE_GOAL', 'VISIONSECUR_MONTHLY_REVENUE_GOAL', 330_000),
    'pending_overdue_days' => $int('SECURLED_PENDING_OVERDUE_DAYS', 'VISIONSECUR_PENDING_OVERDUE_DAYS', 3),
    'chatbot_api_key' => env('SECURLED_CHATBOT_API_KEY', env('VISIONSECUR_CHATBOT_API_KEY')),
    'product_placeholder_image_url' => env('SECURLED_PRODUCT_PLACEHOLDER_URL', env('VISIONSECUR_PRODUCT_PLACEHOLDER_URL')),
];
