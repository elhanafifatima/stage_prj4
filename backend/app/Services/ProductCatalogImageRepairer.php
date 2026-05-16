<?php

namespace App\Services;

use App\Models\Category;
use App\Models\Product;
use App\Support\ProductImagePaths;
use App\Support\ProductImageValidator;
use App\Support\ProductPublicImageLocator;

final class ProductCatalogImageRepairer
{
    /**
     * @return array{repaired: int, recategorized: int, skipped: int, failed: int}
     */
    public function repairAll(bool $dryRun = false): array
    {
        $repaired = 0;
        $recategorized = 0;
        $skipped = 0;
        $failed = 0;

        $labels = (array) config('product_assets_import.category_labels', []);

        foreach (Product::query()->orderBy('_id')->cursor() as $product) {
            try {
                $patch = $this->buildRepairPatch($product, $labels);
                if ($patch === null) {
                    $skipped++;

                    continue;
                }

                if (isset($patch['catalog_category']) && (string) ($product->catalog_category ?? '') !== $patch['catalog_category']) {
                    $recategorized++;
                }

                if (! $dryRun) {
                    $product->fill($patch);
                    $product->save();
                }
                $repaired++;
            } catch (\Throwable) {
                $failed++;
            }
        }

        return compact('repaired', 'recategorized', 'skipped', 'failed');
    }

    /**
     * @param  array<string, string>  $labels
     * @return array<string, mixed>|null
     */
    private function buildRepairPatch(Product $product, array $labels): ?array
    {
        $importKey = trim((string) ($product->import_asset_key ?? ''));
        $canonical = null;
        $folderOnDisk = null;

        if (str_contains($importKey, '|')) {
            [$folderOnDisk, $rel] = explode('|', $importKey, 2);
            $folderOnDisk = trim(str_replace('\\', '/', $folderOnDisk), '/');
            $rel = trim(str_replace('\\', '/', $rel), '/');
            $canonical = $this->canonicalPublicPath($folderOnDisk, $rel);
        }

        if ($canonical === null) {
            $resolved = ProductImageValidator::resolveForProduct($product);
            if ($resolved === null) {
                return null;
            }
            $canonical = $resolved;
            if (preg_match('#^/images/products/([^/]+)/#', $canonical, $m)) {
                $folderOnDisk = $m[1];
            }
        }

        if ($canonical === null || $folderOnDisk === null) {
            return null;
        }

        $catalog = ProductImagePaths::catalogCategoryFromImageFolder($folderOnDisk);
        $label = $labels[$catalog] ?? ucwords(str_replace('_', ' ', $catalog));
        $basename = basename(parse_url($canonical, PHP_URL_PATH) ?: $canonical);

        $patch = [
            'image_url' => $canonical,
            'images' => [$canonical],
            'image_name' => $basename,
            'catalog_category' => $catalog,
            'category_key' => $catalog,
            'category' => $label,
            'import_asset_key' => $folderOnDisk.'|'.$this->relativeInsideFolder($folderOnDisk, $canonical),
        ];

        $category = Category::query()->updateOrCreate(
            ['slug' => $catalog],
            ['name' => $label]
        );
        $patch['category_id'] = (string) $category->getKey();

        $currentUrl = trim((string) ($product->image_url ?? ''));
        $currentCat = trim((string) ($product->catalog_category ?? ''));
        $currentCatId = trim((string) ($product->category_id ?? ''));

        if ($currentUrl === $canonical && $currentCat === $catalog && $currentCatId === $patch['category_id']) {
            return null;
        }

        return $patch;
    }

    private function canonicalPublicPath(string $folderOnDisk, string $relativeInsideFolder): ?string
    {
        $relativeInsideFolder = trim(str_replace('\\', '/', $relativeInsideFolder), '/');
        if ($relativeInsideFolder === '') {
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
        if (ProductPublicImageLocator::existsPublicPath($try)) {
            return ProductPublicImageLocator::normalizeProductImagePublicUrl($try);
        }

        return null;
    }

    private function relativeInsideFolder(string $folderOnDisk, string $publicPath): string
    {
        $prefix = '/images/products/'.$folderOnDisk.'/';

        return ltrim(str_replace($prefix, '', $publicPath), '/');
    }
}
