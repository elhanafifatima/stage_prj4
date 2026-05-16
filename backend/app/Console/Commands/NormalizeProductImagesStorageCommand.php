<?php

namespace App\Console\Commands;

use App\Models\Product;
use App\Support\ProductImagesList;
use Illuminate\Console\Command;
use MongoDB\Collection;

/**
 * Rewrites MongoDB documents where `images` is stored as a JSON string into a BSON array.
 */
class NormalizeProductImagesStorageCommand extends Command
{
    protected $signature = 'products:normalize-images-storage {--dry-run : List changes only}';

    protected $description = 'Convert products.images from JSON string to native array in MongoDB.';

    public function handle(): int
    {
        $dry = (bool) $this->option('dry-run');
        $updated = 0;

        /** @var Collection $collection */
        $collection = Product::raw(static fn ($col) => $col);

        foreach ($collection->find([]) as $doc) {
            $images = $doc['images'] ?? null;
            if (! is_string($images)) {
                continue;
            }

            $coerced = ProductImagesList::coerce($images);
            if ($dry) {
                $this->line('[dry-run] '.(string) $doc['_id'].' -> array('.count($coerced).' paths)');
                $updated++;

                continue;
            }

            $collection->updateOne(
                ['_id' => $doc['_id']],
                ['$set' => ['images' => $coerced]]
            );
            $updated++;
        }

        $this->info($dry ? "Would update {$updated} document(s)." : "Updated {$updated} document(s).");

        return self::SUCCESS;
    }
}
