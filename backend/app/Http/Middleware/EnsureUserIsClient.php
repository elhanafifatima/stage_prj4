<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsClient
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user('api');
        if (! $user instanceof User || ($user->role ?? '') !== 'client') {
            abort(403, 'Client access required');
        }

        return $next($request);
    }
}
