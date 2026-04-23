<?php

namespace App\Console\Commands;

use App\Models\Product;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class LocalizeProductImagesCommand extends Command
{
    protected $signature = 'products:localize-images {--dry-run : Preview only} {--limit=120 : Max products to process}';

    protected $description = 'Download remote product images into public/images/products and update Mongo image_url paths.';

    public function handle(): int
    {
        $dry = (bool) $this->option('dry-run');
        $limit = max(1, (int) $this->option('limit'));
        $processed = 0;
        $updated = 0;

        $targetDir = public_path('images/products');
        if (! is_dir($targetDir) && ! mkdir($targetDir, 0777, true) && ! is_dir($targetDir)) {
            $this->error("Cannot create directory: {$targetDir}");
            return self::FAILURE;
        }

        foreach (Product::query()->orderBy('_id')->cursor() as $product) {
            if ($processed >= $limit) {
                break;
            }
            $processed++;

            $raw = trim((string) ($product->image_url ?? ''));
            if ($raw === '' || str_starts_with($raw, '/images/products/')) {
                continue;
            }
            if (! filter_var($raw, FILTER_VALIDATE_URL)) {
                continue;
            }

            try {
                $response = Http::timeout(20)->get($raw);
                if (! $response->successful()) {
                    $this->warn("Skip ({$product->name}): HTTP {$response->status()}");
                    continue;
                }
                $bytes = $response->body();
                if ($bytes === '') {
                    continue;
                }

                $ext = $this->extensionFromContentType((string) $response->header('Content-Type'));
                $filename = Str::slug((string) ($product->name ?: 'product')).'-'.substr(sha1((string) $product->getKey()), 0, 10).'.'.$ext;
                $fullPath = $targetDir.DIRECTORY_SEPARATOR.$filename;

                if ($dry) {
                    $this->line("[dry-run] {$raw} -> /images/products/{$filename}");
                    continue;
                }

                file_put_contents($fullPath, $bytes);
                $product->image_url = '/images/products/'.$filename;
                $product->save();
                $updated++;
            } catch (\Throwable $e) {
                $this->warn("Skip ({$product->name}): ".$e->getMessage());
            }
        }

        $this->info("Processed: {$processed}, localized: {$updated}");
        return self::SUCCESS;
    }

    private function extensionFromContentType(string $contentType): string
    {
        $type = strtolower(trim(explode(';', $contentType)[0]));
        return match ($type) {
            'image/png' => 'png',
            'image/webp' => 'webp',
            default => 'jpg',
        };
    }
}
