<?php

namespace App\Support;

use App\Models\Product;

/**
 * Strict product image rules: only real files under frontend/public/images/products.
 */
final class ProductImageValidator
{
    /** @var list<string> */
    private const PLACEHOLDER_PATH_FRAGMENTS = [
        '/images/default-product.jpg',
        '/images/default/',
        '/images/placeholders/',
        '/images/generated/',
        '/images/categories/',
        'default-camera',
        'default-camera.svg',
        'placeholder',
        'unsplash.com',
        'placehold.co',
    ];

    public static function isPlaceholderOrDefaultPath(?string $path): bool
    {
        if (! is_string($path) || trim($path) === '') {
            return true;
        }

        $lower = strtolower(trim(str_replace('\\', '/', $path)));
        if (in_array($lower, ['default', 'null', 'none', 'n/a', 'placeholder'], true)) {
            return true;
        }

        foreach (self::PLACEHOLDER_PATH_FRAGMENTS as $fragment) {
            if (str_contains($lower, strtolower($fragment))) {
                return true;
            }
        }

        if (preg_match('#/images/products/[^/]+/default#i', $lower)) {
            return true;
        }

        return false;
    }

    public static function normalizePublicPath(?string $path): ?string
    {
        if (! is_string($path) || strlen($path) > 512) {
            return null;
        }

        if (self::isPlaceholderOrDefaultPath($path)) {
            return null;
        }

        $trimmed = ProductPublicImageLocator::normalizeProductImagePublicUrl(trim($path));
        if ($trimmed === '') {
            return null;
        }

        $public = ProductPublicImageLocator::publicPathFromUrl($trimmed) ?? (
            str_starts_with($trimmed, '/images/') ? $trimmed : null
        );
        if ($public === null) {
            return null;
        }

        if (self::isPlaceholderOrDefaultPath($public)) {
            return null;
        }

        if (! self::isUnderProductsCatalog($public)) {
            return null;
        }

        if (str_contains($public, '..')) {
            return null;
        }

        return $public;
    }

    public static function isUnderProductsCatalog(string $publicPath): bool
    {
        return (bool) preg_match(
            '#^/images/products/[a-z0-9._/-]+\.(jpg|jpeg|png|webp|svg|avif)$#i',
            $publicPath
        );
    }

    public static function fileExistsOnDisk(?string $publicPath): bool
    {
        $normalized = self::normalizePublicPath($publicPath);
        if ($normalized === null) {
            return false;
        }

        return ProductPublicImageLocator::existsPublicPath($normalized);
    }

    public static function resolveForProduct(Product $product): ?string
    {
        $candidates = [];

        $importKey = (string) ($product->import_asset_key ?? '');
        if (str_contains($importKey, '|')) {
            [$folder, $rel] = explode('|', $importKey, 2);
            $folder = trim(str_replace('\\', '/', $folder), '/');
            $rel = trim(str_replace('\\', '/', $rel), '/');
            $canonical = self::canonicalPathFromFolderAndRelative($folder, $rel);
            if ($canonical !== null) {
                return $canonical;
            }
        }

        $stored = self::normalizePublicPath((string) ($product->image_url ?? ''));
        if ($stored !== null) {
            $candidates[] = $stored;
        }

        foreach (ProductImagesList::coerce($product->images) as $item) {
            if (! is_string($item)) {
                continue;
            }
            $n = self::normalizePublicPath($item);
            if ($n !== null) {
                $candidates[] = $n;
            }
        }

        $fromName = ProductImagePaths::pathForProduct($product);
        if ($fromName !== null) {
            $candidates[] = $fromName;
        }

        $seen = [];
        foreach ($candidates as $path) {
            $canonical = self::canonicalizeExistingPath($path);
            if ($canonical === null || isset($seen[$canonical])) {
                continue;
            }
            $seen[$canonical] = true;
            if (self::fileExistsOnDisk($canonical)) {
                return $canonical;
            }
        }

        return null;
    }

    public static function canonicalPathFromFolderAndRelative(string $folderOnDisk, string $relativeInsideFolder): ?string
    {
        $folderOnDisk = trim(str_replace('\\', '/', $folderOnDisk), '/');
        $relativeInsideFolder = trim(str_replace('\\', '/', $relativeInsideFolder), '/');
        if ($folderOnDisk === '' || $relativeInsideFolder === '') {
            return null;
        }

        $basename = basename($relativeInsideFolder);
        $found = ProductPublicImageLocator::findRelativePathByBasenameUnderFolder($folderOnDisk, $basename);
        if ($found !== null) {
            return ProductPublicImageLocator::normalizeProductImagePublicUrl(
                '/images/products/'.$folderOnDisk.'/'.$found
            );
        }

        $try = '/images/products/'.$folderOnDisk.'/'.$relativeInsideFolder;

        return self::fileExistsOnDisk($try) ? self::normalizePublicPath($try) : null;
    }

    private static function canonicalizeExistingPath(string $publicPath): ?string
    {
        $normalized = self::normalizePublicPath($publicPath);
        if ($normalized === null) {
            return null;
        }

        if (! preg_match('#^/images/products/([^/]+)/(.+)$#', $normalized, $m)) {
            return $normalized;
        }

        return self::canonicalPathFromFolderAndRelative($m[1], $m[2]) ?? $normalized;
    }

    public static function isProductValid(Product $product): bool
    {
        return self::resolveForProduct($product) !== null;
    }

    public static function shouldDeleteProduct(Product $product): bool
    {
        return ! self::isProductValid($product);
    }

    /**
     * @return array{valid: bool, path: ?string, reason: ?string}
     */
    public static function validateForSave(Product $product): array
    {
        $path = self::resolveForProduct($product);
        if ($path === null) {
            $raw = trim((string) ($product->image_url ?? ''));

            return [
                'valid' => false,
                'path' => null,
                'reason' => $raw === ''
                    ? 'missing image'
                    : (self::isPlaceholderOrDefaultPath($raw) ? 'placeholder or default image' : 'image file not found on disk'),
            ];
        }

        return ['valid' => true, 'path' => $path, 'reason' => null];
    }
}
