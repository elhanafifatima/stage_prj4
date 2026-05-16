<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ config('app.name') }}</title>
</head>
<body style="margin:0;padding:24px;font-family:system-ui,-apple-system,sans-serif;background:#f5f5f5;color:#111827;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:12px;padding:32px;border:1px solid #e5e7eb;">
        <tr>
            <td>
                <p style="margin:0 0 16px;font-size:14px;color:#6b7280;">{{ config('app.name') }}</p>
                <p style="margin:0 0 8px;font-size:16px;color:#111827">Your password reset code is:</p>
                <p style="margin:16px 0;font-size:28px;font-weight:700;letter-spacing:0.2em;color:#2563eb;">{{ $code }}</p>
                <p style="margin:16px 0 0;font-size:14px;color:#4b5563;">
                    This code expires in {{ $expireMinutes }} minutes. If you did not request a reset, you can ignore this email.
                </p>
            </td>
        </tr>
    </table>
</body>
</html>
