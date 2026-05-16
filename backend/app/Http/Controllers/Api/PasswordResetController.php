<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\PasswordResetCodeMail;
use App\Models\PasswordResetCode;
use App\Support\StorefrontUserLookup;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class PasswordResetController extends Controller
{
    public function requestCode(Request $request)
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:255'],
        ]);

        $rawEmail = trim((string) $validated['email']);
        $email = strtolower($rawEmail);
        $user = StorefrontUserLookup::findByEmail($email, (string) $validated['email']);
        $role = strtolower(trim((string) ($user?->role ?? '')));
        $isStorefront = $user && ! in_array($role, ['admin', 'super_admin'], true);
        if (! $isStorefront) {
            return response()->json([
                'message' => 'No store account exists for this email address. Check the spelling or create an account first.',
            ], 422);
        }

        if (! $this->isMailTransportReady()) {
            Log::error('Password reset mail transport is not ready.', [
                'mailer' => (string) config('mail.default'),
                'host' => (string) config('mail.mailers.smtp.host'),
                'port' => (string) config('mail.mailers.smtp.port'),
                'from_configured' => (string) config('mail.from.address', '') !== '',
            ]);

            return response()->json([
                'message' => 'Password reset email is not configured. Set MAIL_MAILER=smtp, Gmail app password in MAIL_PASSWORD, MAIL_FROM_ADDRESS (same as MAIL_USERNAME for Gmail), and CACHE_STORE=file when using MongoDB.',
            ], 503);
        }

        $expireMinutes = max(5, min(120, (int) env('PASSWORD_RESET_CODE_EXPIRE_MINUTES', 15)));

        PasswordResetCode::query()->where('email', $email)->whereNull('used_at')->delete();

        $code = (string) random_int(100000, 999999);
        PasswordResetCode::create([
            'email' => $email,
            'code_hash' => Hash::make($code),
            'expires_at' => now()->addMinutes($expireMinutes),
            'used_at' => null,
            'attempts' => 0,
        ]);

        $appName = (string) config('app.name', 'SecurLed');

        try {
            Mail::to((string) ($user->email ?? $email))->send(new PasswordResetCodeMail($code, $expireMinutes));
        } catch (\Throwable $e) {
            $prev = $e->getPrevious();
            Log::error('Password reset mail send failed.', [
                'email' => $email,
                'exception' => $e::class,
                'error' => $e->getMessage(),
                'previous' => $prev ? $prev::class.' — '.$prev->getMessage() : null,
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'message' => 'We could not send the verification code. The server logged the SMTP error — check MAIL_* settings and Gmail app password.',
            ], 502);
        }

        $mailer = (string) config('mail.default', 'log');
        Log::info('Password reset code sent.', [
            'email' => $email,
            'mailer' => $mailer,
            'hint' => in_array($mailer, ['log', 'array'], true) ? 'Mail body (including code) is in storage/logs when using log/array driver.' : null,
        ]);

        return response()->json([
            'message' => 'A verification code was sent to your email address.',
        ]);
    }

    public function verifyCode(Request $request)
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'code' => ['required', 'digits:6'],
        ]);

        $email = strtolower(trim((string) $validated['email']));
        $row = PasswordResetCode::query()
            ->where('email', $email)
            ->whereNull('used_at')
            ->orderByDesc('created_at')
            ->first();

        if (! $row || ! $row->expires_at || now()->greaterThan($row->expires_at) || ! Hash::check($validated['code'], (string) $row->code_hash)) {
            abort(422, 'Invalid or expired verification code.');
        }

        return response()->json(['message' => 'Code verified']);
    }

    public function resetPassword(Request $request)
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'code' => ['required', 'digits:6'],
            'password' => ['required', 'string', 'min:8', 'max:120'],
        ]);

        $rawEmail = trim((string) $validated['email']);
        $email = strtolower($rawEmail);
        $row = PasswordResetCode::query()
            ->where('email', $email)
            ->whereNull('used_at')
            ->orderByDesc('created_at')
            ->first();

        if (! $row || ! $row->expires_at || now()->greaterThan($row->expires_at) || ! Hash::check($validated['code'], (string) $row->code_hash)) {
            abort(422, 'Invalid or expired verification code.');
        }

        $user = StorefrontUserLookup::findByEmail($email, (string) $validated['email']);
        $role = strtolower(trim((string) ($user?->role ?? '')));
        $isStorefront = $user && ! in_array($role, ['admin', 'super_admin'], true);
        if (! $isStorefront) {
            abort(404, 'User not found.');
        }

        $user->password = Hash::make($validated['password']);
        $user->refresh_token = null;
        $user->refresh_token_expires_at = null;
        $user->save();

        $row->used_at = now();
        $row->save();

        return response()->json(['message' => 'Password updated successfully.']);
    }

    private function isMailTransportReady(): bool
    {
        $defaultMailer = (string) config('mail.default', 'log');
        if ($defaultMailer === 'log' || $defaultMailer === 'array') {
            return true;
        }

        if ($defaultMailer !== 'smtp') {
            return true;
        }

        $host = strtolower(trim((string) config('mail.mailers.smtp.host', '')));
        $port = (int) config('mail.mailers.smtp.port', 0);
        $username = trim((string) config('mail.mailers.smtp.username', ''));
        $password = trim((string) config('mail.mailers.smtp.password', ''));
        $from = trim((string) config('mail.from.address', ''));
        if ($from === '') {
            $from = trim((string) config('mail.mailers.smtp.username', ''));
        }

        if ($host === '' || $port <= 0 || $username === '' || $password === '' || $from === '') {
            return false;
        }

        if (in_array($host, ['127.0.0.1', 'localhost'], true) && ! filter_var((string) env('MAIL_ALLOW_LOCALHOST', false), FILTER_VALIDATE_BOOLEAN)) {
            return false;
        }

        return true;
    }
}
