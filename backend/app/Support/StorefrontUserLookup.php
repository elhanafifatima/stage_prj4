<?php

namespace App\Support;

use App\Models\User;
use MongoDB\BSON\Regex;

/**
 * Resolves storefront users by email with case-insensitive MongoDB matching.
 */
final class StorefrontUserLookup
{
    public static function findByEmail(string $normalizedLowercase, string $rawInput = ''): ?User
    {
        $user = User::query()->where('email', $normalizedLowercase)->first();
        if ($user instanceof User) {
            return $user;
        }

        $trim = trim($rawInput);
        if ($trim !== '' && mb_strtolower($trim, 'UTF-8') !== $normalizedLowercase) {
            $user = User::query()->where('email', $trim)->first();
            if ($user instanceof User) {
                return $user;
            }
        }

        try {
            $escaped = preg_quote($normalizedLowercase, '/');

            return User::query()->where('email', new Regex('^'.$escaped.'$', 'i'))->first();
        } catch (\Throwable) {
            return null;
        }
    }
}
