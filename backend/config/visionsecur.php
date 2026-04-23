<?php

return [
    'monthly_revenue_goal' => (float) env('VISIONSECUR_MONTHLY_REVENUE_GOAL', 330_000),
    'pending_overdue_days' => (int) env('VISIONSECUR_PENDING_OVERDUE_DAYS', 3),
    /** Optional. When set, Flask must send header X-Chatbot-Key matching this value. */
    'chatbot_api_key' => env('VISIONSECUR_CHATBOT_API_KEY'),

    /** HTTPS URL used in chat/API payloads when a product has no valid image. */
    'product_placeholder_image_url' => env('VISIONSECUR_PRODUCT_PLACEHOLDER_URL'),
];
