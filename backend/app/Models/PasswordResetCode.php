<?php

namespace App\Models;

use MongoDB\Laravel\Eloquent\Model;

class PasswordResetCode extends Model
{
    protected $connection = 'mongodb';

    protected $collection = 'password_reset_codes';

    public function __construct(array $attributes = [])
    {
        parent::__construct($attributes);
        $this->collection = (string) env('MONGODB_PASSWORD_RESETS_COLLECTION', 'password_reset_codes');
    }

    protected $fillable = [
        'email',
        'code_hash',
        'expires_at',
        'used_at',
        'attempts',
    ];

    protected function casts(): array
    {
        return [
            'expires_at' => 'datetime',
            'used_at' => 'datetime',
            'attempts' => 'integer',
        ];
    }
}
