<?php

namespace App\Console\Commands;

use App\Models\Product;
use App\Services\ImageService;
use App\Services\UsedProductImageRegistry;
use App\Support\ProductDocumentFields;
use App\Support\ProductImageKeywordMapper;
use Illuminate\Console\Command;

class GenerateProductImages extends Command
{
    protected $signature = 'products:generate-images
                            {--force : Re-assign even when current URL is valid and unique}
                            {--dry-run : Show actions without saving}
                            {--limit= : Max products to process}
                            {--skip-validation : Skip HTTP validation (faster, less safe)}';

    protected $description = 'Assign a unique HTTPS image per product (cameras + electronic utilities), using stock APIs and curated fallbacks.';

    public function handle(ImageService $images, ProductImageKeywordMapper $keywordMapper): int
    {
        $dry = (bool) $this->option('dry-run');
        $force = (bool) $this->option('force');
        $skipValidation = (bool) $this->option('skip-validation');
        $limit = $this->option('limit');
        $limitN = is_numeric($limit) ? max(1, (int) $limit) : null;

        /** @var array<string, int> $urlCounts */
        $urlCounts = [];
        foreach (Product::query()->cursor() as $row) {
            $u = ProductDocumentFields::imageUrl($row);
            if ($u === null) {
                continue;
            }
            $k = UsedProductImageRegistry::key($u);
            $urlCounts[$k] = ($urlCounts[$k] ?? 0) + 1;
        }

        $existingUrls = [];
        foreach (Product::query()->cursor() as $row) {
            $u = ProductDocumentFields::imageUrl($row);
            if ($u !== null) {
                $existingUrls[] = $u;
            }
        }
        $registry = new UsedProductImageRegistry($existingUrls);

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

            $current = ProductDocumentFields::imageUrl($product);
            $key = $current !== null ? UsedProductImageRegistry::key($current) : null;
            $shared = $key !== null && ($urlCounts[$key] ?? 0) > 1;

            $needsNew = $force
                || $shared
                || ! Product::imageUrlPassesPolicy($current);

            if (! $needsNew && $current !== null) {
                if (! $skipValidation && ! $images->validateImageUrl($current)) {
                    $needsNew = true;
                }
            }

            if (! $needsNew) {
                $label = $this->productLabel($product);
                $this->line("[skip] {$label}: valid unique image");

                continue;
            }

            $mapperQueries = $keywordMapper->searchQueries($product);
            $preview = array_slice($mapperQueries, 0, 3);
            $label = $this->productLabel($product);
            $this->line('[query] '.$label.': '.implode(' | ', $preview).(count($mapperQueries) > 3 ? ' …' : ''));

            $raw = $images->fetchCandidateUrlsForProduct($product);
            $picked = $this->pickFirstUsable(
                $this->shuffleCandidatesForSku($raw, $this->shuffleSeed($product)),
                $registry,
                $images,
                $skipValidation,
            );
            if ($picked === null) {
                $picked = $this->pickFirstUsable($raw, $registry, $images, $skipValidation);
            }

            if ($picked === null) {
                $seed = crc32((string) $product->getKey().':'.ProductDocumentFields::sku($product));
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
                $this->error("[fail] {$label}: no unique valid image found");

                continue;
            }

            if ($dry) {
                $this->info("[dry-run] {$label} => {$picked}");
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
            $this->info("[ok] {$label}");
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
    private function shuffleCandidatesForSku(array $candidates, string $seed): array
    {
        $n = count($candidates);
        if ($n <= 1) {
            return $candidates;
        }
        $copy = $candidates;
        mt_srand((int) (crc32($seed) & 0x7fffffff));
        shuffle($copy);
        mt_srand();

        return $copy;
    }

    private function shuffleSeed(Product $product): string
    {
        $sku = ProductDocumentFields::sku($product);

        return $sku !== '' ? $sku : (string) $product->getKey();
    }

    private function productLabel(Product $product): string
    {
        $sku = ProductDocumentFields::sku($product);

        return $sku !== '' ? $sku : 'id:'.substr((string) $product->getKey(), 0, 12);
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
