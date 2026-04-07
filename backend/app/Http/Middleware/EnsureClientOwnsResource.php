<?php

namespace App\Http\Middleware;

use App\Models\Client;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureClientOwnsResource
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user('api');
        if (! $user instanceof Client) {
            abort(403);
        }

        $routeId = (string) $request->route('id');
        if ($routeId === '' || (string) $user->getKey() !== $routeId) {
            abort(403, 'You can only access your own account');
        }

        return $next($request);
    }
}
