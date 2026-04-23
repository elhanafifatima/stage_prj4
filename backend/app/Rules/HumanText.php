<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * Rejects numeric-only or letter-free strings for names, messages, and similar fields.
 */
final class HumanText implements ValidationRule
{
    public function __construct(
        private int $minLetters = 2,
    ) {}

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value)) {
            return;
        }

        $t = trim($value);
        if ($t === '') {
            return;
        }

        $letterCount = preg_match_all('/\p{L}/u', $t);
        if ($letterCount < $this->minLetters) {
            $fail('This field must contain real words (at least '.$this->minLetters.' letters), not only numbers or symbols.');
        }

        if (preg_match('/^[\d\s\-\.\,\/\'’]+$/u', $t)) {
            $fail('This field cannot consist of numbers only.');
        }
    }
}
