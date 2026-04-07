<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

class ShopOrder extends Model
{
    protected $connection = 'mongodb';

    protected $collection = 'orders';

    protected $fillable = [
        'user_id',
        'client_id',
        'order_number',
        'placed_at',
        'status',
        'total',
        'subtotal',
        'shipping',
        'tax',
        'lines',
        'ship_to',
        'timeline',
        'customer_profile',
        'equipment_search',
    ];

    protected function casts(): array
    {
        return [
            'placed_at' => 'datetime',
            'total' => 'float',
            'subtotal' => 'float',
            'shipping' => 'float',
            'tax' => 'float',
            'lines' => 'array',
            'ship_to' => 'array',
            'timeline' => 'array',
            'customer_profile' => 'array',
        ];
    }
}
