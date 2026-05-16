<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Support\ProductImagePaths;
use App\Support\ProductImagesList;
use App\Support\ProductPublicImageLocator;

class CatalogController extends Controller
{
    /**
     * All products that appear in the Digital Flagship catalog (have catalog_category).
     */
    public function index()
    {
        $cap = max(1, (int) config('securled.catalog_max_products', 60));

        return Product::query()
            ->whereNotNull('catalog_category')
            ->orderBy('catalog_sort_order')
            ->limit($cap)
            ->get()
            ->map(fn (Product $p) => $this->transform($p));
    }

    private function transform(Product $p): array
    {
        $cand = trim((string) ($p->image_url ?? ''));
        if ($cand !== '' && Product::imageUrlPassesPolicy($cand)) {
            if (str_starts_with(strtolower($cand), 'http://') || str_starts_with(strtolower($cand), 'https://')) {
                $main = $cand;
            } else {
                $main = ProductPublicImageLocator::publicPathFromUrl($cand) ?? $cand;
            }
        } else {
            $fromName = ProductImagePaths::pathForProduct($p);
            if ($fromName !== null && ProductPublicImageLocator::exists($fromName)) {
                $main = $fromName;
            } else {
                $path = ProductPublicImageLocator::publicPathFromUrl($cand) ?? (str_starts_with($cand, '/images/') ? $cand : null);
                if ($path !== null && ProductPublicImageLocator::exists($path)) {
                    $main = $path;
                } elseif ($cand !== '' && (str_starts_with(strtolower($cand), 'http://') || str_starts_with(strtolower($cand), 'https://'))) {
                    $main = $cand;
                } else {
                    $main = '/images/default-product.jpg';
                }
            }
        }
        $images = ProductImagesList::coerce($p->images);
        if ($images === [] && is_string($main) && $main !== '') {
            $images = [$main];
        } elseif (is_string($main) && $main !== '' && ! in_array($main, $images, true)) {
            array_unshift($images, $main);
        }

        return [
            'id' => (string) $p->_id,
            'sku' => $p->sku,
            'name' => $p->name,
            'description' => $p->description,
            'price' => $p->price,
            'category' => $p->category,
            'catalog_category' => $p->catalog_category,
            'image_name' => $p->image_name,
            'image_url' => $main,
            'image' => $main,
            'images' => $images,
            'stock_quantity' => $p->stock_quantity,
            'section' => $p->section,
            'badge' => $p->badge,
            'brand' => $p->brand,
            'rating' => $p->rating,
            'warehouse' => $p->warehouse,
            'warehouse_row' => $p->warehouse_row,
            'warehouse_section' => $p->warehouse_section,
        ];
    }
}
