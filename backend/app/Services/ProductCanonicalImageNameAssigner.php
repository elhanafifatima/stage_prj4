<?php

namespace App\Services;

use App\Console\Commands\SyncProductLocalImagesCommand;
use App\Models\Product;
use App\Support\ProductImagePaths;
use Illuminate\Support\Collection;

/**
 * Assigns image_name + local image_url for every product using the same ordering rules as
 * {@see SyncProductLocalImagesCommand} without copying files.
 */
final class ProductCanonicalImageNameAssigner
{
    public function assignAll(): int
    {
        $products = $this->orderedProducts();
        if ($products->isEmpty()) {
            return 0;
        }

        $this->applyGrouping($products, true);

        return $products->count();
    }

    /**
     * Sets image_name / image_url on models in memory only (for dry-run previews).
     *
     * @param  Collection<int, Product>|list<Product>  $products
     */
    public function hydrateLocalFields(Collection|array $products): void
    {
        $col = is_array($products) ? collect($products) : $products;
        if ($col->isEmpty()) {
            return;
        }
        $this->applyGrouping($col, false);
    }

    /**
     * @param  Collection<int, Product>  $products
     */
    private function applyGrouping(Collection $products, bool $persist): void
    {
        /** @var array<string, list<Product>> $byCat */
        $byCat = [];
        foreach ($products as $p) {
            $cat = (string) ($p->catalog_category ?? $p->category_key ?? $p->category_id ?? 'uncategorized');
            $byCat[$cat] ??= [];
            $byCat[$cat][] = $p;
        }

        foreach ($byCat as $catKey => $group) {
            $folder = ProductImagePaths::folderSlugFromCategoryKey($catKey);
            $prefix = match ($folder) {
                'surveillance-cameras' => 'surveillance-product-',
                'sensor-modules' => 'sensor-product-',
                'storage-devices' => 'storage-product-',
                'cinema-lenses' => 'cinema-lens-product-',
                default => 'product-',
            };

            foreach (array_values($group) as $i => $product) {
                $n = $i + 1;
                $imageName = sprintf('%s%02d.jpg', $prefix, $n);
                $product->image_name = $imageName;
                $product->image_url = ProductImagePaths::publicPath($folder, $imageName);
                $product->images = [$product->image_url];
                if ($persist) {
                    $product->save();
                }
            }
        }
    }

    /**
     * @return Collection<int, Product>
     */
    private function orderedProducts(): Collection
    {
        return Product::query()
            ->orderBy('catalog_category')
            ->orderBy('category_key')
            ->orderBy('sku')
            ->get();
    }

    public function anyMissingImageName(): bool
    {
        return Product::query()
            ->where(function ($q): void {
                $q->whereNull('image_name')->orWhere('image_name', '');
            })
            ->exists();
    }
}
