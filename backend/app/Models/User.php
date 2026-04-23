<?php

namespace App\Models;

/**
 * Storefront account stored in MongoDB `users` (same documents as Client).
 * Prefer User::create() for registration; JWT middleware accepts User|Client.
 */
class User extends Client
{
}
