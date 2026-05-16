<?php

namespace App\Services;

use App\Models\Category;
use App\Models\Product;
use App\Support\ProductCategoryTaxonomy;
use Illuminate\Support\Str;

class ProductCatalogOrganizer
{
    /**
     * @return array{deduplicated:int, updated:int, categories_created:int, report:list<array<string,mixed>>}
     */
    public function run(bool $dryRun = false, bool $allowDeleteDuplicateProducts = false): array
    {
        $definitions = ProductCategoryTaxonomy::definitions();
        $categoriesCreated = $this->syncCategories($definitions, $dryRun);
        $deduplicated = $allowDeleteDuplicateProducts ? $this->deduplicateProducts($dryRun) : 0;
        $updated = 0;
        $report = [];

        foreach (Product::query()->orderBy('_id')->cursor() as $product) {
            $normalized = $this->normalizeProduct($product, $definitions);
            $report[] = $normalized['report'];

            if ($normalized['dirty']) {
                $updated++;
                if (! $dryRun) {
                    $product->fill($normalized['payload']);
                    $product->save();
                }
            }
        }

        return [
            'deduplicated' => $deduplicated,
            'updated' => $updated,
            'categories_created' => $categoriesCreated,
            'report' => $report,
        ];
    }

    /**
     * @param  array<string, array{name: string, placeholder: string, keywords: list<string>}>  $definitions
     * @return array{dirty:bool,payload:array<string,mixed>,report:array<string,mixed>}
     */
    private function normalizeProduct(Product $product, array $definitions): array
    {
        $raw = $product->toArray();
        $name = $this->normalizeName((string) ($raw['name'] ?? 'Unnamed Product'));
        $categoryInference = $this->inferCategory($name, (string) ($raw['description'] ?? ''), (string) ($raw['category'] ?? ''), (string) ($raw['sku'] ?? ''), $definitions);
        $categoryKey = $categoryInference['key'];
        $categoryName = $categoryInference['name'];
        $placeholder = $categoryInference['placeholder'];
        $imageFilename = $this->buildImageFilename($name, (string) $product->getKey());
        $expectedProductAsset = '/images/products/'.$imageFilename;
        $expectedAbsPath = public_path('images/products/'.$imageFilename);

        $hasLocalProductImage = is_file($expectedAbsPath);
        $assignedImage = $hasLocalProductImage ? $expectedProductAsset : $placeholder;
        $images = [$assignedImage];
        $catalogCategory = $this->toCatalogCategory($categoryKey);

        $payload = [
            'name' => $name,
            'category' => $categoryName,
            'category_key' => $categoryKey,
            'category_id' => $categoryKey,
            'catalog_category' => $catalogCategory,
            'image_filename' => $imageFilename,
            'image_url' => $assignedImage,
            'images' => $images,
        ];

        $dirty = false;
        foreach ($payload as $key => $value) {
            $existing = $raw[$key] ?? null;
            if ($existing !== $value) {
                $dirty = true;
                break;
            }
        }

        return [
            'dirty' => $dirty,
            'payload' => $payload,
            'report' => [
                'id' => (string) $product->getKey(),
                'name' => $name,
                'category' => $categoryName,
                'category_key' => $categoryKey,
                'image_filename' => $imageFilename,
                'image_url' => $assignedImage,
                'missing_image' => ! $hasLocalProductImage,
            ],
        ];
    }

    /**
     * @param  array<string, array{name: string, placeholder: string, keywords: list<string>}>  $definitions
     */
    private function inferCategory(string $name, string $description, string $rawCategory, string $sku, array $definitions): array
    {
        $haystack = mb_strtolower(trim($name.' '.$description.' '.$rawCategory.' '.$sku), 'UTF-8');

        $bestKey = ProductCategoryTaxonomy::defaultKey();
        $bestScore = -1;

        foreach ($definitions as $key => $definition) {
            $score = 0;
            foreach ($definition['keywords'] as $keyword) {
                if (str_contains($haystack, mb_strtolower($keyword, 'UTF-8'))) {
                    $score++;
                }
            }
            if ($score > $bestScore) {
                $bestScore = $score;
                $bestKey = $key;
            }
        }

        $selected = $definitions[$bestKey];

        return [
            'key' => $bestKey,
            'name' => $selected['name'],
            'placeholder' => $selected['placeholder'],
        ];
    }

    private function normalizeName(string $name): string
    {
        $trimmed = trim($name);
        if ($trimmed === '') {
            return 'Unnamed Product';
        }
        $singleSpaced = preg_replace('/\s+/', ' ', $trimmed) ?? $trimmed;

        return Str::title($singleSpaced);
    }

    private function buildImageFilename(string $name, string $id): string
    {
        $slug = Str::slug($name);
        if ($slug === '') {
            $slug = 'product';
        }
        $suffix = Str::lower(substr(preg_replace('/[^a-zA-Z0-9]/', '', $id) ?: 'item', -8));

        return $slug.'-'.$suffix.'.jpg';
    }

    private function toCatalogCategory(string $categoryKey): string
    {
        return match ($categoryKey) {
            'surveillance_cameras' => 'surveillance_cameras',
            'storage_devices' => 'storage_devices',
            'cinema_lenses' => 'cinema_lenses',
            'sensor_modules' => 'sensor_modules',
            default => 'surveillance_cameras',
        };
    }

    /**
     * @param  array<string, array{name: string, placeholder: string, keywords: list<string>}>  $definitions
     */
    private function syncCategories(array $definitions, bool $dryRun): int
    {
        $created = 0;
        foreach ($definitions as $key => $definition) {
            $exists = Category::query()->where('slug', $key)->exists();
            if ($exists) {
                continue;
            }
            $created++;
            if (! $dryRun) {
                Category::query()->create([
                    'name' => $definition['name'],
                    'slug' => $key,
                ]);
            }
        }

        return $created;
    }

    private function deduplicateProducts(bool $dryRun): int
    {
        $groups = [];
        foreach (Product::query()->orderBy('_id')->cursor() as $product) {
            $sku = mb_strtolower(trim((string) ($product->sku ?? '')), 'UTF-8');
            $name = mb_strtolower(trim((string) ($product->name ?? '')), 'UTF-8');
            $key = $sku !== '' ? 'sku:'.$sku : 'name:'.$name;
            if ($key === 'name:') {
                continue;
            }
            $groups[$key] ??= [];
            $groups[$key][] = $product;
        }

        $removed = 0;
        foreach ($groups as $rows) {
            if (count($rows) <= 1) {
                continue;
            }
            usort($rows, fn (Product $a, Product $b) => strlen((string) ($b->description ?? '')) <=> strlen((string) ($a->description ?? '')));
            array_shift($rows);
            foreach ($rows as $drop) {
                $removed++;
                if (! $dryRun) {
                    $drop->delete();
                }
            }
        }

        return $removed;
    }
}
