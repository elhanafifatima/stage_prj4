<?php

namespace App\Console\Commands;

use App\Models\Product;
use App\Support\ProductImagePaths;
use Illuminate\Console\Command;

/**
 * Assigns unique image_name per product (by catalog category), copies assets under
 * frontend/public and backend/public, updates Mongo image_url/images.
 */
class SyncProductLocalImagesCommand extends Command
{
    protected $signature = 'products:sync-local-images
                            {--dry-run : Show planned changes only}
                            {--prune : Delete legacy filenames (cam1.jpg, lens1.jpg, …) after sync}';

    protected $description = 'Assign image_name, copy/rename local product images to match DB, update products collection.';

    /** @var array<string, list<string>> */
    private const LEGACY_GLOBS_BY_FOLDER = [
        'surveillance-cameras' => ['cam1.jpg', 'cam2.jpg', 'cam3.jpg', 'cam4.jpg', 'cam5.jpg', 'cam6.jpg', 'cam7.jpg', 'cam8.jpg', 'cam9.jpg', 'cam10.jpg'],
        'sensor-modules' => ['sensor1.jpg', 'sensor2.jpg', 'sensor3.jpg', 'sensor4.jpg', 'sensor5.jpg', 'sensor6.jpg', 'sensor7.jpg', 'sensor8.jpg', 'sensor9.jpg', 'sensor10.jpg'],
        'cinema-lenses' => ['lens1.jpg', 'lens2.jpg', 'lens3.jpg', 'lens4.jpg', 'lens5.jpg', 'lens6.jpg', 'lens7.jpg', 'lens8.jpg', 'lens9.jpg', 'lens10.jpg'],
        'storage-devices' => ['hdd1.jpg', 'hdd2.jpg', 'hdd3.jpg', 'nas1.jpg', 'nas2.jpg', 'ssd1.jpg', 'ssd2.jpg', 'ssd3.jpg', 'storage1.jpg', 'storage2.jpg'],
    ];

    public function handle(): int
    {
        $dry = (bool) $this->option('dry-run');
        $prune = (bool) $this->option('prune');

        $roots = array_values(array_unique(array_filter([
            base_path('..'.DIRECTORY_SEPARATOR.'frontend'.DIRECTORY_SEPARATOR.'public'),
            public_path(),
        ])));

        $products = Product::query()
            ->orderBy('catalog_category')
            ->orderBy('category_key')
            ->orderBy('sku')
            ->get();

        if ($products->isEmpty()) {
            $this->warn($dry ? 'No products to sync (dry-run).' : 'No products in the database; skipped sync and prune.');

            return self::SUCCESS;
        }

        $byCat = [];
        foreach ($products as $p) {
            $cat = (string) ($p->catalog_category ?? $p->category_key ?? $p->category_id ?? 'uncategorized');
            $byCat[$cat] ??= [];
            $byCat[$cat][] = $p;
        }

        $saved = 0;
        foreach ($byCat as $catKey => $group) {
            $folder = ProductImagePaths::folderSlugFromCategoryKey($catKey);
            $pool = self::LEGACY_GLOBS_BY_FOLDER[$folder] ?? self::LEGACY_GLOBS_BY_FOLDER['surveillance-cameras'];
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
                $rel = 'images/products/'.$folder.'/'.$imageName;
                $sourceLegacy = $pool[$i % count($pool)];
                $sourceRel = 'images/products/'.$folder.'/'.$sourceLegacy;

                if ($dry) {
                    $this->line("[dry-run] {$product->sku} -> {$imageName} (from {$sourceLegacy})");

                    continue;
                }

                $srcAbs = $this->firstExistingPath($roots, $sourceRel);
                if ($srcAbs === null) {
                    $this->warn("Missing source for {$sourceRel}; skip copy for {$imageName}");

                    continue;
                }
                foreach ($roots as $root) {
                    $dest = $root.DIRECTORY_SEPARATOR.str_replace('/', DIRECTORY_SEPARATOR, $rel);
                    $dir = dirname($dest);
                    if (! is_dir($dir)) {
                        mkdir($dir, 0755, true);
                    }
                    if (! copy($srcAbs, $dest)) {
                        $this->error("Failed copy {$srcAbs} -> {$dest}");

                        return self::FAILURE;
                    }
                }

                $product->image_name = $imageName;
                $product->image_url = ProductImagePaths::publicPath($folder, $imageName);
                $product->images = [$product->image_url];
                $product->save();
                $saved++;
            }
        }

        if ($dry) {
            $this->info('Dry run complete.');

            return self::SUCCESS;
        }

        if ($prune && $saved > 0) {
            foreach ($roots as $root) {
                foreach (self::LEGACY_GLOBS_BY_FOLDER as $folder => $legacies) {
                    foreach ($legacies as $legacy) {
                        $path = $root.DIRECTORY_SEPARATOR.'images'.DIRECTORY_SEPARATOR.'products'.DIRECTORY_SEPARATOR.$folder.DIRECTORY_SEPARATOR.$legacy;
                        if (is_file($path)) {
                            unlink($path);
                            $this->line("Removed legacy {$path}");
                        }
                    }
                }
            }
        }

        $this->info('Product images synced.');

        return self::SUCCESS;
    }

    /**
     * @param  list<string>  $roots
     */
    private function firstExistingPath(array $roots, string $relativeUnix): ?string
    {
        foreach ($roots as $root) {
            $path = $root.DIRECTORY_SEPARATOR.str_replace('/', DIRECTORY_SEPARATOR, $relativeUnix);
            if (is_file($path)) {
                return $path;
            }
        }

        return null;
    }
}
