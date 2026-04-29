<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ShopCart;
use App\Models\User;
use App\Rules\HumanText;
use Illuminate\Http\Request;

class CartController extends Controller
{
    public function show(Request $request)
    {
        $request->validate([
            'client_id' => ['nullable', 'string'],
            'guest_key' => ['nullable', 'string', 'max:80'],
        ]);

        $clientId = $request->query('client_id');
        $guestKey = $request->query('guest_key');

        if (! $clientId && ! $guestKey) {
            abort(422, 'Provide client_id or guest_key');
        }

        $this->assertClientCartAccess($request, $clientId);

        $cart = $this->resolveCart($clientId, $guestKey);

        return [
            'lines' => $this->normalizedLines($cart?->lines ?? []),
            'updatedAt' => $cart?->updated_at?->toIso8601String(),
        ];
    }

    public function upsert(Request $request)
    {
        $validated = $request->validate([
            'client_id' => ['nullable', 'string'],
            'guest_key' => ['nullable', 'string', 'max:80'],
            'lines' => ['required', 'array'],
            'lines.*.id' => ['required', 'string'],
            'lines.*.name' => ['required', 'string', 'max:300', new HumanText(2)],
            'lines.*.sku' => ['nullable', 'string'],
            'lines.*.image_url' => ['nullable', 'string'],
            'lines.*.image' => ['nullable', 'string'],
            'lines.*.imageUrl' => ['nullable', 'string'],
            'lines.*.quantity' => ['required', 'integer', 'min:0'],
            'lines.*.unitPrice' => ['required', 'numeric', 'min:0'],
        ]);

        $clientId = $validated['client_id'] ?? null;
        $guestKey = $validated['guest_key'] ?? null;

        if (! $clientId && ! $guestKey) {
            abort(422, 'Provide client_id or guest_key');
        }

        $this->assertClientCartAccess($request, $clientId);

        if ($clientId && ! User::find($clientId)) {
            abort(404, 'Client not found');
        }

        $lines = array_values(array_filter(
            $this->normalizedLines($validated['lines']),
            fn ($line) => ($line['quantity'] ?? 0) > 0
        ));

        $cart = $this->resolveCart($clientId, $guestKey, forWrite: true);

        if (! $cart) {
            $cart = new ShopCart;
        }

        if ($clientId) {
            $cart->client_id = $clientId;
            $cart->guest_key = null;
        }
        if ($guestKey) {
            $cart->guest_key = $guestKey;
        }

        $cart->lines = $lines;
        if (! $cart->save()) {
            abort(500, 'Could not save cart.');
        }

        return [
            'lines' => $this->normalizedLines($cart->lines ?? []),
            'updatedAt' => $cart->updated_at?->toIso8601String(),
        ];
    }

    private function normalizedLines(array $lines): array
    {
        return array_values(array_map(function ($line): array {
            $row = is_array($line) ? $line : [];
            $image = (string) ($row['image_url'] ?? $row['image'] ?? $row['imageUrl'] ?? '');

            return [
                'id' => (string) ($row['id'] ?? ''),
                'name' => (string) ($row['name'] ?? 'Product'),
                'sku' => isset($row['sku']) ? (string) $row['sku'] : null,
                'image_url' => $image,
                'image' => $image,
                'quantity' => max(0, (int) ($row['quantity'] ?? 0)),
                'unitPrice' => (float) ($row['unitPrice'] ?? $row['unit_price'] ?? 0),
            ];
        }, $lines));
    }

    private function assertClientCartAccess(Request $request, ?string $clientId): void
    {
        if (! $clientId) {
            return;
        }

        $client = $this->clientFromBearer($request);
        if (! $client) {
            abort(401, 'Sign in to access your saved cart');
        }

        if ((string) $client->getKey() !== $clientId) {
            abort(403, 'You cannot access another client cart');
        }
    }

    private function clientFromBearer(Request $request): ?User
    {
        try {
            $user = auth('api')->user();
        } catch (\Throwable) {
            $user = null;
        }

        return $user instanceof User ? $user : null;
    }

    private function resolveCart(?string $clientId, ?string $guestKey, bool $forWrite = false): ?ShopCart
    {
        $cart = null;

        if ($clientId) {
            $cart = ShopCart::query()->where('client_id', $clientId)->first();
        }

        if (! $cart && $guestKey) {
            $cart = ShopCart::query()->where('guest_key', $guestKey)->first();
        }

        if ($forWrite && ! $cart) {
            return null;
        }

        return $cart;
    }
}
