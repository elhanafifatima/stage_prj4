<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\User;
use App\Rules\HumanText;
use App\Support\StorefrontUserLookup;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Tymon\JWTAuth\Exceptions\JWTException;
use Tymon\JWTAuth\Facades\JWTAuth;

class ClientController extends Controller
{
    public function store(Request $request)
    {
        Log::info($request->all());
        Log::info('api.register.payload', $request->except(['password']));

        $displayFromName = trim((string) $request->input('name'));
        $displayFromField = trim((string) $request->input('displayName'));
        $displayName = $displayFromField !== '' ? $displayFromField : $displayFromName;

        $request->merge([
            'displayName' => $displayName,
            'email' => strtolower(trim((string) $request->input('email'))),
            'username' => strtolower(trim((string) $request->input('username'))),
            'phone' => trim((string) $request->input('phone')),
        ]);

        $validated = $request->validate([
            'displayName' => ['required', 'string', 'max:200', new HumanText(2)],
            'email' => ['required', 'email', 'max:255', Rule::unique(User::class, 'email')],
            'username' => ['nullable', 'string', 'max:120', Rule::unique(User::class, 'username')],
            'phone' => ['nullable', 'string', 'max:60'],
            'password' => ['required', 'string', 'min:6'],
        ]);

        if (StorefrontUserLookup::findByEmail($validated['email'], (string) $request->input('email'))) {
            throw ValidationException::withMessages([
                'email' => ['This email is already registered.'],
            ]);
        }
        if (! empty($validated['username']) && User::query()->where('username', $validated['username'])->exists()) {
            throw ValidationException::withMessages([
                'username' => ['This username is already in use.'],
            ]);
        }
        if (! empty($validated['phone'])) {
            if (User::query()->where('phone', $validated['phone'])->exists()) {
                throw ValidationException::withMessages([
                    'phone' => ['This phone number is already in use.'],
                ]);
            }
            $digits = self::digitsOnlyPhone($validated['phone']);
            if (strlen($digits) >= 8) {
                $phoneDup = User::query()
                    ->where(function ($q) {
                        $q->whereIn('role', ['client', 'customer'])
                            ->orWhereNull('role')
                            ->orWhere('role', '');
                    })
                    ->whereNotNull('phone')
                    ->where('phone', '!=', '')
                    ->get(['phone'])
                    ->contains(fn (User $u) => self::digitsOnlyPhone((string) ($u->phone ?? '')) === $digits);
                if ($phoneDup) {
                    throw ValidationException::withMessages([
                        'phone' => ['This phone number is already registered (same digits, different formatting).'],
                    ]);
                }
            }
        }

        try {
            $client = User::create([
                'name' => $validated['displayName'],
                'display_name' => $validated['displayName'],
                'email' => $validated['email'],
                'username' => $validated['username'] ?: $this->generateUsernameFromDisplayName($validated['displayName']),
                'phone' => $validated['phone'] ?: null,
                'password' => Hash::make($validated['password']),
                'tier' => 'Professional',
                'role' => 'client',
                'recent_views' => [],
                'activities' => [],
                'reorder_prefs' => ['enabled' => false, 'intervalDays' => 60],
                'refresh_token' => null,
                'refresh_token_expires_at' => null,
            ]);
        } catch (\Throwable $e) {
            Log::error('api.register.persist_failed', ['error' => $e->getMessage()]);
            abort(500, 'Could not create account. Please try again.');
        }

        Log::info('api.register.saved', ['id' => (string) $client->getKey(), 'email' => $client->email]);

        try {
            $tokens = $this->issueTokens($client);
        } catch (JWTException $e) {
            Log::error('api.register.jwt_failed', ['error' => $e->getMessage()]);
            abort(500, 'Account created but sign-in token failed. Please log in.');
        }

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
        $client = StorefrontUserLookup::findByEmail($email, (string) $request->input('email'));
        $adminEmails = array_map('strtolower', config('optic.admin_emails', []));
        $isStaffEmail = $adminEmails !== [] && in_array($email, $adminEmails, true);

        $role = strtolower(trim((string) ($client?->role ?? '')));
        $isClientRole = $client && ($role === 'client' || $role === '' || $role === 'customer');
        $isStaffRole = $client && in_array($role, ['admin', 'super_admin'], true);

        if (! $client || ! Hash::check($validated['password'], (string) $client->password)) {
            if ($isStaffEmail) {
                abort(401, 'This email is for staff accounts. Use Admin sign-in at /admin/login (not the store login).');
            }
            abort(401, 'Invalid email or password');
        }

        if ($isStaffRole) {
            abort(401, 'This account is an administrator profile. Use Admin sign-in at /admin/login.');
        }

        if (! $isClientRole) {
            abort(403, 'This account is not enabled for the storefront. Contact support if you need access.');
        }

        try {
            $client->last_login_at = now();
            $client->refresh_token = null;
            $client->refresh_token_expires_at = null;
            $client->save();
            $tokens = $this->issueTokens($client);
        } catch (JWTException $e) {
            Log::error('api.login.jwt_failed', ['email' => $email, 'error' => $e->getMessage()]);

            return response()->json([
                'message' => 'Authentication service error. Check JWT_SECRET and cache configuration (use file cache with MongoDB).',
            ], 500);
        } catch (\Throwable $e) {
            Log::error('api.login.failed', ['email' => $email, 'error' => $e->getMessage()]);

            return response()->json(['message' => 'Could not sign in. Please try again.'], 500);
        }

        return response()->json(array_merge($this->transform($client), $tokens));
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
        $client = User::find($validated['clientId']);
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

        try {
            $tokens = $this->issueTokens($client);
        } catch (JWTException $e) {
            Log::error('api.refresh.jwt_failed', ['error' => $e->getMessage()]);
            abort(500, 'Could not refresh session. Please sign in again.');
        }

        return response()->json(array_merge($this->transform($client), $tokens));
    }

    public function show(string $id)
    {
        $client = User::query()->where('_id', $id)->first();
        if (! $client) {
            abort(404);
        }
        $role = strtolower(trim((string) ($client->role ?? '')));
        $isClientRole = $role === 'client' || $role === '' || $role === 'customer';
        if (! $isClientRole || in_array($role, ['admin', 'super_admin'], true)) {
            abort(404);
        }

        return $this->transform($client);
    }

    public function update(Request $request, string $id)
    {
        $client = User::query()->where('_id', $id)->first();
        if (! $client) {
            abort(404);
        }
        $role = strtolower(trim((string) ($client->role ?? '')));
        $isClientRole = $role === 'client' || $role === '' || $role === 'customer';
        if (! $isClientRole || in_array($role, ['admin', 'super_admin'], true)) {
            abort(404);
        }

        $validated = $request->validate([
            'displayName' => ['sometimes', 'string', 'max:200', new HumanText(2)],
            'username' => ['sometimes', 'nullable', 'string', 'max:120'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:60'],
            'address' => ['sometimes', 'nullable', 'string', 'max:400'],
            'tier' => ['sometimes', 'string', 'max:100'],
            'recentViews' => ['sometimes', 'array'],
            'activities' => ['sometimes', 'array'],
            'reorderPrefs' => ['sometimes', 'array'],
        ]);

        if (array_key_exists('displayName', $validated)) {
            $client->display_name = $validated['displayName'];
            $client->name = $validated['displayName'];
        }
        if (array_key_exists('username', $validated)) {
            $username = strtolower(trim((string) ($validated['username'] ?? '')));
            if ($username !== '' && User::query()->where('username', $username)->where('_id', '!=', $id)->exists()) {
                throw ValidationException::withMessages([
                    'username' => ['This username is already in use.'],
                ]);
            }
            $client->username = $username !== '' ? $username : null;
        }
        if (array_key_exists('phone', $validated)) {
            $phone = trim((string) ($validated['phone'] ?? ''));
            if ($phone !== '' && User::query()->where('phone', $phone)->where('_id', '!=', $id)->exists()) {
                throw ValidationException::withMessages([
                    'phone' => ['This phone number is already in use.'],
                ]);
            }
            $client->phone = $phone !== '' ? $phone : null;
        }
        if (array_key_exists('address', $validated)) {
            $address = trim((string) ($validated['address'] ?? ''));
            $client->address = $address !== '' ? $address : null;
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

    public function adminIndex(Request $request)
    {
        $validated = $request->validate([
            'q' => ['nullable', 'string', 'max:200'],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $q = mb_strtolower(trim((string) ($validated['q'] ?? '')), 'UTF-8');
        $page = (int) ($validated['page'] ?? 1);
        $perPage = (int) ($validated['per_page'] ?? 25);
        $collections = $this->clientCollectionsToRead();

        $rows = collect()
            ->concat(
                User::query()
                    ->where(function ($query) {
                        $query->where('role', 'client')->orWhereNull('role');
                    })
                    ->orderByDesc('created_at')
                    ->get()
                    ->map(fn (Client $c) => $this->transform($c))
            );

        foreach ($collections as $collection) {
            if ($collection === (string) env('MONGODB_CLIENTS_COLLECTION', 'users')) {
                continue;
            }

            try {
                $legacyRows = DB::connection('mongodb')
                    ->table($collection)
                    ->orderBy('created_at', 'desc')
                    ->get();
                $rows = $rows->concat($legacyRows->map(fn ($row) => $this->transformLegacyRow($row)));
            } catch (\Throwable $e) {
                Log::debug('Client collection not readable', ['collection' => $collection, 'error' => $e->getMessage()]);
            }
        }

        $rows = $rows
            ->filter(fn (array $row) => $row['email'] !== '')
            ->unique(fn (array $row) => strtolower($row['email']))
            ->values();

        if ($q !== '') {
            $rows = $rows->filter(function (array $row) use ($q): bool {
                $haystack = mb_strtolower(implode(' ', [
                    (string) ($row['email'] ?? ''),
                    (string) ($row['name'] ?? ''),
                    (string) ($row['displayName'] ?? ''),
                    (string) ($row['phone'] ?? ''),
                    (string) ($row['address'] ?? ''),
                ]), 'UTF-8');

                return str_contains($haystack, $q);
            })->values();
        }

        $total = $rows->count();
        $lastPage = max(1, (int) ceil($total / $perPage));
        $page = min($page, $lastPage);
        $offset = ($page - 1) * $perPage;
        $data = $rows->slice($offset, $perPage)->values()->all();

        return response()->json([
            'data' => $data,
            'meta' => [
                'total' => $total,
                'per_page' => $perPage,
                'current_page' => $page,
                'last_page' => $lastPage,
            ],
        ]);
    }

    private function transform(Client $c): array
    {
        return [
            'id' => (string) $c->_id,
            'name' => $c->name ?? $c->display_name,
            'displayName' => $c->display_name ?? $c->name,
            'email' => $c->email,
            'tier' => $c->tier ?? 'Professional',
            'role' => $c->role ?? 'client',
            'createdAt' => $c->created_at?->toIso8601String(),
            'lastLoginAt' => $c->last_login_at?->toIso8601String(),
            'recentViews' => $c->recent_views ?? [],
            'activities' => $c->activities ?? [],
            'reorderPrefs' => $c->reorder_prefs ?? ['enabled' => false, 'intervalDays' => 60],
            'phone' => isset($c->phone) ? (string) $c->phone : '',
            'address' => isset($c->address) ? (string) $c->address : '',
            'username' => isset($c->username) ? (string) $c->username : '',
        ];
    }

    /**
     * @return list<string>
     */
    private function clientCollectionsToRead(): array
    {
        $configured = (string) env('MONGODB_CLIENTS_COLLECTIONS', '');
        $default = [(string) env('MONGODB_CLIENTS_COLLECTION', 'users'), 'clients', 'customers'];
        if ($configured === '') {
            return array_values(array_unique($default));
        }

        $extra = array_map('trim', explode(',', $configured));
        $extra = array_values(array_filter($extra, fn (string $value) => $value !== ''));

        return array_values(array_unique(array_merge($default, $extra)));
    }

    private function transformLegacyRow(object $row): array
    {
        $name = (string) ($row->name ?? $row->full_name ?? $row->display_name ?? '');

        return [
            'id' => (string) ($row->_id ?? $row->id ?? ''),
            'name' => $name,
            'displayName' => (string) ($row->display_name ?? $name),
            'email' => strtolower(trim((string) ($row->email ?? $row->mail ?? ''))),
            'tier' => (string) ($row->tier ?? 'Professional'),
            'role' => (string) ($row->role ?? 'client'),
            'createdAt' => $row->created_at ?? null,
            'lastLoginAt' => $row->last_login_at ?? null,
            'recentViews' => is_array($row->recent_views ?? null) ? $row->recent_views : [],
            'activities' => is_array($row->activities ?? null) ? $row->activities : [],
            'reorderPrefs' => is_array($row->reorder_prefs ?? null) ? $row->reorder_prefs : ['enabled' => false, 'intervalDays' => 60],
            'phone' => (string) ($row->phone ?? $row->phone_number ?? ''),
            'address' => (string) ($row->address ?? $row->delivery_address ?? ''),
            'username' => (string) ($row->username ?? $row->user_name ?? ''),
        ];
    }

    private function generateUsernameFromDisplayName(string $displayName): string
    {
        $base = Str::slug($displayName, '_');
        if ($base === '') {
            $base = 'client';
        }
        $username = $base;
        $suffix = 1;
        while (User::query()->where('username', $username)->exists()) {
            $suffix++;
            $username = $base.'_'.$suffix;
        }

        return $username;
    }

    private static function digitsOnlyPhone(?string $phone): string
    {
        if ($phone === null || $phone === '') {
            return '';
        }

        return preg_replace('/\D+/', '', $phone) ?? '';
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
