<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdminUser;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Tymon\JWTAuth\Facades\JWTAuth;

class AdminAuthController extends Controller
{
    public function login(Request $request)
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $email = strtolower($validated['email']);
        $allowed = array_map('strtolower', config('optic.admin_emails', []));

        if ($allowed === [] || ! in_array($email, $allowed, true)) {
            abort(403, 'This email is not authorized for admin access');
        }

        $admin = AdminUser::query()
            ->where('email', $email)
            ->whereIn('role', ['admin', 'super_admin'])
            ->first();
        if (! $admin) {
            $defaultEmail = strtolower((string) config('optic.default_admin_email', ''));
            $defaultPassword = (string) config('optic.default_admin_password', '');
            if ($defaultEmail !== '' && $defaultPassword !== '' && $email === $defaultEmail) {
                $admin = AdminUser::create([
                    'email' => $defaultEmail,
                    'password' => Hash::make($defaultPassword),
                    'name' => 'VisionSecur Admin',
                    'role' => 'admin',
                    'refresh_token' => null,
                    'refresh_token_expires_at' => null,
                ]);
            }
        }

        if (! $admin || ! Hash::check($validated['password'], $admin->password)) {
            abort(401, 'Invalid credentials');
        }

        $tokens = $this->issueTokens($admin);

        return array_merge($tokens, [
            'admin' => $this->formatAdmin($admin),
        ]);
    }

    public function me(Request $request)
    {
        $admin = $request->user('admin_api');
        if (! $admin instanceof AdminUser) {
            abort(401);
        }

        return $this->formatAdmin($admin);
    }

    public function logout(Request $request)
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

    public function refresh(Request $request)
    {
        $validated = $request->validate([
            'adminId' => ['required', 'string'],
            'refreshToken' => ['required', 'string', 'min:32'],
        ]);

        /** @var AdminUser|null $admin */
        $admin = AdminUser::find($validated['adminId']);
        if (! $admin) {
            abort(401, 'Invalid refresh token');
        }

        if (
            ! $admin->refresh_token
            || ! $admin->refresh_token_expires_at
            || now()->greaterThan($admin->refresh_token_expires_at)
            || ! Hash::check($validated['refreshToken'], $admin->refresh_token)
        ) {
            abort(401, 'Refresh token expired or invalid');
        }

        $tokens = $this->issueTokens($admin);

        return response()->json(array_merge($tokens, [
            'admin' => $this->formatAdmin($admin),
        ]));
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
