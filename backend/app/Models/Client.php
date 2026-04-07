<?php

namespace App\Models;

use MongoDB\Laravel\Auth\User as MongoAuthenticatable;
use Tymon\JWTAuth\Contracts\JWTSubject;

class Client extends MongoAuthenticatable implements JWTSubject
{
    protected $connection = 'mongodb';

    protected $collection = 'users';

    protected $fillable = [
        'email',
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
}
