<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

/**
 * Read-only catalog for the Flask chatbot (optional shared secret).
 *
 * - search: token OR-matching + scoring for partial queries ("camera" → all camera rows).
 * - list: paginated catalog for "show all products" intents (total + slice).
 */
class ChatbotCatalogController extends Controller
{
    /** @var list<string> */
    private const STOPWORDS = [
        'the', 'a', 'an', 'and', 'or', 'for', 'to', 'of', 'in', 'on', 'at', 'by', 'with',
        'from', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had',
        'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'must',
        'can', 'i', 'you', 'we', 'they', 'it', 'this', 'that', 'these', 'those', 'me',
        'my', 'your', 'our', 'their', 'what', 'which', 'who', 'how', 'when', 'where',
        'why', 'about', 'into', 'any', 'some', 'all', 'each', 'every', 'both', 'few',
        'more', 'most', 'other', 'such', 'no', 'not', 'only', 'same', 'so', 'than',
        'too', 'very', 'just', 'also', 'here', 'there', 'then', 'once', 'if', 'because',
        'as', 'until', 'while', 'tell', 'show', 'give', 'need', 'want', 'like', 'please',
    ];

    public function search(Request $request)
    {
        $this->ensureChatbotKey($request);

        $q = trim((string) $request->query('q', ''));
        if (mb_strlen($q) < 2) {
            return response()->json(['products' => [], 'query' => $q, 'matched' => 0]);
        }

        $tokens = $this->expandTokenVariants($this->meaningfulTokens($q));
        if ($tokens === []) {
            return response()->json(['products' => [], 'query' => $q, 'matched' => 0]);
        }

        $candidates = Cache::remember(
            'chatbot:search:'.md5($q.'|'.implode('|', $tokens)),
            now()->addSeconds(20),
            function () use ($tokens, $q) {
                return Product::query()
                    ->where(function ($outer) use ($tokens, $q) {
                        $phrase = '%'.$q.'%';
                        $outer->where('name', 'like', $phrase)
                            ->orWhere('sku', 'like', $phrase)
                            ->orWhere('description', 'like', $phrase)
                            ->orWhere('category', 'like', $phrase)
                            ->orWhere('brand', 'like', $phrase)
                            ->orWhere('catalog_category', 'like', $phrase);

                        foreach ($tokens as $t) {
                            $needle = '%'.$t.'%';
                            $outer->orWhere('name', 'like', $needle)
                                ->orWhere('sku', 'like', $needle)
                                ->orWhere('description', 'like', $needle)
                                ->orWhere('category', 'like', $needle)
                                ->orWhere('brand', 'like', $needle)
                                ->orWhere('catalog_category', 'like', $needle)
                                ->orWhere('section', 'like', $needle)
                                ->orWhere('spec_line', 'like', $needle);
                        }
                    })
                    ->orderBy('sort_order')
                    ->limit(80)
                    ->get();
            }
        );

        $scored = $candidates->map(function (Product $p) use ($tokens, $q) {
            $blob = strtolower(implode(' ', array_filter([
                (string) ($p->name ?? ''),
                (string) ($p->sku ?? ''),
                (string) ($p->description ?? ''),
                (string) ($p->category ?? ''),
                (string) ($p->brand ?? ''),
                (string) ($p->catalog_category ?? ''),
                (string) ($p->section ?? ''),
                (string) ($p->spec_line ?? ''),
            ])));

            $score = 0;
            if (str_contains($blob, strtolower($q))) {
                $score += 50;
            }
            foreach ($tokens as $t) {
                if (str_contains($blob, $t)) {
                    $score += 12;
                    if (preg_match('/\b'.preg_quote($t, '/').'\b/u', $blob)) {
                        $score += 6;
                    }
                }
            }

            return ['product' => $p, 'score' => $score];
        });

        $ranked = $scored
            ->filter(fn (array $row) => $row['score'] > 0)
            ->sortByDesc('score')
            ->values();

        $products = $ranked
            ->take(12)
            ->map(fn (array $row) => $this->serializeProduct($row['product']))
            ->values();

        return response()->json([
            'query' => $q,
            'products' => $products,
            'matched' => $ranked->count(),
        ]);
    }

    /**
     * Chatbot full-catalog slice. Use limit=0 for count-only (fast stats for greetings).
     */
    public function list(Request $request)
    {
        $this->ensureChatbotKey($request);

        $limit = (int) $request->query('limit', 40);
        $limit = max(0, min(120, $limit));

        $cacheKey = 'chatbot:list:'.$limit;
        $payload = Cache::remember($cacheKey, now()->addSeconds(20), function () use ($limit) {
            $total = Product::query()->count();

            if ($limit === 0) {
                return [
                    'total' => $total,
                    'products' => [],
                    'returned' => 0,
                ];
            }

            $rows = Product::query()
                ->orderBy('sort_order')
                ->orderBy('_id')
                ->limit($limit)
                ->get();

            $products = $rows->map(fn (Product $p) => $this->serializeProduct($p))->values();

            return [
                'total' => $total,
                'returned' => $products->count(),
                'products' => $products,
            ];
        });

        return response()->json($payload);
    }

    private function ensureChatbotKey(Request $request): void
    {
        $secret = config('visionsecur.chatbot_api_key');
        if (is_string($secret) && $secret !== '') {
            if ($request->header('X-Chatbot-Key') !== $secret) {
                abort(403, 'Invalid chatbot credentials');
            }
        }
    }

    private function placeholderImageUrl(): string
    {
        $raw = config('visionsecur.product_placeholder_image_url');
        if (is_string($raw) && filter_var($raw, FILTER_VALIDATE_URL) && str_starts_with(strtolower($raw), 'https://')) {
            return $raw;
        }

        return 'https://placehold.co/640x400/111827/9ca3af/png?text=VisionSecur';
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeProduct(Product $p): array
    {
        $raw = $p->toArray();
        $imageUrl = $p->image_url ?? $raw['image'] ?? $raw['imageUrl'] ?? null;
        $imageUrl = is_string($imageUrl) ? trim($imageUrl) : '';
        if ($imageUrl === '' || ! Product::imageUrlPassesPolicy($imageUrl)) {
            $imageUrl = $this->placeholderImageUrl();
        } elseif (str_starts_with($imageUrl, '/')) {
            $imageUrl = rtrim((string) config('app.url', 'http://127.0.0.1:8000'), '/').$imageUrl;
        }
        $desc = $p->description ?? '';
        $desc = is_string($desc) ? $desc : '';

        return [
            'id' => (string) $p->_id,
            'name' => (string) ($p->name ?? 'Product'),
            'sku' => $p->sku !== null ? (string) $p->sku : null,
            'price' => (float) ($p->price ?? 0),
            'stock_quantity' => (int) ($p->stock_quantity ?? 0),
            'stock' => (int) ($p->stock_quantity ?? 0),
            'image' => $imageUrl,
            'image_url' => $imageUrl,
            'description' => $desc,
        ];
    }

    /**
     * @return list<string> lowercase tokens, length >= 2, not stopwords
     */
    private function meaningfulTokens(string $q): array
    {
        $q = strtolower(preg_replace('/[^\p{L}\p{N}\s]+/u', ' ', $q) ?? '');
        $parts = preg_split('/\s+/u', trim($q), -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $out = [];
        foreach ($parts as $p) {
            if (mb_strlen($p) < 2) {
                continue;
            }
            if (in_array($p, self::STOPWORDS, true)) {
                continue;
            }
            $out[] = $p;
        }

        return array_values(array_unique($out));
    }

    /**
     * Adds simple singular/plural variants (cameras → camera) for Mongo LIKE matching.
     *
     * @param  list<string>  $tokens
     * @return list<string>
     */
    private function expandTokenVariants(array $tokens): array
    {
        $expanded = [];
        foreach ($tokens as $t) {
            $expanded[] = $t;
            if (mb_strlen($t) > 3 && str_ends_with($t, 's') && ! str_ends_with($t, 'ss')) {
                $expanded[] = mb_substr($t, 0, -1);
            }
        }

        return array_values(array_unique($expanded));
    }
}
