<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use MongoDB\Laravel\Eloquent\Model;

class ShopOrder extends Model
{
    protected $connection = 'mongodb';

    protected $collection = 'orders';

    public function __construct(array $attributes = [])
    {
        parent::__construct($attributes);
        $this->collection = (string) env('MONGODB_ORDERS_COLLECTION', 'orders');
    }

    protected $fillable = [
        'user_id',
        'client_id',
        'client_name',
        'client_email',
        'order_number',
        'placed_at',
        'status',
        'total',
        'subtotal',
        'shipping',
        'tax',
        'lines',
        'products',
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
            'products' => 'array',
            'ship_to' => 'array',
            'timeline' => 'array',
            'customer_profile' => 'array',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
