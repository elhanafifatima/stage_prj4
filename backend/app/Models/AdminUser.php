<?php

namespace App\Models;

use MongoDB\Laravel\Auth\User as MongoAuthenticatable;
use Tymon\JWTAuth\Contracts\JWTSubject;

class AdminUser extends MongoAuthenticatable implements JWTSubject
{
    protected $connection = 'mongodb';

    protected $collection = 'users';

    protected $fillable = [
        'email',
        'password',
        'name',
        'role',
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
            'password' => 'hashed',
            'refresh_token_expires_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::saving(function (AdminUser $user): void {
            if (is_string($user->email) && $user->email !== '') {
                $user->email = strtolower(trim($user->email));
            }
        });
    }

    public function getJWTIdentifier(): mixed
    {
        return $this->getKey();
    }

    public function getJWTCustomClaims(): array
    {
        return [
            'role' => $this->role ?? 'admin',
        ];
    }
}
