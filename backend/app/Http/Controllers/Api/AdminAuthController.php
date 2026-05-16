<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdminUser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Tymon\JWTAuth\Exceptions\JWTException;
use Tymon\JWTAuth\Facades\JWTAuth;

class AdminAuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $email = strtolower(trim($validated['email']));
        $allowed = array_map('strtolower', array_map('trim', config('optic.admin_emails', [])));

        if ($allowed === [] || ! in_array($email, $allowed, true)) {
            return response()->json([
                'message' => 'This email is not authorized for admin access. Use an address listed in ADMIN_EMAILS (default: admin@gmail.com).',
                'error' => 'admin_email_not_allowed',
            ], 403);
        }

        $admin = $this->findAdminByEmail($email);

        if (! $admin) {
            $defaultEmail = strtolower(trim((string) config('optic.default_admin_email', '')));
            $defaultPassword = (string) config('optic.default_admin_password', '');
            if ($defaultEmail !== '' && $defaultPassword !== '' && $email === $defaultEmail && $validated['password'] === $defaultPassword) {
                $admin = AdminUser::query()->create([
                    'email' => $defaultEmail,
                    'password' => $defaultPassword,
                    'name' => 'SecurLed Admin',
                    'role' => 'admin',
                    'refresh_token' => null,
                    'refresh_token_expires_at' => null,
                ]);
                Log::info('admin.bootstrap.created', ['email' => $defaultEmail]);
            }
        }

        if (! $admin) {
            return response()->json([
                'message' => 'No administrator account exists for this email. Run: php artisan admin:ensure',
                'error' => 'admin_not_found',
            ], 403);
        }

        if (! Hash::check($validated['password'], (string) $admin->password)) {
            return response()->json([
                'message' => 'Incorrect password for this administrator account.',
                'error' => 'invalid_password',
            ], 401);
        }

        try {
            $tokens = $this->issueTokens($admin);
        } catch (JWTException $e) {
            Log::error('admin.login.jwt_failed', ['error' => $e->getMessage()]);

            return response()->json([
                'message' => 'Could not issue admin session. Run: php artisan jwt:secret && php artisan config:clear',
                'error' => 'jwt_failed',
            ], 500);
        }

        return response()->json(array_merge($tokens, [
            'admin' => $this->formatAdmin($admin),
        ]));
    }

    public function me(Request $request): JsonResponse
    {
        $admin = $request->user('admin_api');
        if (! $admin instanceof AdminUser) {
            return response()->json(['message' => 'Unauthenticated'], 401);
        }

        return response()->json($this->formatAdmin($admin));
    }

    public function logout(Request $request): JsonResponse
    {
        /** @var AdminUser|null $admin */
        $admin = $request->user('admin_api');
        if ($admin) {
            $admin->refresh_token = null;
            $admin->refresh_token_expires_at = null;
            $admin->save();
        }

        $token = $request->bearerToken();
        if ($token) {
            try {
                auth('admin_api')->setToken($token)->invalidate(true);
            } catch (\Throwable) {
                // already expired/invalid
            }
        }

        return response()->json(['message' => 'Signed out']);
    }

    public function refresh(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'adminId' => ['required', 'string'],
            'refreshToken' => ['required', 'string', 'min:32'],
        ]);

        /** @var AdminUser|null $admin */
        $admin = AdminUser::find($validated['adminId']);
        if (! $admin) {
            return response()->json(['message' => 'Invalid refresh token'], 401);
        }

        if (
            ! $admin->refresh_token
            || ! $admin->refresh_token_expires_at
            || now()->greaterThan($admin->refresh_token_expires_at)
            || ! Hash::check($validated['refreshToken'], (string) $admin->refresh_token)
        ) {
            return response()->json(['message' => 'Refresh token expired or invalid'], 401);
        }

        try {
            $tokens = $this->issueTokens($admin);
        } catch (JWTException $e) {
            Log::error('admin.refresh.jwt_failed', ['error' => $e->getMessage()]);
            return response()->json(['message' => 'Could not refresh admin session.'], 500);
        }

        return response()->json(array_merge($tokens, [
            'admin' => $this->formatAdmin($admin),
        ]));
    }

    private function findAdminByEmail(string $email): ?AdminUser
    {
        return AdminUser::query()
            ->whereIn('role', ['admin', 'super_admin'])
            ->get()
            ->first(fn (AdminUser $row) => strtolower(trim((string) $row->email)) === $email);
    }

    private function formatAdmin(AdminUser $admin): array
    {
        return [
            'id' => (string) $admin->getKey(),
            'email' => $admin->email,
            'name' => $admin->name,
            'role' => $admin->role ?? 'admin',
        ];
    }

    private function issueTokens(AdminUser $admin): array
    {
        $accessToken = JWTAuth::fromUser($admin, ['role' => 'admin']);
        $refreshToken = Str::random(96);

        $admin->refresh_token = Hash::make($refreshToken);
        $admin->refresh_token_expires_at = now()->addDays(7);
        $admin->save();

        return [
            'token' => $accessToken,
            'access_token' => $accessToken,
            'token_type' => 'Bearer',
            'expires_in' => auth('admin_api')->factory()->getTTL() * 60,
            'refresh_token' => $refreshToken,
            'refresh_expires_at' => $admin->refresh_token_expires_at?->toIso8601String(),
        ];
    }
}
