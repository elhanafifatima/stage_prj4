<?php

namespace App\Http\Middleware;

use App\Models\AdminUser;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user('admin_api');
        if (! $user instanceof AdminUser) {
            abort(403, 'Admin access required');
        }

        $allowed = array_map('strtolower', config('optic.admin_emails', []));
        if ($allowed === [] || ! in_array(strtolower((string) $user->email), $allowed, true)) {
            abort(403, 'This admin email is not authorized');
        }

        return $next($request);
    }
}
