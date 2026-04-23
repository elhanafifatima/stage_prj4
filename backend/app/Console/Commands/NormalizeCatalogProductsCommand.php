<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Artisan;

class NormalizeCatalogProductsCommand extends Command
{
    protected $signature = 'products:normalize-catalog
                            {--dry-run : Run cleanup in dry-run mode}
                            {--skip-images : Skip image generation pass}
                            {--limit= : Max products to process for image generation}';

    protected $description = 'Run catalog normalization: dedupe products, ensure Mongo indexes, refresh invalid images.';

    public function handle(): int
    {
        $dry = (bool) $this->option('dry-run');
        $skipImages = (bool) $this->option('skip-images');
        $limit = $this->option('limit');

        $this->info('Ensuring product indexes...');
        $indexCode = Artisan::call('products:ensure-indexes');
        $this->line(trim(Artisan::output()));
        if ($indexCode !== 0) {
            return self::FAILURE;
        }

        $this->info('Cleaning duplicate/off-topic products...');
        $cleanupArgs = [];
        if ($dry) {
            $cleanupArgs['--dry-run'] = true;
        }
        // Keep products even if they currently share the same image;
        // images are fixed in the generation pass instead of deleting rows.
        $cleanupArgs['--skip-image-dedupe'] = true;
        $cleanupCode = Artisan::call('products:cleanup', $cleanupArgs);
        $this->line(trim(Artisan::output()));
        if ($cleanupCode !== 0) {
            return self::FAILURE;
        }

        if ($skipImages) {
            $this->warn('Skipping image normalization pass.');

            return self::SUCCESS;
        }

        $this->info('Refreshing missing/duplicate product images...');
        $imagesArgs = [];
        if ($dry) {
            $imagesArgs['--dry-run'] = true;
        }
        if (is_numeric($limit)) {
            $imagesArgs['--limit'] = max(1, (int) $limit);
        }
        $imagesCode = Artisan::call('products:generate-images', $imagesArgs);
        $this->line(trim(Artisan::output()));

        return $imagesCode === 0 ? self::SUCCESS : self::FAILURE;
    }
}
