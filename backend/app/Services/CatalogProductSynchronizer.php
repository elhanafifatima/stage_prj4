<?php

namespace App\Services;

use App\Models\Category;
use App\Models\Product;
use App\Support\ProductImagePaths;
use App\Support\ProductImageValidator;
use App\Support\ProductPublicImageLocator;
use Illuminate\Support\Str;

/**
 * Idempotent catalog sync: ensure categories, repair links/images, dedupe, create missing products from disk.
 */
final class CatalogProductSynchronizer
{
    /** @var list<string> */
    public const FOLDER_ORDER = [
        'access_control',
        'cinema-lenses',
        'dvr_nvr_systems',
        'networking_equipment',
        'sensor-modules',
        'storage_devices',
        'surveillance-cameras',
    ];

    public function __construct(
        private CatalogFilesystemImageScanner $scanner = new CatalogFilesystemImageScanner,
        private PublicImageProductMetadataGenerator $meta = new PublicImageProductMetadataGenerator,
    ) {}

    /**
     * @return array{
     *   categories_ensured: int,
     *   repaired: int,
     *   deduped: int,
     *   created: int,
     *   skipped: int,
     *   failed: int,
     *   errors: list<string>,
     *   per_category: array<string, int>
     * }
     */
    public function run(
        string $frontendPublicRoot,
        bool $dryRun = false,
        int $targetTotal = 60,
        int $minPerCategory = 8,
        bool $dedupe = true,
    ): array {
        $targetTotal = max(7, $targetTotal);
        $minPerCategory = max(1, min($minPerCategory, (int) ceil($targetTotal / count(self::FOLDER_ORDER))));

        $categoriesEnsured = $this->ensureAllCategories($dryRun);
        $repaired = 0;
        $deduped = $dedupe ? $this->removeDuplicateProducts($dryRun) : 0;

        $byFolder = $this->scanner->scanByFolders($frontendPublicRoot, self::FOLDER_ORDER);
        $quotas = $this->allocateQuotas($targetTotal, $minPerCategory, $byFolder);
        $plan = $this->buildImportPlan($byFolder, $quotas);

        $created = 0;
        $skipped = 0;
        $failed = 0;
        /** @var list<string> $errors */
        $errors = [];
        $perCategory = array_fill_keys(self::FOLDER_ORDER, 0);
        $seq = 0;

        foreach ($plan as $row) {
            $seq++;
            $folder = $row['folder'];
            $rel = $row['rel'];
            $publicUrl = $row['url'];
            $catalog = ProductImagePaths::catalogCategoryFromImageFolder($folder);
            $importKey = $folder.'|'.$rel;

            try {
                if (! ProductImageValidator::fileExistsOnDisk($publicUrl)) {
                    $failed++;
                    $errors[] = "{$folder}/{$rel}: image file missing on disk";

                    continue;
                }

                if ($this->productExistsForAsset($importKey, $publicUrl)) {
                    $skipped++;

                    continue;
                }

                if ($dryRun) {
                    $created++;
                    $perCategory[$folder] = ($perCategory[$folder] ?? 0) + 1;

                    continue;
                }

                $label = $this->meta->categoryLabel($catalog);
                $category = $this->ensureCategoryModel($catalog, $label);
                $stem = pathinfo(basename($rel), PATHINFO_FILENAME);
                $title = $this->uniqueTitle($this->meta->title($catalog, $folder, (string) $stem, $seq), $seq);
                $short = $this->meta->shortDescription($title, $label);
                $sku = $this->uniqueSku($importKey, $seq);
                $slug = $this->uniqueSlug($this->meta->slug($title, $seq));
                $price = $this->deterministicPrice($catalog, $importKey);
                $stock = 10 + (abs(crc32($sku)) % 210);
                $nested = str_contains($rel, '/');
                $basename = basename($rel);

                Product::query()->create([
                    'sku' => $sku,
                    'model' => strtoupper(Str::limit(preg_replace('/[^a-z0-9]/i', '', $sku), 20, '')),
                    'name' => $title,
                    'short_description' => $short,
                    'description' => $this->longDescription($title, $label, $catalog),
                    'price' => $price,
                    'category' => $label,
                    'category_id' => (string) $category->getKey(),
                    'category_key' => $catalog,
                    'catalog_category' => $catalog,
                    'slug' => $slug,
                    'status' => 'active',
                    'import_asset_key' => $importKey,
                    'image_name' => $nested ? null : ProductImagePaths::sanitizeBasename($basename),
                    'image_url' => $publicUrl,
                    'images' => [$publicUrl],
                    'specs' => $this->specsForCategory($catalog, $title),
                    'stock' => $stock,
                    'stock_quantity' => $stock,
                    'brand' => $this->brandForCategory($catalog, $seq),
                    'rating' => round(4.2 + (abs(crc32($sku)) % 8) / 10, 1),
                    'warehouse' => 'WH-'.str_pad((string) (1 + (abs(crc32($sku)) % 3)), 2, '0', STR_PAD_LEFT),
                    'warehouse_row' => 'R-'.(1 + (abs(crc32($sku.'r')) % 12)),
                    'warehouse_section' => 'SEC-'.(1 + (abs(crc32($sku.'s')) % 24)),
                ]);

                $created++;
                $perCategory[$folder] = ($perCategory[$folder] ?? 0) + 1;
            } catch (\Throwable $e) {
                $failed++;
                $errors[] = "{$folder}/{$rel}: ".$e->getMessage();
            }
        }

        return [
            'categories_ensured' => $categoriesEnsured,
            'repaired' => $repaired,
            'deduped' => $deduped,
            'created' => $created,
            'skipped' => $skipped,
            'failed' => $failed,
            'errors' => $errors,
            'per_category' => $perCategory,
        ];
    }

    public function ensureAllCategories(bool $dryRun): int
    {
        $labels = (array) config('product_assets_import.category_labels', []);
        $count = 0;
        foreach ($labels as $slug => $name) {
            $exists = Category::query()->where('slug', $slug)->exists();
            if (! $exists && ! $dryRun) {
                Category::query()->create(['slug' => $slug, 'name' => $name]);
            }
            if (! $exists) {
                $count++;
            }
        }

        return $count;
    }

    public function repairExistingProducts(bool $dryRun): int
    {
        $labels = (array) config('product_assets_import.category_labels', []);
        $repaired = 0;

        foreach (Product::query()->orderBy('_id')->cursor() as $product) {
            $dirty = false;
            $catalog = $this->resolveCatalogCategory($product);
            if ($catalog === '') {
                continue;
            }

            $label = $labels[$catalog] ?? $this->meta->categoryLabel($catalog);
            if (! $dryRun) {
                $category = $this->ensureCategoryModel($catalog, $label);
                $catId = (string) $category->getKey();
                if ((string) ($product->category_id ?? '') !== $catId) {
                    $product->category_id = $catId;
                    $dirty = true;
                }
            }

            if ((string) ($product->catalog_category ?? '') !== $catalog) {
                $product->catalog_category = $catalog;
                $dirty = true;
            }
            if ((string) ($product->category_key ?? '') !== $catalog) {
                $product->category_key = $catalog;
                $dirty = true;
            }
            if (trim((string) ($product->category ?? '')) === '') {
                $product->category = $label;
                $dirty = true;
            }
            if (trim((string) ($product->status ?? '')) === '') {
                $product->status = 'active';
                $dirty = true;
            }

            $fixedUrl = ProductImageValidator::resolveForProduct($product);
            if ($fixedUrl === null) {
                continue;
            }
            if ((string) ($product->image_url ?? '') !== $fixedUrl) {
                $product->image_url = $fixedUrl;
                $product->images = [$fixedUrl];
                $dirty = true;
            }

            if (! is_array($product->specs) || $product->specs === []) {
                $product->specs = $this->specsForCategory($catalog, (string) ($product->name ?? ''));
                $dirty = true;
            }

            if (! is_numeric($product->stock) && is_numeric($product->stock_quantity)) {
                $product->stock = (int) $product->stock_quantity;
                $dirty = true;
            }
            if (! is_numeric($product->stock_quantity) && is_numeric($product->stock)) {
                $product->stock_quantity = (int) $product->stock;
                $dirty = true;
            }

            if (trim((string) ($product->slug ?? '')) === '' && trim((string) ($product->name ?? '')) !== '') {
                $product->slug = $this->uniqueSlug(Str::slug((string) $product->name));
                $dirty = true;
            }

            if (! $dirty) {
                continue;
            }

            if (! $dryRun) {
                try {
                    $product->save();
                } catch (\Throwable) {
                    continue;
                }
            }
            $repaired++;
        }

        return $repaired;
    }

    public function removeDuplicateProducts(bool $dryRun): int
    {
        $removed = 0;
        $groups = [];

        foreach (Product::query()->orderBy('created_at')->orderBy('_id')->cursor() as $product) {
            $imageKey = strtolower(trim((string) ($product->image_url ?? '')));
            $importKey = strtolower(trim((string) ($product->import_asset_key ?? '')));
            $slugKey = strtolower(trim((string) ($product->slug ?? '')));
            $skuKey = strtolower(trim((string) ($product->sku ?? '')));

            $keys = [];
            if ($imageKey !== '' && ! ProductImageValidator::isPlaceholderOrDefaultPath($imageKey)) {
                $keys[] = 'img:'.$imageKey;
            }
            if ($importKey !== '') {
                $keys[] = 'asset:'.$importKey;
            }
            if ($slugKey !== '') {
                $keys[] = 'slug:'.$slugKey;
            }
            if ($skuKey !== '') {
                $keys[] = 'sku:'.$skuKey;
            }

            foreach ($keys as $key) {
                $groups[$key] ??= [];
                $groups[$key][] = $product;
            }
        }

        $toDelete = [];
        foreach ($groups as $rows) {
            if (count($rows) < 2) {
                continue;
            }
            usort($rows, function (Product $a, Product $b): int {
                $aScore = $this->duplicateKeepScore($a);
                $bScore = $this->duplicateKeepScore($b);
                if ($aScore !== $bScore) {
                    return $bScore <=> $aScore;
                }

                return strcmp((string) $a->getKey(), (string) $b->getKey());
            });
            foreach (array_slice($rows, 1) as $drop) {
                $id = (string) $drop->getKey();
                if (! isset($toDelete[$id])) {
                    $toDelete[$id] = $drop;
                }
            }
        }

        foreach ($toDelete as $product) {
            if (! $dryRun) {
                $product->delete();
            }
            $removed++;
        }

        return $removed;
    }

    public function productHasVisibleImage(Product $product): bool
    {
        return ProductImageValidator::isProductValid($product);
    }

    private function duplicateKeepScore(Product $product): int
    {
        $score = 0;
        $url = ProductImageValidator::resolveForProduct($product);
        if ($url !== null) {
            $score += 10;
        }
        if (trim((string) ($product->import_asset_key ?? '')) !== '') {
            $score += 5;
        }
        if (is_numeric($product->price) && (float) $product->price > 0) {
            $score += 2;
        }
        if (trim((string) ($product->description ?? '')) !== '') {
            $score += 1;
        }

        return $score;
    }

    private function resolveCatalogCategory(Product $product): string
    {
        foreach (['catalog_category', 'category_key'] as $field) {
            $v = strtolower(trim(str_replace('-', '_', (string) ($product->{$field} ?? ''))));
            if ($v !== '' && ! preg_match('/^[a-f0-9]{24}$/', $v)) {
                return $v;
            }
        }

        $url = trim((string) ($product->image_url ?? ''));
        if (preg_match('#/images/products/([^/]+)/#', $url, $m)) {
            return ProductImagePaths::catalogCategoryFromImageFolder($m[1]);
        }

        $importKey = (string) ($product->import_asset_key ?? '');
        if (str_contains($importKey, '|')) {
            [$folder] = explode('|', $importKey, 2);

            return ProductImagePaths::catalogCategoryFromImageFolder($folder);
        }
        if (str_contains($importKey, '/')) {
            [$folder] = explode('/', $importKey, 2);

            return ProductImagePaths::catalogCategoryFromImageFolder($folder);
        }

        $catId = trim((string) ($product->category_id ?? ''));
        if ($catId !== '' && ! preg_match('/^[a-f0-9]{24}$/i', $catId)) {
            return strtolower(str_replace('-', '_', $catId));
        }

        if ($catId !== '' && preg_match('/^[a-f0-9]{24}$/i', $catId)) {
            $cat = Category::find($catId);

            return strtolower(trim((string) ($cat?->slug ?? '')));
        }

        return '';
    }

    private function resolveProductImageUrl(Product $product, string $catalog): ?string
    {
        $candidates = [];
        $stored = ProductPublicImageLocator::normalizeProductImagePublicUrl(trim((string) ($product->image_url ?? '')));
        if ($stored !== '') {
            $candidates[] = $stored;
        }
        foreach (ProductImagePaths::pathForProduct($product) ? [ProductImagePaths::pathForProduct($product)] : [] as $p) {
            $candidates[] = $p;
        }
        $importKey = (string) ($product->import_asset_key ?? '');
        if (str_contains($importKey, '|')) {
            [$folder, $rel] = explode('|', $importKey, 2);
            $candidates[] = $this->scanner->publicUrl($folder, $rel);
        }

        $folder = ProductImagePaths::folderSlugFromCategoryKey($catalog);
        $imgName = trim((string) ($product->image_name ?? ''));
        if ($imgName !== '') {
            $candidates[] = ProductImagePaths::publicPath($folder, $imgName);
        }

        foreach ($candidates as $path) {
            if ($path !== '' && ProductPublicImageLocator::exists($path)) {
                return $path;
            }
        }

        return null;
    }

    private function productExistsForAsset(string $importKey, string $publicUrl): bool
    {
        return Product::query()->where(function ($q) use ($importKey, $publicUrl): void {
            $q->where('import_asset_key', $importKey)
                ->orWhere('image_url', $publicUrl);
        })->exists();
    }

    /**
     * @param  array<string, list<string>>  $byFolder
     * @return array<string, int>
     */
    private function allocateQuotas(int $total, int $minPerCategory, array $byFolder): array
    {
        $folders = self::FOLDER_ORDER;
        $n = count($folders);
        $base = intdiv($total, $n);
        $rem = $total % $n;
        $quotas = [];
        foreach ($folders as $i => $f) {
            $want = max($minPerCategory, $base + ($i < $rem ? 1 : 0));
            $have = count($byFolder[$f] ?? []);
            $quotas[$f] = min($want, max(0, $have));
        }
        $sum = array_sum($quotas);
        if ($sum < $total) {
            $short = $total - $sum;
            foreach ($folders as $f) {
                if ($short <= 0) {
                    break;
                }
                $have = count($byFolder[$f] ?? []);
                $can = $have - ($quotas[$f] ?? 0);
                if ($can > 0) {
                    $take = min($can, $short);
                    $quotas[$f] += $take;
                    $short -= $take;
                }
            }
        }

        return $quotas;
    }

    /**
     * @param  array<string, list<string>>  $byFolder
     * @param  array<string, int>  $quotas
     * @return list<array{folder:string,rel:string,url:string}>
     */
    private function buildImportPlan(array $byFolder, array $quotas): array
    {
        $usedUrls = [];
        $plan = [];
        foreach (self::FOLDER_ORDER as $folder) {
            $take = $quotas[$folder] ?? 0;
            foreach ($byFolder[$folder] ?? [] as $rel) {
                if ($take <= 0) {
                    break;
                }
                $url = $this->scanner->publicUrl($folder, $rel);
                if (isset($usedUrls[$url])) {
                    continue;
                }
                $usedUrls[$url] = true;
                $plan[] = ['folder' => $folder, 'rel' => $rel, 'url' => $url];
                $take--;
            }
        }

        return $plan;
    }

    private function ensureCategoryModel(string $catalogSlug, string $label): Category
    {
        return Category::query()->updateOrCreate(
            ['slug' => $catalogSlug],
            ['name' => $label]
        );
    }

    private function uniqueSku(string $importKey, int $seq): string
    {
        $base = 'FS-'.strtoupper(substr(hash('crc32b', $importKey), 0, 10));
        $sku = $base;
        $i = 0;
        while (Product::query()->where('sku', $sku)->exists()) {
            $i++;
            $sku = $base.'-'.$i;
            if ($i > 5000) {
                return 'FS-'.strtoupper(bin2hex(random_bytes(4))).'-'.$seq;
            }
        }

        return $sku;
    }

    private function uniqueSlug(string $base): string
    {
        $slug = $base;
        $i = 0;
        while (Product::query()->where('slug', $slug)->exists()) {
            $i++;
            $slug = $base.'-'.$i;
        }

        return $slug;
    }

    private function uniqueTitle(string $title, int $seq): string
    {
        if (! Product::query()->where('name', $title)->exists()) {
            return $title;
        }

        return $title.' #'.$seq;
    }

    private function deterministicPrice(string $catalog, string $importKey): float
    {
        $ranges = [
            'access_control' => [12_900, 89_900],
            'cinema_lenses' => [89_000, 1_200_000],
            'dvr_nvr_systems' => [18_900, 560_000],
            'networking_equipment' => [4_900, 240_000],
            'sensor_modules' => [3_900, 180_000],
            'storage_devices' => [7_900, 180_000],
            'surveillance_cameras' => [9_500, 520_000],
        ];
        [$minC, $maxC] = $ranges[$catalog] ?? [4_900, 99_900];
        $span = max(1, $maxC - $minC);
        $cents = $minC + (abs(crc32($importKey)) % $span);

        return round($cents / 100, 2);
    }

    private function brandForCategory(string $catalog, int $seq): string
    {
        $pool = match ($catalog) {
            'surveillance_cameras' => ['Hikvision', 'Dahua', 'Axis', 'Hanwha Vision', 'Uniview'],
            'access_control' => ['ZKTeco', 'HID', 'Suprema', 'Honeywell', 'Bosch'],
            'dvr_nvr_systems' => ['Hikvision', 'Dahua', 'QNAP', 'Synology', 'Geovision'],
            'networking_equipment' => ['Ubiquiti', 'Cisco', 'Aruba', 'MikroTik', 'TP-Link Enterprise'],
            'sensor_modules' => ['Bosch', 'Honeywell', 'Optex', 'Paradox', 'Ajax'],
            'storage_devices' => ['Seagate', 'Western Digital', 'Samsung', 'Toshiba', 'Kingston'],
            'cinema_lenses' => ['Canon', 'Fujinon', 'Angenieux', 'Zeiss', 'Sigma Cine'],
            default => ['SecurLed Pro'],
        };

        return $pool[abs(crc32($catalog.'|'.$seq)) % count($pool)];
    }

    /**
     * @return array{resolution: ?string, nightVision: ?bool, sensorType: ?string}
     */
    private function specsForCategory(string $catalog, string $title): array
    {
        $hay = strtolower($title);

        return match ($catalog) {
            'surveillance_cameras' => [
                'resolution' => str_contains($hay, '4k') ? '4K UHD' : '2MP / 1080p',
                'nightVision' => true,
                'sensorType' => str_contains($hay, 'thermal') ? 'Thermal' : '1/2.8" CMOS',
            ],
            'access_control' => [
                'resolution' => null,
                'nightVision' => null,
                'sensorType' => str_contains($hay, 'bio') ? 'Biometric' : 'RFID / Card',
            ],
            'dvr_nvr_systems' => [
                'resolution' => 'Up to 4K per channel',
                'nightVision' => null,
                'sensorType' => str_contains($hay, 'nvr') ? 'NVR' : 'DVR / Hybrid',
            ],
            'networking_equipment' => [
                'resolution' => null,
                'nightVision' => null,
                'sensorType' => str_contains($hay, 'poe') ? 'PoE Switch' : 'Gigabit Ethernet',
            ],
            'sensor_modules' => [
                'resolution' => null,
                'nightVision' => false,
                'sensorType' => str_contains($hay, 'motion') ? 'PIR Motion' : 'Digital I/O',
            ],
            'storage_devices' => [
                'resolution' => null,
                'nightVision' => null,
                'sensorType' => str_contains($hay, 'ssd') || str_contains($hay, 'nvme') ? 'NVMe SSD' : 'SATA HDD',
            ],
            'cinema_lenses' => [
                'resolution' => 'Cinema coverage',
                'nightVision' => null,
                'sensorType' => 'PL / EF mount',
            ],
            default => [
                'resolution' => null,
                'nightVision' => null,
                'sensorType' => 'Professional grade',
            ],
        };
    }

    private function longDescription(string $title, string $label, string $catalog): string
    {
        $p1 = "{$title} is a professional {$label} unit for security, AV, and facility deployments.";
        $p2 = 'Verify power, network, and mounting requirements before installation.';

        return $p1."\n\n".$p2;
    }
}
