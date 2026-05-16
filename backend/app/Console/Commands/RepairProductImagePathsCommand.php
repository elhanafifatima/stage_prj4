<?php

namespace App\Console\Commands;

use App\Services\ProductCatalogImageRepairer;
use Illuminate\Console\Command;

class RepairProductImagePathsCommand extends Command
{
    protected $signature = 'products:repair-image-paths {--dry-run : Preview changes}';

    protected $description = 'Fix product image_url (correct folder + filename case) and recategorize from import_asset_key.';

    public function handle(ProductCatalogImageRepairer $repairer): int
    {
        $dry = (bool) $this->option('dry-run');
        if ($dry) {
            $this->warn('Dry run — no writes.');
        }

        $result = $repairer->repairAll($dry);

        $this->info("Repaired: {$result['repaired']}, recategorized: {$result['recategorized']}, skipped: {$result['skipped']}, failed: {$result['failed']}.");

        if (! $dry) {
            $this->call('products:cleanup-images');
        }

        return self::SUCCESS;
    }
}
