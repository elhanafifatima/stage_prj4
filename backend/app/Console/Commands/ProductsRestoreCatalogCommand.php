<?php

namespace App\Console\Commands;

use App\Models\Category;
use App\Models\Product;
use App\Services\CategoryProductImageService;
use App\Support\ProductImagePaths;
use App\Support\ProductImageResolver;
use App\Support\ProductImagesList;
use App\Support\ProductPublicImageLocator;
use Illuminate\Console\Command;

class ProductsRestoreCatalogCommand extends Command
{
    protected $signature = 'products:restore-catalog {--dry-run : Preview changes without saving}';

    protected $description = 'Conservatively repair broken product images and empty catalog fields; preserves ObjectId category_id and any valid image_url.';

    public function handle(ProductImageResolver $imageResolver, CategoryProductImageService $categoryImageService): int
    {
        $dry = (bool) $this->option('dry-run');
        $imageResolver->resetRotationState();

        $scanned = 0;
        $rowsUpdated = 0;
        $catalogFilled = 0;
        $imagesFixed = 0;

        foreach (Product::query()->orderBy('_id')->cursor() as $product) {
            $scanned++;
            $dirty = false;

            if ($this->stripDigitKeysCorruptedByLegacyImagesSetter($product)) {
                $dirty = true;
            }

            $cid = trim((string) ($product->category_id ?? ''));
            $isOid = (bool) preg_match('/^[a-f0-9]{24}$/i', $cid);

            if ($isOid) {
                $catRow = Category::query()->find($cid);
                if ($catRow !== null) {
                    $slug = trim((string) ($catRow->slug ?? ''));
                    $slugSnake = $slug !== '' ? mb_strtolower(str_replace('-', '_', $slug), 'UTF-8') : '';
                    if ($slugSnake !== '' && trim((string) ($product->catalog_category ?? '')) === '') {
                        $product->catalog_category = $slugSnake;
                        $dirty = true;
                        $catalogFilled++;
                    }
                    if ($slugSnake !== '' && trim((string) ($product->category_key ?? '')) === '') {
                        $product->category_key = $slugSnake;
                        $dirty = true;
                        $catalogFilled++;
                    }
                }
            }

            $storedUrl = trim((string) ($product->image_url ?? ''));
            $urlOk = $storedUrl !== '' && Product::imageUrlPassesPolicy($storedUrl);

            if ($urlOk) {
                if (str_starts_with($storedUrl, '/images/products/')
                    && ProductPublicImageLocator::productImagePathIsNested($storedUrl)
                    && trim((string) ($product->image_name ?? '')) !== '') {
                    $product->image_name = null;
                    $dirty = true;
                    $imagesFixed++;
                }
                $imgs = ProductImagesList::coerce($product->images);
                if (! in_array($storedUrl, $imgs, true)) {
                    $product->images = array_values(array_unique(array_merge([$storedUrl], $imgs)));
                    $dirty = true;
                    $imagesFixed++;
                }
            } else {
                $categoryKey = (string) ($product->category_key ?? $product->catalog_category ?? '');
                $categoryLabel = (string) ($product->category ?? '');
                $best = null;
                $fromName = ProductImagePaths::pathForProduct($product);
                if ($fromName !== null && ProductPublicImageLocator::exists($fromName)) {
                    $best = $fromName;
                }
                if ($best === null) {
                    foreach (ProductImagesList::coerce($product->images) as $u) {
                        $p = ProductPublicImageLocator::publicPathFromUrl($u) ?? (str_starts_with($u, '/images/') ? $u : null);
                        if ($p !== null && Product::imageUrlPassesPolicy($p) && ProductPublicImageLocator::exists($p)) {
                            $best = $p;
                            break;
                        }
                    }
                }
                if ($best === null) {
                    $best = $imageResolver->resolve($product, $categoryKey, $categoryLabel, $scanned, true);
                }
                if ($best === '' || ! Product::imageUrlPassesPolicy($best)) {
                    $best = $categoryImageService->defaultImagePath();
                }
                if ((string) ($product->image_url ?? '') !== $best) {
                    $product->image_url = $best;
                    $dirty = true;
                    $imagesFixed++;
                }
                $imgs = ProductImagesList::coerce($product->images);
                if ($imgs === [] || ! in_array($best, $imgs, true)) {
                    $product->images = array_values(array_unique(array_merge([$best], $imgs)));
                    $dirty = true;
                    $imagesFixed++;
                }
                if (ProductPublicImageLocator::productImagePathIsNested($best) && trim((string) ($product->image_name ?? '')) !== '') {
                    $product->image_name = null;
                    $dirty = true;
                    $imagesFixed++;
                }
            }

            if ($dirty) {
                $rowsUpdated++;
                if (! $dry) {
                    $product->save();
                }
            }
        }

        $prefix = $dry ? 'Dry-run — ' : '';
        $this->info($prefix."Scanned {$scanned} product(s).");
        $this->info($prefix."Rows to update: {$rowsUpdated} (catalog fields filled: {$catalogFilled}, image-related touches: {$imagesFixed}).");

        return self::SUCCESS;
    }

    /**
     * Earlier `images` Attribute mutator flattened arrays onto the root document as "0","1",… keys.
     */
    private function stripDigitKeysCorruptedByLegacyImagesSetter(Product $product): bool
    {
        $raw = $product->getAttributes();
        $changed = false;
        foreach (array_keys($raw) as $k) {
            if (is_string($k) && $k !== '' && ctype_digit($k)) {
                unset($raw[$k]);
                $changed = true;
            }
        }
        if ($changed) {
            $product->setRawAttributes($raw, syncOriginal: false);
        }

        return $changed;
    }
}
