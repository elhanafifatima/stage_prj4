<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Product;
use App\Rules\HumanText;
use App\Support\CatalogCategoryQuery;
use App\Support\ProductImagePaths;
use App\Support\ProductImageResolver;
use App\Support\ProductImagesList;
use App\Support\ProductPublicImageLocator;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ProductV2Controller extends Controller
{
    public function __construct(
        private readonly ProductImageResolver $imageResolver
    ) {}

    public function index(Request $request)
    {
        $validated = $request->validate([
            'page' => ['nullable', 'integer', 'min:1'],
            'limit' => ['nullable', 'integer', 'min:1', 'max:60'],
            'category' => ['nullable', 'string', 'max:120'],
            'category_id' => ['nullable', 'string', 'max:120'],
            'search' => ['nullable', 'string', 'max:120'],
            'min_price' => ['nullable', 'numeric', 'min:0'],
            'max_price' => ['nullable', 'numeric', 'min:0'],
            'sort' => ['nullable', Rule::in(['price_asc', 'price_desc', 'latest'])],
            'section' => ['nullable', 'string', 'max:120'],
            'paginate' => ['nullable', 'boolean'],
        ]);

        $query = Product::query();
        if (! empty($validated['section'])) {
            $query->where('section', $validated['section']);
        }
        if (! empty($validated['category_id'])) {
            $rawId = trim((string) $validated['category_id']);
            $needle = mb_strtolower($rawId, 'UTF-8');
            $category = Category::query()
                ->where('_id', $rawId)
                ->orWhere('slug', $rawId)
                ->orWhere('slug', $needle)
                ->first();
            $slug = mb_strtolower(trim((string) ($category?->slug ?? '')), 'UTF-8');
            $name = mb_strtolower(trim((string) ($category?->name ?? '')), 'UTF-8');
            $candidates = array_values(array_filter(array_unique([$needle, $slug, $rawId])));
            $candidates = array_merge($candidates, CatalogCategoryQuery::variantsFromRouteSegment($slug !== '' ? $slug : $needle));
            $candidates = array_values(array_unique(array_filter($candidates)));
            $categoryDocIds = CatalogCategoryQuery::categoryDocumentIdsForSlugVariants($candidates);
            $query->where(function ($q) use ($candidates, $name, $categoryDocIds) {
                if ($candidates !== []) {
                    $q->orWhereIn('category_id', $candidates)
                        ->orWhereIn('catalog_category', $candidates)
                        ->orWhereIn('category_key', $candidates);
                }
                if ($categoryDocIds !== []) {
                    $q->orWhereIn('category_id', $categoryDocIds);
                }
                if ($name !== '') {
                    $q->orWhere('category', 'like', '%'.$name.'%');
                }
            });
        } elseif (! empty($validated['category'])) {
            $needle = trim((string) $validated['category']);
            $query->where(function ($q) use ($needle) {
                $q->where('category', 'like', '%'.$needle.'%')
                    ->orWhere('catalog_category', 'like', '%'.$needle.'%');
            });
        }
        if (! empty($validated['search'])) {
            $needle = trim((string) $validated['search']);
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

        $catalogCap = max(1, (int) config('securled.catalog_max_products', 60));
        $query->limit($catalogCap);

        $rows = $query->get()->map(fn (Product $p) => $this->transform($p))->all();
        $rows = $this->deduplicateRows($rows);
        $rows = array_slice($rows, 0, $catalogCap);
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
        $rows = Category::query()->orderBy('name')->get();
        if ($rows->count() > 0) {
            return response()->json(
                $rows->map(fn (Category $c) => [
                    'id' => (string) $c->getKey(),
                    'label' => (string) $c->name,
                    'slug' => (string) $c->slug,
                ])->values()
            );
        }

        $map = [];
        foreach (Product::query()->get() as $p) {
            $row = $this->transform($p);
            $id = (string) ($row['category_id'] ?: 'uncategorized');
            if (! isset($map[$id])) {
                $map[$id] = ['id' => $id, 'label' => (string) $row['category'], 'slug' => $id];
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

        return response()->json($this->transform($product));
    }

    public function store(Request $request)
    {
        $validated = $this->validatePayload($request, false);
        $this->assertNoDuplicate($validated);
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
        $this->assertNoDuplicate($validated, $id);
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

        if ($request->filled('image_name') && ! $request->filled('image_url')) {
            $cat = (string) $request->input('catalog_category', $request->input('category_id', $request->input('category_key', '')));
            $folder = ProductImagePaths::folderSlugFromCategoryKey($cat);
            $request->merge([
                'image_url' => ProductImagePaths::publicPath($folder, (string) $request->input('image_name')),
            ]);
        }

        $rule = $partial ? 'sometimes' : 'required';
        $validated = $request->validate([
            'sku' => [$rule, 'string', 'max:64'],
            'model' => ['sometimes', 'nullable', 'string', 'max:120'],
            'name' => [$rule, 'string', 'max:300', new HumanText(2)],
            'description' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'price' => [$rule, 'numeric', 'gt:0'],
            'category_id' => ['sometimes', 'nullable', 'string', 'max:120'],
            'category' => ['sometimes', 'nullable', 'string', 'max:120'],
            'image_name' => ['sometimes', 'nullable', 'string', 'max:180'],
            'image_url' => [$rule, 'string', 'max:2000', Rule::notIn(['default']), function ($attribute, $value, $fail) {
                if (! Product::imageUrlPassesPolicy(is_string($value) ? $value : null)) {
                    $fail('A valid HTTPS URL or /images/products local path is required.');
                }
            }],
            'images' => ['sometimes', 'array', 'min:1'],
            'images.*' => ['required_with:images', 'string', 'max:2000'],
            'specs' => ['sometimes', 'array'],
            'specs.resolution' => ['sometimes', 'nullable', 'string', 'max:80'],
            'specs.nightVision' => ['sometimes', 'nullable', 'boolean'],
            'specs.sensorType' => ['sometimes', 'nullable', 'string', 'max:120'],
            'stock' => ['sometimes', 'integer', 'min:0'],
            'stock_quantity' => ['sometimes', 'integer', 'min:0'],
            'section' => ['sometimes', 'nullable', 'string', 'max:120'],
            'badge' => ['sometimes', 'nullable', 'string', 'max:120'],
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

    private function assertNoDuplicate(array $payload, ?string $excludeId = null): void
    {
        $sku = trim((string) ($payload['sku'] ?? ''));
        $name = trim((string) ($payload['name'] ?? ''));
        $model = trim((string) ($payload['model'] ?? ''));

        if ($sku === '' && ($name === '' || $model === '')) {
            return;
        }

        $query = Product::query()->where(function ($q) use ($sku, $name, $model) {
            if ($sku !== '') {
                $q->orWhere('sku', $sku);
            }
            if ($name !== '' && $model !== '') {
                $q->orWhere(function ($inner) use ($name, $model) {
                    $inner->where('name', $name)->where('model', $model);
                });
            }
        });

        if ($excludeId !== null) {
            $query->where('_id', '!=', $excludeId);
        }

        if ($query->exists()) {
            abort(422, 'Duplicate product detected: use unique SKU or (name + model).');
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

    private function transform(Product $p): array
    {
        $raw = $p->toArray();
        $name = (string) ($raw['name'] ?? $raw['product_name'] ?? $raw['title'] ?? 'Unnamed product');
        $price = (float) ($raw['price'] ?? 0);
        $category = (string) ($raw['category'] ?? $raw['Category'] ?? 'Uncategorized');
        $categoryId = (string) ($raw['category_id'] ?? $raw['catalog_category'] ?? Str::slug($category, '_'));
        $description = (string) ($raw['description'] ?? '');
        $images = $this->normalizeImagesField($raw['images'] ?? null);
        $resolvedMain = $this->pickPrimaryImage($raw, $images, $p);
        if ($images === []) {
            $images = [$resolvedMain];
        } elseif (! in_array($resolvedMain, $images, true)) {
            array_unshift($images, $resolvedMain);
        }
        $stock = (int) ($raw['stock'] ?? $raw['stock_quantity'] ?? 0);
        $specs = is_array($raw['specs'] ?? null) ? $raw['specs'] : [];

        return [
            'id' => (string) $p->getKey(),
            'sku' => isset($raw['sku']) ? (string) $raw['sku'] : null,
            'model' => isset($raw['model']) ? (string) $raw['model'] : null,
            'name' => $name,
            'description' => $description,
            'price' => $price,
            'category' => $category,
            'category_id' => $categoryId,
            'catalog_category' => isset($raw['catalog_category']) ? (string) $raw['catalog_category'] : null,
            'image_name' => isset($raw['image_name']) ? (string) $raw['image_name'] : null,
            'image_url' => $resolvedMain,
            'image' => $resolvedMain,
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
            $base = rtrim((string) config('app.url', 'http://127.0.0.1:8000'), '/');

            return $base.$url;
        }

        return $url;
    }

    /**
     * @return list<string>
     */
    private function normalizeImagesField(mixed $images): array
    {
        $decoded = ProductImagesList::coerce($images);

        return array_values(array_filter(array_map(function ($item): ?string {
            if (! is_string($item)) {
                return null;
            }

            return $this->resolveImageUrl($item);
        }, $decoded)));
    }

    /**
     * Fallback priority:
     * product.image -> product.image_url -> product.images[0] -> default.
     *
     * @param  list<string>  $images
     */
    private function pickPrimaryImage(array $raw, array $images, Product $product): string
    {
        $category = (string) ($raw['category'] ?? 'Uncategorized');
        $categoryKey = (string) (
            $raw['category_key'] ?? $raw['category_id'] ?? $raw['catalog_category'] ?? Str::slug($category, '_')
        );

        $stored = ProductPublicImageLocator::normalizeProductImagePublicUrl(trim((string) ($raw['image_url'] ?? '')));
        if ($stored !== '' && Product::imageUrlPassesPolicy($stored)) {
            $existing = ProductPublicImageLocator::resolveToExistingPublicUrl($stored, $product);
            if ($existing !== null) {
                return $this->resolveImageUrl($existing) ?? $existing;
            }
        }

        $fromImageName = ProductImagePaths::pathForProduct($product);
        if ($fromImageName !== null && ProductPublicImageLocator::exists($fromImageName)) {
            return $this->resolveImageUrl($fromImageName) ?? $fromImageName;
        }

        $fromImage = $this->resolveImageUrl(isset($raw['image']) ? (string) $raw['image'] : null);
        if (is_string($fromImage) && $fromImage !== '') {
            $p = ProductPublicImageLocator::publicPathFromUrl($fromImage);
            if ($p !== null && str_starts_with($p, '/images/') && ProductPublicImageLocator::exists($p)) {
                return $fromImage;
            }
            if ($p === null && (str_starts_with(strtolower($fromImage), 'http://') || str_starts_with(strtolower($fromImage), 'https://'))) {
                return $fromImage;
            }
        }

        $fromImageUrl = $this->resolveImageUrl(isset($raw['image_url']) ? (string) $raw['image_url'] : null);
        if (is_string($fromImageUrl) && $fromImageUrl !== '') {
            $p = ProductPublicImageLocator::publicPathFromUrl($fromImageUrl) ?? (str_starts_with($fromImageUrl, '/images/') ? $fromImageUrl : null);
            if ($p !== null && ProductPublicImageLocator::exists($p)) {
                return $fromImageUrl;
            }
            if ($p === null && (str_starts_with(strtolower($fromImageUrl), 'http://') || str_starts_with(strtolower($fromImageUrl), 'https://'))) {
                return $fromImageUrl;
            }
        }

        foreach ($images as $candidate) {
            if (! is_string($candidate) || $candidate === '') {
                continue;
            }
            $p = ProductPublicImageLocator::publicPathFromUrl($candidate) ?? (str_starts_with($candidate, '/images/') ? $candidate : null);
            if ($p !== null && ProductPublicImageLocator::exists($p)) {
                return $candidate;
            }
            if ($p === null && (str_starts_with(strtolower($candidate), 'http://') || str_starts_with(strtolower($candidate), 'https://'))) {
                return $candidate;
            }
        }

        $fallback = $this->imageResolver->resolve($product, $categoryKey, $category, 0);

        return $this->resolveImageUrl($fallback) ?? $this->resolveImageUrl('/images/default-product.jpg');
    }
}
