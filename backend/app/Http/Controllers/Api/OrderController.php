<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\ShopOrder;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\View;

class OrderController extends Controller
{
    public function adminStats()
    {
        $now = Carbon::now();
        $startToday = $now->copy()->startOfDay();
        $startYesterday = $now->copy()->subDay()->startOfDay();
        $endYesterday = $now->copy()->subDay()->endOfDay();
        $startMonth = $now->copy()->startOfMonth();

        $ordersToday = ShopOrder::query()->where('placed_at', '>=', $startToday)->count();
        $ordersYesterday = ShopOrder::query()
            ->whereBetween('placed_at', [$startYesterday, $endYesterday])
            ->count();

        $deltaPct = $ordersYesterday > 0
            ? round((($ordersToday - $ordersYesterday) / $ordersYesterday) * 100, 1)
            : ($ordersToday > 0 ? 100.0 : 0.0);

        $pendingStatuses = ['Processing'];
        $pendingShipments = ShopOrder::query()->whereIn('status', $pendingStatuses)->count();

        $overdueDays = (int) config('visionsecur.pending_overdue_days', 3);
        $overdueCutoff = $now->copy()->subDays($overdueDays);
        $overdue = ShopOrder::query()
            ->whereIn('status', $pendingStatuses)
            ->where('placed_at', '<', $overdueCutoff)
            ->count();

        $monthlyRevenue = (float) ShopOrder::query()
            ->where('placed_at', '>=', $startMonth)
            ->whereNotIn('status', ['Canceled'])
            ->sum('total');

        $goal = (float) config('visionsecur.monthly_revenue_goal', 330_000);
        $revenueProgressPct = $goal > 0 ? min(100, round(($monthlyRevenue / $goal) * 100)) : 0;

        return response()->json([
            'ordersToday' => $ordersToday,
            'ordersYesterday' => $ordersYesterday,
            'ordersTodayDeltaPct' => $deltaPct,
            'pendingShipments' => $pendingShipments,
            'pendingOverdue' => $overdue,
            'monthlyRevenue' => $monthlyRevenue,
            'monthlyRevenueGoal' => $goal,
            'monthlyRevenueProgressPct' => $revenueProgressPct,
            'ordersTotal' => ShopOrder::query()->count(),
        ]);
    }

    public function adminIndex(Request $request)
    {
        $perPage = min(50, max(1, (int) $request->query('per_page', 5)));
        $statusFilter = strtoupper((string) $request->query('status', 'ALL'));
        $q = trim((string) $request->query('q', ''));

        $query = ShopOrder::query()->orderByDesc('placed_at');

        $statusMap = [
            'PROCESSING' => 'Processing',
            'SHIPPED' => 'Shipped',
            'CANCELED' => 'Canceled',
            'DELIVERED' => 'Delivered',
        ];
        if ($statusFilter !== 'ALL' && isset($statusMap[$statusFilter])) {
            $query->where('status', $statusMap[$statusFilter]);
        }

        if ($q !== '') {
            $query->where(function ($sub) use ($q) {
                $sub->where('order_number', 'like', '%'.$q.'%')
                    ->orWhere('ship_to.fullName', 'like', '%'.$q.'%')
                    ->orWhere('ship_to.email', 'like', '%'.$q.'%')
                    ->orWhere('equipment_search', 'like', '%'.$q.'%');
            });
        }

        $paginator = $query->paginate($perPage);

        return response()->json([
            'data' => collect($paginator->items())->map(fn (ShopOrder $o) => $this->transformList($o))->values(),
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

        return response()->json($this->transformDetail($order));
    }

    public function adminInvoice(string $id)
    {
        $order = ShopOrder::query()->find($id);
        if (! $order) {
            abort(404);
        }

        $payload = $this->transformDetail($order);
        $html = View::make('admin.invoice', ['order' => $payload])->render();

        return response($html, 200, [
            'Content-Type' => 'text/html; charset=UTF-8',
            'Content-Disposition' => 'inline; filename="invoice-'.$order->order_number.'.html"',
        ]);
    }

    public function adminStore(Request $request)
    {
        $validated = $this->validatedPayload($request);
        $extra = $request->validate([
            'customerProfile' => ['sometimes', 'array'],
            'customerProfile.title' => ['sometimes', 'nullable', 'string', 'max:160'],
            'customerProfile.phone' => ['sometimes', 'nullable', 'string', 'max:48'],
            'customerProfile.photo_url' => ['sometimes', 'nullable', 'string', 'max:2000'],
        ]);
        $profile = $extra['customerProfile'] ?? [];
        $lines = $validated['lines'];
        $order = ShopOrder::create([
            'client_id' => null,
            'order_number' => $this->generateOrderNumber(),
            'placed_at' => now(),
            'status' => 'Processing',
            'total' => $validated['total'],
            'subtotal' => $validated['subtotal'],
            'shipping' => $validated['shipping'],
            'tax' => $validated['tax'],
            'lines' => $lines,
            'ship_to' => $validated['shipTo'],
            'customer_profile' => $profile,
            'timeline' => [],
            'equipment_search' => $this->equipmentSearchBlob($lines),
        ]);
        $order->timeline = $this->defaultTimeline($order);
        $order->save();

        return response()->json($this->transformDetail($order->fresh()), 201);
    }

    public function index(string $clientId)
    {
        if (! Client::find($clientId)) {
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
        if (! Client::find($clientId)) {
            abort(404);
        }

        $validated = $this->validatedPayload($request);
        $lines = $validated['lines'];
        $order = ShopOrder::create([
            'user_id' => $clientId,
            'client_id' => $clientId,
            'order_number' => $this->generateOrderNumber(),
            'placed_at' => now(),
            'status' => 'Processing',
            'total' => $validated['total'],
            'subtotal' => $validated['subtotal'],
            'shipping' => $validated['shipping'],
            'tax' => $validated['tax'],
            'lines' => $lines,
            'ship_to' => $validated['shipTo'],
            'timeline' => [],
            'equipment_search' => $this->equipmentSearchBlob($lines),
        ]);
        $order->timeline = $this->defaultTimeline($order);
        $order->save();

        return response()->json($this->transform($order), 201);
    }

    public function storeForAuthenticated(Request $request)
    {
        $clientId = (string) $request->user('api')?->getKey();
        if ($clientId === '') {
            abort(401);
        }

        return $this->store($request, $clientId);
    }

    /**
     * Guest checkout (no client account).
     */
    public function storeGuest(Request $request)
    {
        $validated = $this->validatedPayload($request);
        $lines = $validated['lines'];
        $order = ShopOrder::create([
            'client_id' => null,
            'order_number' => $this->generateOrderNumber(),
            'placed_at' => now(),
            'status' => 'Processing',
            'total' => $validated['total'],
            'subtotal' => $validated['subtotal'],
            'shipping' => $validated['shipping'],
            'tax' => $validated['tax'],
            'lines' => $lines,
            'ship_to' => $validated['shipTo'],
            'timeline' => [],
            'equipment_search' => $this->equipmentSearchBlob($lines),
        ]);
        $order->timeline = $this->defaultTimeline($order);
        $order->save();

        return response()->json($this->transform($order), 201);
    }

    private function validatedPayload(Request $request): array
    {
        return $request->validate([
            'total' => ['required', 'numeric', 'min:0'],
            'subtotal' => ['required', 'numeric', 'min:0'],
            'shipping' => ['required', 'numeric', 'min:0'],
            'tax' => ['required', 'numeric', 'min:0'],
            'lines' => ['required', 'array', 'min:1'],
            'lines.*.id' => ['required', 'string'],
            'lines.*.name' => ['required', 'string'],
            'lines.*.sku' => ['nullable', 'string'],
            'lines.*.image_url' => ['nullable', 'string'],
            'lines.*.quantity' => ['required', 'integer', 'min:1'],
            'lines.*.unitPrice' => ['required', 'numeric', 'min:0'],
            'shipTo' => ['required', 'array'],
            'shipTo.fullName' => ['required', 'string'],
            'shipTo.email' => ['required', 'email'],
            'shipTo.company' => ['nullable', 'string'],
            'shipTo.street' => ['required', 'string'],
            'shipTo.city' => ['required', 'string'],
            'shipTo.zip' => ['required', 'string'],
            'shipTo.country' => ['required', 'string'],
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

    private function equipmentSummary(array $lines): string
    {
        $parts = [];
        foreach ($lines as $line) {
            $name = $line['name'] ?? 'Item';
            $qty = (int) ($line['quantity'] ?? 1);
            $parts[] = $name.' (x'.$qty.')';
        }

        return implode(', ', $parts);
    }

    private function equipmentSearchBlob(array $lines): string
    {
        $names = array_map(fn ($line) => strtolower((string) ($line['name'] ?? '')), $lines);

        return implode(' ', array_filter($names));
    }

    private function defaultTimeline(ShopOrder $order): array
    {
        $placed = $order->placed_at ?? now();

        return [
            ['key' => 'placed', 'label' => 'Order Placed', 'at' => $placed->toIso8601String(), 'state' => 'complete'],
            ['key' => 'shipped', 'label' => 'Shipped', 'at' => null, 'state' => 'pending'],
            ['key' => 'out', 'label' => 'Out for Delivery', 'at' => null, 'state' => 'pending'],
            ['key' => 'delivered', 'label' => 'Delivered', 'at' => null, 'state' => 'pending'],
        ];
    }

    private function resolveTimeline(ShopOrder $order): array
    {
        $stored = $order->timeline;
        if (is_array($stored) && count($stored) > 0) {
            return $stored;
        }

        return $this->defaultTimeline($order);
    }

    private function transformList(ShopOrder $o): array
    {
        $lines = $o->lines ?? [];
        $ship = $o->ship_to ?? [];

        return [
            'id' => (string) $o->_id,
            'orderNumber' => $o->order_number,
            'displayOrderId' => '#'.$o->order_number,
            'customerName' => $ship['fullName'] ?? '—',
            'equipment' => $this->equipmentSummary($lines),
            'status' => $o->status,
            'value' => $o->total,
            'total' => $o->total,
            'placedAt' => $o->placed_at?->toIso8601String(),
            'lines' => $lines,
            'shipTo' => $ship,
        ];
    }

    private function transformDetail(ShopOrder $o): array
    {
        $ship = $o->ship_to ?? [];
        $profile = $o->customer_profile ?? [];

        return [
            'id' => (string) $o->_id,
            'userId' => $o->user_id ?? $o->client_id,
            'clientId' => $o->client_id,
            'orderNumber' => $o->order_number,
            'displayOrderId' => '#'.$o->order_number,
            'placedAt' => $o->placed_at?->toIso8601String(),
            'status' => $o->status,
            'total' => $o->total,
            'subtotal' => $o->subtotal,
            'shipping' => $o->shipping,
            'tax' => $o->tax,
            'lines' => $o->lines ?? [],
            'equipment' => $this->equipmentSummary($o->lines ?? []),
            'shipTo' => $ship,
            'customer' => [
                'fullName' => $ship['fullName'] ?? '',
                'email' => $ship['email'] ?? '',
                'title' => $profile['title'] ?? '',
                'phone' => $profile['phone'] ?? '',
                'photoUrl' => $profile['photo_url'] ?? $profile['photoUrl'] ?? null,
            ],
            'timeline' => $this->resolveTimeline($o),
        ];
    }

    private function transform(ShopOrder $o): array
    {
        return [
            'id' => (string) $o->_id,
            'userId' => $o->user_id ?? $o->client_id,
            'clientId' => $o->client_id,
            'orderNumber' => $o->order_number,
            'displayOrderId' => '#'.$o->order_number,
            'placedAt' => $o->placed_at?->toIso8601String(),
            'status' => $o->status,
            'total' => $o->total,
            'subtotal' => $o->subtotal,
            'shipping' => $o->shipping,
            'tax' => $o->tax,
            'lines' => $o->lines ?? [],
            'equipment' => $this->equipmentSummary($o->lines ?? []),
            'shipTo' => $o->ship_to ?? [],
            'timeline' => $this->resolveTimeline($o),
        ];
    }
}
