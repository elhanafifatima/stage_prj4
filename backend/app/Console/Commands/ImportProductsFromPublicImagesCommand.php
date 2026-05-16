<?php

namespace App\Console\Commands;

use App\Models\Product;
use App\Services\CatalogProductSynchronizer;
use Illuminate\Console\Command;

class ImportProductsFromPublicImagesCommand extends Command
{
    protected $signature = 'products:import-from-public-images
                            {--dry-run : Preview without writing}
                            {--frontend-public= : Path to frontend/public}
                            {--total=60 : Target product count from disk images}
                            {--min-per-category=8 : Minimum products per category folder}
                            {--no-dedupe : Skip duplicate removal}';

    protected $description = 'Scan frontend/public/images/products, repair category links, dedupe, and create missing catalog products.';

    public function handle(CatalogProductSynchronizer $sync): int
    {
        $dry = (bool) $this->option('dry-run');
        $frontend = (string) ($this->option('frontend-public') ?: base_path('..'.DIRECTORY_SEPARATOR.'frontend'.DIRECTORY_SEPARATOR.'public'));
        $frontend = realpath($frontend) ?: $frontend;

        if (! is_dir($frontend)) {
            $this->error("Frontend public directory not found: {$frontend}");

            return self::FAILURE;
        }

        $this->info('Scanning: '.str_replace('\\', '/', $frontend).'/images/products');
        if ($dry) {
            $this->warn('Dry run — no database writes.');
        }

        $result = $sync->run(
            $frontend,
            $dry,
            max(7, (int) $this->option('total')),
            max(1, (int) $this->option('min-per-category')),
            ! (bool) $this->option('no-dedupe'),
        );

        $this->info("Categories ensured: {$result['categories_ensured']}");
        $this->info("Products repaired: {$result['repaired']}");
        $this->info("Duplicates removed: {$result['deduped']}");
        $this->info("Created: {$result['created']}, skipped (already exist): {$result['skipped']}, failed: {$result['failed']}.");

        foreach ($result['per_category'] as $folder => $count) {
            if ($count > 0) {
                $this->line("  • {$folder}: +{$count} new");
            }
        }

        foreach ($result['errors'] as $err) {
            $this->error($err);
        }

        $total = (int) Product::query()->count();
        $this->info("Total products in database: {$total}");

        if (! $dry) {
            $this->call('products:repair-image-paths');
            $this->call('products:ensure-indexes');
            $this->call('products:cleanup-images');
        }

        return $result['failed'] > 0 ? self::FAILURE : self::SUCCESS;
    }
}
