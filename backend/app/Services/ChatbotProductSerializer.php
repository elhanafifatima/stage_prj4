<?php

namespace App\Services;

use App\Models\Product;
use App\Support\ProductImagePaths;
use App\Support\ProductImageResolver;
use App\Support\ProductImagesList;
use App\Support\ProductPublicImageLocator;
use Illuminate\Support\Str;

/**
 * Shared product JSON for chatbot catalog API and post-proxy enrichment (Flask → Laravel).
 */
final class ChatbotProductSerializer
{
    public function __construct(
        private readonly ProductImageResolver $imageResolver,
    ) {}

    public function resetRotationState(): void
    {
        $this->imageResolver->resetRotationState();
    }

    /**
     * @return array<string, mixed>
     */
    public function serialize(Product $p, int $position): array
    {
        $raw = $p->toArray();
        $named = ProductImagePaths::pathForProduct($p);
        $categoryKey = (string) ($raw['category_key'] ?? $raw['catalog_category'] ?? Str::slug((string) ($raw['category'] ?? 'uncategorized'), '_'));
        $categoryLabel = (string) ($raw['category'] ?? '');
        $displayCategory = (string) ($p->category ?? $categoryLabel ?? '');

        $storedRaw = trim((string) ($raw['image_url'] ?? $p->image_url ?? ''));
        $storedNorm = ProductPublicImageLocator::normalizeProductImagePublicUrl($storedRaw);
        $resolvedLocal = '';
        if ($storedNorm !== '' && Product::imageUrlPassesPolicy($storedNorm)) {
            $resolvedLocal = ProductPublicImageLocator::resolveToExistingPublicUrl($storedNorm, $p) ?? '';
            if ($resolvedLocal !== '' && ! ProductPublicImageLocator::exists($resolvedLocal)) {
                $resolvedLocal = '';
            }
        }

        if ($resolvedLocal !== '') {
            $resolved = str_starts_with($resolvedLocal, 'http://') || str_starts_with($resolvedLocal, 'https://')
                ? $resolvedLocal
                : $this->absoluteUrlForPublicPath(ProductPublicImageLocator::publicPathFromUrl($resolvedLocal) ?? $resolvedLocal);
        } elseif ($named !== null && ProductPublicImageLocator::exists($named) && Product::imageUrlPassesPolicy($named)) {
            $resolved = $this->absoluteUrlForPublicPath($named);
        } else {
            $imageUrl = trim((string) ($p->image_url ?? $raw['image'] ?? $raw['imageUrl'] ?? ''));
            $imageUrlNorm = ProductPublicImageLocator::normalizeProductImagePublicUrl($imageUrl);
            if ($imageUrlNorm !== '' && Product::imageUrlPassesPolicy($imageUrlNorm)) {
                $fixed = ProductPublicImageLocator::resolveToExistingPublicUrl($imageUrlNorm, $p) ?? '';
                if ($fixed !== '' && ProductPublicImageLocator::exists($fixed)) {
                    $resolved = str_starts_with($fixed, 'http://') || str_starts_with($fixed, 'https://')
                        ? $fixed
                        : $this->absoluteUrlForPublicPath(ProductPublicImageLocator::publicPathFromUrl($fixed) ?? $fixed);
                } else {
                    $resolved = $this->resolveFallbackImage($p, $categoryKey, $categoryLabel, $position);
                }
            } else {
                $resolved = $this->resolveFallbackImage($p, $categoryKey, $categoryLabel, $position);
            }
        }

        $desc = $p->description ?? '';
        $desc = is_string($desc) ? $desc : '';

        $imagePaths = ProductImagesList::coerce($raw['images'] ?? $p->images ?? []);
        if ($resolvedLocal !== '' && ! in_array($resolvedLocal, $imagePaths, true)) {
            array_unshift($imagePaths, $resolvedLocal);
        } elseif ($named !== null && ProductPublicImageLocator::exists($named) && Product::imageUrlPassesPolicy($named) && ! in_array($named, $imagePaths, true)) {
            array_unshift($imagePaths, $named);
        }
        if ($imagePaths === []) {
            $fallback = trim((string) ($p->image_url ?? ''));
            if ($fallback !== '') {
                $imagePaths = [$fallback];
            }
        }
        $imagesAbsolute = array_values(array_filter(array_map(
            fn (string $path) => $this->absoluteImageValue($path),
            $imagePaths
        )));

        return [
            'id' => (string) $p->_id,
            'name' => (string) ($p->name ?? 'Product'),
            'sku' => $p->sku !== null ? (string) $p->sku : null,
            'price' => (float) ($p->price ?? 0),
            'stock_quantity' => (int) ($p->stock_quantity ?? 0),
            'stock' => (int) ($p->stock_quantity ?? 0),
            'image' => $resolved,
            'image_url' => $resolved,
            'images' => $imagesAbsolute !== [] ? $imagesAbsolute : [$resolved],
            'image_name' => $p->image_name !== null && $p->image_name !== '' ? (string) $p->image_name : null,
            'catalog_category' => isset($raw['catalog_category']) ? (string) $raw['catalog_category'] : null,
            'category' => $displayCategory,
            'description' => $desc,
        ];
    }

    /**
     * When Flask returns a row that does not match a Product document, still emit usable absolute URLs.
     *
     * @param  array<string, mixed>  $row
     * @return array<string, mixed>
     */
    public function fromLooseRow(array $row, int $position): array
    {
        $name = trim((string) ($row['name'] ?? 'Product'));
        $sku = isset($row['sku']) && $row['sku'] !== null && $row['sku'] !== '' ? (string) $row['sku'] : null;
        $price = (float) ($row['price'] ?? 0);
        $stock = (int) ($row['stock_quantity'] ?? $row['stock'] ?? 0);
        $category = trim((string) ($row['category'] ?? ''));
        $desc = trim((string) ($row['description'] ?? ''));
        $id = trim((string) ($row['id'] ?? ''));

        $imageUrl = trim((string) ($row['image'] ?? $row['image_url'] ?? ''));
        $resolved = $this->absoluteImageValue($imageUrl);

        $paths = ProductImagesList::coerce($row['images'] ?? []);
        if ($paths === []) {
            $single = trim((string) ($row['image_url'] ?? $row['image'] ?? ''));
            if ($single !== '') {
                $paths = [$single];
            }
        }
        $imagesAbsolute = array_values(array_filter(array_map(
            fn (string $path) => $this->absoluteImageValue($path),
            $paths
        )));

        return [
            'id' => $id !== '' ? $id : 'row_'.$position,
            'name' => $name,
            'sku' => $sku,
            'price' => $price,
            'stock_quantity' => $stock,
            'stock' => $stock,
            'image' => $resolved,
            'image_url' => $resolved,
            'images' => $imagesAbsolute !== [] ? $imagesAbsolute : [$resolved],
            'image_name' => isset($row['image_name']) && $row['image_name'] !== '' ? (string) $row['image_name'] : null,
            'catalog_category' => isset($row['catalog_category']) ? (string) $row['catalog_category'] : null,
            'category' => $category,
            'description' => $desc,
        ];
    }

    private function resolveFallbackImage(Product $p, string $categoryKey, string $categoryLabel, int $position): string
    {
        $path = $this->imageResolver->resolve($p, $categoryKey, $categoryLabel, $position, true);

        return $this->absoluteUrlForPublicPath($path);
    }

    private function absoluteImageValue(string $raw): ?string
    {
        $imageUrl = trim($raw);
        $lower = strtolower($imageUrl);
        if ($imageUrl === '' || str_contains($lower, 'placehold.co') || str_contains($lower, 'unsplash.com')) {
            return $this->absoluteUrlForPublicPath('/images/default-product.jpg');
        }
        if (str_starts_with($imageUrl, 'http://') || str_starts_with($imageUrl, 'https://')) {
            return $imageUrl;
        }
        if (str_starts_with($imageUrl, '/')) {
            return $this->absoluteUrlForPublicPath($imageUrl);
        }

        return $this->absoluteUrlForPublicPath('/'.$imageUrl);
    }

    private function absoluteUrlForPublicPath(string $path): string
    {
        $base = rtrim((string) config('app.url', 'http://127.0.0.1:8000'), '/');
        $path = str_starts_with($path, '/') ? $path : '/'.$path;

        return $base.$path;
    }

    /**
     * Match a loose Flask/Mongo row to a Laravel Product when possible; otherwise normalize URLs only.
     *
     * @param  array<string, mixed>  $row
     * @return array<string, mixed>
     */
    public function matchOrSerialize(array $row, int $position): array
    {
        $name = trim((string) ($row['name'] ?? ''));
        $sku = trim((string) ($row['sku'] ?? ''));
        $product = null;
        if ($sku !== '') {
            $product = Product::query()->where('sku', $sku)->first();
        }
        if (! $product && $name !== '') {
            $product = Product::query()->where('name', $name)->first();
        }

        if ($product instanceof Product) {
            return $this->serialize($product, $position);
        }

        return $this->fromLooseRow($row, $position);
    }
}
