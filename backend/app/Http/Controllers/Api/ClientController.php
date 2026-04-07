<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Tymon\JWTAuth\Facades\JWTAuth;

class ClientController extends Controller
{
    public function store(Request $request)
    {
        $request->merge([
            'displayName' => trim((string) $request->input('displayName')),
            'email' => strtolower(trim((string) $request->input('email'))),
        ]);

        $validated = $request->validate([
            'displayName' => ['required', 'string', 'max:200'],
            'email' => ['required', 'email', 'max:255', Rule::unique(Client::class, 'email')],
            'password' => ['required', 'string', 'min:6'],
        ]);

        if (Client::query()->where('email', $validated['email'])->exists()) {
            throw ValidationException::withMessages([
                'email' => ['This email is already registered.'],
            ]);
        }

        $client = Client::create([
            'display_name' => $validated['displayName'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'tier' => 'Professional',
            'role' => 'client',
            'recent_views' => [],
            'activities' => [],
            'reorder_prefs' => ['enabled' => false, 'intervalDays' => 60],
            'refresh_token' => null,
            'refresh_token_expires_at' => null,
        ]);
        $tokens = $this->issueTokens($client);

        return response()->json(array_merge($this->transform($client), $tokens), 201);
    }

    public function login(Request $request)
    {
        $request->merge([
            'email' => strtolower(trim((string) $request->input('email'))),
        ]);

        $validated = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $email = strtolower($validated['email']);
        $client = Client::query()->where('email', $email)->where('role', 'client')->first();
        $adminEmails = array_map('strtolower', config('optic.admin_emails', []));
        $isStaffEmail = $adminEmails !== [] && in_array($email, $adminEmails, true);

        if (! $client || ! Hash::check($validated['password'], $client->password)) {
            if ($isStaffEmail) {
                abort(401, 'This email is for staff accounts. Use Admin sign-in at /admin/login (not the store login).');
            }
            abort(401, 'Invalid email or password');
        }

        $client->last_login_at = now();
        $client->refresh_token = null;
        $client->refresh_token_expires_at = null;
        $client->save();
        $tokens = $this->issueTokens($client);

        return array_merge($this->transform($client), $tokens);
    }

    public function logout(Request $request)
    {
        /** @var Client|null $user */
        $user = $request->user('api');
        if ($user) {
            $user->refresh_token = null;
            $user->refresh_token_expires_at = null;
            $user->save();
        }

        $token = $request->bearerToken();
        if ($token) {
            try {
                auth('api')->setToken($token)->invalidate(true);
            } catch (\Throwable) {
                // Token may already be invalid or expired.
            }
        }

        return response()->json(['message' => 'Signed out']);
    }

    public function refresh(Request $request)
    {
        $validated = $request->validate([
            'clientId' => ['required', 'string'],
            'refreshToken' => ['required', 'string', 'min:32'],
        ]);

        /** @var Client|null $client */
        $client = Client::find($validated['clientId']);
        if (! $client) {
            abort(401, 'Invalid refresh token');
        }

        if (
            ! $client->refresh_token
            || ! $client->refresh_token_expires_at
            || now()->greaterThan($client->refresh_token_expires_at)
            || ! Hash::check($validated['refreshToken'], $client->refresh_token)
        ) {
            abort(401, 'Refresh token expired or invalid');
        }

        $tokens = $this->issueTokens($client);

        return response()->json(array_merge($this->transform($client), $tokens));
    }

    public function show(string $id)
    {
        $client = Client::query()->where('_id', $id)->where('role', 'client')->first();
        if (! $client) {
            abort(404);
        }

        return $this->transform($client);
    }

    public function update(Request $request, string $id)
    {
        $client = Client::query()->where('_id', $id)->where('role', 'client')->first();
        if (! $client) {
            abort(404);
        }

        $validated = $request->validate([
            'displayName' => ['sometimes', 'string', 'max:200'],
            'tier' => ['sometimes', 'string', 'max:100'],
            'recentViews' => ['sometimes', 'array'],
            'activities' => ['sometimes', 'array'],
            'reorderPrefs' => ['sometimes', 'array'],
        ]);

        if (array_key_exists('displayName', $validated)) {
            $client->display_name = $validated['displayName'];
        }
        if (array_key_exists('tier', $validated)) {
            $client->tier = $validated['tier'];
        }
        if (array_key_exists('recentViews', $validated)) {
            $client->recent_views = $validated['recentViews'];
        }
        if (array_key_exists('activities', $validated)) {
            $client->activities = $validated['activities'];
        }
        if (array_key_exists('reorderPrefs', $validated)) {
            $client->reorder_prefs = $validated['reorderPrefs'];
        }

        $client->save();

        return $this->transform($client);
    }

    public function adminIndex()
    {
        return Client::query()
            ->where('role', 'client')
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (Client $c) => $this->transform($c));
    }

    private function transform(Client $c): array
    {
        return [
            'id' => (string) $c->_id,
            'displayName' => $c->display_name,
            'email' => $c->email,
            'tier' => $c->tier ?? 'Professional',
            'role' => $c->role ?? 'client',
            'createdAt' => $c->created_at?->toIso8601String(),
            'lastLoginAt' => $c->last_login_at?->toIso8601String(),
            'recentViews' => $c->recent_views ?? [],
            'activities' => $c->activities ?? [],
            'reorderPrefs' => $c->reorder_prefs ?? ['enabled' => false, 'intervalDays' => 60],
        ];
    }

    private function issueTokens(Client $client): array
    {
        $accessToken = JWTAuth::fromUser($client, ['role' => 'client']);
        $refreshToken = Str::random(96);
        $client->refresh_token = Hash::make($refreshToken);
        $client->refresh_token_expires_at = now()->addDays(7);
        $client->save();

        return [
            'token' => $accessToken,
            'access_token' => $accessToken,
            'token_type' => 'Bearer',
            'expires_in' => auth('api')->factory()->getTTL() * 60,
            'refresh_token' => $refreshToken,
            'refresh_expires_at' => $client->refresh_token_expires_at?->toIso8601String(),
        ];
    }
}
