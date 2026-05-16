<?php

namespace App\Console\Commands;

use App\Models\Category;
use App\Models\Product;
use App\Services\CatalogFilesystemImageScanner;
use App\Services\PublicImageProductMetadataGenerator;
use App\Support\ProductImagePaths;
use App\Support\ProductPublicImageLocator;
use Illuminate\Console\Command;
use Illuminate\Support\Str;

class ProductsRebuildFromImagesCommand extends Command
{
    protected $signature = 'products:rebuild-from-images
                            {--dry-run : Show plan without writing to MongoDB or deleting}
                            {--total=60 : Total products to create}
                            {--delete-placeholder-products : Remove products whose image_url is the default placeholder (off by default — avoids accidental data loss)}';

    protected $description = 'Rebuild catalog from frontend/public/images/products. Does not delete existing rows unless --delete-placeholder-products is passed.';

    /** @var list<string> Exact folder names under frontend/public/images/products */
    private const FOLDER_ORDER = [
        'access_control',
        'cinema-lenses',
        'dvr_nvr_systems',
        'networking_equipment',
        'sensor-modules',
        'storage_devices',
        'surveillance-cameras',
    ];

    public function handle(CatalogFilesystemImageScanner $scanner, PublicImageProductMetadataGenerator $meta): int
    {
        $dry = (bool) $this->option('dry-run');
        $total = max(7, (int) $this->option('total'));
        $frontend = ProductPublicImageLocator::frontendPublicRoot();

        $byFolder = $scanner->scanByFolders($frontend, self::FOLDER_ORDER);
        $available = 0;
        foreach ($byFolder as $paths) {
            $available += count($paths);
        }
        if ($available === 0) {
            $this->error('No images found under '.$frontend.'/images/products for configured folders.');

            return self::FAILURE;
        }

        $quotas = $this->allocateQuotas($total, $byFolder);
        $plan = $this->buildPlan($scanner, $byFolder, $quotas);
        if (count($plan) < $total) {
            $this->warn('Only '.count($plan).' unique images available (requested '.$total.').');
        }

        $deleted = 0;
        if ($this->option('delete-placeholder-products')) {
            $q = Product::query()->where('image_url', '/images/default-product.jpg');
            $deleted = (int) $q->count();
            if (! $dry && $deleted > 0) {
                $q->delete();
            }
            $this->info(($dry ? 'Would delete ' : 'Deleted ').$deleted.' placeholder product(s) (image_url = /images/default-product.jpg).');
        } else {
            $this->warn('Skipping placeholder cleanup (pass --delete-placeholder-products to delete default-image rows first).');
        }

        $perCategory = array_fill_keys(self::FOLDER_ORDER, 0);
        foreach ($plan as $row) {
            $perCategory[$row['folder']]++;
        }

        $created = 0;
        $skipped = 0;
        $seq = 0;
        foreach ($plan as $row) {
            $seq++;
            $folder = $row['folder'];
            $rel = $row['rel'];
            $publicUrl = $row['url'];
            $catalog = ProductImagePaths::catalogCategoryFromImageFolder($folder);
            $label = $meta->categoryLabel($catalog);
            $stem = pathinfo(basename($rel), PATHINFO_FILENAME);
            $title = $meta->title($catalog, $folder, (string) $stem, $seq);
            $short = $meta->shortDescription($title, $label);
            $desc = $this->longDescription($title, $label, $catalog);
            $importKey = $folder.'|'.$rel;
            $sku = $this->uniqueSku($importKey, $seq);
            $price = $this->deterministicPrice($catalog, $importKey);
            $stock = 10 + (int) (abs(crc32($sku)) % 210);
            $brand = $this->brandForCategory($catalog, $seq);

            $nested = str_contains($rel, '/');
            $basename = basename($rel);

            if ($dry) {
                $created++;

                continue;
            }

            if (Product::query()->where(function ($q) use ($importKey, $publicUrl): void {
                $q->where('import_asset_key', $importKey)->orWhere('image_url', $publicUrl);
            })->exists()) {
                $skipped++;

                continue;
            }

            $category = $this->ensureCategoryModel($catalog, $label);

            Product::query()->create([
                'sku' => $sku,
                'model' => strtoupper(Str::limit(preg_replace('/[^a-z0-9]/i', '', $sku), 20, '')),
                'name' => $title,
                'short_description' => $short,
                'description' => $desc,
                'price' => $price,
                'category' => $label,
                'category_id' => (string) $category->getKey(),
                'category_key' => $catalog,
                'catalog_category' => $catalog,
                'slug' => $meta->slug($title, $seq),
                'import_asset_key' => $importKey,
                'image_name' => $nested ? null : ProductImagePaths::sanitizeBasename($basename),
                'image_url' => $publicUrl,
                'images' => [$publicUrl],
                'stock' => $stock,
                'stock_quantity' => $stock,
                'brand' => $brand,
                'rating' => round(4.2 + (abs(crc32($sku)) % 8) / 10, 1),
                'warehouse' => 'WH-'.str_pad((string) (1 + (abs(crc32($sku)) % 3)), 2, '0', STR_PAD_LEFT),
                'warehouse_row' => 'R-'.(1 + (abs(crc32($sku.'r')) % 12)),
                'warehouse_section' => 'SEC-'.(1 + (abs(crc32($sku.'s')) % 24)),
            ]);
            $created++;
        }

        $this->info(($dry ? 'Would create ' : 'Created ').$created.' product(s)'.($skipped > 0 ? ", skipped {$skipped} duplicate(s)" : '').'.');
        foreach (self::FOLDER_ORDER as $f) {
            $n = $perCategory[$f] ?? 0;
            if ($n > 0) {
                $this->line("  • {$f}: {$n}");
            }
        }

        return self::SUCCESS;
    }

    /**
     * @param  array<string, list<string>>  $byFolder
     * @return array<string, int>
     */
    private function allocateQuotas(int $total, array $byFolder): array
    {
        $folders = self::FOLDER_ORDER;
        $n = count($folders);
        $base = intdiv($total, $n);
        $rem = $total % $n;
        $quotas = [];
        foreach ($folders as $i => $f) {
            $want = $base + ($i < $rem ? 1 : 0);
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
                $can = $have - $quotas[$f];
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
    private function buildPlan(CatalogFilesystemImageScanner $scanner, array $byFolder, array $quotas): array
    {
        $usedUrls = [];
        $plan = [];
        foreach (self::FOLDER_ORDER as $folder) {
            $take = $quotas[$folder] ?? 0;
            foreach ($byFolder[$folder] ?? [] as $rel) {
                if ($take <= 0) {
                    break;
                }
                $url = $scanner->publicUrl($folder, $rel);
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

    private function longDescription(string $title, string $label, string $catalog): string
    {
        $p1 = "{$title} is a {$label} SKU sourced from your on-disk catalog assets under the official category folder.";
        $p2 = 'Specifications, packaging, and regional certifications may vary; verify mounting, power, and network requirements before installation.';
        $p3 = match ($catalog) {
            'surveillance_cameras' => 'Optimized for continuous recording workflows with modern VMS platforms.',
            'access_control' => 'Designed for secure facility entry with badge, biometric, or hybrid verification paths.',
            'dvr_nvr_systems' => 'Built for reliable recording retention with expandable storage topologies.',
            'networking_equipment' => 'Suitable for structured cabling environments with managed switching and PoE budgets.',
            'sensor_modules' => 'Ideal for edge sensing, alarm integrations, and supervised I/O expansions.',
            'storage_devices' => 'Tuned for sustained write workloads including video surveillance and warm archives.',
            'cinema_lenses' => 'Crafted for cinema-style capture pipelines with controlled flare and color behavior.',
            default => 'Ready for professional integration with your existing security and AV stack.',
        };

        return $p1."\n\n".$p2."\n\n".$p3;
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
            default => ['SecurLed Pro', 'SecurLED', 'ProVision'],
        };

        return $pool[abs(crc32($catalog.'|'.$seq)) % count($pool)];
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
                $sku = 'FS-'.strtoupper(bin2hex(random_bytes(4))).'-'.$seq;
                break;
            }
        }

        return $sku;
    }

    private function ensureCategoryModel(string $catalogSlug, string $label): Category
    {
        return Category::query()->updateOrCreate(
            ['slug' => $catalogSlug],
            ['name' => $label]
        );
    }
}
