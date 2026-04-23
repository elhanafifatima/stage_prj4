<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

class ShopCart extends Model
{
    protected $connection = 'mongodb';

    protected $collection = 'carts';

    public function __construct(array $attributes = [])
    {
        parent::__construct($attributes);
        $this->collection = (string) env('MONGODB_CARTS_COLLECTION', 'carts');
    }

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
