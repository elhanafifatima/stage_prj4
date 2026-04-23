<?php

namespace App\Support;

use App\Models\Product;

/**
 * Read product fields from MongoDB documents (supports legacy key names).
 */
final class ProductDocumentFields
{
    /**
     * @param  array<string, mixed>  $raw
     */
    private static function pickString(array $raw, array $keys): string
    {
        foreach ($keys as $key) {
            if (! isset($raw[$key])) {
                continue;
            }
            $v = $raw[$key];
            if (is_string($v)) {
                $t = trim($v);

                return $t;
            }
        }

        return '';
    }

    public static function name(Product $product): string
    {
        return self::pickString($product->toArray(), ['name', 'product_name', 'title', 'Product']);
    }

    public static function sku(Product $product): string
    {
        return self::pickString($product->toArray(), ['sku', 'SKU', 'product_code', 'Order ID']);
    }

    public static function category(Product $product): string
    {
        return self::pickString($product->toArray(), ['category', 'Category']);
    }

    public static function catalogCategory(Product $product): string
    {
        return self::pickString($product->toArray(), ['catalog_category']);
    }

    /**
     * First HTTPS image URL found on the document.
     */
    public static function imageUrl(Product $product): ?string
    {
        $raw = $product->toArray();
        foreach (['image_url', 'image', 'imageUrl', 'thumbnail_url', 'Image'] as $k) {
            $t = self::pickString($raw, [$k]);
            if ($t !== '' && str_starts_with(strtolower($t), 'http')) {
                return $t;
            }
        }

        return null;
    }
}
