<?php

namespace App\Console\Commands;

use App\Models\Product;
use App\Support\ProductImageValidator;
use Illuminate\Console\Command;

class CleanupProductImagesCommand extends Command
{
    protected $signature = 'products:cleanup-images
                            {--dry-run : List products that would be deleted without removing them}';

    protected $description = 'Delete products with missing, placeholder, default, or non-existent product images.';

    public function handle(): int
    {
        $dry = (bool) $this->option('dry-run');
        $deleted = 0;
        $scanned = 0;

        $this->info('Scanning products for invalid images (only /images/products/* with real files allowed)...');
        if ($dry) {
            $this->warn('Dry run — no deletions.');
        }

        $query = Product::query()->orderBy('_id');
        foreach ($query->cursor() as $product) {
            $scanned++;
            if (ProductImageValidator::isProductValid($product)) {
                continue;
            }

            $name = (string) ($product->name ?? $product->sku ?? $product->getKey());
            $url = (string) ($product->image_url ?? '(empty)');
            $check = ProductImageValidator::validateForSave($product);
            $reason = $check['reason'] ?? 'invalid';

            if ($dry) {
                $this->line("  [would delete] {$name} — {$reason} — {$url}");
            } else {
                $product->delete();
            }
            $deleted++;
        }

        $remaining = $dry ? ($scanned - $deleted) : (int) Product::query()->count();
        $this->info(($dry ? 'Would delete' : 'Deleted')." {$deleted} invalid product(s) out of {$scanned} scanned.");
        if (! $dry) {
            $this->info("Remaining products with valid images: {$remaining}");
        }

        return self::SUCCESS;
    }
}
