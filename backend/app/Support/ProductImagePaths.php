<?php

namespace App\Support;

use App\Models\Product;

/**
 * Maps catalog categories to public/images/products/{folder} and builds paths from image_name (basename only).
 */
final class ProductImagePaths
{
    /** @var array<string, string> catalog_category / category_key => kebab folder under /images/products */
    private const CATEGORY_FOLDER = [
        'surveillance_cameras' => 'surveillance-cameras',
        /** Nav slug `cine_lenses` shares the cinema-lenses asset folder. */
        'cine_lenses' => 'cinema-lenses',
        'cinema_lenses' => 'cinema-lenses',
        'sensor_modules' => 'sensor-modules',
        // Prefer config `catalog_to_folder` for disk layout (e.g. storage_devices vs storage-devices).
        'storage_devices' => 'storage_devices',
        'access_control' => 'access_control',
        'dvr_nvr_systems' => 'dvr_nvr_systems',
        'networking_equipment' => 'networking_equipment',
    ];

    public static function folderSlugFromProduct(Product $product): string
    {
        $key = (string) ($product->catalog_category ?? $product->category_key ?? $product->category_id ?? '');

        return self::folderSlugFromCategoryKey($key);
    }

    /**
     * @param  array<string, mixed>  $raw  Product row (e.g. toArray)
     */
    public static function folderSlugFromRaw(array $raw): string
    {
        $key = (string) ($raw['catalog_category'] ?? $raw['category_key'] ?? $raw['category_id'] ?? '');

        return self::folderSlugFromCategoryKey($key);
    }

    public static function folderSlugFromCategoryKey(string $key): string
    {
        $k = strtolower(trim(str_replace([' ', '-'], '_', $key)));
        $merged = array_merge(self::CATEGORY_FOLDER, (array) config('product_catalog.catalog_to_folder', []));
        if ($k !== '' && isset($merged[$k])) {
            return (string) $merged[$k];
        }
        if ($k !== '') {
            return str_replace('_', '-', $k);
        }

        return 'surveillance-cameras';
    }

    /**
     * Resolve catalog_category from a subdirectory name under public/images/products.
     */
    public static function catalogCategoryFromImageFolder(string $folderOnDisk): string
    {
        $folderOnDisk = trim($folderOnDisk, '/');
        $map = (array) config('product_catalog.folder_to_catalog', []);
        if ($folderOnDisk !== '' && isset($map[$folderOnDisk])) {
            return (string) $map[$folderOnDisk];
        }

        $guess = strtolower(str_replace([' ', '.'], '_', $folderOnDisk));

        return str_replace('-', '_', $guess);
    }

    public static function sanitizeBasename(string $name): string
    {
        $name = trim($name);
        $name = str_replace(['\\', '/'], '', $name);
        $base = basename($name);
        $clean = preg_replace('/[^a-zA-Z0-9._-]+/', '-', $base) ?? '';
        $clean = trim($clean, '-.');

        return $clean;
    }

    public static function publicPath(string $folderSlug, string $basename): string
    {
        $folder = trim($folderSlug, '/');
        $file = self::sanitizeBasename($basename);

        return '/images/products/'.$folder.'/'.$file;
    }

    public static function pathForProduct(Product $product): ?string
    {
        $name = trim((string) ($product->image_name ?? ''));
        if ($name === '') {
            return null;
        }

        return self::publicPath(self::folderSlugFromProduct($product), $name);
    }

    public static function imageNamePassesPolicy(?string $name): bool
    {
        if (! is_string($name)) {
            return false;
        }
        $n = self::sanitizeBasename($name);
        if ($n === '' || str_contains($n, '/') || str_contains($n, '\\')) {
            return false;
        }

        return (bool) preg_match('/^[a-z0-9][a-z0-9._-]*\.(jpg|jpeg|png|webp|svg|avif)$/i', $n);
    }
}
