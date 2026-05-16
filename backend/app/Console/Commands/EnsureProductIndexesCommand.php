<?php

namespace App\Console\Commands;

use App\Models\Product;
use Illuminate\Console\Command;

class EnsureProductIndexesCommand extends Command
{
    protected $signature = 'products:ensure-indexes {--drop-legacy : Drop legacy duplicate indexes if they exist}';

    protected $description = 'Ensure MongoDB indexes used by catalog filtering and duplicate prevention.';

    public function handle(): int
    {
        $collection = Product::raw(static fn ($col) => $col);

        try {
            $existing = [];
            foreach ($collection->listIndexes() as $idx) {
                $key = $idx['key'] ?? [];
                if (! is_array($key)) {
                    continue;
                }
                $parts = [];
                foreach ($key as $field => $direction) {
                    $parts[] = $field.':'.$direction;
                }
                $existing[] = implode('|', $parts);
            }

            $wanted = [
                ['category_id' => 1],
                ['catalog_category' => 1],
                ['price' => 1],
                ['created_at' => -1],
                ['name' => 1],
                ['slug' => 1],
            ];

            foreach ($wanted as $indexKey) {
                $parts = [];
                foreach ($indexKey as $field => $direction) {
                    $parts[] = $field.':'.$direction;
                }
                $signature = implode('|', $parts);
                if (in_array($signature, $existing, true)) {
                    continue;
                }
                $collection->createIndex($indexKey, ['background' => true]);
            }

            // Unique SKU (sparse for legacy docs without SKU)
            $collection->createIndex(
                ['sku' => 1],
                [
                    'name' => 'uniq_sku',
                    'unique' => true,
                    'background' => true,
                    'sparse' => true,
                ]
            );

            // Unique name + model pair (sparse for partial legacy docs)
            $collection->createIndex(
                ['name' => 1, 'model' => 1],
                [
                    'name' => 'uniq_name_model',
                    'unique' => true,
                    'background' => true,
                    'sparse' => true,
                ]
            );

            $collection->createIndex(
                ['import_asset_key' => 1],
                [
                    'name' => 'uniq_import_asset_key',
                    'unique' => true,
                    'background' => true,
                    'sparse' => true,
                ]
            );

            $collection->createIndex(
                ['slug' => 1],
                [
                    'name' => 'uniq_slug',
                    'unique' => true,
                    'background' => true,
                    'sparse' => true,
                ]
            );

            if ((bool) $this->option('drop-legacy')) {
                $indexes = $collection->listIndexes();
                foreach ($indexes as $idx) {
                    $name = (string) ($idx['name'] ?? '');
                    if ($name === '' || in_array($name, ['_id_', 'products_name_idx', 'products_category_idx', 'products_catalog_category_idx', 'products_sku_idx'], true)) {
                        continue;
                    }
                    if (str_starts_with($name, 'name_') || str_starts_with($name, 'category_')) {
                        $collection->dropIndex($name);
                    }
                }
            }

            $this->info('Product indexes ensured: category_id, catalog_category, slug, price, created_at, name, uniq_sku, uniq_name_model, uniq_import_asset_key, uniq_slug.');

            return self::SUCCESS;
        } catch (\Throwable $e) {
            $this->error('Failed to ensure indexes: '.$e->getMessage());

            return self::FAILURE;
        }
    }
}
