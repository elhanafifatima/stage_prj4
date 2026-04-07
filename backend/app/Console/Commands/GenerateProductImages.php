<?php

namespace App\Console\Commands;

use App\Models\Product;
use App\Services\ImageService;
use App\Services\UsedProductImageRegistry;
use App\Support\ProductImageKeywordMapper;
use Illuminate\Console\Command;

class GenerateProductImages extends Command
{
    protected $signature = 'products:generate-images
                            {--force : Re-assign even when current URL is valid and unique}
                            {--dry-run : Show actions without saving}
                            {--limit= : Max products to process}
                            {--skip-validation : Skip HTTP validation (faster, less safe)}';

    protected $description = 'Assign unique, validated product image_url values using stock APIs and curated fallbacks.';

    public function handle(ImageService $images, ProductImageKeywordMapper $keywordMapper): int
    {
        $dry = (bool) $this->option('dry-run');
        $force = (bool) $this->option('force');
        $skipValidation = (bool) $this->option('skip-validation');
        $limit = $this->option('limit');
        $limitN = is_numeric($limit) ? max(1, (int) $limit) : null;

        /** @var array<string, int> $urlCounts */
        $urlCounts = [];
        foreach (Product::query()->whereNotNull('image_url')->cursor() as $row) {
            $u = $row->image_url;
            if (! is_string($u) || trim($u) === '') {
                continue;
            }
            $k = UsedProductImageRegistry::key($u);
            $urlCounts[$k] = ($urlCounts[$k] ?? 0) + 1;
        }

        $registry = new UsedProductImageRegistry(
            Product::query()->whereNotNull('image_url')->pluck('image_url'),
        );

        $q = Product::query()->orderBy('_id');
        $total = (clone $q)->count();
        $this->info("Products in database: {$total}");

        $processed = 0;
        $updated = 0;

        foreach ($q->cursor() as $product) {
            if ($limitN !== null && $processed >= $limitN) {
                break;
            }
            $processed++;

            $current = $product->image_url;
            $key = is_string($current) && trim($current) !== ''
                ? UsedProductImageRegistry::key($current)
                : null;
            $shared = $key !== null && ($urlCounts[$key] ?? 0) > 1;

            $needsNew = $force
                || $shared
                || ! Product::imageUrlPassesPolicy(is_string($current) ? $current : null);

            if (! $needsNew && is_string($current)) {
                if (! $skipValidation && ! $images->validateImageUrl($current)) {
                    $needsNew = true;
                }
            }

            if (! $needsNew) {
                $this->line("[skip] {$product->sku}: valid unique image");

                continue;
            }

            $mapperQueries = $keywordMapper->searchQueries($product);
            $preview = array_slice($mapperQueries, 0, 3);
            $this->line('[query] '.$product->sku.': '.implode(' | ', $preview).(count($mapperQueries) > 3 ? ' …' : ''));

            $raw = $images->fetchCandidateUrlsForProduct($product);
            $picked = $this->pickFirstUsable(
                $this->shuffleCandidatesForSku($raw, (string) $product->sku),
                $registry,
                $images,
                $skipValidation,
            );
            if ($picked === null) {
                $picked = $this->pickFirstUsable($raw, $registry, $images, $skipValidation);
            }

            if ($picked === null) {
                $seed = crc32((string) $product->_id.':'.$product->sku);
                foreach ($images->fetchCuratedShuffled($seed) as $url) {
                    if ($registry->isUsed($url)) {
                        continue;
                    }
                    if ($images->urlHeuristicOffTopic($url)) {
                        continue;
                    }
                    if (! $skipValidation && ! $images->validateImageUrl($url)) {
                        continue;
                    }
                    $picked = $url;
                    break;
                }
            }

            if ($picked === null) {
                $this->error("[fail] {$product->sku}: no unique valid image found");

                continue;
            }

            if ($dry) {
                $this->info("[dry-run] {$product->sku} => {$picked}");
                if ($key !== null) {
                    $urlCounts[$key] = max(0, ($urlCounts[$key] ?? 1) - 1);
                }
                $registry->register($picked);
                $nk = UsedProductImageRegistry::key($picked);
                $urlCounts[$nk] = ($urlCounts[$nk] ?? 0) + 1;

                continue;
            }

            if ($key !== null) {
                $urlCounts[$key] = max(0, ($urlCounts[$key] ?? 1) - 1);
            }

            $product->image_url = $picked;
            $product->save();
            $registry->register($picked);
            $nk = UsedProductImageRegistry::key($picked);
            $urlCounts[$nk] = ($urlCounts[$nk] ?? 0) + 1;

            $updated++;
            $this->info("[ok] {$product->sku}");
        }

        $this->info($dry ? 'Dry run complete.' : "Updated {$updated} product(s).");

        return self::SUCCESS;
    }

    /**
     * Deterministic shuffle so SKUs do not all compete for the same leading Openverse hits.
     *
     * @param  list<string>  $candidates
     * @return list<string>
     */
    private function shuffleCandidatesForSku(array $candidates, string $sku): array
    {
        $n = count($candidates);
        if ($n <= 1) {
            return $candidates;
        }
        $copy = $candidates;
        mt_srand((int) (crc32($sku) & 0x7fffffff));
        shuffle($copy);
        mt_srand();

        return $copy;
    }

    /**
     * @param  list<string>  $candidates
     */
    private function pickFirstUsable(array $candidates, UsedProductImageRegistry $registry, ImageService $images, bool $skipValidation): ?string
    {
        foreach ($candidates as $url) {
            if (! is_string($url) || $url === '') {
                continue;
            }
            if ($registry->isUsed($url)) {
                continue;
            }
            if ($images->urlHeuristicOffTopic($url)) {
                continue;
            }
            if (! $skipValidation && ! $images->validateImageUrl($url)) {
                continue;
            }

            return $url;
        }

        return null;
    }
}
