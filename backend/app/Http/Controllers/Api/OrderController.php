<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\Product;
use App\Models\ShopCart;
use App\Models\ShopOrder;
use App\Models\User;
use App\Rules\HumanText;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\View;
use Illuminate\Validation\Rule;

class OrderController extends Controller
{
    public function adminStats()
    {
        $now = Carbon::now();
        $startToday = $now->copy()->startOfDay();
        $startYesterday = $now->copy()->subDay()->startOfDay();
        $endYesterday = $now->copy()->subDay()->endOfDay();
        $startMonth = $now->copy()->startOfMonth();
        $orders = ShopOrder::query()->get();
        $ordersToday = 0;
        $ordersYesterday = 0;
        $pendingShipments = 0;
        $overdue = 0;
        $monthlyRevenue = 0.0;
        $pendingStatuses = ['processing', 'pending'];
        $overdueDays = (int) config('securled.pending_overdue_days', 3);
        $overdueCutoff = $now->copy()->subDays($overdueDays);

        foreach ($orders as $order) {
            $placedAt = $this->orderPlacedAt($order);
            $status = strtolower($this->orderStatus($order));
            $isCanceled = in_array($status, ['canceled', 'cancelled'], true);
            $total = $this->orderTotal($order);

            if ($placedAt && $placedAt->greaterThanOrEqualTo($startToday)) {
                $ordersToday++;
            }
            if ($placedAt && $placedAt->between($startYesterday, $endYesterday)) {
                $ordersYesterday++;
            }
            if ($placedAt && $placedAt->greaterThanOrEqualTo($startMonth) && ! $isCanceled) {
                $monthlyRevenue += $total;
            }
            if (in_array($status, $pendingStatuses, true)) {
                $pendingShipments++;
                if ($placedAt && $placedAt->lessThan($overdueCutoff)) {
                    $overdue++;
                }
            }
        }
        $deltaPct = $ordersYesterday > 0
            ? round((($ordersToday - $ordersYesterday) / $ordersYesterday) * 100, 1)
            : ($ordersToday > 0 ? 100.0 : 0.0);

        $goal = (float) config('securled.monthly_revenue_goal', 330_000);
        $revenueProgressPct = $goal > 0 ? min(100, round(($monthlyRevenue / $goal) * 100)) : 0;

        $productsTotal = Product::query()->count();
        $revenueTotal = (float) $orders
            ->reject(fn (ShopOrder $o) => in_array(strtolower($this->orderStatus($o)), ['canceled', 'cancelled'], true))
            ->sum(fn (ShopOrder $o) => $this->orderTotal($o));

        return response()->json([
            'ordersToday' => $ordersToday,
            'ordersYesterday' => $ordersYesterday,
            'ordersTodayDeltaPct' => $deltaPct,
            'pendingShipments' => $pendingShipments,
            'pendingOverdue' => $overdue,
            'monthlyRevenue' => $monthlyRevenue,
            'monthlyRevenueGoal' => $goal,
            'monthlyRevenueProgressPct' => $revenueProgressPct,
            'ordersTotal' => $orders->count(),
            'productsTotal' => $productsTotal,
            'revenueTotal' => $revenueTotal,
        ]);
    }

    public function adminIndex(Request $request)
    {
        $perPage = min(50, max(1, (int) $request->query('per_page', 5)));
        $statusFilter = strtoupper((string) $request->query('status', 'ALL'));
        $q = trim((string) $request->query('q', ''));
        $sortBy = strtolower((string) $request->query('sort_by', 'placed_at'));
        $sortDir = strtolower((string) $request->query('sort_dir', 'desc')) === 'asc' ? 'asc' : 'desc';

        $query = ShopOrder::query();
        $statusMap = [
            'PROCESSING' => 'Processing',
            'SHIPPED' => 'Shipped',
            'CANCELED' => 'Canceled',
            'DELIVERED' => 'Delivered',
        ];
        if ($statusFilter !== 'ALL' && isset($statusMap[$statusFilter])) {
            $selected = $statusMap[$statusFilter];
            $query->where(function ($sub) use ($selected) {
                $sub->where('status', $selected)
                    ->orWhere('status', strtolower($selected))
                    ->orWhere('status', strtoupper($selected));
            });
        }

        if ($q !== '') {
            $query->where(function ($sub) use ($q) {
                $sub->where('order_number', 'like', '%'.$q.'%')
                    ->orWhere('_id', 'like', '%'.$q.'%')
                    ->orWhere('user_id', 'like', '%'.$q.'%')
                    ->orWhere('client_name', 'like', '%'.$q.'%')
                    ->orWhere('client_email', 'like', '%'.$q.'%')
                    ->orWhere('ship_to.fullName', 'like', '%'.$q.'%')
                    ->orWhere('ship_to.email', 'like', '%'.$q.'%')
                    ->orWhere('equipment_search', 'like', '%'.$q.'%');
            });
        }

        if (in_array($sortBy, ['placed_at', 'total', 'status', 'client_name'], true)) {
            $query->orderBy($sortBy, $sortDir);
        } else {
            $query->orderBy('placed_at', 'desc')->orderBy('created_at', 'desc');
        }

        $paginator = $query->paginate($perPage);
        $orders = collect($paginator->items());
        $usersById = $this->loadUsersForOrders($orders);

        $rows = $orders
            ->map(fn (ShopOrder $o) => $this->transformList($o, $usersById[(string) ($o->user_id ?? $o->client_id ?? '')] ?? null))
            ->values();

        return response()->json([
            'orders' => $rows,
            'data' => $rows,
            'meta' => [
                'total' => $paginator->total(),
                'per_page' => $paginator->perPage(),
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
            ],
        ]);
    }

    public function adminShow(string $id)
    {
        $order = ShopOrder::query()->find($id);
        if (! $order) {
            abort(404);
        }

        $userId = (string) ($order->user_id ?? $order->client_id ?? '');
        $user = $this->resolveClient($userId);

        return response()->json($this->transformDetail($order, $user));
    }

    public function adminInvoice(string $id)
    {
        $order = ShopOrder::query()->find($id);
        if (! $order) {
            abort(404);
        }

        $userId = (string) ($order->user_id ?? $order->client_id ?? '');
        $user = $this->resolveClient($userId);
        $payload = $this->transformDetail($order, $user);
        $html = View::make('admin.invoice', ['order' => $payload])->render();

        return response($html, 200, [
            'Content-Type' => 'text/html; charset=UTF-8',
            'Content-Disposition' => 'inline; filename="invoice-'.$this->orderNumber($order).'.html"',
        ]);
    }

    public function adminUpdate(Request $request, string $id)
    {
        $order = ShopOrder::query()->find($id);
        if (! $order) {
            abort(404);
        }

        $validated = $request->validate([
            'status' => ['sometimes', 'string', Rule::in(['Processing', 'Shipped', 'Canceled', 'Delivered'])],
            'total' => ['sometimes', 'numeric', 'gt:0'],
            'subtotal' => ['sometimes', 'numeric', 'min:0'],
            'shipping' => ['sometimes', 'numeric', 'min:0'],
            'tax' => ['sometimes', 'numeric', 'min:0'],
            'lines' => ['sometimes', 'array', 'min:1'],
            'lines.*.id' => ['required_with:lines', 'string'],
            'lines.*.name' => ['required_with:lines', 'string', 'max:300', new HumanText(2)],
            'lines.*.sku' => ['nullable', 'string'],
            'lines.*.image_url' => ['nullable', 'string'],
            'lines.*.quantity' => ['required_with:lines', 'integer', 'min:1'],
            'lines.*.unitPrice' => ['required_with:lines', 'numeric', 'gt:0'],
            'shipTo' => ['sometimes', 'array'],
            'shipTo.fullName' => ['required_with:shipTo', 'string', 'max:200', new HumanText(2)],
            'shipTo.email' => ['required_with:shipTo', 'email'],
            'shipTo.company' => ['nullable', 'string'],
            'shipTo.street' => ['required_with:shipTo', 'string'],
            'shipTo.city' => ['required_with:shipTo', 'string'],
            'shipTo.zip' => ['required_with:shipTo', 'string'],
            'shipTo.country' => ['required_with:shipTo', 'string'],
        ]);

        if ($validated === []) {
            abort(422, 'Provide at least one field to update (e.g. status).');
        }

        if (array_key_exists('status', $validated)) {
            $order->status = $validated['status'];
        }
        foreach (['total', 'subtotal', 'shipping', 'tax'] as $k) {
            if (array_key_exists($k, $validated)) {
                $order->{$k} = $validated[$k];
            }
        }
        if (array_key_exists('lines', $validated)) {
            $order->lines = $validated['lines'];
            $order->products = $validated['lines'];
            $order->equipment_search = $this->equipmentSearchBlob($validated['lines']);
        }
        if (array_key_exists('shipTo', $validated)) {
            $order->ship_to = $validated['shipTo'];
        }

        if (! $order->save()) {
            Log::error('Order update failed to persist', ['order_id' => $id]);
            abort(500, 'Could not update order.');
        }

        $fresh = $order->fresh();
        $userId = (string) ($fresh->user_id ?? $fresh->client_id ?? '');
        $user = $this->resolveClient($userId);

        return response()->json($this->transformDetail($fresh, $user));
    }

    public function adminDestroy(string $id)
    {
        $order = ShopOrder::query()->find($id);
        if (! $order) {
            abort(404);
        }
        $order->delete();

        return response()->json(['message' => 'Order deleted']);
    }

    public function index(string $clientId)
    {
        if (! $this->resolveClient($clientId)) {
            abort(404);
        }

        return ShopOrder::query()
            ->where('client_id', $clientId)
            ->orderByDesc('placed_at')
            ->get()
            ->map(fn (ShopOrder $o) => $this->transform($o));
    }

    public function store(Request $request, string $clientId)
    {
        Log::info($request->all());

        $authClientId = (string) $request->user('api')?->getKey();
        $resolvedClientId = $authClientId !== '' ? $authClientId : $clientId;
        $client = $this->resolveClient($resolvedClientId);
        if (! $client) {
            abort(404);
        }

        $validated = $this->validatedPayload($request);
        $lines = $validated['lines'];

        try {
            $order = ShopOrder::create([
                'user_id' => (string) $client->getKey(),
                'client_id' => (string) $client->getKey(),
                'client_name' => (string) ($client->display_name ?? $client->name ?? $validated['shipTo']['fullName'] ?? ''),
                'client_email' => (string) ($client->email ?? $validated['shipTo']['email'] ?? ''),
                'order_number' => $this->generateOrderNumber(),
                'placed_at' => now(),
                'status' => 'Processing',
                'total' => $validated['total'],
                'subtotal' => $validated['subtotal'],
                'shipping' => $validated['shipping'],
                'tax' => $validated['tax'],
                'lines' => $lines,
                'products' => $lines,
                'ship_to' => $validated['shipTo'],
                'customer_profile' => [
                    'full_name' => (string) ($client->display_name ?? $client->name ?? $validated['shipTo']['fullName'] ?? ''),
                    'email' => (string) ($client->email ?? $validated['shipTo']['email'] ?? ''),
                    'phone' => (string) ($validated['shipTo']['phone'] ?? $client->phone ?? ''),
                    'address' => trim((string) (($validated['shipTo']['street'] ?? '').', '.($validated['shipTo']['city'] ?? '').' '.($validated['shipTo']['zip'] ?? '').', '.($validated['shipTo']['country'] ?? '')), ', '),
                ],
                'timeline' => [],
                'equipment_search' => $this->equipmentSearchBlob($lines),
            ]);
        } catch (\Throwable $e) {
            Log::error('Order create failed', ['error' => $e->getMessage(), 'client_id' => $resolvedClientId]);
            abort(500, 'Could not save order. Please try again.');
        }

        $cid = (string) $client->getKey();
        try {
            ShopCart::query()->where('client_id', $cid)->delete();
        } catch (\Throwable $e) {
            Log::warning('Cart clear after order failed', ['client_id' => $cid, 'error' => $e->getMessage()]);
        }

        return response()->json($this->transform($order->fresh(), $client), 201);
    }

    public function storeForAuthenticated(Request $request)
    {
        $clientId = (string) $request->user('api')?->getKey();
        if ($clientId === '') {
            abort(401);
        }

        return $this->store($request, $clientId);
    }

    private function validatedPayload(Request $request): array
    {
        if ($request->filled('products') && ! $request->filled('lines')) {
            $request->merge(['lines' => $request->input('products')]);
        }

        return $request->validate([
            'total' => ['required', 'numeric', 'gt:0'],
            'subtotal' => ['required', 'numeric', 'min:0'],
            'shipping' => ['required', 'numeric', 'min:0'],
            'tax' => ['required', 'numeric', 'min:0'],
            'lines' => ['required', 'array', 'min:1'],
            'lines.*.id' => ['required', 'string'],
            'lines.*.name' => ['required', 'string', 'max:300', new HumanText(2)],
            'lines.*.sku' => ['nullable', 'string'],
            'lines.*.image_url' => ['nullable', 'string'],
            'lines.*.quantity' => ['required', 'integer', 'min:1'],
            'lines.*.unitPrice' => ['required', 'numeric', 'gt:0'],
            'shipTo' => ['required', 'array'],
            'shipTo.fullName' => ['required', 'string', 'max:200', new HumanText(2)],
            'shipTo.email' => ['required', 'email'],
            'shipTo.company' => ['nullable', 'string', 'max:200'],
            'shipTo.street' => ['required', 'string', 'max:300'],
            'shipTo.city' => ['required', 'string', 'max:120'],
            'shipTo.zip' => ['required', 'string', 'max:32'],
            'shipTo.country' => ['required', 'string', 'max:120'],
            'shipTo.phone' => ['sometimes', 'nullable', 'string', 'max:60'],
        ]);
    }

    private function generateOrderNumber(): string
    {
        for ($i = 0; $i < 12; $i++) {
            $n = 'VS-'.random_int(1000, 9999);
            if (! ShopOrder::query()->where('order_number', $n)->exists()) {
                return $n;
            }
        }

        return 'VS-'.uniqid();
    }

    private function equipmentSearchBlob(array $lines): string
    {
        $names = array_map(fn ($line) => strtolower((string) ($line['name'] ?? '')), $lines);

        return implode(' ', array_filter($names));
    }

    private function transformList(ShopOrder $o, ?Client $user = null): array
    {
        $lines = $this->orderLines($o);
        $ship = $this->orderShipTo($o);
        $resolvedUser = $user ?? $this->resolveClient((string) ($o->user_id ?? $o->client_id ?? ''));
        $userPayload = $this->userPayload($resolvedUser, $o);
        $displayName = $userPayload['name'] ?? 'Guest';

        return [
            'id' => (string) $o->_id,
            'orderNumber' => $this->orderNumber($o),
            'displayOrderId' => '#'.$this->orderNumber($o),
            'customerName' => $displayName,
            'equipment' => implode(', ', array_map(fn ($l) => ($l['name'] ?? 'Item').' (x'.((int) ($l['quantity'] ?? 1)).')', $lines)),
            'status' => $this->orderStatus($o),
            'value' => $this->orderTotal($o),
            'total' => $this->orderTotal($o),
            'placedAt' => $this->orderPlacedAt($o)?->toIso8601String(),
            'lines' => $lines,
            'shipTo' => $ship,
            'user' => $userPayload,
        ];
    }

    private function transformDetail(ShopOrder $o, ?Client $user = null): array
    {
        $ship = $this->orderShipTo($o);
        $profile = $o->customer_profile ?? [];
        $resolvedUser = $user ?? $this->resolveClient((string) ($o->user_id ?? $o->client_id ?? ''));
        $userPayload = $this->userPayload($resolvedUser, $o);

        return [
            'id' => (string) $o->_id,
            'userId' => $o->user_id ?? $o->client_id,
            'clientId' => $o->client_id,
            'clientName' => $userPayload['name'],
            'clientEmail' => $userPayload['email'],
            'orderNumber' => $this->orderNumber($o),
            'displayOrderId' => '#'.$this->orderNumber($o),
            'placedAt' => $this->orderPlacedAt($o)?->toIso8601String(),
            'status' => $this->orderStatus($o),
            'total' => $this->orderTotal($o),
            'subtotal' => (float) ($o->subtotal ?? $this->orderTotal($o)),
            'shipping' => (float) ($o->shipping ?? 0),
            'tax' => (float) ($o->tax ?? 0),
            'lines' => $this->orderLines($o),
            'shipTo' => $ship,
            'user' => $userPayload,
            'customer' => [
                'fullName' => $userPayload['name'],
                'email' => $userPayload['email'],
                'title' => $profile['title'] ?? '',
                'phone' => $userPayload['phone'] ?? ($profile['phone'] ?? ''),
                'photoUrl' => $profile['photo_url'] ?? $profile['photoUrl'] ?? null,
            ],
            'timeline' => $o->timeline ?? [],
        ];
    }

    private function transform(ShopOrder $o, ?Client $user = null): array
    {
        $resolvedUser = $user ?? $this->resolveClient((string) ($o->user_id ?? $o->client_id ?? ''));
        $userPayload = $this->userPayload($resolvedUser, $o);

        return [
            'id' => (string) $o->_id,
            'userId' => $o->user_id ?? $o->client_id,
            'clientId' => $o->client_id,
            'clientName' => $userPayload['name'],
            'clientEmail' => $userPayload['email'],
            'orderNumber' => $this->orderNumber($o),
            'displayOrderId' => '#'.$this->orderNumber($o),
            'placedAt' => $this->orderPlacedAt($o)?->toIso8601String(),
            'status' => $this->orderStatus($o),
            'total' => $this->orderTotal($o),
            'subtotal' => (float) ($o->subtotal ?? $this->orderTotal($o)),
            'shipping' => (float) ($o->shipping ?? 0),
            'tax' => (float) ($o->tax ?? 0),
            'lines' => $this->orderLines($o),
            'shipTo' => $this->orderShipTo($o),
            'timeline' => $o->timeline ?? [],
            'user' => $userPayload,
        ];
    }

    private function userPayload(?Client $user, ShopOrder $order): array
    {
        $ship = is_array($order->ship_to) ? $order->ship_to : [];
        $profile = is_array($order->customer_profile) ? $order->customer_profile : [];
        $legacyUserId = (string) ($order->user_id ?? '');

        $resolved = $user;
        if (! $resolved instanceof Client) {
            $resolved = $this->resolveClientByEmail((string) ($order->client_email ?? $ship['email'] ?? $profile['email'] ?? ''));
        }

        $name = (string) ($resolved?->display_name ?? $resolved?->name ?? $order->client_name ?? ($ship['fullName'] ?? $profile['full_name'] ?? ''));
        $email = (string) ($resolved?->email ?? $order->client_email ?? ($ship['email'] ?? $profile['email'] ?? ''));
        $phone = (string) ($resolved?->phone ?? ($ship['phone'] ?? $profile['phone'] ?? ''));
        $kind = 'registered';
        if ($resolved === null) {
            $kind = $email !== '' ? 'guest' : 'legacy';
        }

        if ($name === '') {
            $name = $legacyUserId !== '' ? 'Client '.$legacyUserId : 'Guest';
        }
        if ($email === '') {
            $email = 'guest@securled.local';
        }

        return [
            'id' => $resolved?->getKey() ? (string) $resolved->getKey() : null,
            'name' => $name,
            'email' => $email,
            'phone' => $phone,
            'kind' => $kind,
        ];
    }

    private function loadUsersForOrders(Collection $orders): array
    {
        $rawIds = $orders
            ->map(fn (ShopOrder $o) => (string) ($o->user_id ?? $o->client_id ?? ''))
            ->filter(fn (string $id) => $id !== '')
            ->unique()
            ->values();

        if ($rawIds->isEmpty()) {
            return [];
        }

        $directUsers = User::query()
            ->whereIn('_id', $rawIds->all())
            ->get()
            ->keyBy(fn (Client $u) => (string) $u->getKey());

        $legacyNumericIds = $rawIds
            ->map(function (string $id) {
                if (preg_match('/(\d+)$/', $id, $m) !== 1) {
                    return null;
                }

                return (float) ((int) $m[1]);
            })
            ->filter(fn ($v) => $v !== null)
            ->unique()
            ->values();

        $legacyUsers = collect();
        if ($legacyNumericIds->isNotEmpty()) {
            $legacyUsers = User::query()
                ->whereIn('user_id', $legacyNumericIds->all())
                ->get()
                ->keyBy(fn (Client $u) => 'user_'.str_pad((string) ((int) ($u->user_id ?? 0)), 3, '0', STR_PAD_LEFT));
        }

        return $directUsers->merge($legacyUsers)->all();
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

        if (preg_match('/(\d+)$/', $clientId, $m) === 1) {
            $legacyNumericId = (float) ((int) $m[1]);
            $legacy = User::query()->where('user_id', $legacyNumericId)->first();
            if ($legacy instanceof Client) {
                return $legacy;
            }
        }

        $fallback = Client::find($clientId);

        return $fallback instanceof Client ? $fallback : null;
    }

    private function resolveClientByEmail(string $email): ?Client
    {
        $needle = strtolower(trim($email));
        if ($needle === '') {
            return null;
        }

        $direct = User::query()->where('email', $needle)->first();
        if ($direct instanceof Client) {
            return $direct;
        }

        $fallback = Client::query()->where('email', $needle)->first();

        return $fallback instanceof Client ? $fallback : null;
    }

    private function orderTotal(ShopOrder $order): float
    {
        if (is_numeric($order->total ?? null)) {
            return (float) $order->total;
        }
        if (is_numeric($order->total_price ?? null)) {
            return (float) $order->total_price;
        }

        $sum = 0.0;
        foreach ($this->orderLines($order) as $line) {
            $qty = (int) ($line['quantity'] ?? 1);
            $unit = (float) ($line['unitPrice'] ?? $line['price'] ?? 0);
            $sum += $qty * $unit;
        }

        return $sum;
    }

    private function orderPlacedAt(ShopOrder $order): ?Carbon
    {
        $value = $order->placed_at ?? $order->created_at ?? null;
        if ($value === null || $value === '') {
            return null;
        }
        if ($value instanceof Carbon) {
            return $value;
        }

        try {
            return Carbon::parse((string) $value);
        } catch (\Throwable) {
            return null;
        }
    }

    private function orderStatus(ShopOrder $order): string
    {
        $raw = trim((string) ($order->status ?? 'Processing'));
        if ($raw === '') {
            return 'Processing';
        }

        return match (strtolower($raw)) {
            'processing', 'pending' => 'Processing',
            'shipped' => 'Shipped',
            'delivered' => 'Delivered',
            'canceled', 'cancelled' => 'Canceled',
            default => ucfirst(strtolower($raw)),
        };
    }

    private function orderLines(ShopOrder $order): array
    {
        $lines = $order->lines ?? $order->products ?? [];
        if (! is_array($lines)) {
            return [];
        }

        return array_values(array_map(function ($line) {
            $item = is_array($line) ? $line : [];

            return [
                'id' => (string) ($item['id'] ?? $item['product_id'] ?? ''),
                'name' => (string) ($item['name'] ?? $item['product_name'] ?? $item['title'] ?? 'Item'),
                'sku' => isset($item['sku']) ? (string) $item['sku'] : null,
                'image_url' => isset($item['image_url']) ? (string) $item['image_url'] : null,
                'quantity' => (int) ($item['quantity'] ?? 1),
                'unitPrice' => (float) ($item['unitPrice'] ?? $item['price'] ?? 0),
            ];
        }, $lines));
    }

    private function orderShipTo(ShopOrder $order): array
    {
        if (is_array($order->ship_to ?? null)) {
            return $order->ship_to;
        }

        return [
            'fullName' => (string) ($order->client_name ?? ''),
            'email' => (string) ($order->client_email ?? ''),
        ];
    }

    private function orderNumber(ShopOrder $order): string
    {
        $n = trim((string) ($order->order_number ?? ''));
        if ($n !== '') {
            return $n;
        }

        return (string) $order->_id;
    }
}
