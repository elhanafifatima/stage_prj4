<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PasswordResetCode;
use App\Models\User;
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

        $email = strtolower(trim((string) $validated['email']));
        $user = User::query()->where('email', $email)->first();
        if (! $user) {
            return response()->json(['message' => 'If this email exists, a verification code was sent.']);
        }

        if (! $this->isMailTransportReady()) {
            Log::error('Password reset mail transport is not configured for real delivery.', [
                'mailer' => (string) config('mail.default'),
                'host' => (string) config('mail.mailers.smtp.host'),
                'port' => (string) config('mail.mailers.smtp.port'),
            ]);

            return response()->json([
                'message' => 'Password reset email service is not configured. Configure SMTP in backend/.env.',
            ], 503);
        }

        PasswordResetCode::query()->where('email', $email)->whereNull('used_at')->delete();

        $code = (string) random_int(100000, 999999);
        PasswordResetCode::create([
            'email' => $email,
            'code_hash' => Hash::make($code),
            'expires_at' => now()->addMinutes((int) env('PASSWORD_RESET_CODE_EXPIRE_MINUTES', 15)),
            'used_at' => null,
            'attempts' => 0,
        ]);

        try {
            Mail::raw(
                "Your VisionSecur password reset code is: {$code}\n\nThis code expires in 15 minutes.",
                function ($message) use ($email) {
                    $message->to($email)->subject('VisionSecur Password Reset Code');
                }
            );
        } catch (\Throwable $e) {
            Log::error('Password reset mail send failed.', [
                'email' => $email,
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'message' => 'We could not send the verification code. Please try again later.',
            ], 502);
        }

        Log::info('Password reset code sent.', ['email' => $email]);

        return response()->json(['message' => 'If this email exists, a verification code was sent.']);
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

        $email = strtolower(trim((string) $validated['email']));
        $row = PasswordResetCode::query()
            ->where('email', $email)
            ->whereNull('used_at')
            ->orderByDesc('created_at')
            ->first();

        if (! $row || ! $row->expires_at || now()->greaterThan($row->expires_at) || ! Hash::check($validated['code'], (string) $row->code_hash)) {
            abort(422, 'Invalid or expired verification code.');
        }

        $user = User::query()->where('email', $email)->first();
        if (! $user) {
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
            return false;
        }

        if ($defaultMailer !== 'smtp') {
            return true;
        }

        $host = strtolower(trim((string) config('mail.mailers.smtp.host', '')));
        $port = (int) config('mail.mailers.smtp.port', 0);
        $username = trim((string) config('mail.mailers.smtp.username', ''));
        $password = trim((string) config('mail.mailers.smtp.password', ''));

        if ($host === '' || $port <= 0 || $username === '' || $password === '') {
            return false;
        }

        if (in_array($host, ['127.0.0.1', 'localhost'], true)) {
            return false;
        }

        return true;
    }
}
