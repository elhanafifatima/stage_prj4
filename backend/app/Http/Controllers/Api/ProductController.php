<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Product;
use App\Rules\HumanText;
use App\Support\ProductImageResolver;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ProductController extends Controller
{
    private ProductImageResolver $imageResolver;

    public function __construct(ProductImageResolver $imageResolver)
    {
        $this->imageResolver = $imageResolver;
    }

    public function index(Request $request)
    {
        $validated = $request->validate([
            'page' => ['nullable', 'integer', 'min:1'],
            'limit' => ['nullable', 'integer', 'min:1', 'max:60'],
            'search' => ['nullable', 'string', 'max:160'],
            'category' => ['nullable', 'string', 'max:120'],
            'category_id' => ['nullable', 'string', 'max:120'],
            'min_price' => ['nullable', 'numeric', 'min:0'],
            'max_price' => ['nullable', 'numeric', 'min:0'],
            'sort' => ['nullable', Rule::in(['price_asc', 'price_desc', 'latest'])],
            'paginate' => ['nullable', 'boolean'],
        ]);

        $query = Product::query();

        if (! empty($validated['category_id'])) {
            $needle = mb_strtolower(trim((string) $validated['category_id']), 'UTF-8');
            $category = Category::find((string) $validated['category_id']);
            $slug = mb_strtolower(trim((string) ($category?->slug ?? '')), 'UTF-8');
            $name = mb_strtolower(trim((string) ($category?->name ?? '')), 'UTF-8');

            $candidates = array_values(array_filter(array_unique([$needle, $slug])));
            $query->where(function ($q) use ($candidates, $name) {
                if ($candidates !== []) {
                    $q->orWhereIn('category_id', $candidates)
                        ->orWhereIn('catalog_category', $candidates);
                }
                if ($name !== '') {
                    $q->orWhere('category', 'like', '%'.$name.'%');
                }
            });
        } elseif (! empty($validated['category'])) {
            $needle = (string) $validated['category'];
            $query->where(function ($q) use ($needle) {
                $q->where('category', 'like', '%'.$needle.'%')
                    ->orWhere('catalog_category', 'like', '%'.$needle.'%')
                    ->orWhere('category_id', 'like', '%'.$needle.'%');
            });
        }

        if (! empty($validated['search'])) {
            $needle = (string) $validated['search'];
            $query->where(function ($q) use ($needle) {
                $q->where('name', 'like', '%'.$needle.'%')
                    ->orWhere('sku', 'like', '%'.$needle.'%')
                    ->orWhere('model', 'like', '%'.$needle.'%')
                    ->orWhere('description', 'like', '%'.$needle.'%');
            });
        }

        if (isset($validated['min_price'])) {
            $query->where('price', '>=', (float) $validated['min_price']);
        }
        if (isset($validated['max_price'])) {
            $query->where('price', '<=', (float) $validated['max_price']);
        }

        $sort = $validated['sort'] ?? 'latest';
        if ($sort === 'price_asc') {
            $query->orderBy('price');
        } elseif ($sort === 'price_desc') {
            $query->orderByDesc('price');
        } else {
            $query->orderByDesc('created_at')->orderByDesc('_id');
        }

        $this->imageResolver->resetRotationState();
        $rows = $query->get()->values()->map(fn (Product $p, int $idx) => $this->transform($p, $idx))->all();
        $rows = $this->deduplicateRows($rows);

        $paginate = (bool) ($validated['paginate'] ?? true);
        if (! $paginate) {
            return response()->json($rows);
        }

        $page = (int) ($validated['page'] ?? 1);
        $limit = (int) ($validated['limit'] ?? 12);
        $total = count($rows);
        $lastPage = max(1, (int) ceil($total / $limit));
        $page = min($page, $lastPage);
        $offset = ($page - 1) * $limit;
        $slice = array_slice($rows, $offset, $limit);

        return response()->json([
            'data' => array_values($slice),
            'meta' => [
                'page' => $page,
                'limit' => $limit,
                'total' => $total,
                'last_page' => $lastPage,
            ],
        ]);
    }

    public function categories()
    {
        $cats = Category::query()->orderBy('name')->get();
        if ($cats->count() > 0) {
            return response()->json(
                $cats->map(fn (Category $c) => [
                    'id' => (string) $c->slug,
                    'label' => (string) $c->name,
                    'slug' => (string) $c->slug,
                    'filter_value' => (string) $c->slug,
                    'source_id' => (string) $c->getKey(),
                ])->values()
            );
        }

        $map = [];
        foreach (Product::query()->get() as $product) {
            $row = $this->transform($product);
            $key = (string) ($row['category_key'] ?: $row['category_id'] ?: 'uncategorized');
            if (! isset($map[$key])) {
                $map[$key] = ['id' => $key, 'label' => (string) $row['category'], 'slug' => $key, 'filter_value' => $key];
            }
        }

        return response()->json(array_values($map));
    }

    public function show(string $id)
    {
        $product = Product::find($id);
        if (! $product) {
            abort(404);
        }
        $this->imageResolver->resetRotationState();

        return response()->json($this->transform($product, 0));
    }

    public function store(Request $request)
    {
        $validated = $this->validatePayload($request, false);
        $this->assertUnique($validated);
        $product = Product::create($validated);

        return response()->json($this->transform($product->fresh()), 201);
    }

    public function update(Request $request, string $id)
    {
        $product = Product::find($id);
        if (! $product) {
            abort(404);
        }

        $validated = $this->validatePayload($request, true);
        $this->assertUnique($validated, $id);
        $product->fill($validated);
        $product->save();

        return response()->json($this->transform($product->fresh()));
    }

    public function destroy(string $id)
    {
        $product = Product::find($id);
        if (! $product) {
            abort(404);
        }
        $product->delete();
        return response()->json(['message' => 'Product deleted']);
    }

    public function updateStock(Request $request, string $id)
    {
        $validated = $request->validate([
            'stock_quantity' => ['required', 'integer', 'min:0'],
        ]);
        $product = Product::find($id);
        if (! $product) {
            abort(404);
        }
        $product->stock_quantity = (int) $validated['stock_quantity'];
        $product->stock = (int) $validated['stock_quantity'];
        $product->save();

        return response()->json($this->transform($product->fresh()));
    }

    private function validatePayload(Request $request, bool $partial): array
    {
        if ($request->filled('image') && ! $request->filled('image_url')) {
            $request->merge(['image_url' => $request->input('image')]);
        }

        $required = $partial ? 'sometimes' : 'required';
        $validated = $request->validate([
            'sku' => [$required, 'string', 'max:64'],
            'model' => ['sometimes', 'nullable', 'string', 'max:120'],
            'name' => [$required, 'string', 'max:300', new HumanText(2)],
            'description' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'short_description' => ['sometimes', 'nullable', 'string', 'max:280'],
            'price' => [$required, 'numeric', 'gt:0'],
            'category_id' => ['sometimes', 'nullable', 'string', 'max:120'],
            'category' => ['sometimes', 'nullable', 'string', 'max:120'],
            'images' => ['sometimes', 'array', 'min:1'],
            'images.*' => ['required_with:images', 'string', 'max:2000'],
            'image_url' => [$required, 'string', 'max:2000', Rule::notIn(['default']), function ($attribute, $value, $fail) {
                if (! Product::imageUrlPassesPolicy(is_string($value) ? $value : null)) {
                    $fail('A valid HTTPS URL or approved /images/* local path is required.');
                }
            }],
            'specs' => ['sometimes', 'array'],
            'specs.resolution' => ['sometimes', 'nullable', 'string', 'max:120'],
            'specs.nightVision' => ['sometimes', 'nullable', 'boolean'],
            'specs.sensorType' => ['sometimes', 'nullable', 'string', 'max:120'],
            'stock' => ['sometimes', 'integer', 'min:0'],
            'stock_quantity' => ['sometimes', 'integer', 'min:0'],
            'brand' => ['sometimes', 'nullable', 'string', 'max:120'],
            'rating' => ['sometimes', 'nullable', 'numeric', 'min:0', 'max:5'],
        ]);

        if (array_key_exists('category_id', $validated) && empty($validated['category_id']) && ! empty($validated['category'])) {
            $validated['category_id'] = Str::slug((string) $validated['category'], '_');
        }
        if (! empty($validated['images']) && empty($validated['image_url'])) {
            $validated['image_url'] = (string) $validated['images'][0];
        }
        if (isset($validated['stock']) && ! isset($validated['stock_quantity'])) {
            $validated['stock_quantity'] = (int) $validated['stock'];
        }
        if (isset($validated['stock_quantity']) && ! isset($validated['stock'])) {
            $validated['stock'] = (int) $validated['stock_quantity'];
        }

        return $validated;
    }

    private function assertUnique(array $validated, ?string $excludeId = null): void
    {
        $sku = trim((string) ($validated['sku'] ?? ''));
        $name = trim((string) ($validated['name'] ?? ''));
        $model = trim((string) ($validated['model'] ?? ''));

        if ($sku === '' && ($name === '' || $model === '')) {
            return;
        }

        $q = Product::query()->where(function ($x) use ($sku, $name, $model) {
            if ($sku !== '') {
                $x->orWhere('sku', $sku);
            }
            if ($name !== '' && $model !== '') {
                $x->orWhere(function ($z) use ($name, $model) {
                    $z->where('name', $name)->where('model', $model);
                });
            }
        });

        if ($excludeId) {
            $q->where('_id', '!=', $excludeId);
        }

        if ($q->exists()) {
            abort(422, 'Duplicate product: SKU or (name + model) must be unique.');
        }
    }

    private function deduplicateRows(array $rows): array
    {
        $out = [];
        $seen = [];
        foreach ($rows as $row) {
            $key = strtolower(trim((string) ($row['sku'] ?? '')));
            if ($key === '') {
                $key = strtolower(trim((string) ($row['name'] ?? ''))).'|'.strtolower(trim((string) ($row['model'] ?? '')));
            }
            if ($key === '' || isset($seen[$key])) {
                continue;
            }
            $seen[$key] = true;
            $out[] = $row;
        }
        return $out;
    }

    private function transform(Product $product, int $position = 0): array
    {
        $raw = $product->toArray();
        $name = (string) ($raw['name'] ?? 'Unnamed product');
        $category = (string) ($raw['category'] ?? 'Uncategorized');
        $categoryKey = (string) ($raw['category_key'] ?? $raw['category_id'] ?? $raw['catalog_category'] ?? Str::slug($category, '_'));
        $categoryId = (string) ($raw['category_id'] ?? $categoryKey);
        $images = $this->normalizeImagesField($raw['images'] ?? null);
        $main = $this->pickPrimaryImage($raw, $images, $product, $categoryKey, $category, $position);
        if ($images === []) {
            $images = [$main];
        } elseif (! in_array($main, $images, true)) {
            array_unshift($images, $main);
        }

        $specs = is_array($raw['specs'] ?? null) ? $raw['specs'] : [];
        $stock = (int) ($raw['stock'] ?? $raw['stock_quantity'] ?? 0);

        return [
            '_id' => (string) $product->getKey(),
            'id' => (string) $product->getKey(),
            'sku' => isset($raw['sku']) ? (string) $raw['sku'] : null,
            'model' => isset($raw['model']) ? (string) $raw['model'] : null,
            'name' => $name,
            'short_description' => isset($raw['short_description']) ? (string) $raw['short_description'] : Str::limit((string) ($raw['description'] ?? ''), 180),
            'description' => (string) ($raw['description'] ?? ''),
            'price' => (float) ($raw['price'] ?? 0),
            'category' => $category,
            'category_id' => $categoryId,
            'category_key' => $categoryKey,
            'image' => $main,
            'image_url' => $main,
            'image_filename' => isset($raw['image_filename']) ? (string) $raw['image_filename'] : null,
            'images' => $images,
            'specs' => [
                'resolution' => $specs['resolution'] ?? null,
                'nightVision' => $specs['nightVision'] ?? null,
                'sensorType' => $specs['sensorType'] ?? null,
            ],
            'stock' => $stock,
            'stock_quantity' => $stock,
            'brand' => isset($raw['brand']) ? (string) $raw['brand'] : null,
            'rating' => isset($raw['rating']) ? (float) $raw['rating'] : null,
            'created_at' => $raw['created_at'] ?? null,
        ];
    }

    private function resolveImageUrl(?string $value): ?string
    {
        $url = trim((string) $value);
        if ($url === '') {
            return null;
        }
        if (str_starts_with($url, '/')) {
            if (str_starts_with($url, '/images/categories/')) {
                return $url;
            }
            if (str_starts_with($url, '/images/generated/')) {
                return $url;
            }
            if (str_starts_with($url, '/images/products/')) {
                return $url;
            }
            if (str_starts_with($url, '/images/default/')) {
                return $url;
            }
            return rtrim((string) config('app.url', 'http://127.0.0.1:8000'), '/').$url;
        }
        return $url;
    }

    /**
     * @return list<string>
     */
    private function normalizeImagesField(mixed $images): array
    {
        $decoded = $images;
        if (is_string($images)) {
            $parsed = json_decode($images, true);
            if (is_array($parsed)) {
                $decoded = $parsed;
            } elseif (trim($images) !== '') {
                $decoded = [$images];
            } else {
                $decoded = [];
            }
        }

        if (! is_array($decoded)) {
            return [];
        }

        $normalized = array_values(array_filter(array_map(function ($item): ?string {
            if (! is_string($item)) {
                return null;
            }

            return $this->resolveImageUrl($item);
        }, $decoded)));

        return $normalized;
    }

    /**
     * Fallback priority:
     * product.image -> product.image_url -> product.images[0] -> default.
     *
     * @param  list<string>  $images
     */
    private function pickPrimaryImage(array $raw, array $images, Product $product, string $categoryKey, string $categoryLabel, int $position): string
    {
        $fromImage = $this->resolveImageUrl(isset($raw['image']) ? (string) $raw['image'] : null);
        if (is_string($fromImage) && $fromImage !== '') {
            return $fromImage;
        }

        $fromImageUrl = $this->resolveImageUrl(isset($raw['image_url']) ? (string) $raw['image_url'] : null);
        if (is_string($fromImageUrl) && $fromImageUrl !== '') {
            return $fromImageUrl;
        }

        if ($images !== []) {
            return $images[0];
        }

        $resolved = $this->resolveImageUrl(
            $this->imageResolver->resolve($product, $categoryKey, $categoryLabel, $position)
        );

        return $resolved ?: '/images/default-product.jpg';
    }
}
