<?php

return [
    'monthly_revenue_goal' => (float) env('VISIONSECUR_MONTHLY_REVENUE_GOAL', 330_000),
    'pending_overdue_days' => (int) env('VISIONSECUR_PENDING_OVERDUE_DAYS', 3),
];
