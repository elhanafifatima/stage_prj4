<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class PhoneDigits implements ValidationRule
{
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value)) {
            $fail('The :attribute must be a string of 9–12 digits.');

            return;
        }

        $digits = preg_replace('/\D+/', '', $value) ?? '';
        if (strlen($digits) < 9 || strlen($digits) > 12) {
            $fail('The :attribute must contain between 9 and 12 digits (numbers only).');
        }
    }
}
