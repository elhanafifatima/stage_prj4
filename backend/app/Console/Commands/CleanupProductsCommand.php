<?php

namespace App\Console\Commands;

use App\Models\Product;
use App\Services\UsedProductImageRegistry;
use Illuminate\Console\Command;
use Illuminate\Support\Str;

class CleanupProductsCommand extends Command
{
    protected $signature = 'products:cleanup
                            {--dry-run : Show what would be deleted without changing the database}
                            {--skip-category-purge : Do not remove book / clothing / footwear products}
                            {--skip-image-dedupe : Do not remove duplicate image rows}
                            {--skip-name-dedupe : Do not remove rows with duplicate normalized names}';

    protected $description = 'Remove off-catalog category products, dedupe by image URL, and dedupe by product name (keep best row).';

    /** @var array<int, string> */
    private const BLOCKED_NORMALIZED = [
        'book', 'clothing', 'footwear', 'footwer', 'shoes', 'apparel', 'toy', 'toys',
    ];

    public function handle(): int
    {
        $dry = (bool) $this->option('dry-run');
        $skipCategories = (bool) $this->option('skip-category-purge');
        $skipDedupe = (bool) $this->option('skip-image-dedupe');
        $skipNameDedupe = (bool) $this->option('skip-name-dedupe');

        if ($dry) {
            $this->warn('Dry run — no deletes will be performed.');
        }

        $removedByCategory = 0;
        if (! $skipCategories) {
            $removedByCategory = $this->purgeBlockedCategories($dry);
        }

        $removedDuplicates = 0;
        if (! $skipDedupe) {
            $removedDuplicates = $this->dedupeDuplicateImages($dry);
        }

        $removedNameDupes = 0;
        if (! $skipNameDedupe) {
            $removedNameDupes = $this->dedupeDuplicateNames($dry);
        }

        $this->newLine();
        $this->info(sprintf(
            'Done. Category removals: %d. Duplicate-image removals: %d. Duplicate-name removals: %d.',
            $removedByCategory,
            $removedDuplicates,
            $removedNameDupes
        ));

        return self::SUCCESS;
    }

    private function purgeBlockedCategories(bool $dry): int
    {
        $removed = 0;
        foreach (Product::query()->cursor() as $product) {
            if (! $this->productMatchesBlockedCategory($product)) {
                continue;
            }
            $id = (string) $product->getKey();
            $label = $this->readableCategory($product);
            $name = $this->readableName($product);
            if ($dry) {
                $this->line("[category] would delete id={$id} name={$name} category={$label}");
            } else {
                $product->delete();
            }
            $removed++;
        }

        $this->info("Blocked-category products: {$removed}".($dry ? ' (dry run)' : ' deleted.'));

        return $removed;
    }

    private function dedupeDuplicateImages(bool $dry): int
    {
        /** @var array<string, list<string>> $keyToIds */
        $keyToIds = [];

        foreach (Product::query()->cursor() as $product) {
            $url = $this->productImageUrl($product);
            if ($url === null || $url === '') {
                continue;
            }
            $key = UsedProductImageRegistry::key($url);
            if ($key === '') {
                continue;
            }
            $id = (string) $product->getKey();
            $keyToIds[$key] ??= [];
            $keyToIds[$key][] = $id;
        }

        $removed = 0;
        foreach ($keyToIds as $key => $ids) {
            if (count($ids) < 2) {
                continue;
            }
            sort($ids, SORT_STRING);
            $keep = array_shift($ids);
            foreach ($ids as $dropId) {
                if ($dry) {
                    $this->line("[image-dedupe] would delete id={$dropId} (keep={$keep}, key={$key})");
                } else {
                    $row = Product::find($dropId);
                    if ($row) {
                        $row->delete();
                    }
                }
                $removed++;
            }
        }

        $this->info("Duplicate-image products: {$removed}".($dry ? ' (dry run)' : ' deleted.'));

        return $removed;
    }

    private function dedupeDuplicateNames(bool $dry): int
    {
        /** @var array<string, list<Product>> $groups */
        $groups = [];
        foreach (Product::query()->orderBy('sort_order')->orderBy('_id')->cursor() as $product) {
            $key = $this->normalizedProductNameKey($product);
            if ($key === '') {
                continue;
            }
            $groups[$key] ??= [];
            $groups[$key][] = $product;
        }

        $removed = 0;
        foreach ($groups as $key => $rows) {
            if (count($rows) < 2) {
                continue;
            }
            usort($rows, function (Product $a, Product $b): int {
                $ha = $this->rowHasValidImage($a) ? 0 : 1;
                $hb = $this->rowHasValidImage($b) ? 0 : 1;
                if ($ha !== $hb) {
                    return $ha <=> $hb;
                }
                $sa = (int) ($a->sort_order ?? 0);
                $sb = (int) ($b->sort_order ?? 0);
                if ($sa !== $sb) {
                    return $sa <=> $sb;
                }

                return strcmp((string) $a->getKey(), (string) $b->getKey());
            });
            array_shift($rows);
            foreach ($rows as $drop) {
                $id = (string) $drop->getKey();
                $name = $this->readableName($drop);
                if ($dry) {
                    $this->line("[name-dedupe] would delete id={$id} name={$name} key={$key}");
                } else {
                    $row = Product::find($id);
                    if ($row) {
                        $row->delete();
                    }
                }
                $removed++;
            }
        }

        $this->info("Duplicate-name products: {$removed}".($dry ? ' (dry run)' : ' deleted.'));

        return $removed;
    }

    private function normalizedProductNameKey(Product $product): string
    {
        $name = $this->readableName($product);
        if ($name === '—') {
            return '';
        }
        $lower = mb_strtolower($name, 'UTF-8');
        $lower = preg_replace('/[^\p{L}\p{N}\s]+/u', ' ', $lower) ?? $lower;
        $lower = preg_replace('/\s+/u', ' ', trim($lower)) ?? trim($lower);

        return $lower;
    }

    private function rowHasValidImage(Product $product): bool
    {
        $url = $this->productImageUrl($product);

        return is_string($url) && Product::imageUrlPassesPolicy($url);
    }

    private function productMatchesBlockedCategory(Product $product): bool
    {
        $raw = $product->toArray();
        foreach (['catalog_category', 'category', 'Category'] as $field) {
            if (! isset($raw[$field]) || $raw[$field] === '' || $raw[$field] === null) {
                continue;
            }
            $val = trim((string) $raw[$field]);
            if ($val === '') {
                continue;
            }
            $normalized = strtolower($val);
            $normalized = str_replace(['_', '-'], ' ', $normalized);
            $normalized = preg_replace('/\s+/', ' ', $normalized) ?? $normalized;
            $normalized = trim($normalized);
            if ($normalized === 'books') {
                $normalized = 'book';
            }
            if (in_array($normalized, self::BLOCKED_NORMALIZED, true)) {
                return true;
            }
            $slug = Str::slug($val, '_');
            if (in_array($slug, self::BLOCKED_NORMALIZED, true)) {
                return true;
            }
        }

        return false;
    }

    private function readableCategory(Product $product): string
    {
        $raw = $product->toArray();
        foreach (['catalog_category', 'category', 'Category'] as $field) {
            if (! empty($raw[$field])) {
                return (string) $raw[$field];
            }
        }

        return '—';
    }

    private function readableName(Product $product): string
    {
        $raw = $product->toArray();
        foreach (['name', 'product_name', 'title', 'Product'] as $field) {
            if (! empty($raw[$field])) {
                return Str::limit((string) $raw[$field], 80);
            }
        }

        return '—';
    }

    private function productImageUrl(Product $product): ?string
    {
        $raw = $product->toArray();
        foreach (['image_url', 'image', 'imageUrl', 'thumbnail_url', 'Image'] as $k) {
            if (! empty($raw[$k]) && is_string($raw[$k])) {
                $t = trim($raw[$k]);

                return $t !== '' ? $t : null;
            }
        }

        return null;
    }
}
