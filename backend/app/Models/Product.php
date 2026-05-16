<?php

namespace App\Models;

use App\Support\ProductImagePaths;
use App\Support\ProductImageValidator;
use App\Support\ProductImagesList;
use App\Support\ProductPublicImageLocator;
use Illuminate\Database\Eloquent\Casts\Attribute;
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
        'image_name',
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
        'slug',
        'import_asset_key',
        'brand',
        'rating',
        'catalog_sort_order',
        'warehouse',
        'warehouse_row',
        'warehouse_section',
        'status',
    ];

    public function category()
    {
        return $this->belongsTo(Category::class, 'category_id');
    }

    protected function casts(): array
    {
        return [
            'price' => 'float',
            'specs' => 'array',
            'stock' => 'integer',
            'stock_quantity' => 'integer',
            'rating' => 'float',
            'catalog_sort_order' => 'integer',
            'sort_order' => 'integer',
        ];
    }

    /**
     * Always expose `images` as a real array (never a JSON string).
     * Do not customize `set`: MongoDB Eloquent can incorrectly flatten array values onto the root document.
     *
     * @return Attribute<list<string>, never>
     */
    protected function images(): Attribute
    {
        return Attribute::make(
            get: fn (mixed $value) => ProductImagesList::coerce($value),
        );
    }

    protected static function booted(): void
    {
        static::saving(function (Product $product): void {
            $raw = $product->image_url;
            if (is_string($raw) && strtolower(trim($raw)) === 'default') {
                $product->image_url = null;
            }
            if (is_string($product->image_url) && trim($product->image_url) !== '') {
                $product->image_url = ProductPublicImageLocator::normalizeProductImagePublicUrl($product->image_url);
            }

            $imgName = trim((string) ($product->image_name ?? ''));
            if ($imgName !== '') {
                $product->image_name = basename(str_replace('\\', '/', $imgName));
            } elseif (is_string($product->image_url) && str_starts_with(trim($product->image_url), '/images/products/')) {
                $path = trim($product->image_url);
                if (! ProductPublicImageLocator::productImagePathIsNested($path)) {
                    $base = basename(parse_url($path, PHP_URL_PATH) ?? $path);
                    if ($base !== '' && $base !== '.' && $base !== '..') {
                        $product->image_name = ProductImagePaths::sanitizeBasename($base);
                    }
                }
            }

            if (trim((string) ($product->image_name ?? '')) !== '') {
                $currentUrl = trim((string) ($product->image_url ?? ''));
                if ($currentUrl === '' || ! ProductPublicImageLocator::productImagePathIsNested($currentUrl)) {
                    $product->image_url = ProductImagePaths::pathForProduct($product);
                }
            }

            $images = ProductImagesList::coerce($product->images);
            if ($product->image_url && ! in_array($product->image_url, $images, true)) {
                array_unshift($images, $product->image_url);
            }
            $product->images = $images;

            $resolved = ProductImageValidator::resolveForProduct($product);
            if ($resolved !== null) {
                $product->image_url = $resolved;
                $product->images = [$resolved];
            }

            if (! is_numeric($product->stock) && is_numeric($product->stock_quantity)) {
                $product->stock = (int) $product->stock_quantity;
            }
            if (! is_numeric($product->stock_quantity) && is_numeric($product->stock)) {
                $product->stock_quantity = (int) $product->stock;
            }

            if (trim((string) ($product->image_name ?? '')) !== '' && ! ProductImagePaths::imageNamePassesPolicy((string) $product->image_name)) {
                throw ValidationException::withMessages([
                    'image_name' => [__('The image name must be a safe file name with a supported extension.')],
                ]);
            }

            $validation = ProductImageValidator::validateForSave($product);
            if (! $validation['valid']) {
                throw ValidationException::withMessages([
                    'image_url' => [__('A real product image file under /images/products/ is required.').' '.($validation['reason'] ?? '')],
                ]);
            }

            $product->image_url = $validation['path'];
            $product->images = [$validation['path']];
        });
    }

    public static function imageUrlPassesPolicy(?string $url): bool
    {
        return ProductImageValidator::fileExistsOnDisk(is_string($url) ? $url : null);
    }
}
