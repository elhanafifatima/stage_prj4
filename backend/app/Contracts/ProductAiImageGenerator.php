<?php

namespace App\Contracts;

interface ProductAiImageGenerator
{
    /**
     * @return non-empty-string raw image bytes (PNG or JPEG) from the provider
     */
    public function generate(string $prompt): string;
}
