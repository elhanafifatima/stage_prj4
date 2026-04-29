<?php

namespace App\Console\Commands;

use App\Models\Product;
use App\Support\ProductImageResolver;
use Illuminate\Console\Command;

class AssignGeneratedProductImagesCommand extends Command
{
    protected $signature = 'products:assign-generated-images {--dry-run : Preview only}';

    protected $description = 'Assign category-based generated images with anti-repetition rotation.';

    public function handle(ProductImageResolver $resolver): int
    {
        $dryRun = (bool) $this->option('dry-run');
        $resolver->resetRotationState();
        $rows = Product::query()->orderBy('category_key')->orderBy('name')->get();

        $updated = 0;
        foreach ($rows as $i => $product) {
            $key = (string) ($product->category_key ?? $product->category_id ?? '');
            $label = (string) ($product->category ?? '');
            $assigned = $resolver->resolve($product, $key, $label, $i, false);

            $updated++;
            if ($dryRun) {
                $this->line('[dry-run] '.$product->name.' -> '.$assigned);
                continue;
            }

            $product->image_url = $assigned;
            $product->images = [$assigned];
            $product->save();
        }

        $this->info(($dryRun ? 'Previewed' : 'Updated').' products: '.$updated);

        return self::SUCCESS;
    }

}

