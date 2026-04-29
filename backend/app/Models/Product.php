<?php

namespace App\Models;

use Illuminate\Validation\ValidationException;
use MongoDB\Laravel\Eloquent\Model;

class Product extends Model
{
    protected $connection = 'mongodb';

    protected $collection = 'products';

    public function __construct(array $attributes = [])
    {
        parent::__construct($attributes);
        $this->collection = (string) env('MONGODB_PRODUCTS_COLLECTION', 'products');
    }

    protected $fillable = [
        'sku',
        'model',
        'name',
        'short_description',
        'description',
        'price',
        'category_id',
        'category_key',
        'category',
        'images',
        'image_url',
        'image_filename',
        'specs',
        'stock',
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
            'images' => 'array',
            'specs' => 'array',
            'stock' => 'integer',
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

            $images = is_array($product->images) ? $product->images : [];
            $images = array_values(array_filter(array_map(static fn ($u) => is_string($u) ? trim($u) : '', $images)));
            if ($product->image_url && ! in_array($product->image_url, $images, true)) {
                array_unshift($images, $product->image_url);
            }
            if ($images !== []) {
                $product->image_url = $images[0];
            }
            $product->images = $images;

            if (! is_numeric($product->stock) && is_numeric($product->stock_quantity)) {
                $product->stock = (int) $product->stock_quantity;
            }
            if (! is_numeric($product->stock_quantity) && is_numeric($product->stock)) {
                $product->stock_quantity = (int) $product->stock;
            }

            if (! self::imageUrlPassesPolicy($product->image_url)) {
                throw ValidationException::withMessages([
                    'image_url' => [__('A valid local product image path is required.')],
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

        if (str_starts_with($trimmed, '/images/products/')) {
            return (bool) preg_match('/^\/images\/products\/[a-z0-9._-]+\/[a-z0-9._-]+\.(jpg|jpeg|png|webp|svg|avif)$/i', $trimmed);
        }

        if ($trimmed === '/images/default-product.jpg') {
            return true;
        }

        if (str_starts_with($trimmed, '/images/categories/')) {
            return (bool) preg_match('/^\/images\/categories\/[a-z0-9._-]+\/[a-z0-9._-]+\.(jpg|jpeg|png|webp|svg|avif)$/i', $trimmed);
        }

        if (str_starts_with($trimmed, '/images/generated/')) {
            return (bool) preg_match('/^\/images\/generated\/[a-z0-9._-]+\.(jpg|jpeg|png|webp|svg)$/i', $trimmed);
        }

        if (str_starts_with($trimmed, '/images/default/')) {
            return (bool) preg_match('/^\/images\/default\/[a-z0-9._-]+\.(jpg|jpeg|png|webp|svg|avif)$/i', $trimmed);
        }

        if (filter_var($trimmed, FILTER_VALIDATE_URL) === false) {
            return false;
        }

        return str_starts_with($lower, 'https://') || str_starts_with($lower, 'http://');
    }
}
