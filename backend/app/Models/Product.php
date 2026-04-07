<?php

namespace App\Models;

use Illuminate\Validation\ValidationException;
use MongoDB\Laravel\Eloquent\Model;

class Product extends Model
{
    protected $connection = 'mongodb';

    protected $collection = 'products';

    protected $fillable = [
        'sku',
        'name',
        'description',
        'price',
        'category',
        'image_url',
        'stock_quantity',
        'section',
        'badge',
        'spec_line',
        'spec_detail',
        'icon',
        'sort_order',
        'catalog_category',
        'brand',
        'rating',
        'catalog_sort_order',
        'warehouse',
        'warehouse_row',
        'warehouse_section',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'float',
            'stock_quantity' => 'integer',
            'rating' => 'float',
            'catalog_sort_order' => 'integer',
            'sort_order' => 'integer',
        ];
    }

    protected static function booted(): void
    {
        static::saving(function (Product $product): void {
            $raw = $product->image_url;
            if (is_string($raw) && strtolower(trim($raw)) === 'default') {
                $product->image_url = null;
            }

            if (! self::imageUrlPassesPolicy($product->image_url)) {
                throw ValidationException::withMessages([
                    'image_url' => [__('A valid HTTPS image URL is required.')],
                ]);
            }
        });
    }

    public static function imageUrlPassesPolicy(?string $url): bool
    {
        if (! is_string($url)) {
            return false;
        }

        $trimmed = trim($url);
        if ($trimmed === '') {
            return false;
        }

        $lower = strtolower($trimmed);
        if (in_array($lower, ['default', 'null', 'none', 'placeholder', 'n/a'], true)) {
            return false;
        }

        if (filter_var($trimmed, FILTER_VALIDATE_URL) === false) {
            return false;
        }

        return str_starts_with($lower, 'https://');
    }
}
