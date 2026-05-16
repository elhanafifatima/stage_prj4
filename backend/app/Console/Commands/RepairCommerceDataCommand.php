<?php

namespace App\Console\Commands;

use App\Models\Category;
use App\Models\Client;
use App\Models\Product;
use App\Models\ShopCart;
use App\Models\ShopOrder;
use App\Models\User;
use App\Support\ProductImageResolver;
use App\Support\ProductImagesList;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;

class RepairCommerceDataCommand extends Command
{
    protected $signature = 'commerce:repair-data
                            {--dry-run : Preview changes only}
                            {--allow-product-dedupe : Permanently DELETE duplicate products by SKU/name (off by default)}
                            {--allow-commerce-prune : DELETE users not in the kept demo slice and wipe all orders/carts (off by default)}
                            {--target-clients=60 : Target number of clients to keep}
                            {--target-orders=90 : Target number of orders to keep}
                            {--target-carts=30 : Target number of carts to keep}';

    protected $description = 'Repair product schema and category links. Destructive dedupe/prune steps are opt-in to avoid accidental data loss.';

    public function handle(ProductImageResolver $imageResolver): int
    {
        $dry = (bool) $this->option('dry-run');
        $targetClients = max(40, min(80, (int) $this->option('target-clients')));
        $targetOrders = max(60, min(120, (int) $this->option('target-orders')));
        $targetCarts = max(20, min(50, (int) $this->option('target-carts')));

        $this->info($dry ? 'Running in dry-run mode.' : 'Running repair in write mode.');

        $this->line('Step 1/5: repairing product schema + image assignments...');
        $productFixes = $this->repairProducts($dry, $imageResolver);
        $this->info("Products repaired: {$productFixes}");

        $this->line('Step 2/5: normalizing categories...');
        $categoryFixes = $this->normalizeCategories($dry);
        $this->info("Category links repaired: {$categoryFixes}");

        if ($this->option('allow-product-dedupe')) {
            $this->line('Step 3/5: removing duplicate products by SKU/name+model (--allow-product-dedupe)...');
            $deduped = $this->dedupeProductsByName($dry);
            $this->info("Duplicate products removed: {$deduped}");
        } else {
            $this->warn('Step 3/5 skipped: duplicate product removal is opt-in (pass --allow-product-dedupe).');
        }

        if ($this->option('allow-commerce-prune')) {
            $this->line('Step 4/5: rebalancing clients/orders/carts (--allow-commerce-prune: destructive)...');
            $rebalance = $this->rebalanceDataset($dry, $targetClients, $targetOrders, $targetCarts);
            $this->info('Clients kept/generated: '.$rebalance['clients']);
            $this->info('Orders kept/generated: '.$rebalance['orders']);
            $this->info('Carts kept/generated: '.$rebalance['carts']);
        } else {
            $this->warn('Step 4/5 skipped: user/order/cart prune is opt-in (pass --allow-commerce-prune).');
        }

        $this->line('Step 5/5: backfilling order client identity...');
        $orderFixes = $this->repairOrders($dry);
        $this->info("Orders repaired: {$orderFixes}");

        return self::SUCCESS;
    }

    private function repairProducts(bool $dry, ProductImageResolver $resolver): int
    {
        $updated = 0;
        $resolver->resetRotationState();
        $products = Product::query()->orderBy('category_id')->orderBy('name')->get();

        foreach ($products as $index => $product) {
            $dirty = false;

            if (! is_string($product->name) || trim($product->name) === '') {
                $product->name = 'Unnamed product';
                $dirty = true;
            }
            if (! is_numeric($product->price)) {
                $product->price = 0;
                $dirty = true;
            }
            if (! is_string($product->category) || trim((string) $product->category) === '') {
                $product->category = 'Uncategorized';
                $dirty = true;
            }

            $images = $this->normalizeImageArray($product->images);
            if ($images !== (is_array($product->images) ? $product->images : [])) {
                $product->images = $images;
                $dirty = true;
            }

            $storedUrl = trim((string) ($product->image_url ?? ''));
            if ($storedUrl !== '' && \App\Support\ProductPublicImageLocator::exists($storedUrl)) {
                if ($product->images !== [$storedUrl]) {
                    $product->images = [$storedUrl];
                    $dirty = true;
                }
            } else {
                $categoryKey = (string) ($product->category_key ?? $product->category_id ?? $product->catalog_category ?? '');
                $categoryLabel = (string) ($product->category ?? '');
                $assigned = $resolver->resolve($product, $categoryKey, $categoryLabel, $index, true);
                if ((string) ($product->image_url ?? '') !== $assigned) {
                    $product->image_url = $assigned;
                    $dirty = true;
                }
                if ($product->images !== [$assigned]) {
                    $product->images = [$assigned];
                    $dirty = true;
                }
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

        foreach ($groups as $rows) {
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
        }

        return $removed;
    }

    private function normalizeCategories(bool $dry): int
    {
        $fixed = 0;
        $map = [
            'surveillance_cameras' => 'Surveillance Cameras',
            'storage_devices' => 'Storage Devices',
            'cinema_lenses' => 'Cinema Lenses',
            'sensor_modules' => 'Sensor Modules',
        ];

        $categoryBySlug = [];
        foreach ($map as $slug => $name) {
            $cat = Category::query()->firstOrCreate(['slug' => $slug], ['name' => $name]);
            $categoryBySlug[$slug] = (string) $cat->slug;
        }

        foreach (Product::query()->cursor() as $product) {
            $rawCat = trim((string) ($product->category_id ?? $product->catalog_category ?? $product->category ?? ''));
            $slug = $this->guessCategorySlug(implode(' ', [
                $rawCat,
                (string) $product->name,
                (string) $product->model,
                (string) $product->description,
            ]));
            if (! isset($categoryBySlug[$slug])) {
                continue;
            }

            $dirty = false;
            if ((string) ($product->category_id ?? '') !== $categoryBySlug[$slug]) {
                $product->category_id = $categoryBySlug[$slug];
                $dirty = true;
            }
            if ((string) ($product->catalog_category ?? '') !== $slug) {
                $product->catalog_category = $slug;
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
        if (str_contains($v, 'ssd') || str_contains($v, 'nvme') || str_contains($v, 'hdd') || str_contains($v, 'storage')) {
            return 'storage_devices';
        }
        if (str_contains($v, 'dvr') || str_contains($v, 'nvr') || str_contains($v, 'xvr') || str_contains($v, 'recorder')) {
            return 'surveillance_cameras';
        }
        if (str_contains($v, 'camera') || str_contains($v, 'cctv') || str_contains($v, 'ptz') || str_contains($v, 'dome') || str_contains($v, 'bullet')) {
            return 'surveillance_cameras';
        }
        if (str_contains($v, 'lens')) {
            return 'cinema_lenses';
        }
        if (str_contains($v, 'sensor') || str_contains($v, 'module') || str_contains($v, 'network') || str_contains($v, 'access control')) {
            return 'sensor_modules';
        }

        return 'surveillance_cameras';
    }

    /**
     * @return array{clients:int,orders:int,carts:int}
     */
    private function rebalanceDataset(bool $dry, int $targetClients, int $targetOrders, int $targetCarts): array
    {
        $clients = User::query()->orderBy('created_at')->get();
        $keptClients = [];
        foreach ($clients as $client) {
            $email = trim((string) ($client->email ?? ''));
            if ($email !== '' && filter_var($email, FILTER_VALIDATE_EMAIL)) {
                $keptClients[] = $client;
            }
        }

        $products = Product::query()->orderBy('name')->limit(150)->get()->values();
        if ($products->isEmpty()) {
            return ['clients' => count($keptClients), 'orders' => 0, 'carts' => 0];
        }

        while (count($keptClients) < $targetClients) {
            $i = count($keptClients) + 1;
            $name = 'Client '.str_pad((string) $i, 3, '0', STR_PAD_LEFT);
            $row = new User([
                'name' => $name,
                'display_name' => $name,
                'email' => 'client'.str_pad((string) $i, 3, '0', STR_PAD_LEFT).'@demo.local',
                'username' => 'client_'.str_pad((string) $i, 3, '0', STR_PAD_LEFT),
                'password' => Hash::make('ChangeMe123!'),
                'role' => 'client',
                'tier' => 'Professional',
                'phone' => '+1-555-01'.str_pad((string) ($i % 100), 2, '0', STR_PAD_LEFT),
                'address' => ($i * 5).' Security Street, Demo City',
                'recent_views' => [],
                'activities' => [],
                'reorder_prefs' => ['enabled' => false, 'intervalDays' => 60],
            ]);
            if (! $dry) {
                $row->save();
            }
            $keptClients[] = $row;
        }

        $keptClients = array_slice($keptClients, 0, $targetClients);

        if (! $dry) {
            $keepIds = array_map(fn (User $u) => (string) $u->getKey(), $keptClients);
            User::query()->whereNotIn('_id', $keepIds)->delete();
            ShopOrder::query()->delete();
            ShopCart::query()->delete();
        }

        for ($i = 0; $i < $targetOrders; $i++) {
            $client = $keptClients[$i % count($keptClients)];
            $lineCount = 1 + ($i % 3);
            $lineItems = [];
            $subtotal = 0.0;

            for ($j = 0; $j < $lineCount; $j++) {
                $product = $products[($i + $j) % $products->count()];
                $qty = 1 + (($i + $j) % 3);
                $unit = (float) ($product->price ?? 0);
                $subtotal += $qty * $unit;
                $lineItems[] = [
                    'id' => (string) $product->getKey(),
                    'name' => (string) ($product->name ?? 'Item'),
                    'sku' => (string) ($product->sku ?? ''),
                    'image_url' => (string) ($product->image_url ?? '/images/default/placeholder.svg'),
                    'quantity' => $qty,
                    'unitPrice' => $unit,
                ];
            }

            $shipping = $subtotal > 1200 ? 0.0 : 35.0;
            $tax = round($subtotal * 0.08, 2);
            $total = round($subtotal + $shipping + $tax, 2);

            $order = new ShopOrder([
                'user_id' => (string) $client->getKey(),
                'client_id' => (string) $client->getKey(),
                'client_name' => (string) ($client->display_name ?? $client->name ?? 'Client'),
                'client_email' => (string) ($client->email ?? ''),
                'order_number' => 'SL-'.str_pad((string) (1000 + $i), 4, '0', STR_PAD_LEFT),
                'placed_at' => now()->subDays($i % 60),
                'status' => ['Processing', 'Shipped', 'Delivered', 'Canceled'][$i % 4],
                'total' => $total,
                'subtotal' => $subtotal,
                'shipping' => $shipping,
                'tax' => $tax,
                'lines' => $lineItems,
                'products' => $lineItems,
                'ship_to' => [
                    'fullName' => (string) ($client->display_name ?? $client->name ?? 'Client'),
                    'email' => (string) ($client->email ?? ''),
                    'phone' => (string) ($client->phone ?? ''),
                    'street' => (string) ($client->address ?? 'Unknown address'),
                    'city' => 'Demo City',
                    'zip' => '1000'.($i % 10),
                    'country' => 'USA',
                ],
                'customer_profile' => [
                    'full_name' => (string) ($client->display_name ?? $client->name ?? 'Client'),
                    'email' => (string) ($client->email ?? ''),
                    'phone' => (string) ($client->phone ?? ''),
                    'address' => (string) ($client->address ?? ''),
                ],
                'timeline' => [],
                'equipment_search' => implode(' ', array_map(fn (array $line) => strtolower((string) $line['name']), $lineItems)),
            ]);

            if (! $dry) {
                $order->save();
            }
        }

        for ($i = 0; $i < $targetCarts; $i++) {
            $client = $keptClients[$i % count($keptClients)];
            $product = $products[$i % $products->count()];
            $cart = new ShopCart([
                'client_id' => (string) $client->getKey(),
                'guest_key' => null,
                'lines' => [[
                    'id' => (string) $product->getKey(),
                    'name' => (string) ($product->name ?? 'Item'),
                    'sku' => (string) ($product->sku ?? ''),
                    'image_url' => (string) ($product->image_url ?? '/images/default/placeholder.svg'),
                    'quantity' => 1 + ($i % 2),
                    'unitPrice' => (float) ($product->price ?? 0),
                ]],
            ]);
            if (! $dry) {
                $cart->save();
            }
        }

        return ['clients' => $targetClients, 'orders' => $targetOrders, 'carts' => $targetCarts];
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
                $targetEmail = $targetId === 'guest' ? 'guest@securled.local' : 'deleted@securled.local';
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

            if (! is_array($order->ship_to)) {
                $order->ship_to = [
                    'fullName' => $targetName,
                    'email' => $targetEmail,
                    'phone' => (string) ($client?->phone ?? ''),
                    'street' => (string) ($client?->address ?? ''),
                    'city' => 'Demo City',
                    'zip' => '10000',
                    'country' => 'USA',
                ];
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

    private function normalizeImageArray(mixed $images): array
    {
        return ProductImagesList::coerce($images);
    }
}
