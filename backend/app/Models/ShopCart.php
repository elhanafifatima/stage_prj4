<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

class ShopCart extends Model
{
    protected $connection = 'mongodb';

    protected $collection = 'carts';

    protected $fillable = [
        'client_id',
        'guest_key',
        'lines',
    ];

    protected function casts(): array
    {
        return [
            'lines' => 'array',
        ];
    }
}
