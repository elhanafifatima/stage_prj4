<?php

namespace App\Services;

use App\Contracts\ProductAiImageGenerator;
use RuntimeException;

/**
 * Local deterministic placeholder when PRODUCT_AI_IMAGE_PROVIDER=stub (no API costs).
 */
final class StubProductAiImageGenerator implements ProductAiImageGenerator
{
    public function __construct(
        private int $size = 512,
    ) {}

    public function generate(string $prompt): string
    {
        if (! function_exists('imagecreatetruecolor')) {
            throw new RuntimeException('PHP GD extension required for stub image generator.');
        }

        $n = max(256, min(1024, $this->size));
        $im = imagecreatetruecolor($n, $n);
        if ($im === false) {
            throw new RuntimeException('imagecreatetruecolor failed.');
        }

        $seed = crc32($prompt) & 0xFFFFFF;
        $r = ($seed >> 16) & 0xFF;
        $g = ($seed >> 8) & 0xFF;
        $b = $seed & 0xFF;
        $bg = imagecolorallocate($im, min(255, $r + 40), min(255, $g + 40), min(255, $b + 60));
        imagefilledrectangle($im, 0, 0, $n, $n, $bg);

        $fg = imagecolorallocate($im, 40, 44, 52);
        $label = 'AI stub — set PRODUCT_AI_IMAGE_PROVIDER=openai';
        imagestring($im, 5, 12, (int) ($n / 2 - 20), substr($label, 0, 38), $fg);

        ob_start();
        imagepng($im);
        $png = ob_get_clean();
        imagedestroy($im);
        if (! is_string($png) || $png === '') {
            throw new RuntimeException('Stub PNG encode failed.');
        }

        return $png;
    }
}
