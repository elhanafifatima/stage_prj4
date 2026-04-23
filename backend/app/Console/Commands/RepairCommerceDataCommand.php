<?php

namespace App\Console\Commands;

use App\Models\Client;
use App\Models\Category;
use App\Models\Product;
use App\Models\ShopOrder;
use App\Models\User;
use Illuminate\Console\Command;

class RepairCommerceDataCommand extends Command
{
    protected $signature = 'commerce:repair-data {--dry-run : Preview changes only}';

    protected $description = 'Repair product schema, dedupe catalog rows, normalize categories, and backfill order identity.';

    public function handle(): int
    {
        $dry = (bool) $this->option('dry-run');
        $this->info($dry ? 'Running in dry-run mode.' : 'Running repair in write mode.');

        $this->line('Step 1/4: validating product required fields...');
        $productFixes = $this->repairProducts($dry);
        $this->info("Products repaired: {$productFixes}");

        $this->line('Step 2/4: normalizing categories...');
        $categoryFixes = $this->normalizeCategories($dry);
        $this->info("Category links repaired: {$categoryFixes}");

        $this->line('Step 3/4: removing duplicate products by SKU/name+model...');
        $deduped = $this->dedupeProductsByName($dry);
        $this->info("Duplicate products removed: {$deduped}");

        $this->line('Step 4/4: backfilling order client identity...');
        $orderFixes = $this->repairOrders($dry);
        $this->info("Orders repaired: {$orderFixes}");

        return self::SUCCESS;
    }

    private function repairProducts(bool $dry): int
    {
        $updated = 0;
        foreach (Product::query()->cursor() as $product) {
            $dirty = false;

            if (! is_string($product->name) || trim($product->name) === '') {
                $product->name = 'Unnamed product';
                $dirty = true;
            }
            if (! is_numeric($product->price)) {
                $product->price = 0;
                $dirty = true;
            }
            if (! is_string($product->category) || trim($product->category) === '') {
                $product->category = 'Uncategorized';
                $dirty = true;
            }
            if (! is_string($product->image_url) || trim($product->image_url) === '') {
                $product->image_url = '/images/products/default-camera.svg';
                $dirty = true;
            }
            if (! is_array($product->images) || count($product->images) === 0) {
                $product->images = [$product->image_url];
                $dirty = true;
            }
            if (! is_array($product->specs)) {
                $product->specs = [
                    'resolution' => null,
                    'nightVision' => null,
                    'sensorType' => null,
                ];
                $dirty = true;
            }
            if (! is_numeric($product->stock) && is_numeric($product->stock_quantity)) {
                $product->stock = (int) $product->stock_quantity;
                $dirty = true;
            }
            if (! is_numeric($product->stock_quantity) && is_numeric($product->stock)) {
                $product->stock_quantity = (int) $product->stock;
                $dirty = true;
            }

            if (! $dirty) {
                continue;
            }

            if (! $dry) {
                $product->save();
            }
            $updated++;
        }
        return $updated;
    }

    private function dedupeProductsByName(bool $dry): int
    {
        $removed = 0;
        $groups = [];

        foreach (Product::query()->orderBy('_id')->cursor() as $product) {
            $sku = mb_strtolower(trim((string) ($product->sku ?? '')), 'UTF-8');
            $name = mb_strtolower(trim((string) ($product->name ?? '')), 'UTF-8');
            $model = mb_strtolower(trim((string) ($product->model ?? '')), 'UTF-8');
            $key = $sku !== '' ? "sku:{$sku}" : ($name !== '' && $model !== '' ? "nm:{$name}|{$model}" : '');
            if ($key === '') {
                continue;
            }
            $groups[$key] ??= [];
            $groups[$key][] = $product;
        }

        foreach ($groups as $key => $rows) {
            if (count($rows) < 2) {
                continue;
            }
            array_shift($rows);
            foreach ($rows as $drop) {
                if (! $dry) {
                    $drop->delete();
                }
                $removed++;
            }
            $this->line("Deduped: {$key} ({$removed} removed total)");
        }

        return $removed;
    }

    private function normalizeCategories(bool $dry): int
    {
        $fixed = 0;
        $map = [
            'surveillance_cameras' => 'Cameras',
            'cine_lenses' => 'Lenses',
            'sensor_modules' => 'Sensors',
            'accessories' => 'Accessories',
        ];

        $categoryBySlug = [];
        foreach ($map as $slug => $name) {
            $cat = Category::query()->firstOrCreate(['slug' => $slug], ['name' => $name]);
            $categoryBySlug[$slug] = (string) $cat->getKey();
        }

        foreach (Product::query()->cursor() as $product) {
            $rawCat = trim((string) ($product->category_id ?? $product->catalog_category ?? $product->category ?? ''));
            $slug = $this->guessCategorySlug($rawCat);
            if (! isset($categoryBySlug[$slug])) {
                continue;
            }
            $dirty = false;
            if ((string) ($product->category_id ?? '') !== $categoryBySlug[$slug]) {
                $product->category_id = $categoryBySlug[$slug];
                $dirty = true;
            }
            if (! is_string($product->category) || trim((string) $product->category) === '') {
                $product->category = $map[$slug];
                $dirty = true;
            }
            if ($dirty) {
                if (! $dry) {
                    $product->save();
                }
                $fixed++;
            }
        }

        return $fixed;
    }

    private function guessCategorySlug(string $value): string
    {
        $v = mb_strtolower($value, 'UTF-8');
        if (str_contains($v, 'lens')) {
            return 'cine_lenses';
        }
        if (str_contains($v, 'sensor')) {
            return 'sensor_modules';
        }
        if (str_contains($v, 'access')) {
            return 'accessories';
        }
        return 'surveillance_cameras';
    }

    private function repairOrders(bool $dry): int
    {
        $updated = 0;
        foreach (ShopOrder::query()->cursor() as $order) {
            $rawUserId = (string) ($order->user_id ?? '');
            $rawClientId = (string) ($order->client_id ?? '');
            $clientId = $rawUserId !== '' ? $rawUserId : $rawClientId;
            $client = $this->resolveClient($clientId);
            $ship = is_array($order->ship_to) ? $order->ship_to : [];
            $emailFromOrder = (string) ($order->client_email ?? ($ship['email'] ?? ''));
            $emailNormalized = mb_strtolower(trim($emailFromOrder), 'UTF-8');

            if (! $client && $emailNormalized !== '') {
                $client = User::query()->where('email', $emailNormalized)->first();
                if (! $client instanceof Client) {
                    $client = Client::query()->where('email', $emailNormalized)->first();
                }
            }

            $targetId = (string) ($client?->getKey() ?? ($clientId !== '' ? $clientId : 'guest'));
            $targetName = (string) ($client?->display_name ?? $client?->name ?? $order->client_name ?? ($ship['fullName'] ?? ''));
            $targetEmail = (string) ($client?->email ?? $order->client_email ?? ($ship['email'] ?? ''));
            if ($targetName === '') {
                $targetName = $targetId === 'guest' ? 'Guest' : 'Deleted User';
            }
            if ($targetEmail === '') {
                $targetEmail = $targetId === 'guest' ? 'guest@visionsecur.local' : 'deleted@visionsecur.local';
            }

            $dirty = false;
            if ((string) ($order->user_id ?? '') !== $targetId) {
                $order->user_id = $targetId;
                $dirty = true;
            }
            if ((string) $order->client_id !== $targetId) {
                $order->client_id = $targetId;
                $dirty = true;
            }
            if ((string) ($order->client_name ?? '') !== $targetName) {
                $order->client_name = $targetName;
                $dirty = true;
            }
            if ((string) ($order->client_email ?? '') !== $targetEmail) {
                $order->client_email = $targetEmail;
                $dirty = true;
            }

            if ($dirty) {
                if (! $dry) {
                    $order->save();
                }
                $updated++;
            }
        }
        return $updated;
    }

    private function resolveClient(string $clientId): ?Client
    {
        if ($clientId === '') {
            return null;
        }
        $client = User::find($clientId);
        if ($client instanceof Client) {
            return $client;
        }
        $fallback = Client::find($clientId);
        return $fallback instanceof Client ? $fallback : null;
    }
}
