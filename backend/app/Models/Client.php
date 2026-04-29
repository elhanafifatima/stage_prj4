<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use MongoDB\Laravel\Auth\User as MongoAuthenticatable;
use Tymon\JWTAuth\Contracts\JWTSubject;

class Client extends MongoAuthenticatable implements JWTSubject
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory;
    protected $connection = 'mongodb';

    protected $collection = 'users';

    public function __construct(array $attributes = [])
    {
        parent::__construct($attributes);
        $this->collection = (string) env('MONGODB_CLIENTS_COLLECTION', 'users');
    }

    protected $fillable = [
        'name',
        'username',
        'email',
        'phone',
        'address',
        'password',
        'display_name',
        'tier',
        'role',
        'recent_views',
        'activities',
        'reorder_prefs',
        'last_login_at',
        'refresh_token',
        'refresh_token_expires_at',
    ];

    protected $hidden = [
        'password',
        'remember_token',
        'refresh_token',
    ];

    protected function casts(): array
    {
        return [
            'recent_views' => 'array',
            'activities' => 'array',
            'reorder_prefs' => 'array',
            'last_login_at' => 'datetime',
            'refresh_token_expires_at' => 'datetime',
        ];
    }

    public function getJWTIdentifier(): mixed
    {
        return $this->getKey();
    }

    public function getJWTCustomClaims(): array
    {
        return [
            'role' => $this->role ?? 'client',
        ];
    }

    protected static function newFactory(): \Database\Factories\UserFactory
    {
        return \Database\Factories\UserFactory::new();
    }

    public function orders(): HasMany
    {
        return $this->hasMany(ShopOrder::class, 'user_id');
    }
}
