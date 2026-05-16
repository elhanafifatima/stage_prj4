<?php

namespace App\Console\Commands;

use App\Models\Product;
use App\Support\ProductImagesList;
use App\Support\ProductPublicImageLocator;
use Illuminate\Console\Command;

class ProductsVerifyImagesCommand extends Command
{
    protected $signature = 'products:verify-images
                            {--dry-run : Report only; do not save changes}
                            {--allow-default : If no file can be matched, set /images/default-product.jpg}';

    protected $description = 'Verify each product image_url exists on disk; print broken paths and repair via folder aliases / basename search.';

    public function handle(): int
    {
        $dry = (bool) $this->option('dry-run');
        $allowDefault = (bool) $this->option('allow-default');

        $broken = [];
        $ok = 0;
        $updated = 0;

        foreach (Product::query()->orderBy('_id')->cursor() as $product) {
            $dirty = false;
            $raw = trim((string) ($product->image_url ?? ''));
            $normalized = ProductPublicImageLocator::normalizeProductImagePublicUrl($raw);
            if ($normalized !== $raw && $normalized !== '') {
                $product->image_url = $normalized;
                $dirty = true;
            }

            $current = trim((string) ($product->image_url ?? ''));
            if ($current === '') {
                $broken[] = ['sku' => $product->sku, 'issue' => 'empty image_url', 'was' => $raw];
                if ($allowDefault) {
                    $product->image_url = '/images/default-product.jpg';
                    $product->images = ['/images/default-product.jpg'];
                    $product->image_name = null;
                    $dirty = true;
                }
            } elseif (ProductPublicImageLocator::exists($current)) {
                $ok++;
            } else {
                $fixed = ProductPublicImageLocator::resolveToExistingPublicUrl($current, $product);
                if ($fixed !== null && $fixed !== $current) {
                    $broken[] = ['sku' => $product->sku, 'issue' => 'repaired', 'was' => $current, 'now' => $fixed];
                    $product->image_url = $fixed;
                    $imgs = ProductImagesList::coerce($product->images);
                    if ($imgs === [] || ! in_array($fixed, $imgs, true)) {
                        $product->images = array_values(array_unique(array_merge([$fixed], $imgs)));
                    }
                    if (ProductPublicImageLocator::productImagePathIsNested($fixed)) {
                        $product->image_name = null;
                    }
                    $dirty = true;
                } else {
                    $broken[] = ['sku' => $product->sku, 'issue' => 'still missing on disk', 'was' => $current];
                    if ($allowDefault) {
                        $product->image_url = '/images/default-product.jpg';
                        $product->images = ['/images/default-product.jpg'];
                        $product->image_name = null;
                        $dirty = true;
                    }
                }
            }

            if ($dirty && ! $dry) {
                $product->save();
                $updated++;
            } elseif ($dirty && $dry) {
                $updated++;
            }
        }

        foreach ($broken as $row) {
            $line = ($row['sku'] ?? '?').': '.($row['issue'] ?? '').' | '.($row['was'] ?? '');
            if (isset($row['now'])) {
                $line .= ' => '.$row['now'];
            }
            $this->warn($line);
        }

        $this->info('OK on disk: '.$ok);
        $this->info(($dry ? 'Would update rows: ' : 'Updated rows: ').$updated);
        $this->info('Issues / repairs logged: '.count($broken));

        return self::SUCCESS;
    }
}
