<?php

namespace App\Console\Commands;

use App\Contracts\ProductAiImageGenerator;
use App\Models\Product;
use App\Services\ProductAiImagePromptBuilder;
use App\Services\ProductCanonicalImageNameAssigner;
use App\Services\ProductCatalogHeroImageProcessor;
use App\Support\ProductImagePaths;
use Illuminate\Console\Command;
use Illuminate\Support\Collection;
use RuntimeException;
use Throwable;

class GenerateProductAiImagesCommand extends Command
{
    protected $signature = 'products:generate-ai-images
                            {--dry-run : Print prompts and targets only; no API calls}
                            {--limit= : Max products to process}
                            {--sku= : Only a single product SKU}
                            {--delay-ms= : Sleep between API calls (overrides config)}
                            {--assign-names : Re-assign every product image_name using catalog order (same as sync)}
                            {--skip-assign-names : Do not auto-fill missing image_name (skip products without it)}';

    protected $description = 'Generate AI ecommerce hero images from product metadata; writes JPEGs to frontend + backend public, preserves filenames.';

    public function handle(
        ProductAiImagePromptBuilder $prompts,
        ProductAiImageGenerator $generator,
        ProductCanonicalImageNameAssigner $nameAssigner,
    ): int {
        $dry = (bool) $this->option('dry-run');
        $skuFilter = trim((string) $this->option('sku'));
        $forceAssign = (bool) $this->option('assign-names');
        $skipAssign = (bool) $this->option('skip-assign-names');
        $limitOpt = $this->option('limit');
        $limit = is_numeric($limitOpt) ? max(1, (int) $limitOpt) : null;

        $delayCfg = (int) config('product_ai_images.rate_limit_ms', 2000);
        $delayOpt = $this->option('delay-ms');
        $delayMs = is_numeric($delayOpt) ? max(0, (int) $delayOpt) : $delayCfg;

        $provider = strtolower(trim((string) config('product_ai_images.provider', 'openai')));

        $outEdge = (int) config('product_ai_images.output.size', 1200);
        $jpegQ = (int) config('product_ai_images.output.jpeg_quality', 86);
        $processor = new ProductCatalogHeroImageProcessor($outEdge, $jpegQ);

        $roots = $this->publicRoots();
        if ($roots === []) {
            $this->error('No public roots found (frontend/public and backend/public).');

            return self::FAILURE;
        }

        /** @var Collection<int, Product> $all */
        $all = Product::query()
            ->orderBy('catalog_category')
            ->orderBy('category_key')
            ->orderBy('sku')
            ->get();

        if ($all->isEmpty()) {
            $this->warn('No products in database.');

            return self::SUCCESS;
        }

        $needsAssign = ! $skipAssign && ($forceAssign || $nameAssigner->anyMissingImageName());
        if ($needsAssign) {
            if ($dry) {
                $nameAssigner->hydrateLocalFields($all);
                $this->info('[dry-run] Canonical image names hydrated in memory for preview (database unchanged).');
            } else {
                $nameAssigner->assignAll();
                $all = Product::query()
                    ->orderBy('catalog_category')
                    ->orderBy('category_key')
                    ->orderBy('sku')
                    ->get();
                $this->info('Canonical image_name + local image_url saved for all products.');
            }
        }

        $products = $all;
        if ($skuFilter !== '') {
            $products = $products
                ->filter(fn (Product $p) => trim((string) ($p->sku ?? '')) === $skuFilter)
                ->values();
        }

        if ($products->isEmpty()) {
            $this->warn('No products matched filter.');

            return self::SUCCESS;
        }

        $this->info('Provider: '.$provider.' | To process: '.$products->count().($limit !== null ? ' | limit: '.$limit : ''));

        if (! $dry && $provider === 'openai') {
            $key = trim((string) config('product_ai_images.openai.api_key'));
            if ($key === '') {
                $this->error('OPENAI_API_KEY is missing. Add it to backend/.env (see .env.example), or run without API costs using stub mode:');
                $this->line('  PowerShell:  $env:PRODUCT_AI_IMAGE_PROVIDER="stub"; php artisan products:generate-ai-images --limit=1');
                $this->line('  CMD:         set PRODUCT_AI_IMAGE_PROVIDER=stub && php artisan products:generate-ai-images --limit=1');

                return self::FAILURE;
            }
        }

        $done = 0;
        $failed = 0;

        foreach ($products as $product) {
            if ($limit !== null && $done >= $limit) {
                break;
            }

            $label = $this->label($product);
            $imageName = trim((string) ($product->image_name ?? ''));
            if ($imageName === '') {
                $this->warn("[skip] {$label}: missing image_name (use default auto-assign, or run products:sync-local-images).");

                continue;
            }

            if (! ProductImagePaths::imageNamePassesPolicy($imageName)) {
                $this->warn("[skip] {$label}: invalid image_name policy.");

                continue;
            }

            $folder = ProductImagePaths::folderSlugFromProduct($product);
            $rel = 'images/products/'.$folder.'/'.$imageName;
            $prompt = $prompts->build($product);

            if ($dry) {
                $this->line("[dry-run] {$label} -> {$rel}");
                $this->line(substr($prompt, 0, 280).(strlen($prompt) > 280 ? '…' : ''));
                $done++;

                continue;
            }

            try {
                $raw = $generator->generate($prompt);
                $bytes = $processor->toSquareJpeg($raw);
                $this->writeAllRoots($roots, $rel, $bytes);

                $publicPath = ProductImagePaths::publicPath($folder, $imageName);
                $product->image_url = $publicPath;
                $product->images = [$publicPath];
                $product->save();

                $this->info("[ok] {$label} ({$rel})");
                $done++;
            } catch (Throwable $e) {
                $failed++;
                $this->error("[fail] {$label}: ".$e->getMessage());
            }

            if ($delayMs > 0 && ! $dry && $provider === 'openai') {
                usleep($delayMs * 1000);
            }
        }

        $this->info("Finished. Generated: {$done}, failures: {$failed}.");

        return $failed > 0 ? self::FAILURE : self::SUCCESS;
    }

    /**
     * @return list<string>
     */
    private function publicRoots(): array
    {
        return array_values(array_unique(array_filter([
            base_path('..'.DIRECTORY_SEPARATOR.'frontend'.DIRECTORY_SEPARATOR.'public'),
            public_path(),
        ])));
    }

    /**
     * @param  list<string>  $roots
     */
    private function writeAllRoots(array $roots, string $relativeUnix, string $bytes): void
    {
        foreach ($roots as $root) {
            $dest = $root.DIRECTORY_SEPARATOR.str_replace('/', DIRECTORY_SEPARATOR, $relativeUnix);
            $dir = dirname($dest);
            if (! is_dir($dir) && ! mkdir($dir, 0755, true) && ! is_dir($dir)) {
                throw new RuntimeException("Cannot create directory: {$dir}");
            }
            if (file_put_contents($dest, $bytes) === false) {
                throw new RuntimeException("Cannot write: {$dest}");
            }
        }
    }

    private function label(Product $product): string
    {
        $sku = trim((string) ($product->sku ?? ''));

        return $sku !== '' ? $sku : 'id:'.substr((string) $product->getKey(), 0, 12);
    }
}
