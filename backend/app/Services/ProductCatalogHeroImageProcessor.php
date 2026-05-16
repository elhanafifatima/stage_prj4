<?php

namespace App\Services;

use RuntimeException;

/**
 * Center-crops to square and exports JPEG for ecommerce (GD).
 */
final class ProductCatalogHeroImageProcessor
{
    public function __construct(
        private int $outputEdge,
        private int $jpegQuality,
    ) {}

    /**
     * @param  non-empty-string  $binary  PNG or JPEG bytes
     * @return non-empty-string JPEG bytes
     */
    public function toSquareJpeg(string $binary): string
    {
        if (! function_exists('imagecreatefromstring')) {
            throw new RuntimeException('PHP GD extension required for image processing.');
        }

        $srcIm = @imagecreatefromstring($binary);
        if ($srcIm === false) {
            throw new RuntimeException('Could not decode source image.');
        }

        $sw = imagesx($srcIm);
        $sh = imagesy($srcIm);
        if ($sw < 1 || $sh < 1) {
            imagedestroy($srcIm);
            throw new RuntimeException('Invalid source dimensions.');
        }

        $side = min($sw, $sh);
        $sx = (int) (($sw - $side) / 2);
        $sy = (int) (($sh - $side) / 2);

        $edge = max(256, min(2048, $this->outputEdge));
        $dst = imagecreatetruecolor($edge, $edge);
        if ($dst === false) {
            imagedestroy($srcIm);
            throw new RuntimeException('imagecreatetruecolor failed.');
        }

        imagecopyresampled($dst, $srcIm, 0, 0, $sx, $sy, $edge, $edge, $side, $side);
        imagedestroy($srcIm);

        ob_start();
        imagejpeg($dst, null, max(60, min(95, $this->jpegQuality)));
        $jpeg = ob_get_clean();
        imagedestroy($dst);

        if (! is_string($jpeg) || $jpeg === '') {
            throw new RuntimeException('JPEG encode failed.');
        }

        return $jpeg;
    }
}
