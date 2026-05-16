<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class PasswordResetCodeMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $code,
        public int $expireMinutes,
    ) {}

    public function envelope(): Envelope
    {
        $app = (string) config('app.name', 'SecurLed');
    
        return new Envelope(
            subject: $app.' — password reset code',
        );
    }
    public function content(): Content
    {
        return new Content(
            view: 'mail.password-reset-code',
            with: [
                'code' => $this->code,
                'expireMinutes' => $this->expireMinutes,
            ],
        );
    }
}
